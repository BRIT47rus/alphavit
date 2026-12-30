-- Import once after auth/schema.sql in the same MySQL database.
-- question_id points only to an approved root question.
-- editorial_reply = 1 refers to one of the built-in topics, with no synthetic user.
CREATE TABLE IF NOT EXISTS bukwosha_council_posts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    question_id BIGINT UNSIGNED NULL,
    editorial_reply TINYINT UNSIGNED NOT NULL DEFAULT 0,
    topic VARCHAR(12) NOT NULL,
    body VARCHAR(500) NOT NULL,
    status VARCHAR(8) NOT NULL DEFAULT 'pending',
    created_at BIGINT UNSIGNED NOT NULL,
    approved_at BIGINT UNSIGNED NULL,
    read_at BIGINT UNSIGNED NULL,
    INDEX council_by_author (user_id, created_at),
    INDEX council_by_status (status, approved_at, id),
    INDEX council_by_question (question_id, status, read_at),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES bukwosha_council_posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- target is the public content key. post_id enforces automatic cleanup for user content.
CREATE TABLE IF NOT EXISTS bukwosha_council_marks (
    user_id BIGINT UNSIGNED NOT NULL,
    target VARCHAR(24) NOT NULL,
    post_id BIGINT UNSIGNED NULL,
    kind VARCHAR(4) NOT NULL,
    PRIMARY KEY (user_id, target, kind),
    INDEX council_by_mark (kind, target),
    FOREIGN KEY (user_id) REFERENCES bukwosha_auth_users(id) ON DELETE CASCADE,
    FOREIGN KEY (post_id) REFERENCES bukwosha_council_posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
