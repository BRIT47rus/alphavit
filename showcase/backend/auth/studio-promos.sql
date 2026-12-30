CREATE TABLE IF NOT EXISTS bukwosha_studio_promos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code_hash CHAR(64) NOT NULL UNIQUE,
    label VARCHAR(80) NOT NULL,
    gift_days SMALLINT UNSIGNED NOT NULL,
    use_limit SMALLINT UNSIGNED NOT NULL,
    used_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    target_id BIGINT UNSIGNED NULL,
    admin_id BIGINT UNSIGNED NULL,
    enabled TINYINT UNSIGNED NOT NULL DEFAULT 1,
    created_at BIGINT UNSIGNED NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    FOREIGN KEY (target_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES bukwosha_auth_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bukwosha_studio_redemptions (
    promo_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (promo_id, user_id),
    FOREIGN KEY (promo_id) REFERENCES bukwosha_studio_promos(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bukwosha_studio_promo_attempts (
    user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    attempts TINYINT UNSIGNED NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    INDEX promo_attempts_expiry (expires_at),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
