import { warmVoiceAssets, type WarmAssetSource } from './audioEngine';
import { preloadMenuImages, preloadImageAssets, preloadVideoPosters, preloadVideoAssets } from './imagePrefetch';
import { prewarmFirstTrack } from './musicPlayer';
import { reportError } from './errors';

import {
  ROUTE_VIDEO_WARM,
  defaultStudyImageModules,
  defaultWordSources,
  letterSources,
  routeWarmSets,
  startupActionSources,
  type WarmSet,
} from '../data/mediaWarm';
import { LETTER_VARIANTS } from '../data/alphabet';
import { LETTER_VARIANTS as LETTER_VARIANTS_EN } from '../data/alphabetEn';
import { getLang } from '../i18n/language';

/**
 * Слоистая предзагрузка медиа (слои Tier 0–3) - с БЛОКИРУЮЩИМИ гейтами
 * (волна 2026-11-09, владелец: «при старте не убирать экран загрузки, пока
 * картинки для категорий и игр, а также музыка с озвучкой не будут готовы.
 * При заходе в игру - тоже экран загрузки, пока не загрузятся все медиа»).
 *
 * Наборы «что качать» живут в `data/mediaWarm.ts`; здесь - только исполнение:
 *
 * • **Стартовый минимум (`preloadStartup`) - блокирует splash:** логотипы
 *   меню (14 игр + 4 категории + шапка), 33 mp3 букв, 4 первые фразы-actions,
 *   ПЕРВЫЙ трек музыки. Потолок ожидания - 8 с (boot не блокируется навсегда).
 * • **Tier 1 - фон сразу после Game Ready:** слова ПЕРВОГО варианта каждой
 *   буквы, постеры всех видео, картинки дефолтных вариантов. Буквы уже
 *   в стартовом минимуме - повторный прогрев идемпотентен (no-op).
 * • **Пакет маршрута (`preloadRouteBlocking`) - блокирует GameLoadingOverlay:**
 *   mp3 слов/слогов конкретного экрана (наборы из `data/mediaWarm.ts`).
 * • **Tier 3 - idle:** картинки ВСЕХ вариантов слов (дефолтные уже в Tier 1).
 *
 * Экономия памяти - в самом audioEngine (LRU-бюджет PCM 48 МБ). Стихи/styhi,
 * actions (кроме четырёх стартовых) и музыка (кроме первого трека) не греются:
 * их прогрев выметает всё полезное и потребляет десятки МБ PCM; открываются
 * явным тапом (decode ~20 мс).
 */

/** Итог блокирующей загрузки: сколько файлов обслужено/упало и за сколько мс. */
export type PreloadResult = {
  loaded: number;
  failed: number;
  total: number;
  ms: number;
};

/** (загружено файлов, всего файлов) - для прогресс-бара splash/оверлея. */
export type PreloadProgress = (done: number, total: number) => void;

// ─── Стартовый минимум (блокирует splash) ─────────────────────────────

let startupJob: Promise<PreloadResult> | null = null;

/**
 * Стартовый минимум: логотипы (19) + 33 буквы + 4 actions + первый трек
 * музыки. Все группы параллельно; ошибки не бросаются - файл, который
 * не скачался, попадает в `failed` (logo → плейсхолдер, звук → тишина).
 * Идемпотентно: повторный вызов возвращает тот же промис (прогресс-колбэк
 * первого вызова продолжает работать).
 */
export function preloadStartup(onProgress?: PreloadProgress): Promise<PreloadResult> {
  if (startupJob) return startupJob;

  // Буквы/первые фразы греем ПО ЯЗЫКУ (вызывающий код стартует минимум
  // после loadLang - см. _layout; переключение языка не перегружает
  // минимум: недогретое дообслужится по требованию, ~20 мс на декод).
  const lang = getLang();
  const units = [...letterSources(lang), ...startupActionSources()].length + 19 + 1;
  const started = Date.now();
  let done = 0;
  let loaded = 0;
  let failed = 0;

  const count = (ok: boolean) => {
    if (ok) loaded++;
    else failed++;
  };
  const step = (ok: boolean) => {
    count(ok);
    done++;
    onProgress?.(done, units);
  };

  const jobs = [
    // Логотипы: 19 webp (~0.95 МБ) - картинки меню к первому кадру.
    preloadMenuImages(step)
      .catch(() => {})
      .then(() => {}),
    // Буквы (RU 33 / EN 26 mp3) - тап по букве в /study звучит мгновенно.
    warmVoiceAssets('letter', letterSources(lang), step),
    // Первые фразы-задания/похвалы (~4 файла) - одни на RU и EN
    // (EN-записей фраз не существует, см. mediaWarm.startupActionSources).
    warmVoiceAssets('action', startupActionSources(), step),
    // Первый трек музыки (~0.8 МБ) - музыка с первого тапа без задержки.
    prewarmFirstTrack()
      .then((ok) => step(ok))
      .catch(() => {}),
  ];

  startupJob = Promise.all(jobs).then(() => ({
    loaded,
    failed,
    total: units,
    ms: Date.now() - started,
  }));
  // Прогресс-колбэк мог посчитать не всё (упавшая пачка) - на финише
  // выставляем честный итог.
  void startupJob.then((res) => onProgress?.(res.total, res.total));
  return startupJob;
}

