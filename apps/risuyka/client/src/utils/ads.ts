/**
 * Реклама Яндекс РСЯ в «Рисуй-ке» — параметры и хост-гейт.
 *
 * Вынесено из AdBanner.tsx отдельно, чтобы файл компонента экспортировал
 * только компонент (иначе Vite Fast Refresh ругается на смешанный экспорт).
 */

/** Нижний горизонтальный баннер 728×90 (меню, комната, режимы). */
export const RTB_BLOCK_BOTTOM = 'R-A-20511707-6';

/**
 * Вертикальные баннеры по бокам (240×600).
 * Сейчас стоят боковые блоки витрины. Если РСЯ не заполняет их на
 * game.bukwosha.ru — создать в кабинете блоки «вертикальный 240×600»
 * и вписать сюда их ID; пустая строка отключает слот.
 */
export const RTB_BLOCK_LEFT = 'R-A-20510314-5';
export const RTB_BLOCK_RIGHT = 'R-A-20510314-7';

/** Домен, на котором разрешена реклама. Локально тоже — чтобы видеть слоты. */
const ADS_HOST = /(^|\.)bukwosha\.ru$/i;

declare global {
  interface Window {
    yaContextCb?: Array<() => void>;
    Ya?: {
      Context?: {
        AdvManager?: {
          render: (options: { blockId: string; renderTo: string }) => void;
        };
      };
    };
  }
}

/** Разрешена ли реклама на этом хосте. */
export function isAdsHost(): boolean {
  const host = window.location.hostname;
  if (ADS_HOST.test(host)) return true;
  // Локальная разработка: слоты видны, если РСЯ отдаст креатив.
  return host === 'localhost' || host === '127.0.0.1';
}
