package com.sicheng.baseproj.util;

import org.springframework.util.StringUtils;

import java.util.regex.Pattern;

/**
 * Utility helpers for regular expression validations.
 */
public final class RegexUtils {

    private RegexUtils() {
    }

    private static final Pattern PHONE_PATTERN = Pattern.compile(RegexPatterns.PHONE_REGEX);

    public static boolean isPhoneInvalid(String phone) {
        if (!StringUtils.hasText(phone)) {
            return true;
        }
        return !PHONE_PATTERN.matcher(phone).matches();
    }
}
