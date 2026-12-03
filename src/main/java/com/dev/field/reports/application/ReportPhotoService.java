package com.dev.field.reports.application;

import com.dev.field.mission.domain.Mission;
import com.dev.field.mission.domain.MissionDirectory;
import com.dev.field.reports.domain.Report;
import com.dev.field.reports.domain.ReportPhoto;
import com.dev.field.reports.infra.ReportPhotoRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class ReportPhotoService {
    private static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final int MAX_PHOTOS = 5;
    private static final byte[] PNG_HEADER = {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a};
    private static final byte[] JPEG_HEADER = {(byte) 0xff, (byte) 0xd8, (byte) 0xff};

    private final ReportService reports;
    private final MissionDirectory missions;
    private final ReportPhotoRepository photos;
    private final EntityManager entities;

    public ReportPhotoService(ReportService reports, MissionDirectory missions, ReportPhotoRepository photos, EntityManager entities) {
        this.reports = reports;
        this.missions = missions;
        this.photos = photos;
        this.entities = entities;
    }

    @Transactional
    public Upload upload(UUID reportId, UUID photoId, MultipartFile file, Authentication actor) throws IOException {
        Report report = reports.require(reportId, actor);
        Mission mission = missions.lock(report.getMission().getId());
        missions.requireAssignedTechnician(mission, actor);
        if (file.isEmpty() || file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Photo must be between 1 byte and 5 MiB");
        }
        byte[] bytes = file.getBytes();
        String type = contentType(bytes);
        var existing = photos.findById(photoId);
        if (existing.isPresent()) {
            ReportPhoto photo = existing.get();
            if (photo.getReport().getId().equals(reportId) && Arrays.equals(photo.getContent(), bytes)) {
                return new Upload(toData(photo), false);
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Photo ID already used");
        }
        if (mission.getStatus() != Mission.Status.COMPLETED || photos.countByReportId(reportId) >= MAX_PHOTOS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Report cannot accept more photos");
        }
        ReportPhoto photo = new ReportPhoto(photoId, report, type, bytes);
        try {
            entities.persist(photo);
            entities.flush();
        } catch (org.hibernate.exception.ConstraintViolationException ex) {
            if ("23505".equals(ex.getSQLState())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Photo ID already used", ex);
            }
            throw ex;
        }
        return new Upload(toData(photo), true);
    }

    public List<PhotoData> list(UUID reportId, Authentication actor) {
        reports.require(reportId, actor);
        return photos.findMetadataByReportId(reportId).stream()
                .map(p -> new PhotoData(p.getId(), p.getContentType(), p.getCreatedAt()))
                .toList();
    }

    public ReportPhoto get(UUID reportId, UUID photoId, Authentication actor) {
        reports.require(reportId, actor);
        return photos.findById(photoId).filter(photo -> photo.getReport().getId().equals(reportId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found"));
    }

    private String contentType(byte[] bytes) {
        if (startsWith(bytes, PNG_HEADER)) {
            return "image/png";
        }
        if (startsWith(bytes, JPEG_HEADER)) {
            return "image/jpeg";
        }
        throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Use a JPEG or PNG image");
    }

    private boolean startsWith(byte[] bytes, byte[] header) {
        return bytes.length > header.length
                && Arrays.equals(bytes, 0, header.length, header, 0, header.length);
    }

    private PhotoData toData(ReportPhoto photo) {
        return new PhotoData(photo.getId(), photo.getContentType(), photo.getCreatedAt());
    }

    public record PhotoData(UUID id, String contentType, Instant createdAt) {}
    public record Upload(PhotoData photo, boolean created) {}
}
