package com.eventora.event;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface EventLandingPageRepository extends JpaRepository<EventLandingPage, UUID> {
}
