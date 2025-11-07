package com.sicheng.baseproj.service;

import com.sicheng.baseproj.obj.entity.User;
import com.sicheng.baseproj.service.impl.UserServiceImpl;
import com.sicheng.baseproj.util.PasswordUtil;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UserServiceImplTest {

    private final UserServiceImpl userService = new UserServiceImpl();

    @Test
    void validatePassword_shouldReturnTrueWhenHashMatches() {
        User user = new User();
        user.setPassword(PasswordUtil.encrypt("secret123"));

        assertTrue(userService.validatePassword(user, "secret123"));
    }

    @Test
    void validatePassword_shouldReturnFalseWhenHashDifferent() {
        User user = new User();
        user.setPassword(PasswordUtil.encrypt("secret123"));

        assertFalse(userService.validatePassword(user, "anotherPwd"));
    }

    @Test
    void validatePassword_shouldReturnFalseWhenInputBlank() {
        User user = new User();
        user.setPassword(PasswordUtil.encrypt("secret123"));

        assertFalse(userService.validatePassword(user, ""));
        assertFalse(userService.validatePassword(null, "secret123"));
    }
}

