/**
 * Настройки РСЯ для веб-версии «Лабиринтов». Файл без импортов React
 * Native: его читает и `+html.tsx` (на сервере при сборке), и
 * `utils/rsyBanner.ts`. Блоки - те же, что у игры Буквоша (кабинет РСЯ,
 * площадка game.bukwosha.ru); в Яндекс Играх (iframe) РСЯ не загружается.
 */

/** Домен, на котором разрешена РСЯ (свой домен игры). */
export const RSY_HOST = 'game.bukwosha.ru';

export function isGameSite() {
  return typeof window !== 'undefined' && window.self === window.top &&
    window.location?.protocol === 'https:' && window.location.hostname === RSY_HOST;
}

/** Баннер «игрушки» - горизонтальный стики (основной, как в Буквоше). */
export const RSY_BLOCK_ID = 'R-A-20511707-1';
/** Rewarded (touch) - видео за награду на сенсорных экранах. */
export const RSY_REWARDED_TOUCH_ID = 'R-A-20511707-2';
/** Rewarded (desktop) - видео за награду на десктопе. */
export const RSY_REWARDED_DESKTOP_ID = 'R-A-20511707-3';
/** Вертикальный блок по бокам контента (баннер 27.11.2026). */
export const RSY_SIDE_ID = 'R-A-20511707-4';
/** Узкая полоса 320×50 для телефона в портрете (баннер 04.12.2026). */
export const RSY_PHONE_ID = 'R-A-20511707-5';
/** Новый баннер (14.12.2026) - заведён в кабинете, в коде Буквоши пока не подключён. */
export const RSY_BANNER_NEW_ID = 'R-A-20511707-6';
