package com.dev.field.mission.api;

import com.dev.field.mission.application.MissionData;
import com.dev.field.mission.application.MissionService;
import com.dev.field.mission.domain.Mission;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/missions")
public class MissionController {
    private final MissionService missions;

    public MissionController(MissionService missions) {
        this.missions = missions;
    }

    @GetMapping
    public List<MissionData> list(Authentication actor) {
        return missions.list(actor);
    }

    @GetMapping("/{id}")
    public MissionData get(@PathVariable long id, Authentication actor) {
        return missions.get(id, actor);
    }

    @PostMapping
    public ResponseEntity<MissionData> create(@RequestBody MissionData.Write request, Authentication actor) {
        MissionData created = missions.create(request, actor);
        return ResponseEntity.created(URI.create("/api/missions/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public MissionData update(@PathVariable long id, @RequestBody MissionData.Write request, Authentication actor) {
        return missions.update(id, request, actor);
    }

    @PutMapping("/{id}/assignment")
    public MissionData assign(@PathVariable long id, @RequestBody Assignment request, Authentication actor) {
        if (request.technicianId() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Technician ID is required");
        }
        return missions.assign(id, request.technicianId(), actor);
    }

    @PostMapping("/{id}/transitions")
    public MissionData transition(@PathVariable long id, @RequestBody Transition request, Authentication actor) {
        if (request.status() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status is required");
        }
        return missions.transition(id, request.status(), actor);
    }

    public record Assignment(long technicianId) {}
    public record Transition(Mission.Status status) {}
}
