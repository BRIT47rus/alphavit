// ─────────────────────────────────────────────────────────
// Протяжный согласный - «Тянем дорожку» (/dorozhka, 2026-12-15).
// Пока котёнок едет к гласной, звучит начало записи ТОГО ЖЕ слога
// (МА, НО, СИ…), зациклённое до гласной: «м-м-м» из «МА». Приём и
// замеры длины - тренажёр сайта (sliyanie.js), отдельных записей нет.
//
// Луп - playLoop с segmentMs (loopEnd в Web Audio): тумблер «Включить
// озвучку» гейтит новые запуски, stop() гасит узел. Для «поющихся»
// участок 150 мс, для взрывных (К, П и др.) - 90 мс: повтор при
// перетаскивании есть у всех согласных.
// ─────────────────────────────────────────────────────────

import { playLoop, type LoopHandle } from './audioEngine';
import { getSyllableAudio } from './syllableAudio';
import { DOROZHKA_HUM_MS, DOROZHKA_STRETCHY } from '../data/dorozhka';

/** Итоговый gain протяжного: тише слога, чтобы не перебивать. */
const HUM_VOLUME = 0.5;
/** Длина участка по умолчанию, мс: протяжные (поются) - 150, взрывные - 90
 *  (короче, иначе повтор звучит как «ка-ка»; подбирается на слух). */
const HUM_DEFAULT_MS = 150;
const HUM_STOP_MS = 90;

/** Хэндл лупа: playLoop отдаёт Promise (декод буфера) или null. */
export type HumHandle = LoopHandle | null | Promise<LoopHandle | null>;

/**
 * Начать звук при движении котёнка (луп до stop): начало записи слога,
 * зациклённое. Нет записи слога или звук выключен - null: движение молчит.
 */
export function startHumSound(consonant: string, vowel: string): HumHandle {
  const syllable = consonant + vowel;
  const source = getSyllableAudio(syllable);
  if (source === undefined) return null;
  const fallback = DOROZHKA_STRETCHY.includes(consonant) ? HUM_DEFAULT_MS : HUM_STOP_MS;
  return playLoop(source, HUM_VOLUME, DOROZHKA_HUM_MS[syllable] ?? fallback);
}

/** Обрыв лупа (финиш, отпускание, уход с экрана). null-safe; пока
 *  playLoop ещё декодирует буфер - гасим после разрешения. */
export function stopHumSound(handle: HumHandle): void {
  if (handle === null) return;
  if (handle instanceof Promise) {
    void handle.then((h) => h?.stop());
    return;
  }
  handle.stop();
}
