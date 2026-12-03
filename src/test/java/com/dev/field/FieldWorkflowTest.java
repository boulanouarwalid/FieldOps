package com.dev.field;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class FieldWorkflowTest {

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper json;
    @Autowired private JdbcTemplate database;

    @Test
    void technicianCompletesAssignedWorkAndSupervisorValidatesIt() throws Exception {
        String technician = signup("workflow-technician@fieldops.test");
        String other = signup("workflow-other@fieldops.test");
        signup("workflow-supervisor@fieldops.test");
        database.update("update users set role = 'SUPERVISOR' where email = ?", "workflow-supervisor@fieldops.test");
        String supervisor = read(send(post("/api/auth/login"), null,
                Map.of("email", "workflow-supervisor@fieldops.test", "password", "test-password"))
                .andExpect(status().isOk())).get("token").asText();

        long technicianId = read(auth(get("/api/users/me"), technician).andExpect(status().isOk()))
                .get("id").asLong();
        send(post("/api/missions"), technician, Map.of("title", "Denied", "priority", "LOW"))
                .andExpect(status().isForbidden());
        send(post("/api/missions"), supervisor, Map.of("title", "Skipped", "priority", "LOW", "status", "VALIDATED"))
                .andExpect(status().isConflict());

        long missionId = read(send(post("/api/missions"), supervisor, Map.of("title", "Inspect pump", "priority", "HIGH", "scheduledDate", "2099-01-01T10:00:00Z"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("CREATED"))).get("id").asLong();
        String mission = "/api/missions/" + missionId;
        String transition = mission + "/transitions";

        send(put(mission + "/assignment"), supervisor, Map.of("technicianId", technicianId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ASSIGNED"));
        auth(get("/api/missions"), other).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        auth(get(mission), other).andExpect(status().isNotFound());

        send(post("/api/missions"), supervisor, Map.of("title", "Overdue inspection",
                "priority", "LOW", "scheduledDate", "2000-01-01T10:00:00Z"))
                .andExpect(status().isCreated());
        auth(get("/api/dashboard"), null).andExpect(status().isUnauthorized());
        auth(get("/api/dashboard"), supervisor).andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("ALL_MISSIONS"))
                .andExpect(jsonPath("$.totalMissions").value(2))
                .andExpect(jsonPath("$.overdueMissions").value(1))
                .andExpect(jsonPath("$.missionsByStatus.CREATED").value(1));
        auth(get("/api/dashboard"), technician).andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("ASSIGNED_TO_ME"))
                .andExpect(jsonPath("$.totalMissions").value(1))
                .andExpect(jsonPath("$.overdueMissions").value(0))
                .andExpect(jsonPath("$.missionsByStatus.ASSIGNED").value(1))
                .andExpect(jsonPath("$.upcomingMissions[0].id").value(missionId));
        auth(get("/api/dashboard"), other).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMissions").value(0))
                .andExpect(jsonPath("$.upcomingMissions").isEmpty());

        send(post(transition), technician, Map.of("status", "IN_PROGRESS")).andExpect(status().isConflict());
        send(post(transition), technician, Map.of("status", "ACCEPTED")).andExpect(status().isOk());
        send(post(transition), technician, Map.of("status", "IN_PROGRESS")).andExpect(status().isOk());

        Map<String, Object> body = Map.of("clientRequestId", UUID.randomUUID().toString(), "missionId", missionId,
                "description", "Replaced filter", "createdAt", "2026-01-01T10:00:00Z");
        send(post("/api/reports"), other, body).andExpect(status().isNotFound());
        String reportId = read(send(post("/api/reports"), technician, body)
                .andExpect(status().isCreated()).andExpect(jsonPath("$.submittedBy").value("workflow-technician@fieldops.test")))
                .get("id").asText();
        send(post("/api/reports"), technician, body)
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(reportId));
        send(post("/api/reports"), technician, Map.of("clientRequestId", body.get("clientRequestId"),
                "missionId", missionId, "description", "Different report", "createdAt", body.get("createdAt")))
                .andExpect(status().isConflict());
        auth(get(mission), technician).andExpect(jsonPath("$.status").value("COMPLETED"));
        auth(get("/api/reports").param("missionId", Long.toString(missionId)), supervisor)
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));

        String photos = "/api/reports/" + reportId + "/photos/";
        byte[] png = Base64.getDecoder().decode(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+yVw0AAAAASUVORK5CYII=");
        var photo = new MockMultipartFile("file", "pump.png", "image/png", png);
        String photoPath = photos + UUID.randomUUID();
        auth(multipart(org.springframework.http.HttpMethod.PUT, photoPath).file(photo), technician)
                .andExpect(status().isCreated());
        auth(multipart(org.springframework.http.HttpMethod.PUT, photoPath).file(photo), technician)
                .andExpect(status().isOk());
        auth(get(photoPath), supervisor).andExpect(status().isOk()).andExpect(content().bytes(png));
        auth(get(photoPath), other).andExpect(status().isNotFound());

        send(post(transition), technician, Map.of("status", "VALIDATED")).andExpect(status().isForbidden());
        send(post(transition), supervisor, Map.of("status", "VALIDATED"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("VALIDATED"));

        auth(get("/api/dashboard"), technician).andExpect(status().isOk())
                .andExpect(jsonPath("$.missionsByStatus.VALIDATED").value(1))
                .andExpect(jsonPath("$.upcomingMissions").isEmpty());
        auth(multipart(org.springframework.http.HttpMethod.PUT, photos + UUID.randomUUID()).file(photo), technician)
                .andExpect(status().isConflict());
        auth(multipart(org.springframework.http.HttpMethod.PUT, photoPath).file(photo), technician)
                .andExpect(status().isOk());
    }

    @Test
    void apiDocumentationIsAvailableWithoutAuthentication() throws Exception {
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
        mvc.perform(get("/swagger-ui.html")).andExpect(redirectedUrl("/swagger-ui/index.html"));
        mvc.perform(get("/swagger.html")).andExpect(redirectedUrl("/swagger-ui/index.html"));
        mvc.perform(get("/openapi.yaml")).andExpect(status().isOk());
        mvc.perform(get("/webjars/swagger-ui/5.35.1/swagger-ui-bundle.js")).andExpect(status().isOk());
    }

    private String signup(String email) throws Exception {
        return read(send(post("/api/auth/signup"), null,
                Map.of("fullName", "Workflow Account", "email", email, "password", "test-password"))
                .andExpect(status().isCreated())).get("token").asText();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Map<String, ?> body)
            throws Exception {
        return auth(request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)), token);
    }

    private ResultActions auth(AbstractMockHttpServletRequestBuilder<?> request, String token) throws Exception {
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return mvc.perform(request);
    }

    private JsonNode read(ResultActions actions) throws Exception {
        return json.readTree(actions.andReturn().getResponse().getContentAsByteArray());
    }
}
