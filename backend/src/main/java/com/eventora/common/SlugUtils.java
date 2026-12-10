package com.eventora.common;

import java.text.Normalizer;
import java.util.Locale;
import java.util.function.Predicate;

public final class SlugUtils {

    private SlugUtils() {
    }

    public static String slugify(String input) {
        if (input == null || input.isBlank()) {
            return "event";
        }
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return normalized.isBlank() ? "event" : normalized;
    }

    public static String uniqueSlug(String rawInput, Predicate<String> existsCheck) {
        String base = slugify(rawInput);
        if (base.length() > 180) {
            base = base.substring(0, 180).replaceAll("-+$", "");
        }
        String candidate = base;
        int suffix = 2;
        while (existsCheck.test(candidate)) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }
}
