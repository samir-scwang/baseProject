package com.sicheng.baseproj.controller;

import com.sicheng.baseproj.util.JwtUtil;
import io.jsonwebtoken.Claims;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/token")
@Tag(name = "Token Test", description = "Endpoints for validating JWT tokens")
public class TokenTestController {

    @Operation(summary = "Validate token", description = "Parses the JWT token provided via Authorization header and returns the claims")
    @GetMapping("/validate")
    public ResponseEntity<?> validateToken(
            @Parameter(description = "Bearer token from client request", required = true)
            @RequestHeader(value = "Authorization") String authorization) {

        if (authorization == null || !authorization.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Authorization header must use Bearer scheme"));
        }

        String token = authorization.substring(7);
        try {
            Claims claims = JwtUtil.parseToken(token);
            return ResponseEntity.ok(Map.of(
                    "subject", claims.getSubject(),
                    "issuedAt", claims.getIssuedAt(),
                    "expiration", claims.getExpiration()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Token invalid or expired", "error", ex.getMessage()));
        }
    }
}
