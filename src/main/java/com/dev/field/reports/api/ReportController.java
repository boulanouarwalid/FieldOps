package com.dev.field.reports.api;

import com.dev.field.reports.application.ReportData;
import com.dev.field.reports.application.ReportService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    @PostMapping
    public ResponseEntity<ReportData> submit(@RequestBody ReportData body) {
        ReportService.Submission result = reports.submit(body);
        HttpStatus status = result.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(result.report());
    }
}
