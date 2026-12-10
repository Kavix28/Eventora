package com.eventora.organization;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class OrganizationDtos {

    private OrganizationDtos() {
    }

    public record OrganizationSummary(
            UUID id,
            String name,
            String slug,
            String email,
            String phone,
            String logoUrl,
            String description,
            Instant createdAt
    ) {
        public static OrganizationSummary from(Organization org) {
            return new OrganizationSummary(
                    org.getId(),
                    org.getName(),
                    org.getSlug(),
                    org.getEmail(),
                    org.getPhone(),
                    org.getLogoUrl(),
                    org.getDescription(),
                    org.getCreatedAt()
            );
        }
    }

    public record UpdateOrganizationRequest(
            @NotBlank(message = "Organization name is required")
            @Size(min = 2, max = 150)
            String name,

            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[+0-9\\s()-]{7,25}$", message = "Enter a valid phone number")
            String phone,

            @Size(max = 500)
            String logoUrl,

            @Size(max = 2000)
            String description
    ) {
    }
}
