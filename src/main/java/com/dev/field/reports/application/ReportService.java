package com.dev.field.reports.application;

import com.dev.field.mission.domain.Mission;
import com.dev.field.mission.domain.MissionDirectory;
import com.dev.field.reports.domain.Report;
import com.dev.field.reports.infra.ReportRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class ReportService {
    private final ReportRepository reports;
    private final MissionDirectory missions;
    private final TransactionTemplate transaction;

    public ReportService(ReportRepository reports, MissionDirectory missions,
                         PlatformTransactionManager transactionManager) {
        this.reports = reports;
        this.missions = missions;
        this.transaction = new TransactionTemplate(transactionManager);
        this.transaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public Submission submit(ReportData request, Authentication actor) {
        ReportData data = validate(request);
        try {
            return transaction.execute(status -> {
                Mission mission = missions.lock(data.missionId());
                missions.requireAssignedTechnician(mission, actor);
                return reports.findByClientRequestId(data.clientRequestId())
                        .map(report -> replay(report, data, actor))
                        .orElseGet(() -> insert(data, mission, actor));
            });
        } catch (DataIntegrityViolationException failure) {
            return transaction.execute(status -> {
                missions.requireAssignedTechnician(missions.lock(data.missionId()), actor);
                return reports.findByClientRequestId(data.clientRequestId())
                        .map(report -> replay(report, data, actor))
                        .orElseThrow(() -> failure);
            });
        }
    }

    @Transactional(readOnly = true)
    public List<ReportView> list(long missionId, Authentication actor) {
        missions.checkAccess(missions.require(missionId), actor);
        return reports.findByMissionIdOrderByCreatedAtAscIdAsc(missionId).stream().map(this::toView).toList();
    }

    @Transactional(readOnly = true)
    public ReportView get(UUID reportId, Authentication actor) {
        return toView(require(reportId, actor));
    }

    public Report require(UUID reportId, Authentication actor) {
        Report report = reports.findById(reportId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
        missions.checkAccess(report.getMission(), actor);
        return report;
    }

    private Submission insert(ReportData data, Mission mission, Authentication actor) {
        if (mission.getStatus() != Mission.Status.IN_PROGRESS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The mission must be in progress");
        }
        Report report = new Report();
        report.setClientRequestId(data.clientRequestId());
        report.setMission(mission);
        report.setDescription(data.description());
        report.setLatitude(data.latitude());
        report.setLongitude(data.longitude());
        report.setCreatedAt(data.createdAt());
        report.setSubmittedBy(actor.getName());
        report.setReceivedAt(Instant.now().truncatedTo(ChronoUnit.MICROS));
        mission.setStatus(Mission.Status.COMPLETED);
        return new Submission(toView(reports.saveAndFlush(report)), true);
    }

    private Submission replay(Report report, ReportData request, Authentication actor) {
        ReportData existing = new ReportData(report.getClientRequestId(), report.getMission().getId(),
                report.getDescription(), report.getLatitude(), report.getLongitude(), report.getCreatedAt());
        if (!existing.equals(request) || report.getSubmittedBy() != null
                && !actor.getName().equals(report.getSubmittedBy())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Client request ID already used");
        }
        return new Submission(toView(report), false);
    }

    private ReportData validate(ReportData data) {
        if (data.clientRequestId() == null || data.clientRequestId().isBlank()
                || data.clientRequestId().length() > 255 || data.missionId() == null
                || data.missionId() <= 0 || data.description() == null || data.description().isBlank()
                || data.createdAt() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid report");
        }
        Double latitude = validateCoordinate(data.latitude(), 90);
        Double longitude = validateCoordinate(data.longitude(), 180);
        return new ReportData(data.clientRequestId(), data.missionId(), data.description(), latitude,
                longitude, data.createdAt().truncatedTo(ChronoUnit.MICROS));
    }

    private Double validateCoordinate(Double coordinate, int limit) {
        if (coordinate != null && (!Double.isFinite(coordinate) || Math.abs(coordinate) > limit)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid coordinates");
        }
        if (coordinate != null && coordinate == 0.0) {
            return 0.0;
        }
        return coordinate;
    }

    private ReportView toView(Report report) {
        return new ReportView(report.getId(), report.getClientRequestId(), report.getMission().getId(),
                report.getDescription(), report.getLatitude(), report.getLongitude(), report.getCreatedAt(),
                report.getSubmittedBy(), report.getReceivedAt());
    }

    public record ReportView(UUID id, String clientRequestId, long missionId, String description, Double latitude,
                             Double longitude, Instant createdAt, String submittedBy, Instant receivedAt) {}
    public record Submission(ReportView report, boolean created) {}
}
