package com.dev.field.auth.application;

import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Date;

@Service
public class JwtService {
    private static final Duration TOKEN_LIFETIME = Duration.ofDays(1);

    private final String secret;

    public JwtService(@Value("${fieldops.jwt.secret:}") String secret) {
        this.secret = secret;
    }

    private SecretKey getSigningKey() {
        if (secret.isBlank()) {
            throw new IllegalStateException("Configure fieldops.jwt.secret before using JWTs");
        }
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(String username) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .subject(username)
                .issuedAt(new Date(now))
                .expiration(new Date(now + TOKEN_LIFETIME.toMillis()))
                .signWith(getSigningKey())
                .compact();
    }

    public String ExtractUsername(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }

    public boolean validateToken(String token, String username) {
        if (username == null) {
            return false;
        }
        try {
            return username.equals(ExtractUsername(token));
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }
}
