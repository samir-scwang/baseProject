package com.sicheng.baseproj.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.bean.copier.CopyOptions;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.sicheng.baseproj.constant.RedisConstants;
import com.sicheng.baseproj.obj.dto.UserDTO;
import com.sicheng.baseproj.obj.dto.UserLoginDTO;
import com.sicheng.baseproj.obj.dto.UserRegisterDTO;
import com.sicheng.baseproj.obj.dto.UserProfileUpdateDTO;
import com.sicheng.baseproj.obj.dto.UserPasswordUpdateDTO;
import com.sicheng.baseproj.obj.entity.User;
import com.sicheng.baseproj.mapper.UserMapper;
import com.sicheng.baseproj.obj.vo.UserProfileVO;
import com.sicheng.baseproj.response.Result;
import com.sicheng.baseproj.service.UserService;
import com.sicheng.baseproj.util.JwtUtil;
import com.sicheng.baseproj.util.RegexUtils;
import io.jsonwebtoken.Claims;
import jakarta.annotation.Resource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;

import static com.sicheng.baseproj.constant.RedisConstants.LOGIN_USER_KEY;
import static com.sicheng.baseproj.constant.RedisConstants.LOGIN_USER_TTL;
import static com.sicheng.baseproj.util.PasswordUtil.encrypt;

@Service
public class UserServiceImpl extends ServiceImpl<UserMapper, User> implements UserService {

    @Resource
    private StringRedisTemplate stringRedisTemplate;

    @Value("${auth.debug-return-code:true}")
    private boolean debugReturnCode;

    @Value("${auth.code-cooldown-seconds:60}")
    private long codeCooldownSeconds;

    @Override
    public User findByUsername(String username) {
        return this.lambdaQuery()
                .eq(User::getUsername, username)
                .one();
    }

    @Override
    public boolean validatePassword(User user, String rawPassword) {
        if (user == null || !StringUtils.hasText(rawPassword) || !StringUtils.hasText(user.getPassword())) {
            return false;
        }
        return encrypt(rawPassword).equals(user.getPassword());
    }

    @Override
    public Result login(UserLoginDTO loginDTO) {
        String password = loginDTO.getPassword();
        String username = loginDTO.getUsername();

        String encrypted = encrypt(password);

        User user = this.lambdaQuery()
                .eq(User::getUsername, username)
                .eq(User::getPassword, encrypted)
                .one();

        if (user == null) {
            return Result.failure(400, "用户不存在或密码错误");
        }
        String token = JwtUtil.generateToken(user.getUsername());

        String tokenKey = LOGIN_USER_KEY + token;

        UserDTO userDTO = BeanUtil.copyProperties(user, UserDTO.class);
        Map<String, Object> userMap = BeanUtil.beanToMap(
                userDTO,
                new HashMap<>(),
                CopyOptions.create()
                        .setIgnoreNullValue(true)
                        // Hutool 的 editor 需要你自己处理 null
                        .setFieldValueEditor((fieldName, fieldValue) ->
                                fieldValue == null ? null : String.valueOf(fieldValue))
        );
        stringRedisTemplate.opsForHash().putAll(tokenKey,userMap);
        stringRedisTemplate.expire(tokenKey, LOGIN_USER_TTL, TimeUnit.MINUTES);
        Map<String, String> data = new HashMap<>();
        data.put("token", token);
        return Result.success(data);
    }

    @Override
    public String sendCode(String phone) {
        if (RegexUtils.isPhoneInvalid(phone)) {
            throw new IllegalArgumentException("Phone number is invalid");
        }

        long cooldown = Math.max(codeCooldownSeconds, 1);
        String limitKey = RedisConstants.LOGIN_CODE_LIMIT_KEY + phone;
        if (Boolean.TRUE.equals(stringRedisTemplate.hasKey(limitKey))) {
            throw new IllegalStateException("验证码发送频率过高，请稍后再试");
        }
        stringRedisTemplate.opsForValue()
                .set(limitKey, "1", cooldown, TimeUnit.SECONDS);

        String code = String.format("%06d", ThreadLocalRandom.current().nextInt(0, 1_000_000));
        // Cache the verification code with a short TTL in Redis
        stringRedisTemplate.opsForValue()
                .set(RedisConstants.LOGIN_CODE_KEY + phone, code, RedisConstants.LOGIN_CODE_TTL, TimeUnit.MINUTES);

        return debugReturnCode ? code : null;
    }

