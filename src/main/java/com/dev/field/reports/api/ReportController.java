package com.dev.field.reports.api;

import com.dev.field.reports.application.ReportData;
import com.dev.field.reports.application.ReportService;
import com.dev.field.reports.application.ReportService.ReportView;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    @PostMapping
    public ResponseEntity<ReportView> submit(@RequestBody ReportData request, Authentication actor) {
        var result = reports.submit(request, actor);
        URI location = URI.create("/api/reports/" + result.report().id());
        if (result.created()) {
            return ResponseEntity.created(location).body(result.report());
        }
        return ResponseEntity.ok().location(location).body(result.report());
    }

    @GetMapping
    public List<ReportView> list(@RequestParam long missionId, Authentication actor) {
        return reports.list(missionId, actor);
    }

    @GetMapping("/{reportId}")
    public ReportView get(@PathVariable UUID reportId, Authentication actor) {
        return reports.get(reportId, actor);
    }
}
