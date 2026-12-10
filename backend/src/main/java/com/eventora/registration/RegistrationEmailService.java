package com.eventora.registration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class RegistrationEmailService {

    private static final Logger log = LoggerFactory.getLogger(RegistrationEmailService.class);

    private final JavaMailSender mailSender;
    private final RegistrationRepository registrationRepository;
    private final boolean mailEnabled;
    private final String fromAddress;
    private final String frontendUrl;

    public RegistrationEmailService(
            JavaMailSender mailSender,
            RegistrationRepository registrationRepository,
            @Value("${app.mail.enabled:true}") boolean mailEnabled,
            @Value("${app.mail.from:noreply@eventora.local}") String fromAddress,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.mailSender = mailSender;
        this.registrationRepository = registrationRepository;
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    @Async
    @Transactional
    public void sendConfirmationAsync(
            UUID registrationId,
            String toEmail,
            String attendeeName,
            String eventName,
            String eventSlug,
            String eventDate,
            String timeRange,
            String venue,
            String ticketCategory,
            String registrationCode,
            UUID confirmationToken) {
        if (!mailEnabled || toEmail == null || toEmail.isBlank()) {
            updateStatus(registrationId, EmailStatus.SKIPPED);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(fromAddress);
            msg.setTo(toEmail);
            msg.setSubject("Registration Confirmed: " + eventName + " (" + registrationCode + ")");
            msg.setText("""
                    Hi %s,

                    Your registration for %s is confirmed!

                    Registration ID : %s
                    Ticket Category : %s
                    Date & Time     : %s (%s)
                    Location        : %s

                    View your confirmation & pass:
                    %s/event/%s/confirmation/%s

                    Thank you for registering via Eventora.
                    """.formatted(
                    attendeeName.isBlank() ? "Participant" : attendeeName,
                    eventName,
                    registrationCode,
                    ticketCategory,
                    eventDate,
                    timeRange,
                    venue,
                    frontendUrl,
                    eventSlug,
                    confirmationToken
            ));
            mailSender.send(msg);
            updateStatus(registrationId, EmailStatus.SENT);
        } catch (Exception ex) {
            log.warn("Confirmation email delivery failed for registration {}: {}", registrationCode, ex.getMessage());
            updateStatus(registrationId, EmailStatus.FAILED);
        }
    }

    private void updateStatus(UUID registrationId, EmailStatus status) {
        registrationRepository.findById(registrationId).ifPresent(reg -> {
            reg.setEmailStatus(status);
            registrationRepository.save(reg);
        });
    }
}
