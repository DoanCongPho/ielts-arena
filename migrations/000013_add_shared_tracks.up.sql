-- Music every learner hears: tracks an admin uploads for the music player,
-- which may be played to the public only because their licence allows it
-- (CC0, CC-BY, royalty-free...). `license` records where each came from and
-- on what terms, and is shown beside the track. The audio lives in the
-- media bucket under music/shared/; this row is what points at it.
-- uploaded_by is kept without a foreign key: the track stays if the
-- admin's account goes.
CREATE TABLE IF NOT EXISTS shared_tracks (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    license VARCHAR(300) NOT NULL,
    object_key VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    size_bytes INT NOT NULL,
    uploaded_by BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_shared_tracks_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
