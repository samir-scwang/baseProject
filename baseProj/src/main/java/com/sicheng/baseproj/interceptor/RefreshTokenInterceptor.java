package com.sicheng.baseproj.interceptor;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.StrUtil;
import com.sicheng.baseproj.obj.dto.UserDTO;
import com.sicheng.baseproj.util.UserHolder;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.web.servlet.HandlerInterceptor;
import com.sicheng.baseproj.constant.RedisConstants;
import java.util.Map;
import java.util.concurrent.TimeUnit;


public class RefreshTokenInterceptor implements HandlerInterceptor {
    private static final Logger log = LoggerFactory.getLogger(RefreshTokenInterceptor.class);
    private StringRedisTemplate stringRedisTemplate;

    public RefreshTokenInterceptor(StringRedisTemplate stringRedisTemplate) {
        this.stringRedisTemplate = stringRedisTemplate;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        //1.获取session
//        HttpSession session = request.getSession();
        String authorization = request.getHeader("Authorization");
        if (StrUtil.isBlank(authorization) || !StrUtil.startWithIgnoreCase(authorization, "Bearer ")) {
            return true;
        }
        String token = StrUtil.trim(authorization.substring(7));
        if (StrUtil.isBlank(token)) {
            return true;
        }

        //获取这个token的信息
        String key = RedisConstants.LOGIN_USER_KEY + token;
        Map<Object, Object> entries = stringRedisTemplate.opsForHash().entries(key);
        if (entries.isEmpty()) {
            return true;
        }
        //2.获取session中的用户
        UserDTO user = BeanUtil.fillBeanWithMap(entries, new UserDTO(), false);
//        //3.判断是否存在
//        if (user == null) {
//            response.setStatus(401);
//            return false;
//        }
        UserHolder.saveUser(user);
        stringRedisTemplate.expire(key, RedisConstants.LOGIN_USER_TTL, TimeUnit.MINUTES);
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) throws Exception {
        UserHolder.removeUser();
    }
}
