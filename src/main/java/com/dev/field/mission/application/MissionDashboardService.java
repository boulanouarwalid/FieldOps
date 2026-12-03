package com.dev.field.mission.application;

import com.dev.field.mission.domain.Mission;
import com.dev.field.mission.domain.MissionDirectory;
import com.dev.field.mission.infra.MissionRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class MissionDashboardService {
    private static final List<Mission.Status> ACTIVE_STATUSES = List.of(
            Mission.Status.CREATED, Mission.Status.ASSIGNED,
            Mission.Status.ACCEPTED, Mission.Status.IN_PROGRESS);

    private final MissionDirectory directory;
    private final MissionRepository missions;

    public MissionDashboardService(MissionDirectory directory, MissionRepository missions) {
        this.directory = directory;
        this.missions = missions;
    }

    public Dashboard overview(Authentication actor) {
        boolean allMissions = directory.isSupervisor(actor);
        String assignee = allMissions ? null : actor.getName();
        Instant now = Instant.now();

        Map<Mission.Status, Long> byStatus = new EnumMap<>(Mission.Status.class);
        for (Mission.Status status : Mission.Status.values()) {
            byStatus.put(status, 0L);
        }
        for (MissionRepository.StatusTotal total : missions.summarizeByStatus(assignee)) {
            byStatus.put(total.getStatus(), total.getTotal());
        }

        long total = byStatus.values().stream().mapToLong(Long::longValue).sum();
        long overdue = missions.countOverdue(assignee, ACTIVE_STATUSES, now);
        List<UpcomingMission> upcoming = missions.findUpcoming(assignee, ACTIVE_STATUSES, now, PageRequest.of(0, 5))
                .stream()
                .map(mission -> new UpcomingMission(mission.getId(), mission.getTitle(), mission.getStatus(),
                        mission.getPriority(), mission.getScheduledDate()))
                .toList();

        Scope scope = allMissions ? Scope.ALL_MISSIONS : Scope.ASSIGNED_TO_ME;
        return new Dashboard(scope, total, byStatus, overdue, upcoming);
    }

    public enum Scope { ALL_MISSIONS, ASSIGNED_TO_ME }

    public record Dashboard(Scope scope, long totalMissions, Map<Mission.Status, Long> missionsByStatus,
                            long overdueMissions, List<UpcomingMission> upcomingMissions) {}

    public record UpcomingMission(long id, String title, Mission.Status status,
                                  Mission.Priority priority, Instant scheduledDate) {}
}
