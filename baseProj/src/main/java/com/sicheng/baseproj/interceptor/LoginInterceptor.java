package com.sicheng.baseproj.interceptor;

import com.sicheng.baseproj.obj.dto.UserDTO;
import com.sicheng.baseproj.util.UserHolder;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.servlet.HandlerInterceptor;


public class LoginInterceptor implements HandlerInterceptor {
    private static final Logger log = LoggerFactory.getLogger(LoginInterceptor.class);


    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        UserDTO user = UserHolder.getUser();
        log.debug("prehandle ---- user:"+user);
        if (user == null) {
            response.setStatus(401);
            return false;
        }
        return true;
    }

}
