package com.eventora;

import com.eventora.organization.OrganizationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EventoraIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private OrganizationRepository organizationRepository;

    @BeforeEach
    void cleanDatabase() {
        organizationRepository.deleteAll();
    }

    @Test
    void fullEndToEndWorkflowSecurityConcurrencyAndCsvExport() throws Exception {
        // 1. Register Organization A & Organization B
        String tokenA = registerOrg("Alpha Events", "alpha@example.com", "+91 9876543210");
        String tokenB = registerOrg("Beta Org", "beta@example.com", "+91 9123456780");

        // Unauthenticated requests to protected endpoints fail with 401
        mockMvc.perform(get("/api/v1/events")).andExpect(status().isUnauthorized());

        // 2. Org A creates a draft event
        String createEventJson = objectMapper.writeValueAsString(Map.ofEntries(
                Map.entry("name", "Tech Summit 2026"),
                Map.entry("description", "Full day engineering summit with workshops and talks."),
                Map.entry("category", "Conference"),
                Map.entry("eventDate", "2026-12-20"),
                Map.entry("startTime", "09:00"),
                Map.entry("endTime", "18:00"),
                Map.entry("mode", "OFFLINE"),
                Map.entry("venue", "Convention Hall A"),
                Map.entry("organizerDetails", "Alpha Engineering Team"),
                Map.entry("contactInfo", "alpha@example.com")
        ));

        MvcResult createdRes = mockMvc.perform(post("/api/v1/events")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createEventJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn();

        JsonNode createdNode = objectMapper.readTree(createdRes.getResponse().getContentAsString());
        String eventId = createdNode.get("id").asText();
        String slug = createdNode.get("slug").asText();

        // 3. Tenant isolation (IDOR checks): Org B cannot view, update, publish, or list registrations of Org A
        mockMvc.perform(get("/api/v1/events/" + eventId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/events/" + eventId + "/publish")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/events/" + eventId + "/registrations")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // 4. Draft event is hidden from public visitors, but visible via owner preview
        mockMvc.perform(get("/api/v1/public/events/" + slug))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/events/" + eventId + "/preview")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value(slug));

        // 5. Configure dynamic form fields (including custom options + min/max rules)
        String formFieldsJson = objectMapper.writeValueAsString(Map.of(
                "fields", List.of(
                        Map.of("fieldKey", "full_name", "label", "Full Name", "fieldType", "SHORT_TEXT", "required", true),
                        Map.of("fieldKey", "email", "label", "Email Address", "fieldType", "EMAIL", "required", true),
                        Map.of("fieldKey", "phone", "label", "Phone", "fieldType", "PHONE", "required", true),
                        Map.of("fieldKey", "track", "label", "Track", "fieldType", "DROPDOWN", "required", true,
                                "options", List.of("Backend", "AI")),
                        Map.of("fieldKey", "age", "label", "Age", "fieldType", "NUMBER", "required", false,
                                "validationRules", Map.of("minValue", 18, "maxValue", 99))
                )
        ));
        mockMvc.perform(put("/api/v1/events/" + eventId + "/form-fields")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(formFieldsJson))
                .andExpect(status().isOk());

        // 6. Configure ticket categories (VIP=1, General=5, overall event cap=2)
        String ticketsJson = objectMapper.writeValueAsString(Map.of(
                "maxRegistrations", 2,
                "registrationStartAt", Instant.now().minus(1, ChronoUnit.HOURS).toString(),
                "registrationEndAt", Instant.now().plus(2, ChronoUnit.DAYS).toString(),
                "categories", List.of(
                        Map.of("name", "VIP", "description", "Front row", "quantity", 1),
                        Map.of("name", "General", "description", "Standard pass", "quantity", 5)
                )
        ));
        MvcResult ticketRes = mockMvc.perform(put("/api/v1/events/" + eventId + "/ticket-categories")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ticketsJson))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode ticketNode = objectMapper.readTree(ticketRes.getResponse().getContentAsString());
        String vipCatId = ticketNode.get("ticketCategories").get(0).get("id").asText();
        String generalCatId = ticketNode.get("ticketCategories").get(1).get("id").asText();

        // 7. Publish event & fetch public view without auth
        mockMvc.perform(post("/api/v1/events/" + eventId + "/publish")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        mockMvc.perform(get("/api/v1/public/events/" + slug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.registrationOpen").value(true))
                .andExpect(jsonPath("$.remainingSeats").value(2));

        // 8. Reject invalid dynamic form submissions (bad email, invalid dropdown option, unknown key)
        mockMvc.perform(post("/api/v1/public/events/" + slug + "/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketCategoryId", vipCatId,
                                "answers", Map.of(
                                        "full_name", "Bob",
                                        "email", "not-an-email",
                                        "phone", "+91 9876543210",
                                        "track", "InvalidTrack"
                                )
                        ))))
                .andExpect(status().isBadRequest());

        // 9. Valid VIP registration succeeds (also tests CSV formula prefix value)
        mockMvc.perform(post("/api/v1/public/events/" + slug + "/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketCategoryId", vipCatId,
                                "answers", Map.of(
                                        "full_name", "=Alice",
                                        "email", "alice@example.com",
                                        "phone", "+91 9998887776",
                                        "track", "Backend",
                                        "age", "24"
                                )
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.registrationCode").isNotEmpty());

        // Duplicate email registration rejected
        mockMvc.perform(post("/api/v1/public/events/" + slug + "/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketCategoryId", generalCatId,
                                "answers", Map.of(
                                        "full_name", "Alice Duplicate",
                                        "email", "ALICE@example.com",
                                        "phone", "+91 9998887776",
                                        "track", "AI"
                                )
                        ))))
                .andExpect(status().isConflict());

        // Unsafe capacity reduction below existing registrations is blocked
        mockMvc.perform(put("/api/v1/events/" + eventId + "/ticket-categories")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "maxRegistrations", 0,
                                "categories", List.of(Map.of("id", generalCatId, "name", "General", "quantity", 5))
                        ))))
                .andExpect(status().isBadRequest());

        // 10. Concurrent registration race for the LAST remaining seat (maxRegistrations=2, 1 already taken)
        int threads = 8;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(1);
        List<Callable<Integer>> tasks = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            final int idx = i;
            tasks.add(() -> {
                ready.await();
                String payload = objectMapper.writeValueAsString(Map.of(
                        "ticketCategoryId", generalCatId,
                        "answers", Map.of(
                                "full_name", "Racer " + idx,
                                "email", "racer" + idx + "@example.com",
                                "phone", "+91 900000000" + idx,
                                "track", "AI"
                        )
                ));
                return mockMvc.perform(post("/api/v1/public/events/" + slug + "/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(payload))
                        .andReturn().getResponse().getStatus();
            });
        }
        ready.countDown();
        List<Future<Integer>> results = pool.invokeAll(tasks);
        pool.shutdown();

        long createdCount = results.stream().map(f -> {
            try { return f.get(); } catch (Exception e) { throw new RuntimeException(e); }
        }).filter(s -> s == 201).count();
        long conflictCount = results.stream().map(f -> {
            try { return f.get(); } catch (Exception e) { throw new RuntimeException(e); }
        }).filter(s -> s == 409).count();

        assertThat(createdCount).isEqualTo(1);
        assertThat(conflictCount).isEqualTo(threads - 1);

        // Event now shows remainingSeats = 0 and registrationOpen = false
        mockMvc.perform(get("/api/v1/public/events/" + slug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.remainingSeats").value(0))
                .andExpect(jsonPath("$.registrationOpen").value(false));

        // 11. Rename form field label and verify historical label snapshot + CSV formula neutralization
        mockMvc.perform(put("/api/v1/events/" + eventId + "/form-fields")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fields", List.of(
                                        Map.of("fieldKey", "full_name", "label", "Attendee Legal Name", "fieldType", "SHORT_TEXT", "required", true),
                                        Map.of("fieldKey", "email", "label", "Email Address", "fieldType", "EMAIL", "required", true)
                                )
                        ))))
                .andExpect(status().isOk());

        MvcResult listRes = mockMvc.perform(get("/api/v1/events/" + eventId + "/registrations")
                        .header("Authorization", "Bearer " + tokenA)
                        .param("q", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andReturn();

        String regId = objectMapper.readTree(listRes.getResponse().getContentAsString())
                .get("items").get(0).get("id").asText();

        mockMvc.perform(get("/api/v1/events/" + eventId + "/registrations/" + regId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answers[0].fieldLabelSnapshot").value("Full Name"));

        MvcResult csvRes = mockMvc.perform(get("/api/v1/events/" + eventId + "/registrations/export")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();

        String csvBody = csvRes.getResponse().getContentAsString();
        assertThat(csvBody).contains("'=Alice");
        assertThat(csvBody).contains("Attendee Legal Name");
    }

    @Test
    void windowsDashboardAndMediaValidation() throws Exception {
        String token = registerOrg("Gamma Guild", "gamma@example.com", "+91 9811122233");

        // Reject invalid file upload, accept valid PNG magic bytes
        MockMultipartFile fakeExe = new MockMultipartFile("file", "bad.png", "image/png", "not-png".getBytes());
        mockMvc.perform(multipart("/api/v1/media/upload")
                        .file(fakeExe)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());

        byte[] pngHeader = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0};
        MockMultipartFile validPng = new MockMultipartFile("file", "banner.png", "image/png", pngHeader);
        MvcResult uploadRes = mockMvc.perform(multipart("/api/v1/media/upload")
                        .file(validPng)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").isNotEmpty())
                .andReturn();
        String mediaUrl = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).get("url").asText();
        mockMvc.perform(get(mediaUrl)).andExpect(status().isOk());

        // Create and publish event with future opening window
        MvcResult createdRes = mockMvc.perform(post("/api/v1/events")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("name", "Window Test Event"),
                                Map.entry("description", "Testing opening and closing registration windows."),
                                Map.entry("category", "Workshop"),
                                Map.entry("eventDate", "2026-12-28"),
                                Map.entry("startTime", "10:00"),
                                Map.entry("endTime", "12:00"),
                                Map.entry("mode", "ONLINE"),
                                Map.entry("venue", "Zoom"),
                                Map.entry("organizerDetails", "Gamma Guild"),
                                Map.entry("contactInfo", "gamma@example.com")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode ev = objectMapper.readTree(createdRes.getResponse().getContentAsString());
        String eventId = ev.get("id").asText();
        String slug = ev.get("slug").asText();
        String catId = ev.get("ticketCategories").get(0).get("id").asText();

        mockMvc.perform(put("/api/v1/events/" + eventId + "/ticket-categories")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "registrationStartAt", Instant.now().plus(1, ChronoUnit.DAYS).toString(),
                                "categories", List.of(Map.of("id", catId, "name", "General", "quantity", 20))
                        ))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/events/" + eventId + "/publish")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Blocked before window opens
        mockMvc.perform(post("/api/v1/public/events/" + slug + "/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketCategoryId", catId,
                                "answers", Map.of("full_name", "Early Bird", "email", "early@example.com", "phone", "+91 9000000001")
                        ))))
                .andExpect(status().isConflict());

        // Expired window also blocked
        mockMvc.perform(put("/api/v1/events/" + eventId + "/ticket-categories")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "registrationStartAt", Instant.now().minus(2, ChronoUnit.DAYS).toString(),
                                "registrationEndAt", Instant.now().minus(1, ChronoUnit.HOURS).toString(),
                                "categories", List.of(Map.of("id", catId, "name", "General", "quantity", 20))
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/public/events/" + slug + "/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketCategoryId", catId,
                                "answers", Map.of("full_name", "Late Comer", "email", "late@example.com", "phone", "+91 9000000002")
                        ))))
                .andExpect(status().isConflict());

        // Dashboard reflects real event metrics
        mockMvc.perform(get("/api/v1/dashboard/overview")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEvents").value(1))
                .andExpect(jsonPath("$.activeEvents").value(1))
                .andExpect(jsonPath("$.totalRegistrations").value(0));
    }

    private String registerOrg(String name, String email, String phone) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "name", name,
                "email", email,
                "phone", phone,
                "password", "Password123!",
                "description", "Organization description"
        ));
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }
}
