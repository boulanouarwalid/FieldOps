package com.dev.field.reports.application;

import java.time.Instant;

public record ReportData(String clientRequestId, Long missionId, String description,
                         Double latitude, Double longitude, Instant createdAt) {}
