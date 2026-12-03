package com.dev.field.mission.api;

import com.dev.field.mission.application.MissionData;
import com.dev.field.mission.application.MissionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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
    public List<MissionData> list() {
        return missions.list();
    }

    @GetMapping("/{id}")
    public MissionData get(@PathVariable("id") long id) {
        return missions.get(id);
    }

    @PostMapping
    public ResponseEntity<MissionData> create(@RequestBody MissionData.Write body) {
        MissionData created = missions.create(body);
        return ResponseEntity.created(URI.create("/api/missions/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public MissionData update(@PathVariable("id") long id, @RequestBody MissionData.Write body) {
        return missions.update(id, body);
    }
}
