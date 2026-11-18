-- Миграция для уже созданной таблицы paid_users: срок подписки (30 дней от оплаты).
-- Выполнить один раз в phpMyAdmin. Для новой установки не нужна: поле уже есть в schema.sql.
-- Строки, оплаченные до миграции, получают expires_at = NULL: check.php считает их неактивными.

ALTER TABLE paid_users ADD COLUMN expires_at DATETIME DEFAULT NULL AFTER paid_at;
