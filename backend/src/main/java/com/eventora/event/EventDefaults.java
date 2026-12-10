package com.eventora.event;

import com.eventora.event.LandingPageConfig.HeroConfig;
import com.eventora.event.LandingPageConfig.LandingSection;
import com.eventora.event.LandingPageConfig.ThemeConfig;

import java.util.List;
import java.util.Map;

public final class EventDefaults {

    private EventDefaults() {
    }

    public static LandingPageConfig defaultLandingPageConfig(Event event) {
        ThemeConfig theme = new ThemeConfig(
                "#4f46e5",
                "#f8fafc",
                "#0f172a",
                "Inter",
                "ROUNDED"
        );
        HeroConfig hero = new HeroConfig(
                event.getName(),
                event.getCategory() + " • " + event.getEventDate(),
                event.getBannerUrl(),
                event.getLogoUrl(),
                "Register Now",
                List.of(
                        event.getMode() == EventMode.ONLINE ? "Live Online Event" : "In-Person Experience",
                        "Free Registration",
                        "Instant Confirmation"
                )
        );
        List<LandingSection> sections = List.of(
                new LandingSection(
                        "sec-about",
                        "ABOUT",
                        "About the Event",
                        true,
                        Map.of(
                                "summary", event.getDescription(),
                                "highlights", List.of(
                                        "Curated sessions with industry practitioners",
                                        "Interactive networking and live Q&A",
                                        "Certificate / confirmation pass included"
                                )
                        )
                ),
                new LandingSection(
                        "sec-schedule",
                        "SCHEDULE",
                        "Event Schedule",
                        true,
                        Map.of(
                                "items", List.of(
                                        Map.of(
                                                "time", event.getStartTime().toString(),
                                                "title", "Opening & Check-in",
                                                "speaker", event.getOrganizerDetails(),
                                                "description", "Welcome briefing and event kickoff."
                                        )
                                )
                        )
                ),
                new LandingSection(
                        "sec-venue",
                        "VENUE",
                        event.getMode() == EventMode.ONLINE ? "Online Access Details" : "Venue Details",
                        true,
                        Map.of(
                                "venueName", event.getVenue(),
                                "address", event.getVenue(),
                                "instructions", event.getMode() == EventMode.ONLINE
                                        ? "Join link and access instructions will be emailed upon registration."
                                        : "Arrive 15 minutes early with your registration ID."
                        )
                ),
                new LandingSection(
                        "sec-contact",
                        "CONTACT",
                        "Contact Information",
                        true,
                        Map.of(
                                "organizer", event.getOrganizerDetails(),
                                "contact", event.getContactInfo(),
                                "note", "Reach out for group queries, accessibility support, or schedule updates."
                        )
                )
        );
        return new LandingPageConfig(theme, hero, sections);
    }

    public static List<RegistrationFormField> defaultFormFields(Event event) {
        RegistrationFormField name = new RegistrationFormField();
        name.setEvent(event);
        name.setFieldKey("full_name");
        name.setLabel("Full Name");
        name.setFieldType(FieldType.SHORT_TEXT);
        name.setRequired(true);
        name.setPlaceholder("Enter your full name");
        name.setSortOrder(0);

        RegistrationFormField email = new RegistrationFormField();
        email.setEvent(event);
        email.setFieldKey("email");
        email.setLabel("Email Address");
        email.setFieldType(FieldType.EMAIL);
        email.setRequired(true);
        email.setPlaceholder("you@example.com");
        email.setSortOrder(1);

        RegistrationFormField phone = new RegistrationFormField();
        phone.setEvent(event);
        phone.setFieldKey("phone");
        phone.setLabel("Phone Number");
        phone.setFieldType(FieldType.PHONE);
        phone.setRequired(true);
        phone.setPlaceholder("+91 98765 43210");
        phone.setSortOrder(2);

        return List.of(name, email, phone);
    }

    public static TicketCategory defaultTicketCategory(Event event) {
        TicketCategory general = new TicketCategory();
        general.setEvent(event);
        general.setName("General");
        general.setDescription("Standard free admission pass");
        general.setQuantity(100);
        general.setSortOrder(0);
        return general;
    }
}
