CREATE TABLE IF NOT EXISTS bukwosha_theatre_settings (
    id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
    revision INT UNSIGNED NOT NULL,
    config_json TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bukwosha_theatre_albums (
    user_id BIGINT UNSIGNED NOT NULL,
    profile_no TINYINT UNSIGNED NOT NULL,
    revision INT UNSIGNED NOT NULL,
    album_json TEXT NOT NULL,
    PRIMARY KEY (user_id, profile_no),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bukwosha_theatre_daily (
    counted_on DATE NOT NULL,
    counter VARCHAR(12) NOT NULL,
    amount BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (counted_on, counter)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
