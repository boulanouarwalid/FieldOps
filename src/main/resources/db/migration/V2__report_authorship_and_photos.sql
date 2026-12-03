ALTER TABLE reports ADD COLUMN submitted_by VARCHAR(255);
ALTER TABLE reports ADD COLUMN received_at TIMESTAMP(6) WITH TIME ZONE;

CREATE TABLE report_photos (
    id UUID PRIMARY KEY,
    report_id UUID NOT NULL REFERENCES reports (id),
    content_type VARCHAR(32) NOT NULL,
    content BYTEA NOT NULL,
    created_at TIMESTAMP(6) WITH TIME ZONE NOT NULL
);

CREATE INDEX ix_report_photos_report ON report_photos (report_id);
