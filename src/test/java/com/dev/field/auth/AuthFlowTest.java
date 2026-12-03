package com.dev.field.auth;

import com.dev.field.auth.api.AuthController.TokenResponse;
import com.dev.field.auth.api.LoginDto;
import com.dev.field.auth.api.SignupDto;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AuthFlowTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Test
    void signupThenLoginGrantsAccessToProtectedEndpoints() throws Exception {
        String signupToken = tokenFrom(mvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(
                                new SignupDto("Ada Lovelace", "ada@fieldops.dev", "s3cret-pass"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty()));

        mvc.perform(get("/api/users/me").header("Authorization", "Bearer " + signupToken))
                .andExpect(status().isOk());

        String loginToken = tokenFrom(mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(
                                new LoginDto("ada@fieldops.dev", "s3cret-pass"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty()));

        mvc.perform(get("/api/users/me").header("Authorization", "Bearer " + loginToken))
                .andExpect(status().isOk());
    }

    @Test
    void rejectsInvalidCredentialsDuplicateSignupsAndMissingTokens() throws Exception {
        String body = json.writeValueAsString(
                new SignupDto("Grace Hopper", "grace@fieldops.dev", "s3cret-pass"));

        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new LoginDto("grace@fieldops.dev", "wrong-pass"))))
                .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new SignupDto("No Mail", "not-an-email", "x"))))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/users")).andExpect(status().isUnauthorized());

        mvc.perform(get("/api/users").header("Authorization", "Bearer not.a.token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void provisionedAdminCanLogInAndListUsers(@Autowired JdbcTemplate database,
                                             @Autowired PasswordEncoder passwords) throws Exception {
        String fixturePassword = "fixture-admin-password";
        database.update("insert into users (full_name, email, password, role) values (?, ?, ?, ?)",
                "Test Administrator", "admin", passwords.encode(fixturePassword), "ADMIN");

        String token = tokenFrom(mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new LoginDto("admin", fixturePassword))))
                .andExpect(status().isOk()));

        mvc.perform(get("/api/users").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.role").value("ADMIN"));

        mvc.perform(get("/api/dashboard").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("ALL_MISSIONS"));
        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new SignupDto("Unprivileged User", "admin", fixturePassword))))
                .andExpect(status().isBadRequest());
    }

    private String tokenFrom(org.springframework.test.web.servlet.ResultActions actions) throws Exception {
        return json.readValue(actions.andReturn().getResponse().getContentAsString(), TokenResponse.class).token();
    }
}
