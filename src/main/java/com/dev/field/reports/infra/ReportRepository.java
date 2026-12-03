package com.dev.field.reports.infra;

import com.dev.field.reports.domain.Report;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReportRepository extends JpaRepository<Report, UUID> {
    Optional<Report> findByClientRequestId(String clientRequestId);

    List<Report> findByMissionIdOrderByCreatedAtAscIdAsc(long missionId);
}