/**
 * Тот же стартовый минимум с ПОТОЛКОМ ожидания: по истечении лимита промис
 * резолвится (догрузка продолжается в фоне - недогруженное дообслужится
 * по требованию). `timedOut: true` - потолок сработал (для отчёта/телеметрии).
 */
export function preloadStartupCapped(
  limitMs: number,
  onProgress?: PreloadProgress,
): Promise<PreloadResult & { timedOut: boolean }> {
  return withCap(preloadStartup(onProgress), limitMs);
}

// ─── Пакет маршрута (блокирует GameLoadingOverlay) ────────────────────

/** Промисы по маршрутам: первый вызов качает, повторные - мгновенный ответ.
 * Кэш переживающих LRU вымещение буферов не критичен: вымещенное вернётся
 * декодом по тапу (~20 мс, файл уже в HTTP-кэше). Ключ включает язык:
 * переключение РУ/EN качает свой пакет, не отвечая чужим промисом. */
const routeJobs = new Map<string, Promise<PreloadResult>>();
/** Маршруты, чей пакет УЖЕ догружен (failed = 0) - оверлей на них не показываем. */
const routeSettled = new Set<string>();

/** Ключ кэша маршрута: сам маршрут + язык наборов (РУ/EN). */
const routeKey = (route: string): string => `${route}|${getLang()}`;

/** Голосовые наборы маршрута + видео-петли (ROUTE_VIDEO_WARM) - одним счётчиком
 * прогресса: mp3 качаются через warmVoiceAssets, mp4 - через preloadVideoAssets
 * (Asset.fromModule + downloadAsync, см. imagePrefetch). */
async function runRouteWarm(
  sets: WarmSet[],
  videoSources: WarmAssetSource[],
  onProgress?: PreloadProgress,
): Promise<PreloadResult> {
  const started = Date.now();
  const total = sets.reduce((n, set) => n + set.sources.length, 0) + videoSources.length;
  let done = 0;
  let loaded = 0;
  let failed = 0;

  const step = (ok: boolean) => {
    if (ok) loaded++;
    else failed++;
    done++;
    onProgress?.(done, total);
  };

  await Promise.all([
    ...sets.map((set) => warmVoiceAssets(set.channel, set.sources, step)),
    preloadVideoAssets(videoSources, step),
  ]);
  return { loaded, failed, total, ms: Date.now() - started };
}

/**
 * Блокирующая загрузка пакета маршрута (карта - ROUTE_WARM_SETS в
 * `data/mediaWarm.ts`). Ошибки не бросаются: упавший файл - в `failed`,
 * запись кэша удаляется, следующий вход перезагрузит.
 */
export function preloadRouteBlocking(route: string, onProgress?: PreloadProgress): Promise<PreloadResult> {
  const key = routeKey(route);
  const cached = routeJobs.get(key);
  if (cached) return cached;

  // Наборы - по языку (карта - data/mediaWarm.ts, routeWarmSets).
  const sets = routeWarmSets(route, getLang());
  const videoSources = ROUTE_VIDEO_WARM[route] ?? [];
  if (sets.length === 0 && videoSources.length === 0) {
    return Promise.resolve({ loaded: 0, failed: 0, total: 0, ms: 0 });
  }

  const job = runRouteWarm(sets, videoSources, onProgress).then((res) => {
    if (res.failed > 0) {
      // Недогружено: кэш промиса сбрасывается, следующий вход перезагрузит
      // (и снова под гейтом, пока не доедет).
      routeJobs.delete(key);
    } else {
      routeSettled.add(key);
    }
    return res;
  });
  routeJobs.set(key, job);
  return job;
}

/** Пакет маршрута с потолком ожидания (страховка от «вечной загрузки»). */
export function preloadRouteCapped(
  route: string,
  limitMs: number,
  onProgress?: PreloadProgress,
): Promise<PreloadResult & { timedOut: boolean }> {
  return withCap(preloadRouteBlocking(route, onProgress), limitMs);
}

/** Пакет маршрута уже догружен (повторный вход - оверлей не показываем вовсе).
 * In-flight прогрев НЕ считается готовым: повторный вход в игру посреди
 * загрузки снова покажет оверлей и догорит вместе с тем же промисом. */
