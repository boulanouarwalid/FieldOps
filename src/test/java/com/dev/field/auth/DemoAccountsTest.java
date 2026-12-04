package com.dev.field.auth;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:fieldops_demo;MODE=PostgreSQL;DB_CLOSE_DELAY=-1"
})
@AutoConfigureMockMvc
class DemoAccountsTest {
    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper json;

    @Test
    void demoUsersCanSignInWithTheirExpectedRoles() throws Exception {
        for (String role : new String[]{"ADMIN", "SUPERVISOR", "TECHNICIAN"}) {
            String email = role.toLowerCase(java.util.Locale.ROOT) + "@fieldops.test";
            var result = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                    .content(json.writeValueAsBytes(Map.of("email", email, "password", "nimda"))))
                    .andExpect(status().isOk()).andReturn();
            String token = json.readTree(result.getResponse().getContentAsByteArray()).get("token").asText();
            mvc.perform(get("/api/missions").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.length()").value(role.equals("TECHNICIAN") ? 3 : 4))
                    .andExpect(jsonPath("$[*].title").value(org.hamcrest.Matchers.hasItem("Sample: Pump Station Inspection")));
            mvc.perform(get("/api/reports/dc9d00b2-83a5-40e7-9b28-4dc4519d6001")
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.clientRequestId").value("sample-pump-pressure-report-v1"))
                    .andExpect(jsonPath("$.submittedBy").value("technician@fieldops.test"));
            mvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.role").value(role));
        }
    }
}
