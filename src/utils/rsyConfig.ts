/**
 * Настройки РСЯ для веб-версии игры. Файл без импортов React Native:
 * его читает и `+html.tsx` (на сервере при сборке), и `utils/rsyBanner.ts`.
 * Блок привязан к сайту bukwosha.ru; игра на game.bukwosha.ru показывает его
 * только на своём домене - в Яндекс Играх (iframe) РСЯ не загружается.
 */
export const RSY_HOST = 'game.bukwosha.ru';
export const RSY_BLOCK_ID = 'R-A-20511707-1';
export const RSY_REWARDED_DESKTOP_ID = 'R-A-20511707-3';
export const RSY_REWARDED_TOUCH_ID = 'R-A-20511707-2';
/** Вертикальный блок по бокам контента («Раскраски», тренажёр — снизу слева/справа). */
export const RSY_SIDE_ID = 'R-A-20511707-4';
/** Узкая полоса 320×50 для телефона (меню, экран победы) — R-A-20511707-5. */
export const RSY_PHONE_ID = 'R-A-20511707-5';