    @Override
    public Result register(UserRegisterDTO userRegisterDTO) {
        if (userRegisterDTO == null) {
            return Result.failure(400, "Registration payload must not be null");
        }

        String username = userRegisterDTO.getUsername();
        String password = userRegisterDTO.getPassword();
        String phone = userRegisterDTO.getPhone();
        String code = userRegisterDTO.getCode();


        if (StringUtils.hasText(username)) {
            username = username.trim();
        }
        long usernameCount = this.lambdaQuery()
                .eq(User::getUsername, username)
                .count();
        if (usernameCount > 0) {
            return Result.failure(400, "用户名已存在");
        }

        if (StringUtils.hasText(phone)) {
            phone = phone.trim();
        }
        if (RegexUtils.isPhoneInvalid(phone)) {
            return Result.failure(400, "Phone number format is invalid");
        }
        long phoneCount = this.lambdaQuery()
                .eq(User::getPhone, phone)
                .count();
        if (phoneCount > 0) {
            return Result.failure(400, "手机号已存在");
        }


        if (StringUtils.hasText(code)) {
            code = code.trim();
        }

        if (!StringUtils.hasText(username) || !StringUtils.hasText(password) || !StringUtils.hasText(code)) {
            return Result.failure(400, "Username, password, and code must not be blank");
        }

        String redisKey = RedisConstants.LOGIN_CODE_KEY + phone;
        String cachedCode = stringRedisTemplate.opsForValue().get(redisKey);
        if (!StringUtils.hasText(cachedCode) || !cachedCode.equals(code)) {
            return Result.failure(400, "Verification code is incorrect or expired");
        }

        User user = new User();
        user.setUsername(username);
        user.setPassword(encrypt(password));
        user.setPhone(phone);

        if (!this.save(user)) {
            return Result.failure(500, "Registration failed, please try again later");
        }

        stringRedisTemplate.delete(redisKey);
        return Result.success();
    }

    @Override
    public Result<UserProfileVO> getProfile(String token) {
        if (!StringUtils.hasText(token)) {
            return Result.failure(401, "未登录或登录已过期");
        }
        User user = findUserByToken(token);
        if (user == null) {
            return Result.failure(401, "登录已过期，请重新登录");
        }
        return Result.success(toProfileVO(user));
    }

    @Override
    public Result<UserProfileVO> updateProfile(String token, UserProfileUpdateDTO updateDTO) {
        if (!StringUtils.hasText(token)) {
            return Result.failure(401, "未登录或登录已过期");
        }
        if (updateDTO == null) {
            return Result.failure(400, "请求参数不能为空");
        }
        User user = findUserByToken(token);
        if (user == null) {
            return Result.failure(401, "登录已过期，请重新登录");
        }

        boolean dirty = false;

        if (StringUtils.hasText(updateDTO.getUsername())) {
            String newUsername = updateDTO.getUsername().trim();
            if (!newUsername.equals(user.getUsername())) {
                Long existing = this.lambdaQuery()
                        .eq(User::getUsername, newUsername)
                        .ne(User::getId, user.getId())
                        .count();
                if (existing != null && existing > 0) {
                    return Result.failure(400, "用户名已存在");
                }
                user.setUsername(newUsername);
                dirty = true;
            }
        }

        if (StringUtils.hasText(updateDTO.getPhone())) {
            String newPhone = updateDTO.getPhone().trim();
            if (RegexUtils.isPhoneInvalid(newPhone)) {
                return Result.failure(400, "手机号格式不正确");
            }
            if (!newPhone.equals(user.getPhone())) {
                Long existingPhone = this.lambdaQuery()
                        .eq(User::getPhone, newPhone)
                        .ne(User::getId, user.getId())
                        .count();
                if (existingPhone != null && existingPhone > 0) {
                    return Result.failure(400, "手机号已存在");
                }
                user.setPhone(newPhone);
                dirty = true;
            }
        }

        if (updateDTO.getSex() != null) {
            String newSex = updateDTO.getSex().trim();
            if (!newSex.equals(user.getSex())) {
                user.setSex(newSex);
                dirty = true;
            }
        }

        if (updateDTO.getIdNumber() != null) {
            String newIdNumber = updateDTO.getIdNumber().trim();
            if (!newIdNumber.equals(user.getIdNumber())) {
                user.setIdNumber(newIdNumber);
                dirty = true;
            }
        }

        if (!dirty) {
            return Result.success(toProfileVO(user));
        }

        if (!this.updateById(user)) {
            return Result.failure(500, "保存失败，请稍后重试");
        }

        refreshTokenCache(token, user);
        return Result.success(toProfileVO(user));
    }

