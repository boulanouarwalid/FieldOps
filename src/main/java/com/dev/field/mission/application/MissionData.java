package com.dev.field.mission.application;

import com.dev.field.mission.domain.Mission;

import java.time.Instant;

public record MissionData(Long id, String title, String description, Mission.Status status,
                          Mission.Priority priority, Double latitude, Double longitude,
                          Long assignedUserId, Instant scheduledDate) {

    public record Write(String title, String description, Mission.Status status,
                        Mission.Priority priority, Double latitude, Double longitude,
                        Long assignedUserId, Instant scheduledDate) {}
}
