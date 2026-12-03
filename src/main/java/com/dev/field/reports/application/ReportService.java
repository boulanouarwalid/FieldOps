package com.dev.field.reports.application;

import com.dev.field.mission.domain.MissionDirectory;
import com.dev.field.reports.domain.Report;
import com.dev.field.reports.infra.ReportRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.time.temporal.ChronoUnit;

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

    public Submission submit(ReportData request) {
        ReportData data = validate(request);
        try {
            return transaction.execute(status -> reports.findByClientRequestId(data.clientRequestId())
                    .map(report -> replay(report, data))
                    .orElseGet(() -> insert(data)));
        } catch (DataIntegrityViolationException failure) {
            // Look up the winning insert only after the failed transaction has rolled back.
            return transaction.execute(status -> reports.findByClientRequestId(data.clientRequestId())
                    .map(report -> replay(report, data))
                    .orElseThrow(() -> failure));
        }
    }

    private Submission insert(ReportData data) {
        Report report = new Report();
        report.setClientRequestId(data.clientRequestId());
        report.setMission(missions.require(data.missionId()));
        report.setDescription(data.description());
        report.setLatitude(data.latitude());
        report.setLongitude(data.longitude());
        report.setCreatedAt(data.createdAt());
        return new Submission(toData(reports.saveAndFlush(report)), true);
    }

    private Submission replay(Report report, ReportData request) {
        ReportData existing = toData(report);
        if (!existing.equals(request)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "clientRequestId déjà utilisé");
        }
        return new Submission(existing, false);
    }

    private ReportData validate(ReportData data) {
        if (data.clientRequestId() == null || data.clientRequestId().isBlank()
                || data.clientRequestId().length() > 255 || data.missionId() == null
                || data.missionId() <= 0 || data.description() == null || data.description().isBlank()
                || data.createdAt() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rapport incomplet ou invalide");
        }
        Double latitude = validateCoordinate(data.latitude(), 90);
        Double longitude = validateCoordinate(data.longitude(), 180);
        return new ReportData(data.clientRequestId(), data.missionId(), data.description(), latitude,
                longitude, data.createdAt().truncatedTo(ChronoUnit.MICROS));
    }

    private Double validateCoordinate(Double coordinate, int limit) {
        if (coordinate != null && (!Double.isFinite(coordinate) || Math.abs(coordinate) > limit)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coordonnées invalides");
        }
        if (coordinate != null && coordinate == 0.0) {
            return 0.0;
        }
        return coordinate;
    }

    private ReportData toData(Report report) {
        return new ReportData(report.getClientRequestId(), report.getMission().getId(),
                report.getDescription(), report.getLatitude(), report.getLongitude(), report.getCreatedAt());
    }

    public record Submission(ReportData report, boolean created) {}
}
