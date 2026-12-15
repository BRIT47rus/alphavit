/**
 * Конфиг витрины «Буквоша». Единственный источник правды для сборки
 * (showcase/scripts/build.mjs). Плейсхолдеры помечены TODO.
 */

/** TODO: реальный домен витрины (RFC-2606-плейсхолдер .example). */
export const SITE_URL = 'https://bukwosha.ru';

/**
 * TODO: ссылка на игру «Буквоша» в Яндекс Играх (после публикации,
 * например 'https://yandex.ru/games/app/XXXXX').
 *
 * Пусто → кнопка «Играть» на /bukvosha/ ведёт на внутренний плеер
 * /play/bukvosha/ (noindex-заглушка «Игра скоро появится здесь»),
 * а страница /play/bukvosha/ НЕ делает редирект.
 */
export const GAME_URL = 'https://game.bukwosha.ru/';

export const SITE_NAME = 'Буквоша';
export const SLOGAN = 'От буквы к слову - играя!';

/**
 * Цена подписки «Буквоша+» в рублях: 199 ₽ за 30 дней от оплаты, без автосписания (решение владельца).
 * Синхронизировать с price в backend/payment/config.php.
 * null → на /subscription/ «Цена скоро», форма оплаты скрыта.
 */
export const SUBSCRIPTION_PRICE = 199;

/**
 * Оплата подписки через ЮKassa: PHP-бэкенд в showcase/backend/payment/ (на хостинге - /payment/).
 * Относительные пути: бэкенд на том же домене, CORS не нужен.
 * Форма оплаты выводится, только если заданы SUBSCRIPTION_PRICE и PAYMENT_CREATE_URL;
 * иначе кнопка неактивна, с подписью «Оплата скоро будет доступна».
 */
export const PAYMENT_CREATE_URL = '/payment/create.php';
export const PAYMENT_CHECK_URL = '/payment/check.php';
/** Статус платежа после возврата с ЮKassa (оплата и отмена - один return_url). */
export const PAYMENT_STATUS_URL = '/payment/check_payment.php';
/** Код подписки по ref после возврата с ЮKassa (сайт сам включает рекламу-free). */
export const PAYMENT_CLAIM_URL = '/payment/claim.php';

/**
 * Яндекс Метрика: номер счётчика (восьмизначное число). Пусто (null) → код не
 * вставляется. Вебвизор не включаем: аудитория - дети 2–7 лет и родители.
 */
export const YM_COUNTER_ID = 114364041;

/** TODO: реальные контакты разработчика (появятся - заполнить). */
export const CONTACT_EMAIL = '';
export const CONTACT_TELEGRAM = '';

/** Плейсхолдер хоста в HTML-страницах: build заменяет его на SITE_URL. */
export const URL_PLACEHOLDER = 'https://bukvosha.example';
