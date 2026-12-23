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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        when(passwordEncoder.encode(anyString())).thenReturn("dummy-hash");
        authService = new AuthService(userRepository, passwordEncoder, jwtService);
    }

    @Test
    void registerHashesPasswordAndAssignsDefaultUserRole() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("hashed-secret");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = authService.register(
                new RegisterRequest("  Alice  ", "  ALICE@Example.com ", "secret123"));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();

        assertEquals("Alice", saved.getName());
        assertEquals("alice@example.com", saved.getEmail());
        assertEquals("hashed-secret", saved.getPassword());
        assertEquals(Role.USER, saved.getRole());
        assertEquals("alice@example.com", response.email());
        assertEquals("USER", response.role());
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmail("dup@example.com")).thenReturn(true);

        assertThrows(EmailAlreadyExistsException.class, () ->
                authService.register(new RegisterRequest("Dup", "dup@example.com", "secret123")));
    }

    @Test
    void loginReturnsJwtAndMetadataOnValidCredentials() {
        User user = new User();
        user.setName("Alice");
        user.setEmail("alice@example.com");
        user.setPassword("hashed-secret");
        user.setRole(Role.USER);

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "hashed-secret")).thenReturn(true);
        when(jwtService.generateToken("alice@example.com")).thenReturn("jwt-token");
        when(jwtService.getExpirationMs()).thenReturn(86_400_000L);

        AuthResponse response = authService.login(
                new LoginRequest(" ALICE@example.com ", "secret123"));

        assertEquals("jwt-token", response.token());
        assertEquals("Bearer", response.tokenType());
        assertEquals(86_400_000L, response.expiresIn());
        assertEquals("alice@example.com", response.user().email());
    }

    @Test
    void loginRunsDummyPasswordCheckWhenUserDoesNotExist() {
        when(userRepository.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

        assertThrows(BadCredentialsException.class, () ->
                authService.login(new LoginRequest("ghost@example.com", "secret123")));

        verify(passwordEncoder).matches("secret123", "dummy-hash");
    }

    @Test
    void getCurrentUserThrowsWhenMissing() {
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        assertThrows(UsernameNotFoundException.class, () ->
                authService.getCurrentUser("missing@example.com"));
    }
}
