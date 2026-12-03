package com.dev.field.user.api;

import com.dev.field.user.application.UserService;
import com.dev.field.user.application.UserService.UserData;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService users;

    public UserController(UserService users) {
        this.users = users;
    }

    @GetMapping
    public List<UserData> list() {
        return users.list();
    }

    @GetMapping("/{id}")
    public UserData get(@PathVariable("id") long id) {
        return users.get(id);
    }
}
