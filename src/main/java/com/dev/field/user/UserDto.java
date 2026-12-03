package com.dev.field.user;

public record UserDto(
        String email,
        String password,
        String role
) {}
