-- A learner proposing one of their own uploads for the shared music list.
-- An admin listens and approves it (the audio is copied to music/shared/
-- and a shared_tracks row made) or rejects it. The request goes with the
-- learner's track if they delete it.
CREATE TABLE IF NOT EXISTS shared_track_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_track_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'pending',
    created_at DATETIME(3) NOT NULL,
    decided_at DATETIME(3) NULL,
    decided_by BIGINT UNSIGNED NULL,
    PRIMARY KEY (id),
    KEY idx_shared_track_requests_status (status, created_at),
    KEY idx_shared_track_requests_track (user_track_id),
    CONSTRAINT fk_shared_track_requests_track
        FOREIGN KEY (user_track_id) REFERENCES user_tracks(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
