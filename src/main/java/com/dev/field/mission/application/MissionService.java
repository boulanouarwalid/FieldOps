package com.dev.field.mission.application;

import com.dev.field.mission.domain.Mission;
import com.dev.field.mission.domain.MissionDirectory;
import com.dev.field.mission.infra.MissionRepository;
import com.dev.field.user.domain.User;
import com.dev.field.user.domain.UserDirectory;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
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

    public List<MissionData> list() {
        return missions.findAll(Sort.by("id")).stream().map(this::toData).toList();
    }

    public MissionData get(long id) {
        return toData(directory.require(id));
    }

    @Transactional
    public MissionData create(MissionData.Write data) {
        Mission mission = new Mission();
        apply(mission, data);
        return toData(missions.save(mission));
    }

    @Transactional
    public MissionData update(long id, MissionData.Write data) {
        Mission mission = directory.require(id);
        apply(mission, data);
        return toData(mission);
    }

    private void apply(Mission mission, MissionData.Write data) {
        if (data.title() == null || data.title().isBlank()
                || data.title().length() > 255 || data.priority() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Titre ou priorité invalide");
        }
        validateCoordinate(data.latitude(), 90);
        validateCoordinate(data.longitude(), 180);

        User assignedUser = data.assignedUserId() == null ? null : users.require(data.assignedUserId());
        Mission.Status status = data.status();
        if (status == null) {
            status = assignedUser == null ? Mission.Status.CREATED : Mission.Status.ASSIGNED;
        }
        if (status != Mission.Status.CREATED && assignedUser == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce statut exige une affectation");
        }

        mission.setTitle(data.title());
        mission.setDescription(data.description());
        mission.setStatus(status);
        mission.setPriority(data.priority());
        mission.setLatitude(data.latitude());
        mission.setLongitude(data.longitude());
        mission.setAssignedUser(assignedUser);
        mission.setScheduledDate(data.scheduledDate());
    }

    private void validateCoordinate(Double coordinate, int limit) {
        if (coordinate != null && (!Double.isFinite(coordinate) || Math.abs(coordinate) > limit)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coordonnées invalides");
        }
    }

    private MissionData toData(Mission mission) {
        User assignedUser = mission.getAssignedUser();
        return new MissionData(mission.getId(), mission.getTitle(), mission.getDescription(),
                mission.getStatus(), mission.getPriority(), mission.getLatitude(), mission.getLongitude(),
                assignedUser == null ? null : assignedUser.getId(), mission.getScheduledDate());
    }
}
