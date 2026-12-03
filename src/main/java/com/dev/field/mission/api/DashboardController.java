package com.dev.field.mission.api;

import com.dev.field.mission.application.MissionDashboardService;
import com.dev.field.mission.application.MissionDashboardService.Dashboard;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DashboardController {
    private final MissionDashboardService dashboard;

    public DashboardController(MissionDashboardService dashboard) {
        this.dashboard = dashboard;
    }

    @GetMapping("/api/dashboard")
    public Dashboard overview(Authentication actor) {
        return dashboard.overview(actor);
    }
}
