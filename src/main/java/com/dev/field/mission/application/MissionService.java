package com.dev.field.mission.application;

import com.dev.field.mission.domain.Mission;
import com.dev.field.mission.domain.MissionDirectory;
import com.dev.field.mission.infra.MissionRepository;
import com.dev.field.user.domain.User;
import com.dev.field.user.domain.UserDirectory;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class MissionService {
    private final MissionRepository missions;
    private final UserDirectory users;
    private final MissionDirectory directory;

    public MissionService(MissionRepository missions, UserDirectory users, MissionDirectory directory) {
        this.missions = missions;
        this.users = users;
        this.directory = directory;
    }

    public List<MissionData> list(Authentication actor) {
        List<Mission> visible = directory.isSupervisor(actor) ? missions.findAll(Sort.by("id"))
                : missions.findByAssignedUserEmailOrderById(actor.getName());
        return visible.stream().map(this::toData).toList();
    }

    public MissionData get(long id, Authentication actor) {
        Mission mission = directory.require(id);
        directory.checkAccess(mission, actor);
        return toData(mission);
    }

    @Transactional
    public MissionData create(MissionData.Write data, Authentication actor) {
        directory.requireSupervisor(actor);
        Mission mission = new Mission();
        applyDetails(mission, data);
        return toData(missions.save(mission));
    }

    @Transactional
    public MissionData update(long id, MissionData.Write data, Authentication actor) {
        directory.requireSupervisor(actor);
        Mission mission = directory.lock(id);
        if (mission.getStatus() == Mission.Status.VALIDATED) {
            throw conflict();
        }
        applyDetails(mission, data);
        return toData(mission);
    }

    @Transactional
    public MissionData assign(long id, long technicianId, Authentication actor) {
        directory.requireSupervisor(actor);
        Mission mission = directory.lock(id);
        if (mission.getStatus() != Mission.Status.CREATED && mission.getStatus() != Mission.Status.ASSIGNED) {
            throw conflict();
        }
        User technician = users.require(technicianId);
        if (technician.getRole() != User.Role.TECHNICIAN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assignee must be a technician");
        }
        mission.setAssignedUser(technician);
        mission.setStatus(Mission.Status.ASSIGNED);
        return toData(mission);
    }

    @Transactional
    public MissionData transition(long id, Mission.Status status, Authentication actor) {
        Mission mission = directory.lock(id);
        if (status == Mission.Status.VALIDATED) {
            directory.requireSupervisor(actor);
        } else {
            directory.requireAssignedTechnician(mission, actor);
        }
        Mission.Status previous = switch (status) {
            case ACCEPTED -> Mission.Status.ASSIGNED;
            case IN_PROGRESS -> Mission.Status.ACCEPTED;
            case VALIDATED -> Mission.Status.COMPLETED;
            default -> throw conflict();
        };
        if (mission.getStatus() != previous) {
            throw conflict();
        }
        mission.setStatus(status);
        return toData(mission);
    }

    private void applyDetails(Mission mission, MissionData.Write data) {
        if (data.title() == null || data.title().isBlank()
                || data.title().length() > 255 || data.priority() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid title or priority");
        }
        validateCoordinate(data.latitude(), 90);
        validateCoordinate(data.longitude(), 180);
        if (data.status() != null && data.status() != mission.getStatus()
                || data.assignedUserId() != null && (mission.getAssignedUser() == null
                || !data.assignedUserId().equals(mission.getAssignedUser().getId()))) {
            throw conflict();
        }

        mission.setTitle(data.title());
        mission.setDescription(data.description());
        mission.setPriority(data.priority());
        mission.setLatitude(data.latitude());
        mission.setLongitude(data.longitude());
        mission.setScheduledDate(data.scheduledDate());
    }

    private void validateCoordinate(Double coordinate, int limit) {
        if (coordinate != null && (!Double.isFinite(coordinate) || Math.abs(coordinate) > limit)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid coordinates");
        }
    }

    private ResponseStatusException conflict() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Invalid mission state or operation");
    }

    private MissionData toData(Mission mission) {
        User assignedUser = mission.getAssignedUser();
        return new MissionData(mission.getId(), mission.getTitle(), mission.getDescription(),
                mission.getStatus(), mission.getPriority(), mission.getLatitude(), mission.getLongitude(),
                assignedUser == null ? null : assignedUser.getId(), mission.getScheduledDate());
    }
}
