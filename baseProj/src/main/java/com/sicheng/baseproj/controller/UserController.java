package com.sicheng.baseproj.controller;

import com.sicheng.baseproj.obj.dto.UserLoginDTO;
import com.sicheng.baseproj.obj.dto.UserRegisterDTO;
import com.sicheng.baseproj.obj.dto.UserProfileUpdateDTO;
import com.sicheng.baseproj.obj.dto.UserPasswordUpdateDTO;
import com.sicheng.baseproj.obj.entity.User;
import com.sicheng.baseproj.response.Result;
import com.sicheng.baseproj.service.UserService;
import com.sicheng.baseproj.obj.vo.UserProfileVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import static com.sicheng.baseproj.util.PasswordUtil.encrypt;

@RestController
@RequestMapping("/user")
@Tag(name = "User APIs", description = "User management endpoints")
public class UserController {

    @Autowired
    private UserService userService;

    @Operation(summary = "Get user details", description = "Retrieve a user by its unique identifier")
    @GetMapping("/{id}")
    public User getUserById(@Parameter(description = "Primary key of the user") @PathVariable Long id) {
        return userService.getById(id);
    }

    @Operation(summary = "Send login verification code", description = "Generates a six-digit verification code and stores it in Redis")
    @PostMapping("/code")
    public Result<String> sendCode(@Parameter(description = "Phone number receiving the verification code") @RequestParam String phone) {
        try {
            String code = userService.sendCode(phone);
            return Result.success(code);
        } catch (IllegalArgumentException e) {
            return Result.failure(400, e.getMessage());
        } catch (IllegalStateException e) {
            return Result.failure(429, e.getMessage());
        }
    }

    @Operation(summary = "Create user", description = "Persist a new user after encrypting the raw password")
    @PostMapping
    public boolean addUser(@RequestBody User user) {
        // Encrypt password before persisting new user records
        if (user.getPassword() != null) {
            user.setPassword(encrypt(user.getPassword()));
        }
        return userService.save(user);
    }

    @Operation(summary = "Find user by username", description = "Query a single user using a unique username")
    @GetMapping("/find/{username}")
    public User getByUsername(@Parameter(description = "Unique username") @PathVariable String username) {
        return userService.findByUsername(username);
    }

    @Operation(summary = "User login", description = "Validate credentials and return JWT token upon success")
    @PostMapping("/login")
    public Result login(@RequestBody UserLoginDTO loginDTO) {
//
//        if (user != null) {
//            String token = JwtUtil.generateToken(user.getUsername());
//
//            Map<String, Object> data = new HashMap<>();
//            data.put("token", token);
//            data.put("username", user.getUsername());
//            data.put("phone", user.getPhone());
//            return Result.success(data);
//        }
        return  userService.login(loginDTO);
    }

    @Operation(summary = "User registration", description = "Register new accounts after verifying SMS codes")
    @PostMapping("/register")
    public Result login(@RequestBody UserRegisterDTO userRegisterDTO){
        // Delegate registration workflow to the service layer
        return userService.register(userRegisterDTO);
    }

    @Operation(summary = "Get current user profile", description = "Return profile information for the authenticated user")
    @GetMapping("/profile")
    public Result<UserProfileVO> getProfile(@RequestHeader("Authorization") String authorization) {
        return userService.getProfile(resolveToken(authorization));
    }

    @Operation(summary = "Update current user profile", description = "Modify profile details for the authenticated user")
    @PutMapping("/profile")
    public Result<UserProfileVO> updateProfile(@RequestHeader("Authorization") String authorization,
                                               @RequestBody UserProfileUpdateDTO updateDTO) {
        return userService.updateProfile(resolveToken(authorization), updateDTO);
    }

    @Operation(summary = "Change current user password", description = "Update the account password after validating the old credential")
    @PutMapping("/password")
    public Result<Void> changePassword(@RequestHeader("Authorization") String authorization,
                                       @RequestBody UserPasswordUpdateDTO passwordUpdateDTO) {
        return userService.changePassword(resolveToken(authorization), passwordUpdateDTO);
    }

    private String resolveToken(String authorization) {
        if (!StringUtils.hasText(authorization)) {
            return null;
        }
        String value = authorization.trim();
        if (value.length() <= 7 || !value.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return value;
        }
        String token = value.substring(7).trim();
        return StringUtils.hasText(token) ? token : null;
    }
}
