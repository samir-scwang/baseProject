package com.sicheng.baseproj.obj.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

/**
 * Request payload for updating the current user's profile.
 */
@Data
@Schema(description = "Current user profile update request")
public class UserProfileUpdateDTO {

    @Schema(description = "Display username", example = "alice")
    private String username;

    @Schema(description = "Bound phone number", example = "13900001111")
    private String phone;

    @Schema(description = "Gender", example = "female")
    private String sex;

    @Schema(description = "Citizen ID card number", example = "110101199003071234")
    private String idNumber;
}

