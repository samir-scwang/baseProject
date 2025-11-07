package com.sicheng.baseproj.obj.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@TableName("`user`")
@Schema(description = "User table entity")
public class User {
    @TableId(type = IdType.AUTO)
    @Schema(description = "Primary key ID", example = "1")
    private Long id;

    @Schema(description = "Login username", example = "alice")
    private String username;

    @Schema(description = "Encrypted login password", example = "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3")
    private String password;

    @Schema(description = "Bound phone number", example = "13900001111")
    private String phone;

    @Schema(description = "Gender of the user", example = "female")
    private String sex;

    @Schema(description = "Citizen ID card number", example = "110101199003071234")
    private String idNumber;

    @Schema(description = "Account status flag", example = "1")
    private Integer status;

    @Schema(description = "Record creation time")
    private java.time.LocalDateTime createTime;

    @Schema(description = "Record last update time")
    private java.time.LocalDateTime updateTime;

    @Schema(description = "Operator ID creating the record", example = "1001")
    private Long createUser;

    @Schema(description = "Operator ID updating the record", example = "1002")
    private Long updateUser;
}
