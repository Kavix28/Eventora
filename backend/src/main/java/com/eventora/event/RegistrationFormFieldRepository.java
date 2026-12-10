package com.eventora.event;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RegistrationFormFieldRepository extends JpaRepository<RegistrationFormField, UUID> {
    List<RegistrationFormField> findByEventIdOrderBySortOrderAsc(UUID eventId);
}
