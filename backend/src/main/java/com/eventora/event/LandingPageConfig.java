package com.eventora.event;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record LandingPageConfig(
        ThemeConfig theme,
        HeroConfig hero,
        List<LandingSection> sections
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ThemeConfig(
            String primaryColor,
            String backgroundColor,
            String textColor,
            String fontFamily,
            String buttonStyle
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record HeroConfig(
            String heading,
            String subheading,
            String bannerUrl,
            String logoUrl,
            String ctaText,
            List<String> highlights
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record LandingSection(
            String id,
            String type,
            String title,
            boolean enabled,
            Map<String, Object> data
    ) {
    }
}
