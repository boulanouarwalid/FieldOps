package com.dev.field.auth.api;

import com.dev.field.auth.application.JwtService;
import com.dev.field.user.UserLookupService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationProvider authenticator;
    private final PasswordEncoder passwords;
    private final UserLookupService users;
    private final JwtService jwt;

    public AuthController(AuthenticationProvider authenticator, PasswordEncoder passwords,
                          UserLookupService users, JwtService jwt) {
        this.authenticator = authenticator;
        this.passwords = passwords;
        this.users = users;
        this.jwt = jwt;
    }

    @PostMapping("/login")
    public TokenResponse login(@RequestBody LoginDto request) {
        requireCredentials(request.email(), request.password(), true);
        try {
            var authentication = authenticator.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(request.email().strip(), request.password()));
            return new TokenResponse(jwt.generateToken(authentication.getName()));
        } catch (AuthenticationException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid login or password");
        }
    }

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public TokenResponse signup(@RequestBody SignupDto request) {
        requireCredentials(request.email(), request.password(), false);
        if (request.fullName() == null || request.fullName().isBlank() || request.fullName().strip().length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a full name of up to 255 characters");
        }
        String email = request.email().strip();
        String token = jwt.generateToken(email);
        try {
            users.registerTechnician(request.fullName().strip(), email, passwords.encode(request.password()));
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Could not register this account", ex);
        }
        return new TokenResponse(token);
    }

    private void requireCredentials(String email, String password, boolean allowAdminUsername) {
        String identity = email == null ? "" : email.strip();
        boolean validIdentity = identity.matches("[^@\\s]+@[^@\\s]+") || (allowAdminUsername && identity.equals("admin"));
        if (!validIdentity || identity.length() > 255
                || password == null || password.isBlank()
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid email and password");
        }
    }

    public record TokenResponse(String token) {}
}
