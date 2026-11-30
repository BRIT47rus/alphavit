/**
 * Интервальное повторение «Словарных слов» (SRS, коробки Лейтнера).
 *
 * Слово «растёт» по коробкам: правильный ответ поднимает коробку и откладывает
 * следующее повторение на 1/3/7/14/30 дней; ошибка сбрасывает коробку до 0 -
 * слово возвращается в ближайший раунд (как и раньше - «слово с ошибкой
 * возвращается в конце раунда»).
 *
 * Чистая логика без React/AsyncStorage - покрывается jest-тестами.
 */
import type { VocabWord } from '../data/vocabWords';
import { isWordMastered, type VocabProgress } from './vocabGame';
import { shuffle } from './randomize';

/** Пауза до следующего повторения по номеру коробки (0 - в ближайшем раунде). */
export const SRS_INTERVALS_DAYS = [0, 1, 3, 7, 14, 30] as const;

export const MAX_SRS_BOX = SRS_INTERVALS_DAYS.length - 1;

export type VocabSrsEntry = { box: number; due: number };

export type VocabSrsState = Record<string, VocabSrsEntry>;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Номер дня (UTC) - «сегодня». Дни сравниваются числами, без дат. */
export function srsToday(now: number = Date.now()): number {
  return Math.floor(now / DAY_MS);
}

/** Новое слово: коробка 0, к повторению сразу. */
export function newSrsEntry(today: number): VocabSrsEntry {
  return { box: 0, due: today };
}

/** По слову уже была тренировка (есть запись SRS). */
export function isSrsStarted(state: VocabSrsState, wordId: string): boolean {
  return state[wordId] !== undefined;
}

/** Слово ждёт повторения сегодня (запись есть и срок вышел). */
export function isSrsDue(state: VocabSrsState, wordId: string, today: number): boolean {
  const entry = state[wordId];
  return entry !== undefined && entry.due <= today;
}

/** Сколько дней осталось до повторения (0 - сегодня; null - слово ещё не начинали). */
export function daysUntilReview(
  state: VocabSrsState,
  wordId: string,
  today: number,
): number | null {
  const entry = state[wordId];
  if (!entry) return null;
  return Math.max(0, entry.due - today);
}

/**
 * Запись результата тренировки: верно - коробка вверх и срок дальше,
 * ошибка - сброс в коробку 0 (повтор в ближайшем раунде).
 */
export function recordSrsReview(
  state: VocabSrsState,
  wordId: string,
  correct: boolean,
  today: number,
): VocabSrsState {
  const current = state[wordId] ?? newSrsEntry(today);
  const next: VocabSrsEntry = correct
    ? {
        box: Math.min(current.box + 1, MAX_SRS_BOX),
        due: today + SRS_INTERVALS_DAYS[Math.min(current.box + 1, MAX_SRS_BOX)],
      }
    : { box: 0, due: today };
  if (next.box === current.box && next.due === current.due) return state;
  return { ...state, [wordId]: next };
}

/** Слова, ждущие повторения сегодня. */
export function srsDueWords(
  words: VocabWord[],
  state: VocabSrsState,
  today: number,
): VocabWord[] {
  return words.filter((w) => isSrsDue(state, w.id, today));
}

/** Сколько слов ждут повторения сегодня. */
export function countSrsDue(words: VocabWord[], state: VocabSrsState, today: number): number {
  return srsDueWords(words, state, today).length;
}

/**
 * Слова раунда с учётом SRS: сначала слова, ждущие повторения, затем
 * невыученные, затем выученные (лёгкое повторение) - как в pickRoundWords,
 * но с приоритетом «срок подошёл».
 */
export function pickRoundWordsSrs(
  pool: VocabWord[],
  progress: VocabProgress,
  state: VocabSrsState,
  size: number,
  today: number,
): VocabWord[] {
  const due = shuffle(srsDueWords(pool, state, today));
  const dueIds = new Set(due.map((w) => w.id));
  const rest = pool.filter((w) => !dueIds.has(w.id));
  const fresh = shuffle(rest.filter((w) => !isWordMastered(progress, w.id)));
  const repeat = shuffle(rest.filter((w) => isWordMastered(progress, w.id)));
  return [...due, ...fresh, ...repeat].slice(0, Math.max(1, size));
}
