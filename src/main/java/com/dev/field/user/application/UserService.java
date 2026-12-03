package com.dev.field.user.application;

import com.dev.field.user.domain.User;
import com.dev.field.user.domain.UserDirectory;
import com.dev.field.user.infra.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository users;
    private final UserDirectory directory;

    public UserService(UserRepository users, UserDirectory directory) {
        this.users = users;
        this.directory = directory;
    }

    public List<UserData> list() {
        return users.findAll(Sort.by("id")).stream().map(this::toData).toList();
    }

    public UserData get(long id) {
        return toData(directory.require(id));
    }

    public UserData profile(String email) {
        return users.findByEmail(email).map(this::toData).orElseThrow();
    }

    private UserData toData(User user) {
        return new UserData(user.getId(), user.getFullName(), user.getRole());
    }

    public record UserData(Long id, String fullName, User.Role role) {}
}
