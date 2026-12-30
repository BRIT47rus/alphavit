-- Import after auth/schema.sql and auth/family.sql. No edits to payment tables.
-- The latest revision per account is the effective website gift.
CREATE TABLE IF NOT EXISTS bukwosha_studio_passes (
    user_id BIGINT UNSIGNED NOT NULL,
    revision INT UNSIGNED NOT NULL,
    admin_id BIGINT UNSIGNED NULL,
    operation VARCHAR(8) NOT NULL,
    gift_days SMALLINT UNSIGNED NOT NULL,
    starts_at BIGINT UNSIGNED NOT NULL,
    ends_at BIGINT UNSIGNED NOT NULL,
    issued_at BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (user_id, revision),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES bukwosha_auth_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
