package com.sicheng.baseproj.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.sicheng.baseproj.obj.dto.UserLoginDTO;
import com.sicheng.baseproj.obj.dto.UserProfileUpdateDTO;
import com.sicheng.baseproj.obj.dto.UserPasswordUpdateDTO;
import com.sicheng.baseproj.obj.dto.UserRegisterDTO;
import com.sicheng.baseproj.obj.entity.User;
import com.sicheng.baseproj.obj.vo.UserProfileVO;
import com.sicheng.baseproj.response.Result;

public interface UserService extends IService<User> {
    User findByUsername(String username);

    boolean validatePassword(User user, String rawPassword);
    Result<Object> login(UserLoginDTO loginDTO);
    String sendCode(String phone);

    Result register(UserRegisterDTO userRegisterDTO);

    Result<UserProfileVO> getProfile(String token);

    Result<UserProfileVO> updateProfile(String token, UserProfileUpdateDTO updateDTO);

    Result<Void> changePassword(String token, UserPasswordUpdateDTO passwordUpdateDTO);
}
