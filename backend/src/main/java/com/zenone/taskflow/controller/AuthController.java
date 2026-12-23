package com.zenone.taskflow.controller;

import com.zenone.taskflow.dto.AuthResponse;
import com.zenone.taskflow.dto.LoginRequest;
import com.zenone.taskflow.dto.MessageResponse;
import com.zenone.taskflow.dto.RegisterRequest;
import com.zenone.taskflow.dto.UserResponse;
import com.zenone.taskflow.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(
            @Valid @RequestBody RegisterRequest request) {

        UserResponse response = authService.register(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public UserResponse currentUser(
            @AuthenticationPrincipal UserDetails authenticatedUser) {
        if (authenticatedUser == null) {
            throw new AuthenticationCredentialsNotFoundException("Authentication required");
        }
        return authService.getCurrentUser(authenticatedUser.getUsername());
    }

    /**
     * Stateless JWT logout endpoint.
     *
     * <p>The server does not maintain session state. Clients must discard the
     * stored Bearer token immediately after invoking this endpoint. For strict
     * server-side revocation before expiration, pair short-lived access tokens
     * with a token blocklist (e.g., Redis) or rotating refresh tokens.</p>
     */
    @PostMapping("/logout")
    public MessageResponse logout() {
        SecurityContextHolder.clearContext();
        return new MessageResponse("Logged out successfully");
    }
}
