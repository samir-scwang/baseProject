package com.sicheng.baseproj.obj.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

/**
 * View object exposed to the client for current user profile information.
 */
@Data
@Schema(description = "Current user profile view")
public class UserProfileVO {

    @Schema(description = "Primary key ID", example = "1")
    private Long id;

    @Schema(description = "Display username", example = "alice")
    private String username;

    @Schema(description = "Bound phone number", example = "13900001111")
    private String phone;

    @Schema(description = "Gender", example = "female")
    private String sex;

    @Schema(description = "Citizen ID card number", example = "110101199003071234")
    private String idNumber;

    @Schema(description = "Account status flag", example = "1")
    private Integer status;
}

