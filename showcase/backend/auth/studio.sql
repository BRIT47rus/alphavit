-- Import into the same MySQL database after auth/schema.sql.
-- Each topic override has one reserved record. Publication positions are unique
-- within a section, including when two admins publish at the same time.
CREATE TABLE IF NOT EXISTS bukwosha_studio_content (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    revision INT UNSIGNED NOT NULL,
    draft_json TEXT NOT NULL,
    live_json TEXT NULL,
    fixed_slot VARCHAR(12) NULL UNIQUE,
    live_slot VARCHAR(12) NULL,
    live_position TINYINT UNSIGNED NULL,
    published_at BIGINT UNSIGNED NULL,
    updated_at BIGINT UNSIGNED NOT NULL,
    UNIQUE (live_slot, live_position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A short-lived latest-state cache, not a history of visits.
CREATE TABLE IF NOT EXISTS bukwosha_studio_presence (
    visitor_key CHAR(64) NOT NULL PRIMARY KEY,
    user_id BIGINT UNSIGNED NULL,
    area VARCHAR(12) NOT NULL,
    activity VARCHAR(12) NOT NULL,
    seen_at BIGINT UNSIGNED NOT NULL,
    INDEX studio_presence_clock (seen_at),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
