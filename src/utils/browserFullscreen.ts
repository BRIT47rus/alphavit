// ─── Полноэкранный режим мобильного браузера (2026-11-11) ───────────────
// Просьба владельца: на телефонах в браузере видны адресная строка и панель
// навигации - прятать их, когда игра включается. Что возможно технически:
// • Android Chrome/Samsung - Fullscreen API по жесту пользователя: адресная
//   строка и системные кнопки скрываются (Esc/«Назад» возвращает);
// • iOS Safari: скрыть адресную строку НЕЛЬЗЯ; выход - «На экран “Домой”»
//   (apple-mobile-web-app-capable в +html.tsx + manifest → standalone-окно).
// • Внутри iframe (Яндекс Игры и т.п.) fullscreen запрашивает родительская
//   платформа - свой запрос не отправляем (иначе двойной fullscreen).
//
// Вызов requestFullscreen обязан происходить внутри обработчика жеста,
// поэтому утилита вешает capture-слушатель на первый pointerdown и
// снимает его после успеха. До жеста - ничего не делает (тихий старт).
import { Platform } from 'react-native';

let installed = false;

export function installBrowserFullscreen(): void {
  if (installed || Platform.OS !== 'web' || typeof document === 'undefined') return;
  installed = true;

  const request = () => {
    const doc = document as Document & {
      fullscreenEnabled?: boolean;
      webkitFullscreenEnabled?: boolean;
      fullscreenElement?: Element | null;
      webkitFullscreenElement?: Element | null;
    };
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      // Десктопу полноэкранный режим от кнопки не нужен (и пугает взрослого).
      if (window.innerWidth >= 1024) return;
      const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled;
      if (!enabled) return; // iOS Safari и запрещающие фреймы - тихо выходим
      if (doc.fullscreenElement ?? doc.webkitFullscreenElement) {
        // Уже в fullscreen (повторный жест) - слушатель больше не нужен.
        unbind();
        return;
      }
      // Родительский фрейм: платформа (Яндекс Игры) сама управляет окном -
      // не отбираем у неё fullscreen двойным запросом.
      if (window.parent !== window) {
        unbind();
        return;
      }
      const result = el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.();
      if (result && typeof (result as Promise<void>).then === 'function') {
        (result as Promise<void>).then(unbind).catch(() => {
          /* отказ (без жеста/политики) - попробуем на следующем тапе */
        });
      } else {
        unbind();
      }
    } catch {
      // Любой сбой не должен ломать игру - попробуем на следующем тапе.
    }
  };

  // На игровых полях изменение окна посреди жеста отменяет захват указателя.
  // Дожидаемся обработки хода, сохраняя запрос в пределах жеста пользователя.
  const onGesture = (event: PointerEvent) => {
    const defer = (event.target as Element | null)?.closest?.('[data-fullscreen-on-release]');
    if (defer ? event.type === 'pointerup' : event.type === 'pointerdown') request();
  };

  const unbind = () => {
    document.removeEventListener('pointerdown', onGesture, true);
    document.removeEventListener('pointerup', onGesture);
  };

  document.addEventListener('pointerdown', onGesture, true);
  document.addEventListener('pointerup', onGesture);
}
