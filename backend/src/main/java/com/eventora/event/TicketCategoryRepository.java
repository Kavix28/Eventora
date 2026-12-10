package com.eventora.event;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TicketCategoryRepository extends JpaRepository<TicketCategory, UUID> {
    List<TicketCategory> findByEventIdOrderBySortOrderAsc(UUID eventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select tc from TicketCategory tc where tc.id = :id and tc.event.id = :eventId")
    Optional<TicketCategory> findByIdAndEventIdForUpdate(UUID id, UUID eventId);
}
