package com.eventora.security;

import java.util.UUID;

public record AuthenticatedOrganization(UUID organizationId, String email) {
}
