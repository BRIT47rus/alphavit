/**
 * Конфиг витрины «Буквоша». Единственный источник правды для сборки
 * (showcase/scripts/build.mjs). Плейсхолдеры помечены TODO.
 */

/** TODO: реальный домен витрины (RFC-2606-плейсхолдер .example). */
export const SITE_URL = 'https://bukvosha.example';

/**
 * TODO: ссылка на игру «Буквоша» в Яндекс Играх (после публикации,
 * например 'https://yandex.ru/games/app/XXXXX').
 *
 * Пусто → кнопка «Играть» на /bukvosha/ ведёт на внутренний плеер
 * /play/bukvosha/ (noindex-заглушка «Игра скоро появится здесь»),
 * а страница /play/bukvosha/ НЕ делает редирект.
 */
export const GAME_URL = '';

export const SITE_NAME = 'Буквоша';
export const SLOGAN = 'От буквы к слову — играя!';

/**
 * TODO(владелец): цена подписки «Буквоша+» в рублях в месяц, например 199.
 * null → на /subscription/ вместо цены написано «Цена скоро», кнопка оплаты неактивна.
 */
export const SUBSCRIPTION_PRICE = null;

/**
 * TODO(владелец): ссылка на оплату ЮKassa (страница платежа/форма).
 * null → кнопка «Оформить подписку» неактивна, с подписью «Оплата скоро будет доступна».
 */
export const YOOKASSA_URL = null;

/** TODO: реальные контакты разработчика (появятся — заполнить). */
export const CONTACT_EMAIL = '';
export const CONTACT_TELEGRAM = '';

/** Плейсхолдер хоста в HTML-страницах: build заменяет его на SITE_URL. */
export const URL_PLACEHOLDER = 'https://bukvosha.example';
