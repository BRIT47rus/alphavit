/**
 * Загрузка Skia на веб (CanvasKit WASM).
 *
 * canvaskit.wasm кладётся в `public/` скриптом `npx setup-skia-web`
 * (запускать после обновления @shopify/react-native-skia!) и попадает в
 * корень dist при `expo export`. Загружаем по абсолютному пути от корня
 * домена; при неудаче (подпуть/офлайн) - повтор с CDN.
 *
 * На нативе Skia работает без загрузки - хук сразу возвращает true.
 * Ошибки не роняют игру: при false вызывающий компонент показывает
 * fallback без Skia.
 */
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
// Subpath: LoadSkiaWeb живёт в веб-части пакета (main index его не экспортирует).
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

let loadPromise: Promise<boolean> | null = null;

async function loadSkiaWeb(): Promise<boolean> {
  try {
    await LoadSkiaWeb({ locateFile: (file: string) => `/canvaskit.wasm` });
    return true;
  } catch {
    // Запасной путь: CDN с точной версией canvaskit-wasm (рекомендация документации).
    try {
      const { version } = require('canvaskit-wasm/package.json') as { version: string };
      await LoadSkiaWeb({
        locateFile: (file: string) =>
          `https://cdn.jsdelivr.net/npm/canvaskit-wasm@${version}/bin/full/${file}`,
      });
      return true;
    } catch {
      return false;
    }
  }
}

/** Идемпотентная загрузка; true - Skia готова (или натив). */
export function loadSkiaWebSafe(): Promise<boolean> {
  if (Platform.OS !== 'web') return Promise.resolve(true);
  if (!loadPromise) {
    loadPromise = loadSkiaWeb().catch(() => false);
  }
  return loadPromise;
}

/**
 * Готовность Skia: null - грузится, false - не получилось (fallback без Skia),
 * true - рисуем. Пока идёт загрузка, показываем обычную (не-Skia) графику -
 * она бесшовно заменяется, когда CanvasKit догрузится.
 */
export function useSkiaLoaded(): boolean | null {
  const [state, setState] = useState<boolean | null>(
    Platform.OS === 'web' ? null : true,
  );
  useEffect(() => {
    let active = true;
    void loadSkiaWebSafe().then((ok) => {
      if (active) setState(ok);
    });
    return () => {
      active = false;
    };
  }, []);
  return state;
}

/** Прогрев: запустить загрузку заранее (например, при открытии экрана). */
export function preloadSkia(): void {
  void loadSkiaWebSafe();
}
