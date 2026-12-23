package com.zenone.taskflow.security;

import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;

import java.security.SecureRandom;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    @Test
    void generatesAndValidatesTokenForExpectedUser() {
        JwtService jwtService = new JwtService(generateRandomSecret(), 60_000L);
        String token = jwtService.generateToken("user@example.com");

        assertEquals("user@example.com", jwtService.extractUsername(token));
        assertTrue(jwtService.isTokenValid(token, "user@example.com"));
        assertFalse(jwtService.isTokenValid(token, "other@example.com"));
    }

    @Test
    void rejectsExpiredToken() throws InterruptedException {
        JwtService jwtService = new JwtService(generateRandomSecret(), 1L);
        String token = jwtService.generateToken("user@example.com");
        Thread.sleep(15L);

        assertFalse(jwtService.isTokenValid(token, "user@example.com"));
        assertThrows(JwtException.class, () -> jwtService.parseClaims(token));
    }

    @Test
    void rejectsTokenSignedWithDifferentKey() {
        JwtService issuer = new JwtService(generateRandomSecret(), 60_000L);
        JwtService verifier = new JwtService(generateRandomSecret(), 60_000L);
        String token = issuer.generateToken("user@example.com");

        assertFalse(verifier.isTokenValid(token, "user@example.com"));
        assertThrows(JwtException.class, () -> verifier.parseClaims(token));
    }

    @Test
    void rejectsInvalidConstructorConfiguration() {
        String validSecret = generateRandomSecret();
        String shortSecret = Base64.getEncoder().encodeToString("too-short".getBytes());

        assertThrows(IllegalArgumentException.class, () -> new JwtService("", 60_000L));
        assertThrows(IllegalArgumentException.class, () -> new JwtService("!!!not-base64!!!", 60_000L));
        assertThrows(IllegalArgumentException.class, () -> new JwtService(shortSecret, 60_000L));
        assertThrows(IllegalArgumentException.class, () -> new JwtService(validSecret, 0L));
    }

    private String generateRandomSecret() {
        byte[] key = new byte[32];
        SECURE_RANDOM.nextBytes(key);
        return Base64.getEncoder().encodeToString(key);
    }
}
