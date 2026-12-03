package com.dev.field.reports.api;

import com.dev.field.reports.application.ReportPhotoService;
import com.dev.field.reports.application.ReportPhotoService.PhotoData;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reports/{reportId}/photos")
public class ReportPhotoController {
    private final ReportPhotoService photos;

    public ReportPhotoController(ReportPhotoService photos) {
        this.photos = photos;
    }

    @PutMapping(value = "/{photoId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PhotoData> upload(@PathVariable UUID reportId, @PathVariable UUID photoId,
                                           @RequestParam("file") MultipartFile file, Authentication actor)
            throws IOException {
        var upload = photos.upload(reportId, photoId, file, actor);
        if (upload.created()) {
            return ResponseEntity.created(URI.create("/api/reports/" + reportId + "/photos/" + photoId))
                    .body(upload.photo());
        }
        return ResponseEntity.ok(upload.photo());
    }

    @GetMapping
    public List<PhotoData> list(@PathVariable UUID reportId, Authentication actor) {
        return photos.list(reportId, actor);
    }

    @GetMapping("/{photoId}")
    public ResponseEntity<byte[]> download(@PathVariable UUID reportId, @PathVariable UUID photoId,
                                           Authentication actor) {
        var photo = photos.get(reportId, photoId, actor);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment")
                .header("X-Content-Type-Options", "nosniff")
                .body(photo.getContent());
    }
}
