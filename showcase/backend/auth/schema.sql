-- Import into the existing Bukwosha MySQL database before enabling account sync.
CREATE TABLE IF NOT EXISTS bukwosha_auth_users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    yandex_user_id VARCHAR(64) NOT NULL,
    account_key CHAR(32) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bukwosha_auth_yandex (yandex_user_id),
    UNIQUE KEY uq_bukwosha_auth_account_key (account_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bukwosha_auth_progress (
    user_id BIGINT UNSIGNED NOT NULL,
    snapshot_json MEDIUMTEXT NOT NULL,
    saved_at BIGINT UNSIGNED NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_bukwosha_auth_progress_user
        FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
