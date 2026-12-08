import { getActionAudioDuration } from './actionAudio';

/**
 * Лестница похвалы (2026-12-07/08): серия растёт - голос теплее. 1-2 подряд -
 * «молодец», с 3-й - «супер», на 10-й - «ещё звезда». Все три - реальные записи
 * из actions/, длительность - из карты ffprobe (ACTION_DURATIONS_MS).
 * Общий хелпер: «Найди букву», «Печатная машинка», «Найди и покажи» - одна
 * лестница, а не три копии. Паузы после фразы добавляет вызывающий.
 */
export type PraiseKey = 'molodec' | 'super' | 'votetodaesheodnazvezda';

export function praiseKeyForStreak(streak: number): PraiseKey {
  if (streak === 10) return 'votetodaesheodnazvezda';
  if (streak >= 3) return 'super';
  return 'molodec';
}

/** Ключ похвалы и её длительность (мс, без паузы); нет карты - 800 мс. */
export function praiseForStreak(streak: number): { key: PraiseKey; durationMs: number } {
  const key = praiseKeyForStreak(streak);
  return { key, durationMs: getActionAudioDuration(key) ?? 800 };
}
