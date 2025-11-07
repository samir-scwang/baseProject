package com.sicheng.baseproj.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class PasswordUtilTest {

    @Test
    void encrypt_shouldReturnDeterministicSha256Hex() {
        String password = "123456";
        String encrypted = PasswordUtil.encrypt(password);
        assertEquals(64, encrypted.length());
        assertEquals("8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92", encrypted);

        String different = PasswordUtil.encrypt("1234567");
        assertFalse(encrypted.equalsIgnoreCase(different));
    }
}
