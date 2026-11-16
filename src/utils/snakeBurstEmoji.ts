/**
 * Волна v2 (F): глифы и геометрия эмодзи-взрыва при поедании буквы.
 *
 * Глиф берём из ПЕРВОГО варианта слова на эту букву в LETTER_VARIANTS
 * (data/alphabet.ts): у варианта webp-картинка → частица-картинка,
 * эмодзи-строка (Ъ/Ы/Ь) → частица-Text. Нет данных или пусто — fallback:
 * сама буква как глиф (решение Q8 — визуально связано с буквой).
 * Бомба 💣 подходит тем же механизмом: вариантов на «💣» нет → fallback
 * отдаёт сам символ.
 *
 * ВАЖНО про платформы (как в utils/wordImages.ts): на нативе require
 * ассета — число (asset id), на вебе — объект { uri }. Признак картинки —
 * number, либо строка с путём ассета (эмодзи-глиф путь содержать не может).
 */
import { LETTER_VARIANTS, type LetterVariant } from '../data/alphabet';

export type BurstGlyph =
  | { kind: 'text'; glyph: string }
  | { kind: 'image'; source: string | number };

/** Одна частица взрыва: угол/дальность разлёта, масштаб, поворот, задержка */
export type BurstParticle = {
  /** Угол разлёта в радианах (полный веер 360°) */
  angle: number;
  /** Дальность от центра в пикселях (≤ spread) */
  travel: number;
  /** Финальный масштаб глифа */
  scale: number;
  /** Поворот к концу полёта, градусы (−30..30) */
  rotate: number;
  /** Задержка старта, мс (лёгкий стаггер) */
  delay: number;
};

/** Картинка или null (эмодзи-глиф и прочие примитивы) — идиома wordImages */
function asImage(emoji: unknown): string | number | null {
  if (typeof emoji === 'number') return emoji; // нативный require → asset id
  if (typeof emoji === 'object' && emoji !== null && 'uri' in emoji) {
    const uri = (emoji as { uri?: unknown }).uri;
    if (typeof uri === 'string') return uri; // веб: экспо-модуль картинки
  }
  if (typeof emoji === 'object' && emoji !== null && 'testUri' in emoji) {
    const uri = (emoji as { testUri?: unknown }).testUri;
    if (typeof uri === 'string') return uri; // jest: стаб ассета (только тесты)
  }
  if (typeof emoji === 'string' && emoji.includes('/assets/')) return emoji;
  return null;
}

export function getBurstGlyph(letter: string): BurstGlyph {
  const first: LetterVariant | undefined = LETTER_VARIANTS[letter]?.[0];
  if (first) {
    const img = asImage(first.emoji);
    if (img !== null) return { kind: 'image', source: img };
    if (typeof first.emoji === 'string' && first.emoji.trim() !== '') {
      return { kind: 'text', glyph: first.emoji };
    }
  }
  return { kind: 'text', glyph: letter };
}

// ─────────────────────────────────────────────────────────
// Константы взрыва (волна v2, решения Q7)
// ─────────────────────────────────────────────────────────

/** Частиц в одном взрыве */
export const BURST_PARTICLE_COUNT = 10;
/** Радиус разлёта — доля от стороны поля */
export const BURST_SPREAD_FACTOR = 0.35;
/** Длительность полёта частиц (сама частица гаснет с 70 %) */
export const BURST_MS = 1200;
/** Статичный показ при reduceMotion: буква 400 мс, бомба 300 мс */
export const BURST_STATIC_MS = 400;
export const BURST_BOMB_STATIC_MS = 300;

/** Сколько держать взрыв на экране (родитель снимает по этому таймеру) */
export function burstLifetimeMs(letter: string, reduceMotion: boolean): number {
  if (reduceMotion) {
    return letter === '💣' ? BURST_BOMB_STATIC_MS : BURST_STATIC_MS;
  }
  return BURST_MS;
}

/**
 * Частицы одного взрыва: случайный веер 360°, дальность 0.35..1 от spread,
 * лёгкий стаггер старта. `rand` инъектится для тестов.
 */
export function buildBurstParticles(
  count: number,
  spread: number,
  rand: () => number = Math.random,
): BurstParticle[] {
  const particles: BurstParticle[] = [];
  for (let i = 0; i < count; i++) {
    particles.push({
      angle: rand() * Math.PI * 2,
      travel: spread * (0.35 + rand() * 0.65),
      scale: 0.7 + rand() * 0.5,
      rotate: rand() * 60 - 30,
      delay: rand() * 120,
    });
  }
  return particles;
}
