import { warmVoiceAssets } from './audioEngine';
import { preloadMenuImages, preloadImageAssets, preloadVideoPosters } from './imagePrefetch';

import {
  ROUTE_WARM_SETS,
  defaultStudyImageModules,
  defaultWordSources,
  letterSources,
  type WarmSet,
} from '../data/mediaWarm';
import { LETTER_VARIANTS } from '../data/alphabet';

/**
 * Слоистая предзагрузка медиа (слои Tier 0–3; механика).
 *
 * Наборы «что качать» живут в `data/mediaWarm.ts`; здесь — только исполнение:
 *
 * • **Tier 0 — блокирующий (≤ ~1 МБ):** логотипы 12 игр + 4 категории + шапка.
 *   boot их ЖДЁТ с потолком (см. _layout) — splash не снимается раньше картинок.
 * • **Tier 1 — фон сразу после Game Ready:** 33 mp3 букв + mp3 слов ПЕРВОГО
 *   варианта каждой буквы (то, что звучит на первом тапе) + постеры всех видео
 *   + картинки дефолтных вариантов (левая карточка «Азбуки»).
 * • **Tier 2 — при входе на экран (`preloadForRoute`):** mp3 слов/слогов
 *   конкретного экрана (наборы из `data/mediaWarm.ts`), не блокируя рендер.
 * • **Tier 3 — idle:** картинки ВСЕХ вариантов слов (дефолтные уже в Tier 1).
 *
 * Экономия памяти — в самом audioEngine (LRU-бюджет PCM 48 МБ). Стихи/styhi,
 * actions и музыка не греются: их прогрев выметает всё полезное и потребляет
 * десятки МБ PCM; открываются явным тапом (decode ~20 мс).
 */

// ─── Tier 0 ───────────────────────────────────────────────────────────

/** Логотипы 12 игр + 4 категории + шапка (≤ ~1 МБ webp) — их ждёт Game Ready и splash. */
export function preloadTier0(): Promise<void> {
  return preloadMenuImages();
}

/** Логотипы не дольше заданного лимита (boot ждёт с потолком, см. _layout). */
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
 * После Game Ready, фон: буквы (33), СЛОВА ПЕРВОГО варианта каждой буквы
 * (33 — они же слова пулов большинства игр), постеры видео (38) и картинки
 * дефолтных вариантов (левая карточка «Азбуки»). К моменту, когда ребёнок
 * дойдёт до study, первый тап по любой букве обслужен полностью: буква,
 * слово и видео-кадр — из памяти.
 */
export function preloadTier1Background(): void {
  void Promise.all([
    warmVoiceAssets('letter', letterSources()),
    warmVoiceAssets('word', defaultWordSources()),
    preloadVideoPosters(),
    preloadImageAssets(defaultStudyImageModules()),
  ]).catch(() => {});
}

// ─── Tier 2: вызывается каждый экран при монтировании ────────────────

/** Прогрев наборов конкретного маршрута (карта — data/mediaWarm.ts).
 * Не бросается, ничего не ждёт/не блокирует, ошибки глотаются. Повторный
 * вход идемпотентен: прогретое — no-op, вымещенное LRU — догревается. */
export function preloadForRoute(route: string): void {
  const sets: WarmSet[] | undefined = ROUTE_WARM_SETS[route];
  if (!sets) return;
  for (const set of sets) {
    void warmVoiceAssets(set.channel, set.sources).catch(() => {});
  }
}

// ─── Tier 3: idle — картинки всех вариантов в HTTP-кэш ────────────────

let idleScheduled = false;

/** Картинки всех 85 вариантов study (~15 МБ jpg — только HTTP-кэш браузера,
 * без декодирования в память) — когда вкладка простаивает. Дефолтные варианты
 * уже прогреты в Tier 1, поэтому первые кадры карточек и так мгновенны. */
export function scheduleIdlePreload(): void {
  if (idleScheduled) return;
  idleScheduled = true;

  const run = () => {
    void (async () => {
      try {
        const modules = [
          ...new Set(
            Object.values(LETTER_VARIANTS)
              .flatMap((variants) => variants.map((v) => v.emoji))
              // эмодзи — строка-символ; картинка варианта — number/string/object
              .filter((m) => m && typeof m !== 'string'),
          ),
        ];
        if (modules.length === 0) return;
        await preloadImageAssets(modules);
      } catch {
        // Tier 3 — приятный бонус, ошибки не важны
      }
    })();
  };

  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(() => run(), { timeout: 10_000 });
  } else {
    setTimeout(run, 5000);
  }
}
