/**
 * Горизонтальный баннер Яндекс РСЯ — тот же блок, что на сайте bukwosha.ru.
 *
 * Как на сайте (см. showcase/src/partials/ad-slot.html):
 *  - загрузчик context.js ставится один раз в <head> и только на домене
 *    сайта (game.bukwosha.ru) — локальная разработка и офлайн без рекламы;
 *  - здесь только контейнер и Ya.Context.AdvManager.render;
 *  - видимая пометка «Реклама» (38-ФЗ), креатив РСЯ подписан сам;
 *  - слот не fixed/sticky и не анимируется, до тап-зон ≥ 72 px — ребёнок
 *    не попадает по рекламе, целясь в кнопку.
 *
 * Показывается только в меню (HomePage): на игровых экранах баннера нет —
 * правило витрины («/play/ без загрузчика») плюс экономия высоты холста.
 */

import { useEffect } from 'react';

/** Блок РСЯ. Если владелец заведёт отдельный горизонтальный блок для игры —
 *  поменять ID в этом одном месте. */
const RTB_BLOCK_ID = 'R-A-20510314-1';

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

export default function AdBanner() {
  const containerId = `yandex_rtb_${RTB_BLOCK_ID}`;
  const enabled = isAdsHost();

  useEffect(() => {
    if (!enabled) return;

    // context.js из <head> вызовет все колбэки, когда загрузится.
    const render = (): void => {
      window.Ya?.Context?.AdvManager?.render({
        blockId: RTB_BLOCK_ID,
        renderTo: containerId,
      });
    };

    window.yaContextCb = window.yaContextCb || [];
    window.yaContextCb.push(render);

    return () => {
      // StrictMode и уход со страницы: снимаем ещё не исполненный колбэк,
      // чтобы render не вызывался дважды для одного контейнера.
      const queue = window.yaContextCb;
      const index = queue?.indexOf(render) ?? -1;
      if (index !== -1) queue?.splice(index, 1);
    };
  }, [enabled, containerId]);

  if (!enabled) return null;

  return (
    <aside className="risu-ad-slot" aria-label="Реклама">
      <span className="risu-ad-slot__label">Реклама</span>
      <div id={containerId} className="risu-ad-slot__rtb" />
    </aside>
  );
}
