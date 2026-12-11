-- Таблица подписок «Буквоша+». Выполнить один раз в phpMyAdmin (ISPmanager → Базы данных).
-- Имя базы — то же, что db_name в config.php.

CREATE TABLE IF NOT EXISTS paid_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    access_code VARCHAR(32) DEFAULT NULL,
    status ENUM('pending', 'paid') NOT NULL DEFAULT 'pending',
    yookassa_payment_id VARCHAR(64) DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at DATETIME DEFAULT NULL,
    expires_at DATETIME DEFAULT NULL,
    UNIQUE KEY unique_email (email),
    UNIQUE KEY unique_payment (yookassa_payment_id),
    UNIQUE KEY unique_code (access_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Связь возврата с платежом: ref (ключ идемпотентности, попадает в return_url) -> payment_id.
-- Нужна, потому что payment_id ЮKassa выдаёт в ответе на создание, уже после формирования return_url.
CREATE TABLE IF NOT EXISTS payment_attempts (
    checkout_ref VARCHAR(64) NOT NULL,
    payment_id VARCHAR(64) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (checkout_ref),
    KEY idx_payment (payment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Привязка подписки к устройствам: один код можно активировать на N устройствах.
-- При активации клиент отправляет device_id; сервер проверяет, что устройство ещё не зарегистрировано
-- и лимит MAX_DEVICES_PER_CODE не исчерпан.device_id — UUID v4 (36 символов) или 32 hex.
CREATE TABLE IF NOT EXISTS device_activations (
    access_code VARCHAR(32) NOT NULL,
    device_id VARCHAR(36) NOT NULL,
    activated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (access_code, device_id),
    KEY idx_code (access_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;