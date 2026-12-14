/**
 * Реклама Яндекс РСЯ в «Рисуй-ке» — параметры и хост-гейт.
 *
 * Вынесено из AdBanner.tsx отдельно, чтобы файл компонента экспортировал
 * только компонент (иначе Vite Fast Refresh ругается на смешанный экспорт).
 */

/** Блок РСЯ. Если владелец заведёт отдельный горизонтальный блок для игры —
 *  поменять ID в этом одном месте. */
export const RTB_BLOCK_ID = 'R-A-20510314-1';

/** Домен, на котором разрешена реклама (game.bukwosha.ru и сам bukwosha.ru). */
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
  return ADS_HOST.test(window.location.hostname);
}
