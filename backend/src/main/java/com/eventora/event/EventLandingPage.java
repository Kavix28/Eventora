package com.eventora.event;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "event_landing_pages")
public class EventLandingPage {

    @Id
    @Column(name = "event_id")
    private UUID eventId;

    @Column(nullable = false, length = 40)
    private String template = "MODERN";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private LandingPageConfig config;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    public UUID getEventId() { return eventId; }
    public void setEventId(UUID eventId) { this.eventId = eventId; }
    public String getTemplate() { return template; }
    public void setTemplate(String template) { this.template = template; }
    public LandingPageConfig getConfig() { return config; }
    public void setConfig(LandingPageConfig config) { this.config = config; }
    public Instant getUpdatedAt() { return updatedAt; }
}
