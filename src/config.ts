/**
 * Настройки, которые зависят от развёртывания бэкенда (не секреты).
 *
 * SUBSCRIPTION_CHECK_URL - адрес `check.php` (`POST { code }` или `{ email }`
 * → `{ access, expires_at? }`). Пусто - сети для проверки нет: игра работает
 * только по локальному кэшу подписки (см. utils/subscription.ts).
 */
export const SUBSCRIPTION_CHECK_URL = 'https://bukwosha.ru/payment/check.php';

/** claim.php: после оплаты отдаёт код подписки по ref из адреса возврата. */
export const PAYMENT_CLAIM_URL = 'https://bukwosha.ru/payment/claim.php';

/** Страница оформления подписки «Буквоша+» на сайте (оплата - только там). */
export const SUBSCRIPTION_PAGE_URL = 'https://bukwosha.ru/subscription/';

/**
 * Пробный период за оценку (плашка в Яндекс Браузере, utils/trial.ts).
 * TRIAL_REQUEST_URL - POST { email } → 200 { sent: true } | 409 { used: true }.
 * RATING_URL - куда ведёт клик по плашке (страница с оценкой сайта).
 * Пусто - плашка выключена (бэкенд ещё не развёрнут).
 */
export const TRIAL_REQUEST_URL = '';
export const RATING_URL = '';

/** Соседние проекты для переключателя РУ ↔ EN в шапке (отдельные сборки). */
export const RU_GAME_URL = 'https://game.bukwosha.ru/';
export const EN_GAME_URL = 'https://game.bukwosha.ru/en/';
