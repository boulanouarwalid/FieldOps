package com.dev.field.reports.domain;

import com.dev.field.mission.domain.Mission;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reports", uniqueConstraints = @UniqueConstraint(
        name = "uk_reports_client_request_id", columnNames = "client_request_id"))
@Getter
@Setter
public class Report {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "client_request_id", nullable = false, updatable = false)
    private String clientRequestId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mission_id", nullable = false)
    private Mission mission;

    @Column(name = "description", nullable = false, columnDefinition = "text")
    private String description;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "submitted_by", length = 255)
    private String submittedBy;

    @Column(name = "received_at")
    private Instant receivedAt;
}
