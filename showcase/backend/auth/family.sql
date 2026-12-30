-- Run once after auth/schema.sql, in the same DB as paid_users.
-- No changes to the game snapshot, payment records or activation codes.
CREATE TABLE IF NOT EXISTS bukwosha_site_progress (
    user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    revision INT UNSIGNED NOT NULL,
    data_json MEDIUMTEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bukwosha_account_payments (
    payment_id VARCHAR(64) NOT NULL PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    INDEX (user_id),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
