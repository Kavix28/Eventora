package com.eventora.event;

import com.eventora.event.RegistrationFormField.ValidationRules;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public final class EventDtos {

    private EventDtos() {
    }

    public record EventSummaryDto(
            UUID id,
            String name,
            String slug,
            String category,
            LocalDate eventDate,
            LocalTime startTime,
            LocalTime endTime,
            EventMode mode,
            String venue,
            EventStatus status,
            boolean registrationClosed,
            Integer maxRegistrations,
            int registeredCount,
            int totalCapacity,
            int remainingSeats,
            String bannerUrl,
            String logoUrl,
            Instant createdAt,
            Instant publishedAt
    ) {
    }

    public record EventDetailDto(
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
            EventStatus status,
            boolean registrationClosed,
            Instant registrationStartAt,
            Instant registrationEndAt,
            Integer maxRegistrations,
            int registeredCount,
            int totalCapacity,
            int remainingSeats,
            Instant publishedAt,
            Instant createdAt,
            Instant updatedAt,
            String organizationName,
            String organizationLogoUrl,
            LandingPageDto landingPage,
            List<FormFieldDto> formFields,
            List<TicketCategoryDto> ticketCategories
    ) {
    }

    public record UpsertEventRequest(
            @NotBlank(message = "Event name is required")
            @Size(min = 3, max = 200)
            String name,

            @Pattern(regexp = "^[a-z0-9-]*$", message = "Slug can only contain lowercase letters, numbers, and hyphens")
            @Size(max = 200)
            String slug,

            @NotBlank(message = "Event description is required")
            @Size(min = 10, max = 5000)
            String description,

            @NotBlank(message = "Category is required")
            @Size(max = 80)
            String category,

            @NotNull(message = "Event date is required")
            LocalDate eventDate,

            @NotNull(message = "Start time is required")
            LocalTime startTime,

            @NotNull(message = "End time is required")
            LocalTime endTime,

            @NotNull(message = "Event mode is required")
            EventMode mode,

            @NotBlank(message = "Venue or online location is required")
            @Size(max = 300)
            String venue,

            @NotBlank(message = "Organizer details are required")
            @Size(max = 2000)
            String organizerDetails,

            @NotBlank(message = "Contact information is required")
            @Size(max = 255)
            String contactInfo,

            @Size(max = 500)
            String bannerUrl,

            @Size(max = 500)
            String logoUrl,

            @Size(max = 500)
            String promoVideoUrl,

            List<@Size(max = 500) String> galleryUrls
    ) {
    }

    public record LandingPageDto(String template, LandingPageConfig config, Instant updatedAt) {
    }

    public record UpdateLandingPageRequest(
            @NotBlank
            @Pattern(regexp = "^(MODERN|CLASSIC)$", message = "Template must be MODERN or CLASSIC")
            String template,

            @NotNull
            LandingPageConfig config
    ) {
    }

    public record FormFieldDto(
            UUID id,
            String fieldKey,
            String label,
            FieldType fieldType,
            boolean required,
            String placeholder,
            List<String> options,
            ValidationRules validationRules,
            int sortOrder
    ) {
        public static FormFieldDto from(RegistrationFormField f) {
            return new FormFieldDto(
                    f.getId(),
                    f.getFieldKey(),
                    f.getLabel(),
                    f.getFieldType(),
                    f.isRequired(),
                    f.getPlaceholder(),
                    f.getOptions(),
                    f.getValidationRules(),
                    f.getSortOrder()
            );
        }
    }

    public record FormFieldInput(
            String fieldKey,

            @NotBlank(message = "Field label is required")
            @Size(max = 150)
            String label,

            @NotNull(message = "Field type is required")
            FieldType fieldType,

            boolean required,

            @Size(max = 200)
            String placeholder,

            List<@NotBlank @Size(max = 120) String> options,

            ValidationRules validationRules
    ) {
    }

    public record UpdateFormFieldsRequest(
            @NotEmpty(message = "Add at least one registration field")
            @Valid
            List<FormFieldInput> fields
    ) {
    }

    public record TicketCategoryDto(
            UUID id,
            String name,
            String description,
            int quantity,
            int registeredCount,
            int remainingSeats,
            int sortOrder
    ) {
    }

    public record TicketCategoryInput(
            UUID id,

            @NotBlank(message = "Category name is required")
            @Size(max = 100)
            String name,

            @Size(max = 300)
            String description,

            @Min(value = 1, message = "Quantity must be at least 1")
            int quantity
    ) {
    }

    public record UpdateTicketsRequest(
            @Min(value = 1, message = "Maximum event registrations must be at least 1")
            Integer maxRegistrations,
            Instant registrationStartAt,
            Instant registrationEndAt,
            @NotEmpty(message = "Define at least one ticket category")
            @Valid
            List<TicketCategoryInput> categories
    ) {
    }

    public record RegistrationStatusRequest(boolean closed) {
    }
}
