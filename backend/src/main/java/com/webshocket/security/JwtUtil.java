package com.webshocket.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/**
 * ================================================================
 * JWT Utility — Token generation and validation
 * ================================================================
 *
 * JWT Structure:
 * ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
 * │   HEADER    │.│   PAYLOAD   │.│  SIGNATURE  │
 * │ algorithm   │ │  subject    │ │  HMAC-SHA   │
 * │ token type  │ │  issuedAt   │ │  256 hash   │
 * └─────────────┘ │  expiration │ └─────────────┘
 *                 └─────────────┘
 *
 * Usage:
 * - REST: Token sent in Authorization: Bearer <token> header
 * - WebSocket: Token sent in STOMP CONNECT frame header
 * ================================================================
 */
@Component
@Slf4j
public class JwtUtil {

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${jwt.expiration}")
    private long jwtExpiration;

    /**
     * Build the signing key from the configured secret.
     * Uses HMAC-SHA256 (HS256) algorithm.
     */
    private SecretKey getSigningKey() {
        // Ensure the secret is at least 256 bits (32 bytes) for HS256
        byte[] keyBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    /**
     * Generate a JWT token for the given username.
     *
     * @param username the authenticated user's username
     * @return signed JWT string
     */
    public String generateToken(String username) {
        return Jwts.builder()
                .subject(username)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + jwtExpiration))
                .signWith(getSigningKey())
                .compact();
    }

    /**
     * Extract username (subject) from a JWT token.
     *
     * @param token the JWT string
     * @return username
     */
    public String extractUsername(String token) {
        return getClaims(token).getSubject();
    }

    /**
     * Validate that a token is properly signed and not expired.
     *
     * @param token the JWT string
     * @return true if valid
     */
    public boolean isTokenValid(String token) {
        try {
            Claims claims = getClaims(token);
            return !claims.getExpiration().before(new Date());
        } catch (Exception e) {
            log.warn("JWT validation failed: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Parse and return the claims from a JWT token.
     * Throws an exception if the token is invalid or expired.
     */
    private Claims getClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
