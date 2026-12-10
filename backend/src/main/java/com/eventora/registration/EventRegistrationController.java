package com.eventora.registration;

import com.eventora.registration.RegistrationDtos.EventAnalyticsDto;
import com.eventora.registration.RegistrationDtos.PagedRegistrationsDto;
import com.eventora.registration.RegistrationDtos.RegistrationDetailDto;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/events/{eventId}")
public class EventRegistrationController {

    private final RegistrationService registrationService;

    public EventRegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @GetMapping("/analytics")
    public EventAnalyticsDto analytics(@PathVariable UUID eventId) {
        return registrationService.getAnalytics(eventId);
    }

    @GetMapping("/registrations")
    public PagedRegistrationsDto list(
            @PathVariable UUID eventId,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return registrationService.listRegistrations(eventId, categoryId, fromDate, toDate, q, page, size);
    }

    @GetMapping("/registrations/{registrationId}")
    public RegistrationDetailDto detail(@PathVariable UUID eventId, @PathVariable UUID registrationId) {
        return registrationService.getRegistrationDetail(eventId, registrationId);
    }

    @GetMapping(value = "/registrations/export", produces = "text/csv")
    public ResponseEntity<byte[]> exportCsv(
            @PathVariable UUID eventId,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q) {
        String csv = registrationService.exportCsv(eventId, categoryId, fromDate, toDate, q);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"event-" + eventId + "-registrations.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
