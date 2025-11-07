package com.sicheng.baseproj.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Date;

@Component
public class JwtUtil {

    private static SecretKey secretKey;
    private static long expirationMillis = Duration.ofHours(2).toMillis();

    @Value("${jwt.secret}")
    public void setSecret(String secret) {
        if (!StringUtils.hasText(secret)) {
            throw new IllegalArgumentException("JWT secret must not be empty");
        }
        secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Value("${jwt.exp-minutes:120}")
    public void setExpirationMinutes(long minutes) {
        expirationMillis = Duration.ofMinutes(minutes > 0 ? minutes : 120).toMillis();
    }

    public static String generateToken(String username) {
        assertSecretInitialized();
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .setSubject(username)
                .setIssuedAt(new Date(now))
                .setExpiration(new Date(now + expirationMillis))
                .signWith(secretKey, SignatureAlgorithm.HS256)
                .compact();
    }

    public static Claims parseToken(String token) {
        assertSecretInitialized();
        return Jwts.parserBuilder()
                .setSigningKey(secretKey)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    private static void assertSecretInitialized() {
        if (secretKey == null) {
            throw new IllegalStateException("JWT secret key has not been initialized");
        }
    }
}

