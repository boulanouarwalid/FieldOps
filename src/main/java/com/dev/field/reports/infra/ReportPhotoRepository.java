package com.dev.field.reports.infra;

import com.dev.field.reports.domain.ReportPhoto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface ReportPhotoRepository extends JpaRepository<ReportPhoto, UUID> {
    long countByReportId(UUID reportId);

    @Query("select p.id as id, p.contentType as contentType, p.createdAt as createdAt "
            + "from ReportPhoto p where p.report.id = :reportId order by p.createdAt, p.id")
    List<Metadata> findMetadataByReportId(UUID reportId);

    interface Metadata {
        UUID getId();
        String getContentType();
        Instant getCreatedAt();
    }
}
