import { IS_VK_BUILD } from './config/platform';

/**
 * Настройки, которые зависят от развёртывания бэкенда (не секреты).
 *
 * SUBSCRIPTION_CHECK_URL - адрес `check.php` (`POST { code }` или `{ email }`
 * → `{ access, expires_at? }`). Пусто - сети для проверки нет: игра работает
 * только по локальному кэшу подписки (см. utils/subscription.ts).
 */
export const SUBSCRIPTION_CHECK_URL = IS_VK_BUILD ? '' : 'https://bukwosha.ru/payment/check.php';

/** claim.php: после оплаты отдаёт код подписки по ref из адреса возврата. */
export const PAYMENT_CLAIM_URL = IS_VK_BUILD ? '' : 'https://bukwosha.ru/payment/claim.php';

/** Страница оформления подписки «Буквоша+» на сайте (оплата - только там). */
export const SUBSCRIPTION_PAGE_URL = IS_VK_BUILD ? '' : 'https://bukwosha.ru/subscription/';

