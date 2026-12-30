CREATE TABLE IF NOT EXISTS bukwosha_family_letters (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    recipient_id BIGINT UNSIGNED NOT NULL,
    position_no TINYINT UNSIGNED NOT NULL,
    message_json TEXT NOT NULL,
    digest CHAR(64) NOT NULL,
    published_at BIGINT UNSIGNED NOT NULL,
    is_read TINYINT UNSIGNED NOT NULL DEFAULT 0,
    UNIQUE (recipient_id, position_no),
    UNIQUE (recipient_id, digest),
    FOREIGN KEY (recipient_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
