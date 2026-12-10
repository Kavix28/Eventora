package com.eventora.event;

import com.eventora.event.EventDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<EventSummaryDto> list(
            @RequestParam(required = false) EventStatus status,
            @RequestParam(required = false) String q) {
        return eventService.listOrganizationEvents(status, q);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventDetailDto create(@Valid @RequestBody UpsertEventRequest request) {
        return eventService.createEvent(request);
    }

    @GetMapping("/{eventId}")
    public EventDetailDto get(@PathVariable UUID eventId) {
        return eventService.getEvent(eventId);
    }

    @GetMapping("/{eventId}/preview")
    public EventDetailDto preview(@PathVariable UUID eventId) {
        return eventService.getEvent(eventId);
    }

    @PutMapping("/{eventId}")
    public EventDetailDto update(@PathVariable UUID eventId, @Valid @RequestBody UpsertEventRequest request) {
        return eventService.updateEvent(eventId, request);
    }

    @DeleteMapping("/{eventId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID eventId) {
        eventService.deleteEvent(eventId);
    }

    @PutMapping("/{eventId}/landing-page")
    public LandingPageDto updateLandingPage(
            @PathVariable UUID eventId,
            @Valid @RequestBody UpdateLandingPageRequest request) {
        return eventService.updateLandingPage(eventId, request);
    }

    @PutMapping("/{eventId}/form-fields")
    public List<FormFieldDto> updateFormFields(
            @PathVariable UUID eventId,
            @Valid @RequestBody UpdateFormFieldsRequest request) {
        return eventService.updateFormFields(eventId, request);
    }

    @PutMapping("/{eventId}/ticket-categories")
    public EventDetailDto updateTickets(
            @PathVariable UUID eventId,
            @Valid @RequestBody UpdateTicketsRequest request) {
        return eventService.updateTicketCategories(eventId, request);
    }

    @PostMapping("/{eventId}/publish")
    public EventDetailDto publish(@PathVariable UUID eventId) {
        return eventService.publish(eventId);
    }

    @PostMapping("/{eventId}/unpublish")
    public EventDetailDto unpublish(@PathVariable UUID eventId) {
        return eventService.unpublish(eventId);
    }

    @PostMapping("/{eventId}/cancel")
    public EventDetailDto cancel(@PathVariable UUID eventId) {
        return eventService.cancel(eventId);
    }

    @PostMapping("/{eventId}/registration-status")
    public EventDetailDto updateRegistrationStatus(
            @PathVariable UUID eventId,
            @RequestBody RegistrationStatusRequest request) {
        return eventService.setRegistrationClosed(eventId, request.closed());
    }
}
