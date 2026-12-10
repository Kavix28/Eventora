package com.eventora.registration;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RegistrationRepository extends JpaRepository<Registration, UUID>, JpaSpecificationExecutor<Registration> {

    @Query("""
            select r from Registration r
            join fetch r.event e
            join fetch e.organization
            where r.confirmationToken = :token
            """)
    Optional<Registration> findByConfirmationTokenWithEvent(@Param("token") UUID token);

    @EntityGraph(attributePaths = {"answers"})
    Optional<Registration> findByIdAndEventId(UUID id, UUID eventId);

    boolean existsByEventIdAndAttendeeEmailIgnoreCase(UUID eventId, String attendeeEmail);

    boolean existsByRegistrationCode(String registrationCode);

    long countByEventOrganizationId(UUID organizationId);

    @Query("""
            select r from Registration r
            join fetch r.event e
            where e.organization.id = :orgId
            order by r.registeredAt desc
            """)
    List<Registration> findRecentByOrganizationId(@Param("orgId") UUID orgId, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"answers"})
    List<Registration> findAll(Specification<Registration> spec, Sort sort);

    @Query(value = """
            SELECT CAST(registered_at AT TIME ZONE 'UTC' AS DATE) AS reg_date, COUNT(*) AS cnt
            FROM registrations
            WHERE event_id = :eventId
            GROUP BY reg_date
            ORDER BY reg_date ASC
            """, nativeQuery = true)
    List<Object[]> countDailyRegistrations(@Param("eventId") UUID eventId);
}
