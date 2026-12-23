package com.zenone.taskflow.service;

import com.zenone.taskflow.dto.AuthResponse;
import com.zenone.taskflow.dto.LoginRequest;
import com.zenone.taskflow.dto.RegisterRequest;
import com.zenone.taskflow.dto.UserResponse;
import com.zenone.taskflow.entity.Role;
import com.zenone.taskflow.entity.User;
import com.zenone.taskflow.exception.EmailAlreadyExistsException;
import com.zenone.taskflow.repository.UserRepository;
import com.zenone.taskflow.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    private static final String TOKEN_TYPE = "Bearer";
    private static final String EMAIL_EXISTS_MESSAGE = "Email is already registered";
    private static final String INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";
    private static final String AUTH_REQUIRED_MESSAGE = "Authentication required";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final String dummyPasswordHash;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        // Random per-instance hash used to equalize login timing when email is not found.
        this.dummyPasswordHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new EmailAlreadyExistsException(EMAIL_EXISTS_MESSAGE);
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(Role.USER);

        User savedUser = userRepository.save(user);

        return UserResponse.from(savedUser);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());

        User user = userRepository.findByEmail(normalizedEmail).orElse(null);
        if (user == null) {
            passwordEncoder.matches(request.password(), dummyPasswordHash);
            throw new BadCredentialsException(INVALID_CREDENTIALS_MESSAGE);
        }

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new BadCredentialsException(INVALID_CREDENTIALS_MESSAGE);
        }

        return new AuthResponse(
                jwtService.generateToken(user.getEmail()),
                TOKEN_TYPE,
                jwtService.getExpirationMs(),
                UserResponse.from(user)
        );
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        String normalizedEmail = normalizeEmail(email);
        return userRepository.findByEmail(normalizedEmail)
                .map(UserResponse::from)
                .orElseThrow(() -> new UsernameNotFoundException(AUTH_REQUIRED_MESSAGE));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
