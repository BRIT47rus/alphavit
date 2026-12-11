-- Миграция для добавления таблицы device_activations (привязка подписки к устройствам).
-- Выполнить в phpMyAdmin. Если таблица уже есть — ничего не изменится.
-- Один код можно активировать на MAX_DEVICES_PER_CODE устройствах (см. lib.php).

CREATE TABLE IF NOT EXISTS device_activations (
    access_code VARCHAR(32) NOT NULL,
    device_id VARCHAR(36) NOT NULL,
    activated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (access_code, device_id),
    KEY idx_code (access_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
