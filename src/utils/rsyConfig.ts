/**
 * Настройки РСЯ для веб-версии игры. Файл без импортов React Native:
 * его читает и `+html.tsx` (на сервере при сборке), и `utils/rsyBanner.ts`.
 * Блок привязан к сайту bukwosha.ru; игра на game.bukwosha.ru показывает его
 * только на своём домене - в Яндекс Играх (iframe) РСЯ не загружается.
 */
export const RSY_HOST = 'game.bukwosha.ru';
export const RSY_BLOCK_ID = 'R-A-20510314-1';
