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

/**
 * Мобильный телефон (веб)? Решение владельца 2026-11-30: на телефонах Skia
 * выключена - CanvasKit на них нестабилен (вылеты тапа по букве, белый холст
 * «Нарисуй букву» на Samsung S22). Определяем по user agent: размер экрана
 * на телефоне в ландшафте неотличим от планшета. Планшеты и ПК - работают.
 */
function isMobilePhoneWeb(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android.+Mobile|iPhone|iPod|Windows Phone/i.test(navigator.userAgent);
}

const nativeSkiaReady: boolean = Platform.OS === 'web' ? false : hasNativeSkia();

/** Идемпотентная загрузка; true - Skia готова (или натив с модулем). */
export function loadSkiaWebSafe(): Promise<boolean> {
  if (Platform.OS !== 'web') return Promise.resolve(nativeSkiaReady);
  if (!loadPromise) {
    // Без WebGL Skia падает уже при создании канваса (MakeWebGLCanvasSurface)
    // внутри колбэка, а не в рендере - границы ошибок её не ловят.
    // На мобильных телефонах (веб) Skia выключена по решению владельца.
    loadPromise =
      isMobilePhoneWeb() || !hasWebGL()
        ? Promise.resolve(false)
        : loadSkiaWeb().catch(() => false);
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

/** Прогрев: запускает загрузку CanvasKit (при старте приложения, _layout). */
export function preloadSkia(): void {
  void loadSkiaWebSafe();
}

/**
 * Ожидание Skia на старте (экран загрузки): true/false - результат загрузки,
 * по истечении лимита - false, чтобы медленная сеть не держала приложение.
 */
export function waitSkiaBoot(limitMs: number): Promise<boolean> {
  return Promise.race([
    loadSkiaWebSafe(),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), limitMs)),
  ]);
}


