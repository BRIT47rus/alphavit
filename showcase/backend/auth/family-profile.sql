-- Run once after auth/schema.sql, in the same database.
CREATE TABLE IF NOT EXISTS bukwosha_family_profiles (
    user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    nickname VARCHAR(24) NOT NULL,
    avatar VARCHAR(30) NOT NULL,
    revision INT UNSIGNED NOT NULL,
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bukwosha_family_notices (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    message_json TEXT NOT NULL,
    published_at BIGINT UNSIGNED NOT NULL,
    active_slot TINYINT UNSIGNED NULL UNIQUE,
    active_digest CHAR(64) NULL UNIQUE,
    archived_reads INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bukwosha_family_reads (
    notice_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (notice_id, user_id),
    FOREIGN KEY (notice_id) REFERENCES bukwosha_family_notices(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
