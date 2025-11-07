package com.sicheng.baseproj.obj.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "User registration request payload")
public class UserRegisterDTO {
    @Schema(description = "Unique username for the new account", example = "tom")
    private String username;

    @Schema(description = "Verification code received via SMS", example = "123456")
    private String code;

    @Schema(description = "Phone number bound to the account", example = "13800138000")
    private String phone;

    @Schema(description = "Plain-text password to be encrypted before storage", example = "p@ssw0rd")
    private String password;
}