    private User findUserByToken(String token) {
        String tokenKey = LOGIN_USER_KEY + token;
        Map<Object, Object> cached = stringRedisTemplate.opsForHash().entries(tokenKey);
        Long userId = null;
        String username = null;
        if (!cached.isEmpty()) {
            Object idObj = cached.get("id");
            if (idObj != null) {
                try {
                    userId = Long.valueOf(String.valueOf(idObj));
                } catch (NumberFormatException ignored) {
                }
            }
            Object usernameObj = cached.get("username");
            if (usernameObj != null) {
                username = String.valueOf(usernameObj);
            }
        }
        if (userId != null) {
            return this.getById(userId);
        }
        if (!StringUtils.hasText(username)) {
            try {
                Claims claims = JwtUtil.parseToken(token);
                username = claims.getSubject();
            } catch (Exception ignored) {
            }
        }
        if (!StringUtils.hasText(username)) {
            return null;
        }
        return this.lambdaQuery()
                .eq(User::getUsername, username)
                .one();
    }

    private UserProfileVO toProfileVO(User user) {
        return BeanUtil.copyProperties(user, UserProfileVO.class);
    }

    @Override
    public Result<Void> changePassword(String token, UserPasswordUpdateDTO passwordUpdateDTO) {
        if (!StringUtils.hasText(token)) {
            return Result.failure(401, "Unauthorized");
        }
        if (passwordUpdateDTO == null) {
            return Result.failure(400, "Payload must not be null");
        }
        String oldPassword = passwordUpdateDTO.getOldPassword();
        String newPassword = passwordUpdateDTO.getNewPassword();
        String code = passwordUpdateDTO.getCode();

        if (!StringUtils.hasText(oldPassword) || !StringUtils.hasText(newPassword) || !StringUtils.hasText(code)) {
            return Result.failure(400, "Old password, new password, and verification code are required");
        }
        if (newPassword.length() < 6) {
            return Result.failure(400, "New password must contain at least 6 characters");
        }
        if (oldPassword.equals(newPassword)) {
            return Result.failure(400, "New password must differ from old password");
        }
        User user = findUserByToken(token);
        if (user == null) {
            return Result.failure(401, "Session expired");
        }
        if (!StringUtils.hasText(user.getPhone())) {
            return Result.failure(400, "Phone number not bound; please update profile first");
        }
        if (!validatePassword(user, oldPassword)) {
            return Result.failure(400, "Old password is incorrect");
        }

        String phone = user.getPhone().trim();
        String redisKey = RedisConstants.LOGIN_CODE_KEY + phone;
        String cachedCode = stringRedisTemplate.opsForValue().get(redisKey);
        if (!StringUtils.hasText(cachedCode) || !cachedCode.equals(code.trim())) {
            return Result.failure(400, "Verification code is incorrect or expired");
        }

        user.setPassword(encrypt(newPassword));
        if (!this.updateById(user)) {
            return Result.failure(500, "Failed to update password");
        }
        refreshTokenCache(token, user);
        stringRedisTemplate.delete(redisKey);
        return Result.success();
    }

    private void refreshTokenCache(String token, User user) {
        String tokenKey = LOGIN_USER_KEY + token;
        UserDTO userDTO = BeanUtil.copyProperties(user, UserDTO.class);
        Map<String, Object> userMap = BeanUtil.beanToMap(
                userDTO,
                new HashMap<>(),
                CopyOptions.create()
                        .setIgnoreNullValue(true)
                        .setFieldValueEditor((fieldName, fieldValue) ->
                                fieldValue == null ? null : String.valueOf(fieldValue))
        );
        stringRedisTemplate.opsForHash().putAll(tokenKey, userMap);
        stringRedisTemplate.expire(tokenKey, LOGIN_USER_TTL, TimeUnit.MINUTES);
    }
}
