package com.eventora.registration;

import com.eventora.registration.RegistrationDtos.PublicEventDto;
import com.eventora.registration.RegistrationDtos.PublicRegistrationRequest;
import com.eventora.registration.RegistrationDtos.RegistrationConfirmationDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/public")
public class PublicEventController {

    private final RegistrationService registrationService;

    public PublicEventController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @GetMapping("/events/{slug}")
    public PublicEventDto getPublicEvent(@PathVariable String slug) {
        return registrationService.getPublicEvent(slug);
    }

    @PostMapping("/events/{slug}/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationConfirmationDto register(
            @PathVariable String slug,
            @Valid @RequestBody PublicRegistrationRequest request) {
        return registrationService.register(slug, request);
    }

    @GetMapping("/registrations/{confirmationToken}")
    public RegistrationConfirmationDto confirmation(@PathVariable UUID confirmationToken) {
        return registrationService.getConfirmation(confirmationToken);
    }
}
