/**
 * Баннер рекламы Яндекс Игр (веб-версия).
 * Аналог AdBanner из основного проекта AlphabetKids.
 * 
 * На game.bukwosha.ru платформа Яндекс Игр показывает баннер поверх сайта,
 * поэтому компонент только резервирует место, чтобы баннер не перекрывал кнопки.
 */

import { useEffect } from 'react';

interface AdBannerProps {
  height?: number;
}

export default function AdBanner({ height = 56 }: AdBannerProps) {
  useEffect(() => {
    // Сообщаем платформе Яндекс Игр о видимости баннера
    // (если работает в iframe Яндекс Игр)
    if (window.parent !== window) {
      try {
        // Платформа сама управляет показом баннера
        // Мы только резервируем место
      } catch (e) {
        // Игнорируем ошибки
      }
    }
  }, []);

  // Резервируем место под баннер
  return (
    <div
      className="w-full border-t border-border-warm bg-surface"
      style={{ height: `${height}px` }}
    >
      {/* Пустое место для баннера платформы */}
    </div>
  );
}
