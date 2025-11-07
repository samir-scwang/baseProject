package com.sicheng.baseproj.obj.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

/**
 * Request payload for updating the current user's password.
 */
@Data
@Schema(description = "Password change request payload")
public class UserPasswordUpdateDTO {

    @Schema(description = "Current password")
    private String oldPassword;

    @Schema(description = "New password to be set")
    private String newPassword;

    @Schema(description = "Verification code sent to the bound phone number")
    private String code;
}
