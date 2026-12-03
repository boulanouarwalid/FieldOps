package com.dev.field.mission.domain;

import com.dev.field.mission.infra.MissionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MissionDirectory {
    private final MissionRepository missions;

    public MissionDirectory(MissionRepository missions) {
        this.missions = missions;
    }

    public Mission require(long id) {
        return missions.findById(id).orElseThrow(MissionDirectory::notFound);
    }

    public Mission lock(long id) {
        return missions.findForUpdate(id).orElseThrow(MissionDirectory::notFound);
    }

    public void checkAccess(Mission mission, Authentication actor) {
        if (!isSupervisor(actor) && (mission.getAssignedUser() == null
                || !mission.getAssignedUser().getEmail().equals(actor.getName()))) {
            throw notFound();
        }
    }

    public void requireSupervisor(Authentication actor) {
        if (!isSupervisor(actor)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }

    public void requireAssignedTechnician(Mission mission, Authentication actor) {
        checkAccess(mission, actor);
        if (isSupervisor(actor)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }

    public boolean isSupervisor(Authentication actor) {
        return actor.getAuthorities().stream().anyMatch(authority ->
                authority.getAuthority().equals("ROLE_SUPERVISOR") || authority.getAuthority().equals("ROLE_ADMIN"));
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Mission not found");
    }
}
