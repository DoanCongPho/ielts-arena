-- The order an admin puts the shared tracks in (drag and drop in the music
-- panel); the playlist follows it, lowest first. Tracks with the same
-- position (all 0 before any reordering) keep their upload order.
-- One column per ALTER: production is TiDB.
ALTER TABLE shared_tracks ADD COLUMN position INT NOT NULL DEFAULT 0;
