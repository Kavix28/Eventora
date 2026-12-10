package com.eventora.registration;

import com.eventora.event.*;
import com.eventora.event.EventDtos.FormFieldDto;
import com.eventora.event.EventDtos.LandingPageDto;
import com.eventora.event.EventDtos.TicketCategoryDto;
import com.eventora.event.RegistrationFormField.ValidationRules;
import com.eventora.exception.ApiException;
import com.eventora.registration.RegistrationDtos.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class RegistrationService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^[+0-9\\s()-]{7,25}$");
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final EventRepository eventRepository;
    private final EventLandingPageRepository landingPageRepository;
    private final RegistrationFormFieldRepository formFieldRepository;
    private final TicketCategoryRepository ticketCategoryRepository;
    private final RegistrationRepository registrationRepository;
    private final EventService eventService;
    private final RegistrationEmailService emailService;

    public RegistrationService(
            EventRepository eventRepository,
            EventLandingPageRepository landingPageRepository,
            RegistrationFormFieldRepository formFieldRepository,
            TicketCategoryRepository ticketCategoryRepository,
            RegistrationRepository registrationRepository,
            EventService eventService,
            RegistrationEmailService emailService) {
        this.eventRepository = eventRepository;
        this.landingPageRepository = landingPageRepository;
        this.formFieldRepository = formFieldRepository;
        this.ticketCategoryRepository = ticketCategoryRepository;
        this.registrationRepository = registrationRepository;
        this.eventService = eventService;
        this.emailService = emailService;
    }

    @Transactional(readOnly = true)
    public PublicEventDto getPublicEvent(String slug) {
        Event event = eventRepository.findBySlugAndStatusWithOrg(slug, EventStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("Event not found"));
        List<TicketCategory> categories = ticketCategoryRepository.findByEventIdOrderBySortOrderAsc(event.getId());
        List<FormFieldDto> fields = formFieldRepository.findByEventIdOrderBySortOrderAsc(event.getId()).stream()
                .map(FormFieldDto::from)
                .toList();
        EventLandingPage page = landingPageRepository.findById(event.getId()).orElse(null);
        LandingPageDto landingDto = page != null
                ? new LandingPageDto(page.getTemplate(), page.getConfig(), page.getUpdatedAt())
                : new LandingPageDto("MODERN", EventDefaults.defaultLandingPageConfig(event), event.getUpdatedAt());

        int totalCapacity = EventService.computeTotalCapacity(event, categories);
        int remainingSeats = EventService.computeEventRemaining(event, categories);
        String closedReason = resolveClosedReason(event, remainingSeats, Instant.now());

        List<TicketCategoryDto> categoryDtos = categories.stream()
                .map(tc -> new TicketCategoryDto(
                        tc.getId(),
                        tc.getName(),
                        tc.getDescription(),
                        tc.getQuantity(),
                        tc.getRegisteredCount(),
                        Math.min(tc.getRemaining(), remainingSeats),
                        tc.getSortOrder()))
                .toList();

        return new PublicEventDto(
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
                event.getOrganization().getName(),
                event.getOrganization().getLogoUrl(),
                closedReason == null,
                closedReason,
                event.getRegistrationStartAt(),
                event.getRegistrationEndAt(),
                totalCapacity,
                event.getRegisteredCount(),
                remainingSeats,
                landingDto,
                fields,
                categoryDtos
        );
    }

    @Transactional
    public RegistrationConfirmationDto register(String slug, PublicRegistrationRequest req) {
        Event event = eventRepository.findBySlugForUpdate(slug)
                .orElseThrow(() -> ApiException.notFound("Event not found"));
        if (event.getStatus() != EventStatus.PUBLISHED) {
            throw ApiException.notFound("Event not found");
        }

        Instant now = Instant.now();
        if (event.isRegistrationClosed()) {
            throw ApiException.conflict("REGISTRATIONS_CLOSED", "Registrations are currently closed for this event");
        }
        if (event.getRegistrationStartAt() != null && now.isBefore(event.getRegistrationStartAt())) {
            throw ApiException.conflict("REGISTRATION_NOT_OPEN", "Registrations have not opened yet");
        }
        if (event.getRegistrationEndAt() != null && now.isAfter(event.getRegistrationEndAt())) {
            throw ApiException.conflict("REGISTRATION_ENDED", "Registration deadline has passed");
        }
        if (event.getMaxRegistrations() != null && event.getRegisteredCount() >= event.getMaxRegistrations()) {
            throw ApiException.conflict("EVENT_CAPACITY_REACHED", "This event has reached full capacity");
        }

        TicketCategory category = ticketCategoryRepository.findByIdAndEventIdForUpdate(req.ticketCategoryId(), event.getId())
                .orElseThrow(() -> ApiException.badRequest("INVALID_CATEGORY", "Selected ticket category is invalid"));
        if (category.getRemaining() <= 0) {
            throw ApiException.conflict("CATEGORY_SOLD_OUT", "Selected ticket category is sold out");
        }

        List<RegistrationFormField> fields = formFieldRepository.findByEventIdOrderBySortOrderAsc(event.getId());
        Map<String, RegistrationFormField> fieldMap = new HashMap<>();
        for (RegistrationFormField f : fields) {
            fieldMap.put(f.getFieldKey(), f);
        }
        for (String submittedKey : req.answers().keySet()) {
            if (!fieldMap.containsKey(submittedKey)) {
                throw ApiException.badRequest("UNKNOWN_FIELD", "Unknown form field: " + submittedKey);
            }
        }

        Registration reg = new Registration();
        reg.setRegistrationCode(generateUniqueCode());
        reg.setConfirmationToken(UUID.randomUUID());
        reg.setEvent(event);
        reg.setTicketCategory(category);
        reg.setTicketCategoryName(category.getName());

        String attendeeName = "";
        String attendeeEmail = "";
        String attendeePhone = "";

        for (int i = 0; i < fields.size(); i++) {
            RegistrationFormField field = fields.get(i);
            Object normalized = validateAndNormalize(field, req.answers().get(field.getFieldKey()));
            if (normalized != null) {
                RegistrationAnswer answer = new RegistrationAnswer();
                answer.setFieldKey(field.getFieldKey());
                answer.setFieldLabelSnapshot(field.getLabel());
                answer.setFieldType(field.getFieldType().name());
                answer.setValue(normalized);
                answer.setSortOrder(i);
                reg.addAnswer(answer);

                String strVal = String.valueOf(normalized);
                if (attendeeEmail.isEmpty() && field.getFieldType() == FieldType.EMAIL) {
                    attendeeEmail = strVal.toLowerCase(Locale.ROOT);
                }
                if (attendeePhone.isEmpty() && field.getFieldType() == FieldType.PHONE) {
                    attendeePhone = strVal;
                }
                if (attendeeName.isEmpty()
                        && (field.getFieldKey().equals("full_name")
                        || field.getLabel().toLowerCase(Locale.ROOT).contains("name")
                        || field.getFieldType() == FieldType.SHORT_TEXT)) {
                    attendeeName = strVal;
                }
            }
        }

        if (!attendeeEmail.isEmpty()
                && registrationRepository.existsByEventIdAndAttendeeEmailIgnoreCase(event.getId(), attendeeEmail)) {
            throw ApiException.conflict("DUPLICATE_REGISTRATION",
                    "This email address is already registered for this event");
        }

        reg.setAttendeeName(truncate(attendeeName, 200));
        reg.setAttendeeEmail(truncate(attendeeEmail, 255));
        reg.setAttendeePhone(truncate(attendeePhone, 40));
        reg.setEmailStatus(attendeeEmail.isEmpty() ? EmailStatus.SKIPPED : EmailStatus.PENDING);

        category.setRegisteredCount(category.getRegisteredCount() + 1);
        event.setRegisteredCount(event.getRegisteredCount() + 1);
        ticketCategoryRepository.save(category);
        eventRepository.save(event);
        Registration saved = registrationRepository.save(reg);

        scheduleConfirmationEmail(saved, event, category);
        return toConfirmation(saved, event);
    }

    @Transactional(readOnly = true)
    public RegistrationConfirmationDto getConfirmation(UUID confirmationToken) {
        Registration reg = registrationRepository.findByConfirmationTokenWithEvent(confirmationToken)
                .orElseThrow(() -> ApiException.notFound("Registration not found"));
        return toConfirmation(reg, reg.getEvent());
    }

    @Transactional(readOnly = true)
    public EventAnalyticsDto getAnalytics(UUID eventId) {
        Event event = eventService.requireOwnedEvent(eventId);
        List<TicketCategory> categories = ticketCategoryRepository.findByEventIdOrderBySortOrderAsc(event.getId());
        int totalCapacity = EventService.computeTotalCapacity(event, categories);
        int remainingSeats = EventService.computeEventRemaining(event, categories);
        List<TicketCategoryDto> catDtos = categories.stream()
                .map(tc -> new TicketCategoryDto(
                        tc.getId(),
                        tc.getName(),
                        tc.getDescription(),
                        tc.getQuantity(),
                        tc.getRegisteredCount(),
                        Math.min(tc.getRemaining(), remainingSeats),
                        tc.getSortOrder()))
                .toList();

        List<DailyCountDto> dailyCounts = registrationRepository.countDailyRegistrations(event.getId()).stream()
                .map(row -> new DailyCountDto(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();

        return new EventAnalyticsDto(event.getRegisteredCount(), totalCapacity, remainingSeats, catDtos, dailyCounts);
    }

    @Transactional(readOnly = true)
    public PagedRegistrationsDto listRegistrations(
            UUID eventId,
            UUID categoryId,
            LocalDate fromDate,
            LocalDate toDate,
            String q,
            int page,
            int size) {
        Event event = eventService.requireOwnedEvent(eventId);
        Specification<Registration> spec = buildFilterSpec(event.getId(), categoryId, fromDate, toDate, q);

        Page<Registration> result = registrationRepository.findAll(
                spec,
                PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)), Sort.by(Sort.Direction.DESC, "registeredAt"))
        );

        List<RegistrationSummaryDto> items = result.getContent().stream()
                .map(r -> new RegistrationSummaryDto(
                        r.getId(),
                        r.getRegistrationCode(),
                        r.getTicketCategory().getId(),
                        r.getTicketCategoryName(),
                        r.getAttendeeName(),
                        r.getAttendeeEmail(),
                        r.getAttendeePhone(),
                        r.getEmailStatus(),
                        r.getRegisteredAt()))
                .toList();

        return new PagedRegistrationsDto(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public RegistrationDetailDto getRegistrationDetail(UUID eventId, UUID registrationId) {
        Event event = eventService.requireOwnedEvent(eventId);
        Registration reg = registrationRepository.findByIdAndEventId(registrationId, event.getId())
                .orElseThrow(() -> ApiException.notFound("Registration not found"));
        return new RegistrationDetailDto(
                reg.getId(),
                reg.getRegistrationCode(),
                reg.getTicketCategory().getId(),
                reg.getTicketCategoryName(),
                reg.getAttendeeName(),
                reg.getAttendeeEmail(),
                reg.getAttendeePhone(),
                reg.getEmailStatus(),
                reg.getRegisteredAt(),
                reg.getAnswers().stream()
                        .map(a -> new AnswerDto(a.getFieldKey(), a.getFieldLabelSnapshot(), a.getFieldType(), a.getValue()))
                        .toList()
        );
    }

    @Transactional(readOnly = true)
    public String exportCsv(UUID eventId, UUID categoryId, LocalDate fromDate, LocalDate toDate, String q) {
        Event event = eventService.requireOwnedEvent(eventId);
        List<RegistrationFormField> fields = formFieldRepository.findByEventIdOrderBySortOrderAsc(event.getId());
        List<Registration> registrations = registrationRepository.findAll(
                buildFilterSpec(event.getId(), categoryId, fromDate, toDate, q),
                Sort.by(Sort.Direction.DESC, "registeredAt")
        );
        return CsvExportHelper.buildCsv(fields, registrations);
    }

    private Specification<Registration> buildFilterSpec(
            UUID eventId, UUID categoryId, LocalDate fromDate, LocalDate toDate, String q) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("event").get("id"), eventId));
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("ticketCategory").get("id"), categoryId));
            }
            if (fromDate != null) {
                Instant fromInstant = fromDate.atStartOfDay(ZoneOffset.UTC).toInstant();
                predicates.add(cb.greaterThanOrEqualTo(root.get("registeredAt"), fromInstant));
            }
            if (toDate != null) {
                Instant toInstant = toDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).minusNanos(1).toInstant();
                predicates.add(cb.lessThanOrEqualTo(root.get("registeredAt"), toInstant));
            }
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("attendeeName")), pattern),
                        cb.like(cb.lower(root.get("attendeeEmail")), pattern),
                        cb.like(cb.lower(root.get("attendeePhone")), pattern),
                        cb.like(cb.lower(root.get("registrationCode")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private void scheduleConfirmationEmail(Registration reg, Event event, TicketCategory category) {
        if (reg.getAttendeeEmail().isBlank()) {
            return;
        }
        UUID regId = reg.getId();
        String to = reg.getAttendeeEmail();
        String name = reg.getAttendeeName();
        String eventName = event.getName();
        String slug = event.getSlug();
        String date = event.getEventDate().toString();
        String timeRange = event.getStartTime() + " - " + event.getEndTime();
        String venue = event.getVenue();
        String catName = category.getName();
        String code = reg.getRegistrationCode();
        UUID token = reg.getConfirmationToken();

        Runnable sendTask = () -> emailService.sendConfirmationAsync(
                regId, to, name, eventName, slug, date, timeRange, venue, catName, code, token);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    sendTask.run();
                }
            });
        } else {
            sendTask.run();
        }
    }

    private Object validateAndNormalize(RegistrationFormField field, Object raw) {
        if (field.getFieldType() == FieldType.CHECKBOX) {
            if (raw == null) {
                if (field.isRequired()) {
                    throw ApiException.badRequest("VALIDATION_ERROR", field.getLabel() + " is required");
                }
                return null;
            }
            if (!(raw instanceof List<?> list)) {
                throw ApiException.badRequest("VALIDATION_ERROR", field.getLabel() + " must be a list of options");
            }
            List<String> selected = list.stream()
                    .filter(Objects::nonNull)
                    .map(v -> String.valueOf(v).trim())
                    .filter(s -> !s.isEmpty())
                    .toList();
            if (selected.isEmpty()) {
                if (field.isRequired()) {
                    throw ApiException.badRequest("VALIDATION_ERROR", field.getLabel() + " is required");
                }
                return null;
            }
            Set<String> allowed = new HashSet<>(field.getOptions());
            for (String item : selected) {
                if (!allowed.contains(item)) {
                    throw ApiException.badRequest("VALIDATION_ERROR",
                            "Invalid option '" + item + "' for " + field.getLabel());
                }
            }
            return selected;
        }

        String value = raw == null ? "" : String.valueOf(raw).trim();
        if (value.isEmpty()) {
            if (field.isRequired()) {
                throw ApiException.badRequest("VALIDATION_ERROR", field.getLabel() + " is required");
            }
            return null;
        }

        ValidationRules rules = field.getValidationRules();
        return switch (field.getFieldType()) {
            case EMAIL -> {
                if (!EMAIL_PATTERN.matcher(value).matches()) {
                    throw ApiException.badRequest("VALIDATION_ERROR", field.getLabel() + " must be a valid email");
                }
                yield value;
            }
            case PHONE -> {
                if (!PHONE_PATTERN.matcher(value).matches()) {
                    throw ApiException.badRequest("VALIDATION_ERROR", field.getLabel() + " must be a valid phone number");
                }
                yield value;
            }
            case NUMBER -> {
                double num;
                try {
                    num = Double.parseDouble(value);
                } catch (NumberFormatException ex) {
                    throw ApiException.badRequest("VALIDATION_ERROR", field.getLabel() + " must be a valid number");
                }
                if (rules != null) {
                    if (rules.minValue() != null && num < rules.minValue()) {
                        throw ApiException.badRequest("VALIDATION_ERROR",
                                field.getLabel() + " must be at least " + rules.minValue());
                    }
                    if (rules.maxValue() != null && num > rules.maxValue()) {
                        throw ApiException.badRequest("VALIDATION_ERROR",
                                field.getLabel() + " must be at most " + rules.maxValue());
                    }
                }
                yield value;
            }
            case DATE -> {
                try {
                    LocalDate.parse(value);
                } catch (DateTimeParseException ex) {
                    throw ApiException.badRequest("VALIDATION_ERROR", field.getLabel() + " must be a valid date (YYYY-MM-DD)");
                }
                yield value;
            }
            case DROPDOWN, RADIO -> {
                if (!field.getOptions().contains(value)) {
                    throw ApiException.badRequest("VALIDATION_ERROR",
                            "Invalid option '" + value + "' for " + field.getLabel());
                }
                yield value;
            }
            case SHORT_TEXT, LONG_TEXT -> {
                if (rules != null) {
                    if (rules.minLength() != null && value.length() < rules.minLength()) {
                        throw ApiException.badRequest("VALIDATION_ERROR",
                                field.getLabel() + " must be at least " + rules.minLength() + " characters");
                    }
                    if (rules.maxLength() != null && value.length() > rules.maxLength()) {
                        throw ApiException.badRequest("VALIDATION_ERROR",
                                field.getLabel() + " must be at most " + rules.maxLength() + " characters");
                    }
                }
                yield value;
            }
            case CHECKBOX -> value;
        };
    }

    private String resolveClosedReason(Event event, int remainingSeats, Instant now) {
        if (event.isRegistrationClosed()) {
            return "Registrations are closed by the organizer";
        }
        if (event.getRegistrationStartAt() != null && now.isBefore(event.getRegistrationStartAt())) {
            return "Registrations have not opened yet";
        }
        if (event.getRegistrationEndAt() != null && now.isAfter(event.getRegistrationEndAt())) {
            return "Registration window has ended";
        }
        if (remainingSeats <= 0) {
            return "All seats are sold out";
        }
        return null;
    }

    private RegistrationConfirmationDto toConfirmation(Registration reg, Event event) {
        return new RegistrationConfirmationDto(
                reg.getId(),
                reg.getRegistrationCode(),
                reg.getConfirmationToken(),
                event.getName(),
                event.getSlug(),
                event.getEventDate(),
                event.getStartTime(),
                event.getEndTime(),
                event.getMode(),
                event.getVenue(),
                event.getOrganization().getName(),
                reg.getTicketCategoryName(),
                reg.getAttendeeName(),
                reg.getAttendeeEmail(),
                reg.getEmailStatus(),
                reg.getRegisteredAt(),
                reg.getAnswers().stream()
                        .map(a -> new AnswerDto(a.getFieldKey(), a.getFieldLabelSnapshot(), a.getFieldType(), a.getValue()))
                        .toList()
        );
    }

    private String generateUniqueCode() {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder("EVT-");
            for (int i = 0; i < 8; i++) {
                sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
            }
            String candidate = sb.toString();
            if (!registrationRepository.existsByRegistrationCode(candidate)) {
                return candidate;
            }
        }
        return "EVT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
    }

    private static String truncate(String val, int max) {
        if (val == null) return "";
        return val.length() <= max ? val : val.substring(0, max);
    }
}
