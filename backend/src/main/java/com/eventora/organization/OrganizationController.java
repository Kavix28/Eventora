package com.eventora.organization;

import com.eventora.organization.OrganizationDtos.OrganizationSummary;
import com.eventora.organization.OrganizationDtos.UpdateOrganizationRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/organization")
public class OrganizationController {

    private final OrganizationService organizationService;

    public OrganizationController(OrganizationService organizationService) {
        this.organizationService = organizationService;
    }

    @GetMapping("/me")
    public OrganizationSummary me() {
        return organizationService.getCurrent();
    }

    @PutMapping("/me")
    public OrganizationSummary updateMe(@Valid @RequestBody UpdateOrganizationRequest request) {
        return organizationService.updateCurrent(request);
    }
}
