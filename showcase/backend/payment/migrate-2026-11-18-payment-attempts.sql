-- Связь возврата с платежом: ref (ключ идемпотентности, попадает в return_url) -> payment_id.
-- Нужна, потому что payment_id ЮKassa выдаёт в ответе на создание, уже после формирования return_url.
CREATE TABLE IF NOT EXISTS payment_attempts (
    checkout_ref VARCHAR(64) NOT NULL,
    payment_id VARCHAR(64) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (checkout_ref),
    KEY idx_payment (payment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;