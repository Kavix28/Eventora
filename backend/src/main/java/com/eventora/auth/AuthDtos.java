package com.eventora.auth;

import com.eventora.organization.OrganizationDtos.OrganizationSummary;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Organization name is required")
            @Size(min = 2, max = 150)
            String name,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 255)
            String email,

            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[+0-9\\s()-]{7,25}$", message = "Enter a valid phone number")
            String phone,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String password,

            @Size(max = 500)
            String logoUrl,

            @Size(max = 2000)
            String description
    ) {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {
    }

    public record AuthResponse(String token, OrganizationSummary organization) {
    }
}
