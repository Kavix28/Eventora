package com.eventora.event;

import com.eventora.common.SlugUtils;
import com.eventora.event.EventDtos.*;
import com.eventora.event.LandingPageConfig.HeroConfig;
import com.eventora.event.LandingPageConfig.LandingSection;
import com.eventora.event.LandingPageConfig.ThemeConfig;
import com.eventora.event.RegistrationFormField.ValidationRules;
import com.eventora.exception.ApiException;
import com.eventora.organization.Organization;
import com.eventora.organization.OrganizationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class EventService {

    private static final Set<String> VALID_SECTION_TYPES = Set.of(
            "ABOUT", "SCHEDULE", "SPEAKERS", "SPONSORS", "VENUE", "FAQS", "CONTACT"
    );

    private final EventRepository eventRepository;
    private final EventLandingPageRepository landingPageRepository;
    private final RegistrationFormFieldRepository formFieldRepository;
    private final TicketCategoryRepository ticketCategoryRepository;
    private final OrganizationService organizationService;

    public EventService(
            EventRepository eventRepository,
            EventLandingPageRepository landingPageRepository,
            RegistrationFormFieldRepository formFieldRepository,
            TicketCategoryRepository ticketCategoryRepository,
            OrganizationService organizationService) {
        this.eventRepository = eventRepository;
        this.landingPageRepository = landingPageRepository;
        this.formFieldRepository = formFieldRepository;
        this.ticketCategoryRepository = ticketCategoryRepository;
        this.organizationService = organizationService;
    }

    @Transactional(readOnly = true)
    public List<EventSummaryDto> listOrganizationEvents(EventStatus status, String query) {
        UUID orgId = organizationService.requireCurrentOrganization().getId();
        String needle = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return eventRepository.findByOrganizationIdOrderByCreatedAtDesc(orgId).stream()
                .filter(e -> status == null || e.getStatus() == status)
                .filter(e -> needle.isBlank()
                        || e.getName().toLowerCase(Locale.ROOT).contains(needle)
                        || e.getCategory().toLowerCase(Locale.ROOT).contains(needle)
                        || e.getVenue().toLowerCase(Locale.ROOT).contains(needle))
                .map(e -> toSummary(e, ticketCategoryRepository.findByEventIdOrderBySortOrderAsc(e.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public EventDetailDto getEvent(UUID eventId) {
        Event event = requireOwnedEvent(eventId);
        return toDetail(event);
    }

    @Transactional
    public EventDetailDto createEvent(UpsertEventRequest req) {
        validateSchedule(req);
        Organization org = organizationService.requireCurrentOrganization();

        Event event = new Event();
        event.setOrganization(org);
        applyBasicDetails(event, req, resolveSlug(req.slug(), req.name(), null));
        event.setStatus(EventStatus.DRAFT);
        Event saved = eventRepository.save(event);

        EventLandingPage page = new EventLandingPage();
        page.setEventId(saved.getId());
        page.setTemplate("MODERN");
        page.setConfig(EventDefaults.defaultLandingPageConfig(saved));
        landingPageRepository.save(page);

        formFieldRepository.saveAll(EventDefaults.defaultFormFields(saved));
        ticketCategoryRepository.save(EventDefaults.defaultTicketCategory(saved));

        return toDetail(saved);
    }

    @Transactional
    public EventDetailDto updateEvent(UUID eventId, UpsertEventRequest req) {
        validateSchedule(req);
        Event event = requireOwnedEvent(eventId);
        String nextSlug = (req.slug() != null && !req.slug().isBlank())
                ? resolveSlug(req.slug(), req.name(), event.getId())
                : event.getSlug();
        applyBasicDetails(event, req, nextSlug);
        return toDetail(eventRepository.save(event));
    }

    @Transactional
    public void deleteEvent(UUID eventId) {
        Event event = requireOwnedEvent(eventId);
        eventRepository.delete(event);
    }

    @Transactional
    public LandingPageDto updateLandingPage(UUID eventId, UpdateLandingPageRequest req) {
        Event event = requireOwnedEvent(eventId);
        LandingPageConfig sanitized = sanitizeLandingPage(req.config());
        EventLandingPage page = landingPageRepository.findById(event.getId()).orElseGet(() -> {
            EventLandingPage created = new EventLandingPage();
            created.setEventId(event.getId());
            return created;
        });
        page.setTemplate(req.template());
        page.setConfig(sanitized);
        EventLandingPage saved = landingPageRepository.save(page);
        return new LandingPageDto(saved.getTemplate(), saved.getConfig(), saved.getUpdatedAt());
    }

    @Transactional
    public List<FormFieldDto> updateFormFields(UUID eventId, UpdateFormFieldsRequest req) {
        Event event = requireOwnedEvent(eventId);
        List<RegistrationFormField> existing = formFieldRepository.findByEventIdOrderBySortOrderAsc(event.getId());
        Map<String, RegistrationFormField> byKey = new HashMap<>();
        for (RegistrationFormField field : existing) {
            byKey.put(field.getFieldKey(), field);
        }

        Set<String> usedKeys = new HashSet<>();
        List<RegistrationFormField> nextFields = new ArrayList<>();

        for (int i = 0; i < req.fields().size(); i++) {
            FormFieldInput input = req.fields().get(i);
            validateFormField(input);

            String key = (input.fieldKey() != null && !input.fieldKey().isBlank())
                    ? input.fieldKey().trim()
                    : generateFieldKey(input.label(), usedKeys);
            if (!usedKeys.add(key)) {
                key = generateFieldKey(input.label(), usedKeys);
                usedKeys.add(key);
            }

            RegistrationFormField entity = byKey.remove(key);
            if (entity == null) {
                entity = new RegistrationFormField();
                entity.setEvent(event);
                entity.setFieldKey(key);
            }
            entity.setLabel(input.label().trim());
            entity.setFieldType(input.fieldType());
            entity.setRequired(input.required());
            entity.setPlaceholder(normalizeBlank(input.placeholder()));
            entity.setOptions(requiresOptions(input.fieldType()) && input.options() != null
                    ? input.options().stream().map(String::trim).filter(s -> !s.isEmpty()).toList()
                    : List.of());
            entity.setValidationRules(input.validationRules() != null ? input.validationRules() : ValidationRules.empty());
            entity.setSortOrder(i);
            nextFields.add(entity);
        }

        if (!byKey.isEmpty()) {
            formFieldRepository.deleteAll(byKey.values());
            formFieldRepository.flush();
        }
        return formFieldRepository.saveAll(nextFields).stream().map(FormFieldDto::from).toList();
    }

    @Transactional
    public EventDetailDto updateTicketCategories(UUID eventId, UpdateTicketsRequest req) {
        Event owned = requireOwnedEvent(eventId);
        Event event = eventRepository.findByIdForUpdate(owned.getId())
                .orElseThrow(() -> ApiException.notFound("Event not found"));

        if (req.registrationStartAt() != null && req.registrationEndAt() != null
                && !req.registrationEndAt().isAfter(req.registrationStartAt())) {
            throw ApiException.badRequest("INVALID_WINDOW", "Registration closing date must be after opening date");
        }
        if (req.maxRegistrations() != null && req.maxRegistrations() < event.getRegisteredCount()) {
            throw ApiException.conflict("CAPACITY_BELOW_EXISTING",
                    "Maximum event registrations (" + req.maxRegistrations()
                            + ") cannot be lower than existing registrations (" + event.getRegisteredCount() + ")");
        }

        List<TicketCategory> existingList = ticketCategoryRepository.findByEventIdOrderBySortOrderAsc(event.getId());
        Map<UUID, TicketCategory> existingById = new HashMap<>();
        for (TicketCategory tc : existingList) {
            existingById.put(tc.getId(), tc);
        }

        Set<String> seenNames = new HashSet<>();
        List<TicketCategory> savedCategories = new ArrayList<>();

        for (int i = 0; i < req.categories().size(); i++) {
            TicketCategoryInput input = req.categories().get(i);
            String cleanName = input.name().trim();
            if (!seenNames.add(cleanName.toLowerCase(Locale.ROOT))) {
                throw ApiException.badRequest("DUPLICATE_CATEGORY", "Duplicate ticket category name: " + cleanName);
            }

            TicketCategory entity;
            if (input.id() != null) {
                entity = existingById.remove(input.id());
                if (entity == null) {
                    throw ApiException.badRequest("INVALID_CATEGORY", "Ticket category does not belong to this event");
                }
                if (input.quantity() < entity.getRegisteredCount()) {
                    throw ApiException.conflict("CAPACITY_BELOW_EXISTING",
                            "Cannot reduce quantity for '" + cleanName + "' below existing registrations ("
                                    + entity.getRegisteredCount() + ")");
                }
            } else {
                entity = new TicketCategory();
                entity.setEvent(event);
                entity.setRegisteredCount(0);
            }
            entity.setName(cleanName);
            entity.setDescription(normalizeBlank(input.description()));
            entity.setQuantity(input.quantity());
            entity.setSortOrder(i);
            savedCategories.add(entity);
        }

        for (TicketCategory removed : existingById.values()) {
            if (removed.getRegisteredCount() > 0) {
                throw ApiException.conflict("CATEGORY_HAS_REGISTRATIONS",
                        "Cannot delete ticket category '" + removed.getName() + "' because it already has registrations");
            }
        }
        if (!existingById.isEmpty()) {
            ticketCategoryRepository.deleteAll(existingById.values());
            ticketCategoryRepository.flush();
        }
        ticketCategoryRepository.saveAll(savedCategories);

        event.setMaxRegistrations(req.maxRegistrations());
        event.setRegistrationStartAt(req.registrationStartAt());
        event.setRegistrationEndAt(req.registrationEndAt());
        return toDetail(eventRepository.save(event));
    }

    @Transactional
    public EventDetailDto publish(UUID eventId) {
        Event event = requireOwnedEvent(eventId);
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw ApiException.conflict("EVENT_CANCELLED", "Cancelled events cannot be published");
        }
        if (ticketCategoryRepository.findByEventIdOrderBySortOrderAsc(event.getId()).isEmpty()) {
            throw ApiException.badRequest("MISSING_TICKETS", "Add at least one ticket category before publishing");
        }
        if (formFieldRepository.findByEventIdOrderBySortOrderAsc(event.getId()).isEmpty()) {
            throw ApiException.badRequest("MISSING_FORM_FIELDS", "Add at least one registration field before publishing");
        }
        event.setStatus(EventStatus.PUBLISHED);
        if (event.getPublishedAt() == null) {
            event.setPublishedAt(Instant.now());
        }
        return toDetail(eventRepository.save(event));
    }

    @Transactional
    public EventDetailDto unpublish(UUID eventId) {
        Event event = requireOwnedEvent(eventId);
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw ApiException.conflict("EVENT_CANCELLED", "Cancelled events cannot be unpublished");
        }
        event.setStatus(EventStatus.DRAFT);
        return toDetail(eventRepository.save(event));
    }

    @Transactional
    public EventDetailDto cancel(UUID eventId) {
        Event event = requireOwnedEvent(eventId);
        event.setStatus(EventStatus.CANCELLED);
        event.setRegistrationClosed(true);
        return toDetail(eventRepository.save(event));
    }

    @Transactional
    public EventDetailDto setRegistrationClosed(UUID eventId, boolean closed) {
        Event event = requireOwnedEvent(eventId);
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw ApiException.conflict("EVENT_CANCELLED", "Cannot change registration status on a cancelled event");
        }
        event.setRegistrationClosed(closed);
        return toDetail(eventRepository.save(event));
    }

    public Event requireOwnedEvent(UUID eventId) {
        UUID orgId = organizationService.requireCurrentOrganization().getId();
        return eventRepository.findByIdAndOrganizationId(eventId, orgId)
                .orElseThrow(() -> ApiException.notFound("Event not found"));
    }

    public EventDetailDto toDetail(Event event) {
        List<TicketCategory> cats = ticketCategoryRepository.findByEventIdOrderBySortOrderAsc(event.getId());
        List<FormFieldDto> fields = formFieldRepository.findByEventIdOrderBySortOrderAsc(event.getId()).stream()
                .map(FormFieldDto::from)
                .toList();
        EventLandingPage page = landingPageRepository.findById(event.getId()).orElse(null);
        LandingPageDto pageDto = page != null
                ? new LandingPageDto(page.getTemplate(), page.getConfig(), page.getUpdatedAt())
                : new LandingPageDto("MODERN", EventDefaults.defaultLandingPageConfig(event), event.getUpdatedAt());

        int totalCapacity = computeTotalCapacity(event, cats);
        int eventRemaining = computeEventRemaining(event, cats);
        List<TicketCategoryDto> catDtos = cats.stream()
                .map(tc -> new TicketCategoryDto(
                        tc.getId(),
                        tc.getName(),
                        tc.getDescription(),
                        tc.getQuantity(),
                        tc.getRegisteredCount(),
                        Math.min(tc.getRemaining(), eventRemaining),
                        tc.getSortOrder()))
                .toList();

        return new EventDetailDto(
                event.getId(),
                event.getName(),
                event.getSlug(),
                event.getDescription(),
                event.getCategory(),
                event.getEventDate(),
                event.getStartTime(),
                event.getEndTime(),
                event.getMode(),
                event.getVenue(),
                event.getOrganizerDetails(),
                event.getContactInfo(),
                event.getBannerUrl(),
                event.getLogoUrl(),
                event.getPromoVideoUrl(),
                event.getGalleryUrls(),
                event.getStatus(),
                event.isRegistrationClosed(),
                event.getRegistrationStartAt(),
                event.getRegistrationEndAt(),
                event.getMaxRegistrations(),
                event.getRegisteredCount(),
                totalCapacity,
                eventRemaining,
                event.getPublishedAt(),
                event.getCreatedAt(),
                event.getUpdatedAt(),
                event.getOrganization().getName(),
                event.getOrganization().getLogoUrl(),
                pageDto,
                fields,
                catDtos
        );
    }

    public EventSummaryDto toSummary(Event event, List<TicketCategory> cats) {
        return new EventSummaryDto(
                event.getId(),
                event.getName(),
                event.getSlug(),
                event.getCategory(),
                event.getEventDate(),
                event.getStartTime(),
                event.getEndTime(),
                event.getMode(),
                event.getVenue(),
                event.getStatus(),
                event.isRegistrationClosed(),
                event.getMaxRegistrations(),
                event.getRegisteredCount(),
                computeTotalCapacity(event, cats),
                computeEventRemaining(event, cats),
                event.getBannerUrl(),
                event.getLogoUrl(),
                event.getCreatedAt(),
                event.getPublishedAt()
        );
    }

    public static int computeTotalCapacity(Event event, List<TicketCategory> cats) {
        int catTotal = cats.stream().mapToInt(TicketCategory::getQuantity).sum();
        return event.getMaxRegistrations() != null ? Math.min(event.getMaxRegistrations(), catTotal) : catTotal;
    }

    public static int computeEventRemaining(Event event, List<TicketCategory> cats) {
        int catRemaining = cats.stream().mapToInt(TicketCategory::getRemaining).sum();
        if (event.getMaxRegistrations() == null) {
            return catRemaining;
        }
        return Math.min(Math.max(0, event.getMaxRegistrations() - event.getRegisteredCount()), catRemaining);
    }

    private void applyBasicDetails(Event event, UpsertEventRequest req, String slug) {
        event.setName(req.name().trim());
        event.setSlug(slug);
        event.setDescription(req.description().trim());
        event.setCategory(req.category().trim());
        event.setEventDate(req.eventDate());
        event.setStartTime(req.startTime());
        event.setEndTime(req.endTime());
        event.setMode(req.mode());
        event.setVenue(req.venue().trim());
        event.setOrganizerDetails(req.organizerDetails().trim());
        event.setContactInfo(req.contactInfo().trim());
        event.setBannerUrl(normalizeBlank(req.bannerUrl()));
        event.setLogoUrl(normalizeBlank(req.logoUrl()));
        event.setPromoVideoUrl(normalizeBlank(req.promoVideoUrl()));
        event.setGalleryUrls(req.galleryUrls() != null
                ? req.galleryUrls().stream().map(String::trim).filter(s -> !s.isEmpty()).toList()
                : List.of());
    }

    private String resolveSlug(String requestedSlug, String eventName, UUID excludeId) {
        if (requestedSlug != null && !requestedSlug.isBlank()) {
            String normalized = SlugUtils.slugify(requestedSlug);
            boolean conflict = excludeId == null
                    ? eventRepository.existsBySlug(normalized)
                    : eventRepository.existsBySlugAndIdNot(normalized, excludeId);
            if (conflict) {
                throw ApiException.conflict("SLUG_EXISTS", "Public URL slug '" + normalized + "' is already taken");
            }
            return normalized;
        }
        return SlugUtils.uniqueSlug(eventName, s -> excludeId == null
                ? eventRepository.existsBySlug(s)
                : eventRepository.existsBySlugAndIdNot(s, excludeId));
    }

    private void validateSchedule(UpsertEventRequest req) {
        if (!req.endTime().isAfter(req.startTime())) {
            throw ApiException.badRequest("INVALID_TIME_RANGE", "End time must be after start time");
        }
    }

    private void validateFormField(FormFieldInput input) {
        if (requiresOptions(input.fieldType()) && (input.options() == null || input.options().isEmpty())) {
            throw ApiException.badRequest("MISSING_OPTIONS",
                    "Field '" + input.label() + "' requires at least one option");
        }
        ValidationRules rules = input.validationRules();
        if (rules != null) {
            if (rules.minLength() != null && rules.maxLength() != null && rules.minLength() > rules.maxLength()) {
                throw ApiException.badRequest("INVALID_RULES", "Min length cannot exceed max length");
            }
            if (rules.minValue() != null && rules.maxValue() != null && rules.minValue() > rules.maxValue()) {
                throw ApiException.badRequest("INVALID_RULES", "Min value cannot exceed max value");
            }
        }
    }

    private static boolean requiresOptions(FieldType type) {
        return type == FieldType.DROPDOWN || type == FieldType.RADIO || type == FieldType.CHECKBOX;
    }

    private static String generateFieldKey(String label, Set<String> usedKeys) {
        String prefix = SlugUtils.slugify(label).replace('-', '_');
        if (prefix.length() > 40) {
            prefix = prefix.substring(0, 40);
        }
        String candidate = prefix;
        while (usedKeys.contains(candidate) || candidate.isBlank()) {
            candidate = prefix + "_" + UUID.randomUUID().toString().substring(0, 6);
        }
        return candidate;
    }

    private LandingPageConfig sanitizeLandingPage(LandingPageConfig cfg) {
        ThemeConfig theme = cfg.theme() != null ? cfg.theme()
                : new ThemeConfig("#4f46e5", "#f8fafc", "#0f172a", "Inter", "ROUNDED");
        HeroConfig hero = cfg.hero() != null ? cfg.hero()
                : new HeroConfig("Event", "", null, null, "Register Now", List.of());
        List<LandingSection> sections = cfg.sections() != null ? cfg.sections() : List.of();
        for (LandingSection s : sections) {
            if (s.type() == null || !VALID_SECTION_TYPES.contains(s.type())) {
                throw ApiException.badRequest("INVALID_SECTION_TYPE", "Unsupported section type: " + s.type());
            }
            if (s.id() == null || s.id().isBlank()) {
                throw ApiException.badRequest("INVALID_SECTION", "Each section must have an identifier");
            }
        }
        return new LandingPageConfig(theme, hero, sections);
    }

    private static String normalizeBlank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
