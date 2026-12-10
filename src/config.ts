import { IS_VK_BUILD, IS_RUSTORE_BUILD } from './config/platform';

/**
 * Настройки, которые зависят от развёртывания бэкенда (не секреты).
 *
 * SUBSCRIPTION_CHECK_URL - адрес `check.php` (`POST { code }` или `{ email }`
 * → `{ access, expires_at? }`). Пусто - сети для проверки нет: игра работает
 * только по локальному кэшу подписки (см. utils/subscription.ts).
 * RuStore-сборка: остаётся рабочим - проверка кода «Буквоша+» в родзоне
 * и есть путь активации подписки (в VK-сборке проверки нет вовсе).
 */
export const SUBSCRIPTION_CHECK_URL = IS_VK_BUILD ? '' : 'https://bukwosha.ru/payment/check.php';

/**
 * claim.php: после оплаты отдаёт код подписки по ref из адреса возврата.
 * RuStore-сборка: пусто - веб-флоу «возврат с оплаты ?ref=…» не существует
 * в нативном приложении.
 */
export const PAYMENT_CLAIM_URL =
  IS_VK_BUILD || IS_RUSTORE_BUILD ? '' : 'https://bukwosha.ru/payment/claim.php';

/**
 * Страница оформления подписки «Буквоша+» на сайте (оплата - только там).
 * RuStore-сборка: пусто - в приложении нет ссылки на оплату (решение
 * владельца 2026-12-10; модалки закрытых игр подписку не предлагают).
 */
export const SUBSCRIPTION_PAGE_URL =
  IS_VK_BUILD || IS_RUSTORE_BUILD ? '' : 'https://bukwosha.ru/subscription/';

