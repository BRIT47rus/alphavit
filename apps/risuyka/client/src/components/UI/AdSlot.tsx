/**
 * Слот Яндекс РСЯ: горизонтальный или вертикальный.
 *
 * Как на сайте (см. showcase/src/partials/ad-slot.html):
 *  - загрузчик context.js ставится один раз в <head>;
 *  - здесь только контейнер и Ya.Context.AdvManager.render;
 *  - видимая пометка «Реклама» (38-ФЗ);
 *  - слот не fixed/sticky и не анимируется, до тап-зон ≥ 72 px.
 *
 * Слот раскрывается только когда РСЯ реально что-то нарисовал: пока
 * креатива нет, он занимает ноль места (overflow-hidden) и не оставляет
 * дыр в вёрстке. Контейнер при этом не display:none — РСЯ должен видеть
 * элемент, чтобы отрендерить.
 */

import { useEffect, useId, useRef, useState } from 'react';
import { isAdsHost } from '../../utils/ads';

interface AdSlotProps {
  blockId: string;
  variant: 'horizontal' | 'skyscraper';
  className?: string;
}

export default function AdSlot({ blockId, variant, className = '' }: AdSlotProps) {
  const reactId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const [filled, setFilled] = useState(false);
  const [preview, setPreview] = useState(false);
  const enabled = isAdsHost() && blockId.trim() !== '';

  const containerId = `yandex_rtb_${blockId.replace(/[^A-Za-z0-9]/g, '')}_${reactId.replace(
    /[^A-Za-z0-9]/g,
    ''
  )}`;

  useEffect(() => {
    if (!enabled) return;
    const host = hostRef.current;
    if (!host) return;

    window.yaContextCb = window.yaContextCb || [];
    const render = (): void => {
      window.Ya?.Context?.AdvManager?.render({
        blockId,
        renderTo: containerId,
      });
    };
    window.yaContextCb.push(render);

    // РСЯ вставляет креатив внутрь контейнера — тогда и раскрываем слот.
    const observer = new MutationObserver(() => {
      if (host.childElementCount > 0) {
        setFilled(true);
        observer.disconnect();
      }
    });
    observer.observe(host, { childList: true, subtree: true });

    const timeout = window.setTimeout(() => observer.disconnect(), 8000);

    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
      // context.js заменяет yaContextCb своим объектом — массив проверяем.
      const queue = window.yaContextCb;
      if (Array.isArray(queue)) {
        const index = queue.indexOf(render);
        if (index !== -1) queue.splice(index, 1);
      }
    };
  }, [enabled, blockId, containerId]);

  // Локально РСЯ креативы не отдаёт (нет площадки) — рисуем заготовку,
  // чтобы владелец видел, где будут баннеры. В бою пустой слот не виден.
  useEffect(() => {
    if (!enabled || !import.meta.env.DEV) return;
    const timeout = window.setTimeout(() => {
      if (!hostRef.current || hostRef.current.childElementCount === 0) {
        setPreview(true);
      }
    }, 2500);
    return () => window.clearTimeout(timeout);
  }, [enabled]);

  if (!enabled) return null;

  const isSky = variant === 'skyscraper';
  const visible = filled || preview;

  // Пока креатива нет — слот вне потока и прозрачный, но с реальной шириной
  // (РСЯ отказывается рисовать в контейнер нулевого размера).
  const stateClass = visible
    ? isSky
      ? 'relative w-[240px] opacity-100'
      : 'relative w-full opacity-100'
    : isSky
      ? 'pointer-events-none absolute left-0 top-0 w-[240px] opacity-0'
      : 'pointer-events-none absolute inset-x-0 top-0 w-full opacity-0';

  return (
    <aside
      className={`shrink-0 ${stateClass} ${className}`}
      aria-label="Реклама"
      aria-hidden={!visible}
    >
      <span className="risu-ad-slot__label">Реклама</span>
      {preview && !filled && (
        <div className={`risu-ad-slot__preview ${isSky ? 'risu-ad-slot__preview--sky' : ''}`}>
          {isSky ? '240 × 600' : '728 × 90'}
        </div>
      )}
      <div
        ref={hostRef}
        id={containerId}
        className={`${isSky ? 'risu-ad-slot__rtb h-[600px]' : 'risu-ad-slot__rtb'} ${
          preview && !filled ? 'hidden' : ''
        }`}
      />
    </aside>
  );
}
