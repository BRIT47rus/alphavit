/**
 * Загрузка Skia на веб (CanvasKit WASM).
 *
 * canvaskit.wasm кладётся в `public/` скриптом `npx setup-skia-web`
 * (запускать после обновления @shopify/react-native-skia!) и попадает в
 * корень dist при `expo export`. Загружаем по абсолютному пути от корня
 * домена; при неудаче (подпуть/офлайн) - повтор с CDN.
 *
 * На нативе Skia работает без загрузки - хук сразу возвращает true, если
 * нативный модуль есть в сборке; иначе false (старая сборка без Skia).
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
    // Локальный хостинг: canvaskit.wasm лежит в корне сайта (public/ ->
    // dist при export; копирует scripts/copy-canvaskit.mjs). Зарубежные CDN
    // (unpkg/jsdelivr) в РФ и на мобильном интернете дают 2-5 с задержки.
    await LoadSkiaWeb({ locateFile: (file: string) => `/${file}` });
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

/**
 * Нативный модуль Skia есть в сборке? Старая установленная сборка (до
 * добавления Skia) без него: импорт или обращение к Skia падают - поэтому
 * проверяем, а не считаем натив готовым по умолчанию.
 */
function hasNativeSkia(): boolean {
  try {
    const mod = require('@shopify/react-native-skia') as { Skia?: { Path?: unknown } };
    return typeof mod.Skia?.Path === 'function';
  } catch {
    return false;
  }
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

const nativeSkiaReady: boolean = Platform.OS === 'web' ? false : hasNativeSkia();

/** Идемпотентная загрузка; true - Skia готова (или натив с модулем). */
export function loadSkiaWebSafe(): Promise<boolean> {
  if (Platform.OS !== 'web') return Promise.resolve(nativeSkiaReady);
  if (!loadPromise) {
    // Без WebGL Skia падает уже при создании канваса (MakeWebGLCanvasSurface)
    // внутри колбэка, а не в рендере - границы ошибок её не ловят.
    loadPromise = hasWebGL() ? loadSkiaWeb().catch(() => false) : Promise.resolve(false);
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
    Platform.OS === 'web' ? null : nativeSkiaReady,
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

let preloadScheduled = false;

/**
 * Фоновый прогрев wasm после старта главного меню: пока ребёнок и родитель
 * выбирают игру, canvaskit.wasm (~8 МБ) тихо докачивается в HTTP-кеш
 * (.htaccess отдаёт его с cache-control immutable - год). Первый вход в
 * мини-игру со Skia-эффектами получает готовый CanvasKit почти мгновенно.
 *
 * Вызывать один раз после Game Ready (_layout.tsx). Гейты:
 * - saveData («экономия трафика» в ОС) - не качаем: wasm подтянется гейтом
 *   экрана, когда игрок реально войдёт в Skia-игру;
 * - effectiveType 2g - то же (8 МБ на 2g качались бы минуты).
 *
 * Почему не <link rel="preload"> в +html: тот стартует немедленно и
 * соревнуется с JS-бандлом за полосу на медленных каналах - а меню должно
 * открываться мгновенно. idle-прогрев начинается после загрузки бандла.
 * Совпадение с будущим fetch LoadSkiaWeb по credentials (same-origin) -
 * второй сети не будет, ответ придёт из кеша.
 */
export function scheduleSkiaPreload(): void {
  if (Platform.OS !== 'web' || preloadScheduled) return;
  preloadScheduled = true;
  const start = (): void => {
    if (typeof navigator === 'undefined') return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
      .connection;
    if (conn?.saveData) return;
    if (conn?.effectiveType && /^(slow-)?2g$/.test(conn.effectiveType)) return;
    void loadSkiaWebSafe();
  };
  const ric = (
    globalThis as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }
  ).requestIdleCallback;
  if (typeof ric === 'function') ric(start, { timeout: 3000 });
  else setTimeout(start, 1200);
}
