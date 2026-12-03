package com.dev.field.user.application;

import com.dev.field.user.domain.User;
import com.dev.field.user.infra.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

@Configuration
@Profile("demo")
class DemoAccounts {
    @Bean
    ApplicationRunner seedDemoAccounts(UserRepository users, PasswordEncoder passwords,
                                       @Value("${FIELDOPS_DEMO_PASSWORD:}") String password) {
        return args -> {
            if (password.length() < 12 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new IllegalStateException("Set FIELDOPS_DEMO_PASSWORD to 12 characters or more and at most 72 bytes");
            }
            seed(users, passwords, "Demo Supervisor", "supervisor@fieldops.test", password, User.Role.SUPERVISOR);
            seed(users, passwords, "Demo Technician", "technician@fieldops.test", password, User.Role.TECHNICIAN);
        };
    }

    private void seed(UserRepository users, PasswordEncoder passwords, String name, String email, String password,
                      User.Role role) {
        if (users.findByEmail(email).isEmpty()) {
            users.save(new User(null, name, email, passwords.encode(password), role, Instant.now()));
        }
    }
}
