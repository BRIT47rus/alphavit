/**
 * Волна v3 (блок B): глиф эмодзи-взрыва по букве - ТОЛЬКО эмодзи, без webp.
 *
 * Источник эмодзи - `LETTER_WORDS` (data/bubbles.ts): реальные эмодзи-строки
 * на все 33 буквы (тот же пул, что у праздника в bubbles/game). Поле `emoji`
 * в LETTER_VARIANTS у 31 буквы из 33 - это require() webp-картинки, а не
 * эмодзи (Ъ/Ы/Ь - исключения), поэтому webp игнорируется целиком.
 * Нет записи - fallback: сама буква как глиф (Q8 из v2).
 * Бомба 💣 не в алфавите - тем же фолбэком отдаётся сам символ.
 */
import { letterWordsFor } from '../data/bubbles';
import type { Lang } from '../i18n/language';

export type BurstGlyph = { kind: 'text'; glyph: string };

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

/**
 * Эмодзи-глиф по букве: первая запись LETTER_WORDS с непустым эмодзи.
 * Ничего нет - сама буква (глиф-текст).
 */
export function getBurstGlyph(letter: string, lang: Lang = 'ru'): string {
  const entries = letterWordsFor(lang)[letter];
  const emoji = entries?.find((e) => e.emoji.trim() !== '')?.emoji;
  return emoji ?? letter;
}

// ─────────────────────────────────────────────────────────
// Константы взрыва (v2/Q7; v3 блок B - крупный праздничный размер)
// ─────────────────────────────────────────────────────────

/** Частиц в одном взрыве */
export const BURST_PARTICLE_COUNT = 10;
/** Радиус разлёта - доля от стороны поля */
export const BURST_SPREAD_FACTOR = 0.35;
/** Длительность полёта частиц (сама частица гаснет с 70 %) */
export const BURST_MS = 1200;
/** Статичный показ при reduceMotion: буква 400 мс, бомба 300 мс */
export const BURST_STATIC_MS = 400;
export const BURST_BOMB_STATIC_MS = 300;
/** Минимальный размер эмодзи на экране (праздничный эффект, не мелкая рябь) */
export const BURST_MIN_GLYPH_PX = 32;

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
