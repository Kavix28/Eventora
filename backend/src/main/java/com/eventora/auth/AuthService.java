package com.eventora.auth;

import com.eventora.auth.AuthDtos.AuthResponse;
import com.eventora.auth.AuthDtos.LoginRequest;
import com.eventora.auth.AuthDtos.RegisterRequest;
import com.eventora.common.SlugUtils;
import com.eventora.exception.ApiException;
import com.eventora.organization.Organization;
import com.eventora.organization.OrganizationDtos.OrganizationSummary;
import com.eventora.organization.OrganizationRepository;
import com.eventora.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final OrganizationRepository organizationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            OrganizationRepository organizationRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.organizationRepository = organizationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (organizationRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("EMAIL_EXISTS", "An organization with this email already exists");
        }

        Organization org = new Organization();
        org.setName(request.name().trim());
        org.setSlug(SlugUtils.uniqueSlug(request.name(), organizationRepository::existsBySlug));
        org.setEmail(email);
        org.setPhone(request.phone().trim());
        org.setPasswordHash(passwordEncoder.encode(request.password()));
        org.setLogoUrl(request.logoUrl() == null || request.logoUrl().isBlank() ? null : request.logoUrl().trim());
        org.setDescription(request.description() == null || request.description().isBlank() ? null : request.description().trim());
        org.setActive(true);

        Organization saved = organizationRepository.save(org);
        return new AuthResponse(jwtService.generateToken(saved), OrganizationSummary.from(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        Organization org = organizationRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));

        if (!org.isActive()) {
            throw ApiException.forbidden("This organization account is deactivated");
        }
        if (!passwordEncoder.matches(request.password(), org.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password");
        }

        return new AuthResponse(jwtService.generateToken(org), OrganizationSummary.from(org));
    }
}
