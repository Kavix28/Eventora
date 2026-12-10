package com.eventora.config;

import com.eventora.event.*;
import com.eventora.event.LandingPageConfig.HeroConfig;
import com.eventora.event.LandingPageConfig.LandingSection;
import com.eventora.event.LandingPageConfig.ThemeConfig;
import com.eventora.organization.Organization;
import com.eventora.organization.OrganizationRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@Component
@Profile("!test")
public class DemoDataSeeder implements ApplicationRunner {

    private final OrganizationRepository organizationRepository;
    private final EventRepository eventRepository;
    private final EventLandingPageRepository landingPageRepository;
    private final RegistrationFormFieldRepository formFieldRepository;
    private final TicketCategoryRepository ticketCategoryRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(
            OrganizationRepository organizationRepository,
            EventRepository eventRepository,
            EventLandingPageRepository landingPageRepository,
            RegistrationFormFieldRepository formFieldRepository,
            TicketCategoryRepository ticketCategoryRepository,
            PasswordEncoder passwordEncoder) {
        this.organizationRepository = organizationRepository;
        this.eventRepository = eventRepository;
        this.landingPageRepository = landingPageRepository;
        this.formFieldRepository = formFieldRepository;
        this.ticketCategoryRepository = ticketCategoryRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (organizationRepository.count() > 0) {
            return;
        }

        Organization org = new Organization();
        org.setName("Acme Tech Collective");
        org.setSlug("acme-tech-collective");
        org.setEmail("demo@eventora.dev");
        org.setPhone("+91 98765 43210");
        org.setPasswordHash(passwordEncoder.encode("DemoPass123!"));
        org.setDescription("Community-led developer conferences, hands-on workshops, and hackathons.");
        org.setActive(true);
        Organization savedOrg = organizationRepository.save(org);

        Event event = new Event();
        event.setOrganization(savedOrg);
        event.setName("TechFest India 2026");
        event.setSlug("techfest-2026");
        event.setDescription("A full-day product engineering conference featuring live architecture deep dives, hands-on AI & cloud workshops, and community lightning talks.");
        event.setCategory("Conference");
        event.setEventDate(LocalDate.now().plusDays(21));
        event.setStartTime(LocalTime.of(9, 30));
        event.setEndTime(LocalTime.of(18, 0));
        event.setMode(EventMode.OFFLINE);
        event.setVenue("NIMHANS Convention Centre, Bengaluru");
        event.setOrganizerDetails("Acme Tech Collective Engineering Chapter");
        event.setContactInfo("events@eventora.dev | +91 98765 43210");
        event.setStatus(EventStatus.PUBLISHED);
        event.setPublishedAt(Instant.now());
        event.setMaxRegistrations(250);
        Event savedEvent = eventRepository.save(event);

        LandingPageConfig cfg = new LandingPageConfig(
                new ThemeConfig("#4f46e5", "#f8fafc", "#0f172a", "Inter", "ROUNDED"),
                new HeroConfig(
                        "TechFest India 2026",
                        "Full-stack architecture, cloud systems, and applied AI — live in Bengaluru.",
                        null,
                        null,
                        "Claim Your Free Pass",
                        List.of("Free Admission", "8+ Technical Talks", "Hands-On Workshops", "Verified QR Ticket")
                ),
                List.of(
                        new LandingSection("sec-about", "ABOUT", "About the Event", true, Map.of(
                                "summary", savedEvent.getDescription(),
                                "highlights", List.of(
                                        "Practical architecture walk-throughs from production engineers",
                                        "Dedicated tracks for Backend, Frontend & DevOps",
                                        "Interactive Q&A lounges and peer networking"
                                )
                        )),
                        new LandingSection("sec-schedule", "SCHEDULE", "Event Schedule", true, Map.of(
                                "items", List.of(
                                        Map.of("time", "09:30", "title", "Registration & Morning Coffee", "speaker", "Welcome Desk", "description", "Badge pickup and networking."),
                                        Map.of("time", "10:15", "title", "Keynote: Designing Resilient Multi-Tenant Systems", "speaker", "Aarav Mehta", "description", "Database isolation, locking, and clean API contracts."),
                                        Map.of("time", "14:00", "title", "Workshop: Modern React & TypeScript Patterns", "speaker", "Neha Nair", "description", "Building accessible, schema-driven SaaS UIs.")
                                )
                        )),
                        new LandingSection("sec-speakers", "SPEAKERS", "Speakers & Guests", true, Map.of(
                                "speakers", List.of(
                                        Map.of("name", "Aarav Mehta", "role", "Principal Architect", "bio", "12+ years building distributed JVM backends.", "imageUrl", ""),
                                        Map.of("name", "Neha Nair", "role", "Staff Frontend Engineer", "bio", "Design systems and performance specialist.", "imageUrl", "")
                                )
                        )),
                        new LandingSection("sec-venue", "VENUE", "Venue Details", true, Map.of(
                                "venueName", "NIMHANS Convention Centre",
                                "address", "Hosur Road, Bengaluru, Karnataka 560029",
                                "instructions", "Present your Eventora QR code or EVT registration ID at Gate 2."
                        )),
                        new LandingSection("sec-faqs", "FAQS", "Frequently Asked Questions", true, Map.of(
                                "items", List.of(
                                        Map.of("question", "Is entry really free?", "answer", "Yes, all tickets are 100% free while seats last."),
                                        Map.of("question", "Will I receive a pass after registering?", "answer", "Yes, you get an instant registration ID, QR ticket, and email confirmation.")
                                )
                        )),
                        new LandingSection("sec-contact", "CONTACT", "Contact Information", true, Map.of(
                                "organizer", "Acme Tech Collective",
                                "contact", "events@eventora.dev | +91 98765 43210",
                                "note", "Reach out for accessibility or campus group requests."
                        ))
                )
        );

        EventLandingPage page = new EventLandingPage();
        page.setEventId(savedEvent.getId());
        page.setTemplate("MODERN");
        page.setConfig(cfg);
        landingPageRepository.save(page);

        RegistrationFormField f1 = field(savedEvent, "full_name", "Full Name", FieldType.SHORT_TEXT, true, "Jane Doe", List.of(), 0);
        RegistrationFormField f2 = field(savedEvent, "email", "Email Address", FieldType.EMAIL, true, "you@example.com", List.of(), 1);
        RegistrationFormField f3 = field(savedEvent, "phone", "Phone Number", FieldType.PHONE, true, "+91 98765 43210", List.of(), 2);
        RegistrationFormField f4 = field(savedEvent, "company", "College / Company", FieldType.SHORT_TEXT, false, "Organization name", List.of(), 3);
        RegistrationFormField f5 = field(savedEvent, "track", "Preferred Track", FieldType.DROPDOWN, true, null, List.of("Backend & Systems", "Frontend & Design", "Cloud & DevOps"), 4);
        formFieldRepository.saveAll(List.of(f1, f2, f3, f4, f5));

        TicketCategory general = ticket(savedEvent, "General", "Standard full-day conference access", 150, 0);
        TicketCategory student = ticket(savedEvent, "Student Pass", "Dedicated pass for university students", 70, 1);
        TicketCategory vip = ticket(savedEvent, "VIP", "Front-row seating & speaker mixer", 30, 2);
        ticketCategoryRepository.saveAll(List.of(general, student, vip));
    }

    private static RegistrationFormField field(
            Event event, String key, String label, FieldType type, boolean required, String placeholder, List<String> options, int order) {
        RegistrationFormField f = new RegistrationFormField();
        f.setEvent(event);
        f.setFieldKey(key);
        f.setLabel(label);
        f.setFieldType(type);
        f.setRequired(required);
        f.setPlaceholder(placeholder);
        f.setOptions(options);
        f.setSortOrder(order);
        return f;
    }

    private static TicketCategory ticket(Event event, String name, String desc, int qty, int order) {
        TicketCategory c = new TicketCategory();
        c.setEvent(event);
        c.setName(name);
        c.setDescription(desc);
        c.setQuantity(qty);
        c.setSortOrder(order);
        return c;
    }
}