export function isRoutePreloaded(route: string): boolean {
  return routeSettled.has(routeKey(route));
}

/** Есть ли у маршрута пакет прогрева (гейт оверлея только для таких маршрутов). */
export function hasRouteWarmSet(route: string): boolean {
  const sets = routeWarmSets(route, getLang());
  return sets.length > 0;
}

/** Рейс промиса с таймером. При истечении потолка резолвится НЕМЕДЛЕННО
 * (timedOut: true, частичный итог неизвестен) - задача продолжает жить в фоне
 * и обслуживает кэш; гейт загрузки не ждёт её окончания. */
function withCap(job: Promise<PreloadResult>, limitMs: number): Promise<PreloadResult & { timedOut: boolean }> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: PreloadResult & { timedOut: boolean }) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const timer = setTimeout(() => {
      reportError({
        message: 'media preload cap reached - releasing the loading gate',
        code: 'media-preload-timeout',
        severity: 'warning',
        context: { limitMs },
      });
      finish({ loaded: 0, failed: 0, total: 0, ms: limitMs, timedOut: true });
    }, limitMs);
    void job.then(
      (res) => {
        clearTimeout(timer);
        finish({ ...res, timedOut: false });
      },
      () => {
        clearTimeout(timer);
        finish({ loaded: 0, failed: 0, total: 0, ms: 0, timedOut: false });
      },
    );
  });
}

// ─── Tier 0 (совместимость) / Tier 1 / Tier 3 ──────────────────────────

/** Логотипы 14 игр + 4 категории + шапка - теперь внутри preloadStartup.
 * Оставлен для совместимости вызовов вне boot (прогрев без аудио). */
export function preloadTier0(): Promise<void> {
  return preloadMenuImages();
}

/** Логотипы не дольше заданного лимита. */
export async function preloadTier0Capped(limitMs: number): Promise<void> {
  await new Promise<void>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const settle = () => {
      if (settled) return;
      settled = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      resolve();
    };
    timer = setTimeout(settle, limitMs);
    void preloadTier0().then(settle, settle);
  });
}

// ─── Tier 1: первое действие ребёнка всегда уже обслужено ────────────

/**
 * После Game Ready, фон: буквы (уже в стартовом минимуме - no-op), СЛОВА
 * ПЕРВОГО варианта каждой буквы (33 - они же слова пулов большинства игр),
 * постеры видео (38) и картинки дефолтных вариантов (левая карточка
 * «Азбуки»). К моменту, когда ребёнок дойдёт до study, первый тап по любой
 * букве обслужен полностью: буква, слово и видео-кадр - из памяти.
 */
export function preloadTier1Background(): void {
  const lang = getLang();
  void Promise.all([
    warmVoiceAssets('letter', letterSources(lang)),
    warmVoiceAssets('word', defaultWordSources(lang)),
    preloadVideoPosters(),
    preloadImageAssets(defaultStudyImageModules(lang)),
  ]).catch(() => {});
}

// ─── Tier 2: вызывается каждый экран при монтировании ────────────────

/**
 * Прогрев наборов конкретного маршрута. Теперь - тонкий делегат к
 * `preloadRouteBlocking`: тот же кэш промисов, что у блокирующего гейта
 * `_layout`, поэтому экран и оверлей не декодируют один файл дважды.
 * Не бросается, ничего не ждёт/не блокирует, ошибки глотаются. Повторный
 * вход идемпотентен: прогретое - no-op, вымещенное LRU - догревается.
 */
export function preloadForRoute(route: string): void {
  void preloadRouteBlocking(route).catch(() => {});
}

// ─── Tier 3: idle - картинки всех вариантов в HTTP-кэш ────────────────

let idleScheduled = false;

/** Картинки всех 85 вариантов study (~15 МБ jpg - только HTTP-кэш браузера,
 * без декодирования в память) - когда вкладка простаивает. Дефолтные варианты
 * уже прогреты в Tier 1, поэтому первые кадры карточек и так мгновенны. */
export function scheduleIdlePreload(): void {
  if (idleScheduled) return;
  idleScheduled = true;

  const run = () => {
    void (async () => {
      try {
        const modules = [
          ...new Set(
            [...Object.values(LETTER_VARIANTS), ...Object.values(LETTER_VARIANTS_EN)]
              .flatMap((variants) => variants.map((v) => v.emoji))
              // эмодзи - строка-символ; картинка варианта - number/string/object
              .filter((m) => m && typeof m !== 'string'),
          ),
        ];
        if (modules.length === 0) return;
        await preloadImageAssets(modules);
      } catch {
        // Tier 3 - приятный бонус, ошибки не важны
      }
    })();
  };

  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(() => run(), { timeout: 10_000 });
  } else {
    setTimeout(run, 5000);
  }
}
