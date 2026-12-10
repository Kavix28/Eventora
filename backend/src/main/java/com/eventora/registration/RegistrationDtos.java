package com.eventora.registration;

import com.eventora.event.EventDtos.FormFieldDto;
import com.eventora.event.EventDtos.LandingPageDto;
import com.eventora.event.EventDtos.TicketCategoryDto;
import com.eventora.event.EventMode;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class RegistrationDtos {

    private RegistrationDtos() {
    }

    public record PublicEventDto(
            UUID id,
            String name,
            String slug,
            String description,
            String category,
            LocalDate eventDate,
            LocalTime startTime,
            LocalTime endTime,
            EventMode mode,
            String venue,
            String organizerDetails,
            String contactInfo,
            String bannerUrl,
            String logoUrl,
            String promoVideoUrl,
            List<String> galleryUrls,
            String organizationName,
            String organizationLogoUrl,
            boolean registrationOpen,
            String registrationClosedReason,
            Instant registrationStartAt,
            Instant registrationEndAt,
            int totalCapacity,
            int registeredCount,
            int remainingSeats,
            LandingPageDto landingPage,
            List<FormFieldDto> formFields,
            List<TicketCategoryDto> ticketCategories
    ) {
    }

    public record PublicRegistrationRequest(
            @NotNull(message = "Please select a ticket category")
            UUID ticketCategoryId,

            @NotNull(message = "Registration answers are required")
            Map<String, Object> answers
    ) {
    }

    public record AnswerDto(
            String fieldKey,
            String fieldLabelSnapshot,
            String fieldType,
            Object value
    ) {
    }

    public record RegistrationConfirmationDto(
            UUID id,
            String registrationCode,
            UUID confirmationToken,
            String eventName,
            String eventSlug,
            LocalDate eventDate,
            LocalTime startTime,
            LocalTime endTime,
            EventMode mode,
            String venue,
            String organizationName,
            String ticketCategoryName,
            String attendeeName,
            String attendeeEmail,
            EmailStatus emailStatus,
            Instant registeredAt,
            List<AnswerDto> answers
    ) {
    }

    public record RegistrationSummaryDto(
            UUID id,
            String registrationCode,
            UUID ticketCategoryId,
            String ticketCategoryName,
            String attendeeName,
            String attendeeEmail,
            String attendeePhone,
            EmailStatus emailStatus,
            Instant registeredAt
    ) {
    }

    public record RegistrationDetailDto(
            UUID id,
            String registrationCode,
            UUID ticketCategoryId,
            String ticketCategoryName,
            String attendeeName,
            String attendeeEmail,
            String attendeePhone,
            EmailStatus emailStatus,
            Instant registeredAt,
            List<AnswerDto> answers
    ) {
    }

    public record PagedRegistrationsDto(
            List<RegistrationSummaryDto> items,
            int page,
            int size,
            long totalItems,
            int totalPages
    ) {
    }

    public record DailyCountDto(String date, long count) {
    }

    public record EventAnalyticsDto(
            int totalRegistrations,
            int totalCapacity,
            int remainingSeats,
            List<TicketCategoryDto> categories,
            List<DailyCountDto> registrationsOverTime
    ) {
    }
}
