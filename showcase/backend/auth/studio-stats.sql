-- Optional, after studio.sql. Only daily totals survive the short deduplication window.
CREATE TABLE IF NOT EXISTS bukwosha_studio_daily (
    counted_on DATE NOT NULL,
    counter VARCHAR(48) NOT NULL,
    total BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (counted_on, counter)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A different opaque hash per counter. No account, visit graph or game identifier.
CREATE TABLE IF NOT EXISTS bukwosha_studio_dedup (
    token CHAR(64) NOT NULL PRIMARY KEY,
    INDEX studio_dedup_clock (expires_at),
    expires_at BIGINT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
