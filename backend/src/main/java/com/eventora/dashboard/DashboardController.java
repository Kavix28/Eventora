package com.eventora.dashboard;

import com.eventora.event.Event;
import com.eventora.event.EventDtos.EventSummaryDto;
import com.eventora.event.EventRepository;
import com.eventora.event.EventService;
import com.eventora.event.EventStatus;
import com.eventora.event.TicketCategoryRepository;
import com.eventora.organization.OrganizationService;
import com.eventora.registration.Registration;
import com.eventora.registration.RegistrationRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    public record RecentRegistrationDto(
            UUID id,
            String registrationCode,
            UUID eventId,
            String eventName,
            String ticketCategoryName,
            String attendeeName,
            String attendeeEmail,
            Instant registeredAt
    ) {
    }

    public record DashboardOverviewDto(
            long totalEvents,
            long activeEvents,
            long totalRegistrations,
            List<EventSummaryDto> upcomingEvents,
            List<EventSummaryDto> pastEvents,
            List<RecentRegistrationDto> recentRegistrations
    ) {
    }

    private final OrganizationService organizationService;
    private final EventRepository eventRepository;
    private final TicketCategoryRepository ticketCategoryRepository;
    private final RegistrationRepository registrationRepository;
    private final EventService eventService;

    public DashboardController(
            OrganizationService organizationService,
            EventRepository eventRepository,
            TicketCategoryRepository ticketCategoryRepository,
            RegistrationRepository registrationRepository,
            EventService eventService) {
        this.organizationService = organizationService;
        this.eventRepository = eventRepository;
        this.ticketCategoryRepository = ticketCategoryRepository;
        this.registrationRepository = registrationRepository;
        this.eventService = eventService;
    }

    @GetMapping("/overview")
    @Transactional(readOnly = true)
    public DashboardOverviewDto overview() {
        UUID orgId = organizationService.requireCurrentOrganization().getId();
        List<Event> events = eventRepository.findByOrganizationIdOrderByCreatedAtDesc(orgId);
        LocalDate today = LocalDate.now();

        long activeEvents = events.stream()
                .filter(e -> e.getStatus() == EventStatus.PUBLISHED && !e.getEventDate().isBefore(today))
                .count();

        List<EventSummaryDto> upcomingEvents = events.stream()
                .filter(e -> !e.getEventDate().isBefore(today))
                .sorted(Comparator.comparing(Event::getEventDate).thenComparing(Event::getStartTime))
                .map(e -> eventService.toSummary(e, ticketCategoryRepository.findByEventIdOrderBySortOrderAsc(e.getId())))
                .toList();

        List<EventSummaryDto> pastEvents = events.stream()
                .filter(e -> e.getEventDate().isBefore(today))
                .sorted(Comparator.comparing(Event::getEventDate).reversed())
                .map(e -> eventService.toSummary(e, ticketCategoryRepository.findByEventIdOrderBySortOrderAsc(e.getId())))
                .toList();

        long totalRegistrations = registrationRepository.countByEventOrganizationId(orgId);
        List<RecentRegistrationDto> recent = registrationRepository
                .findRecentByOrganizationId(orgId, PageRequest.of(0, 8))
                .stream()
                .map(DashboardController::toRecentDto)
                .toList();

        return new DashboardOverviewDto(
                events.size(),
                activeEvents,
                totalRegistrations,
                upcomingEvents,
                pastEvents,
                recent
        );
    }

    private static RecentRegistrationDto toRecentDto(Registration r) {
        return new RecentRegistrationDto(
                r.getId(),
                r.getRegistrationCode(),
                r.getEvent().getId(),
                r.getEvent().getName(),
                r.getTicketCategoryName(),
                r.getAttendeeName(),
                r.getAttendeeEmail(),
                r.getRegisteredAt()
        );
    }
}
