package com.eventora.registration;

import com.eventora.event.Event;
import com.eventora.event.TicketCategory;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "registrations")
public class Registration {

    @Id
    private UUID id;

    @Column(name = "registration_code", nullable = false, unique = true, length = 32)
    private String registrationCode;

    @Column(name = "confirmation_token", nullable = false, unique = true)
    private UUID confirmationToken;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_category_id", nullable = false)
    private TicketCategory ticketCategory;

    @Column(name = "ticket_category_name", nullable = false, length = 100)
    private String ticketCategoryName;

    @Column(name = "attendee_name", nullable = false, length = 200)
    private String attendeeName = "";

    @Column(name = "attendee_email", nullable = false, length = 255)
    private String attendeeEmail = "";

    @Column(name = "attendee_phone", nullable = false, length = 40)
    private String attendeePhone = "";

    @Enumerated(EnumType.STRING)
    @Column(name = "email_status", nullable = false, length = 20)
    private EmailStatus emailStatus = EmailStatus.PENDING;

    @Column(name = "registered_at", nullable = false, updatable = false)
    private Instant registeredAt;

    @OneToMany(mappedBy = "registration", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<RegistrationAnswer> answers = new ArrayList<>();

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (confirmationToken == null) {
            confirmationToken = UUID.randomUUID();
        }
        if (registeredAt == null) {
            registeredAt = Instant.now();
        }
    }

    public void addAnswer(RegistrationAnswer answer) {
        answer.setRegistration(this);
        answers.add(answer);
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getRegistrationCode() { return registrationCode; }
    public void setRegistrationCode(String registrationCode) { this.registrationCode = registrationCode; }
    public UUID getConfirmationToken() { return confirmationToken; }
    public void setConfirmationToken(UUID confirmationToken) { this.confirmationToken = confirmationToken; }
    public Event getEvent() { return event; }
    public void setEvent(Event event) { this.event = event; }
    public TicketCategory getTicketCategory() { return ticketCategory; }
    public void setTicketCategory(TicketCategory ticketCategory) { this.ticketCategory = ticketCategory; }
    public String getTicketCategoryName() { return ticketCategoryName; }
    public void setTicketCategoryName(String ticketCategoryName) { this.ticketCategoryName = ticketCategoryName; }
    public String getAttendeeName() { return attendeeName; }
    public void setAttendeeName(String attendeeName) { this.attendeeName = attendeeName; }
    public String getAttendeeEmail() { return attendeeEmail; }
    public void setAttendeeEmail(String attendeeEmail) { this.attendeeEmail = attendeeEmail; }
    public String getAttendeePhone() { return attendeePhone; }
    public void setAttendeePhone(String attendeePhone) { this.attendeePhone = attendeePhone; }
    public EmailStatus getEmailStatus() { return emailStatus; }
    public void setEmailStatus(EmailStatus emailStatus) { this.emailStatus = emailStatus; }
    public Instant getRegisteredAt() { return registeredAt; }
    public List<RegistrationAnswer> getAnswers() { return answers; }
}
