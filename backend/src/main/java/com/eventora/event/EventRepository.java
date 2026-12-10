package com.eventora.event;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventRepository extends JpaRepository<Event, UUID> {

    List<Event> findByOrganizationIdOrderByCreatedAtDesc(UUID organizationId);

    Optional<Event> findByIdAndOrganizationId(UUID id, UUID organizationId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Event e where e.id = :id")
    Optional<Event> findByIdForUpdate(UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Event e join fetch e.organization where e.slug = :slug")
    Optional<Event> findBySlugForUpdate(String slug);

    @Query("select e from Event e join fetch e.organization where e.slug = :slug and e.status = :status")
    Optional<Event> findBySlugAndStatusWithOrg(String slug, EventStatus status);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, UUID id);

    long countByOrganizationId(UUID organizationId);
}
