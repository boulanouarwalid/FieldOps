package com.dev.field.reports.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "report_photos")
@Getter
@NoArgsConstructor
public class ReportPhoto {
    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "report_id", nullable = false)
    private Report report;

    @Column(name = "content_type", nullable = false, length = 32)
    private String contentType;

    @Column(nullable = false, columnDefinition = "bytea")
    private byte[] content;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public ReportPhoto(UUID id, Report report, String contentType, byte[] content) {
        this.id = id;
        this.report = report;
        this.contentType = contentType;
        this.content = content;
        this.createdAt = Instant.now();
    }
}
