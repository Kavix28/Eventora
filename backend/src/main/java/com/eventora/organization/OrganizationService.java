package com.eventora.organization;

import com.eventora.exception.ApiException;
import com.eventora.organization.OrganizationDtos.OrganizationSummary;
import com.eventora.organization.OrganizationDtos.UpdateOrganizationRequest;
import com.eventora.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class OrganizationService {

    private final OrganizationRepository organizationRepository;

    public OrganizationService(OrganizationRepository organizationRepository) {
        this.organizationRepository = organizationRepository;
    }

    @Transactional(readOnly = true)
    public OrganizationSummary getCurrent() {
        return OrganizationSummary.from(requireCurrentOrganization());
    }

    @Transactional
    public OrganizationSummary updateCurrent(UpdateOrganizationRequest request) {
        Organization org = requireCurrentOrganization();
        org.setName(request.name().trim());
        org.setPhone(request.phone().trim());
        org.setLogoUrl(normalizeBlank(request.logoUrl()));
        org.setDescription(normalizeBlank(request.description()));
        return OrganizationSummary.from(organizationRepository.save(org));
    }

    public Organization requireCurrentOrganization() {
        UUID orgId = SecurityUtils.currentOrganizationId();
        return organizationRepository.findByIdAndActiveTrue(orgId)
                .orElseThrow(() -> ApiException.unauthorized("Organization account not found or inactive"));
    }

    private static String normalizeBlank(String val) {
        return val == null || val.isBlank() ? null : val.trim();
    }
}
