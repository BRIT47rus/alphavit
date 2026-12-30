-- Optional extension to studio.sql. A NULL source_path denotes a new story.
-- Static files stay untouched. Unpublishing only clears the live columns.
CREATE TABLE IF NOT EXISTS bukwosha_studio_tales (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    revision INT UNSIGNED NOT NULL,
    source_path VARCHAR(160) NULL UNIQUE,
    draft_title VARCHAR(110) NOT NULL,
    draft_body MEDIUMTEXT NOT NULL,
    live_title VARCHAR(110) NULL,
    live_body MEDIUMTEXT NULL,
    published_at BIGINT UNSIGNED NULL,
    updated_at BIGINT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
