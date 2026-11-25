/**
 * Эмодзи-взрыв праздника «Найди и покажи» (волна 2026-11-17, блок E).
 * Источник глифа - эмодзи самого найденного объекта (spotItData.ts,
 * поле emoji есть у всех 67 объектов); если поле пустое - фолбэк 🎉.
 * Взрыв рендерит WordWinBurst (build-word): 10 частиц, полёт 1200 мс,
 * радиус 0.4 меньшей стороны; reduceMotion - один статичный эмодзи 400 мс.
 */

/** Количество частиц взрыва (ТЗ блока E). */
export const SPOT_BURST_COUNT = 10;

/** Фолбэк-глиф, если у объекта нет эмодзи. */
export const SPOT_BURST_FALLBACK = '🎉';

/** 10 одинаковых глифов найденного объекта (или фолбэк 🎉) для burst. */
export function buildBurstEmojis(emoji: string, count = SPOT_BURST_COUNT): string[] {
  const glyph = emoji && emoji.trim().length > 0 ? emoji : SPOT_BURST_FALLBACK;
  return Array.from({ length: count }, () => glyph);
}
