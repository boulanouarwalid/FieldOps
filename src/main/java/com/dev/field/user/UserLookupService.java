package com.dev.field.user;

import com.dev.field.user.domain.User;
import com.dev.field.user.infra.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserLookupService {

    private final UserRepository userRepository;

    public Optional<UserDto> findAuthInfoByEmail(String email) {
        return userRepository.findByEmail(email)
                .map(user -> new UserDto(
                        user.getEmail(),
                        user.getPassword(),
                        user.getRole().name()
                ));
    }

    public void registerTechnician(String fullName, String email, String passwordHash) {
        userRepository.save(new User(null, fullName, email, passwordHash, User.Role.TECHNICIAN, Instant.now()));
    }

}
