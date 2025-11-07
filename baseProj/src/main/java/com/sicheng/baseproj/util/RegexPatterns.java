package com.sicheng.baseproj.util;

/**
 * Collection of reusable regular expression patterns.
 */
public final class RegexPatterns {

    private RegexPatterns() {
    }

    /** Mainland China mobile phone number. */
    public static final String PHONE_REGEX = "^1[3-9]\\d{9}$";
}
