package com.sicheng.baseproj.obj.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "User login request payload")
public class UserLoginDTO {
    @Schema(description = "Unique username used for authentication", example = "jerry")
    private String username;

    @Schema(description = "Plain-text password provided by the user", example = "123456")
    private String password;
}
