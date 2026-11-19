/**
 * Настройки, которые зависят от развёртывания бэкенда (не секреты).
 *
 * SUBSCRIPTION_CHECK_URL — адрес `check.php` (`POST { code }` или `{ email }`
 * → `{ access, expires_at? }`). Пусто — сети для проверки нет: игра работает
 * только по локальному кэшу подписки (см. utils/subscription.ts).
 */
// TODO: домен витрины (завтра) — https://<домен>/payment/check.php. Пусто — сети нет, верим кэшу.
export const SUBSCRIPTION_CHECK_URL = '';
