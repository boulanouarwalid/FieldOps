package com.dev.field.mission.domain;

import com.dev.field.mission.infra.MissionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MissionDirectory {

    private final MissionRepository missions;

    public MissionDirectory(MissionRepository missions) {
        this.missions = missions;
    }

    public Mission require(long id) {
        return missions.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Mission introuvable"));
    }
}
