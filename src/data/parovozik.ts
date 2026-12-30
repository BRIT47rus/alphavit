// ─────────────────────────────────────────────────────────
// Данные «Паровозик звуков» (/parovozik-zvukov, 2026-12-15) -
// мини-игра на фонематический слух: где звук в слове - в начале,
// в середине или в конце. Механика и тексты - с bukwosha.ru/parovozik-zvukov/,
// пул расширен (сайт: 19 слов, проход 8; здесь: 41 слово, проход 12).
//
// Правила пула (проверяет parovozik.test.ts):
//  • целевой звук встречается в слове ровно один раз;
//  • вагон «начало» - звук первый, «конец» - последний,
//    «середина» - любой внутренний слот;
//  • записи слова и звука есть (WORD_AUDIO, на вебе ACTION_AUDIO, на native LETTER_AUDIO).
// ─────────────────────────────────────────────────────────
import { Platform } from 'react-native';

/** Вагон: 1 - начало, 2 - середина, 3 - конец. */
export type ParovozikPos = 1 | 2 | 3;

export type ParovozikRound = {
  /** Слово заглавными - так его показываем после победы. */
  word: string;
  /** Эмодзи-груз (как на сайте). */
  emoji: string;
  /** Согласный для поиска в слове, например Р для «Ищем звук „р“». */
  sound: string;
  pos: ParovozikPos;
};

export const PAROVOZIK_POS_NAMES: Record<ParovozikPos, string> = {
  1: 'в начале слова',
  2: 'в середине слова',
  3: 'в конце слова',
};

export const PAROVOZIK_POS_SHORT: Record<ParovozikPos, string> = {
  1: 'начало',
  2: 'середина',
  3: 'конец',
};

/** Грузов в одном проходе: по 4 на каждое положение (сайт: 2 + 3 + 3). */
export const PAROVOZIK_PER_POS = 4;
export const PAROVOZIK_RUN_SIZE = PAROVOZIK_PER_POS * 3;

/** Промахов подряд до подсказки (пульс верного вагона) и до автоподкладки груза. */
export const PAROVOZIK_HINT_AFTER = 2;
export const PAROVOZIK_AUTO_AFTER = 4;

const NATIVE_ROUNDS: ParovozikRound[] = [
  // ── Звук в начале ──
  { word: 'РАКЕТА', emoji: '🚀', sound: 'Р', pos: 1 },
  { word: 'РЫБА', emoji: '🐟', sound: 'Р', pos: 1 },
  { word: 'МЯЧ', emoji: '⚽', sound: 'М', pos: 1 },
  { word: 'СЛОН', emoji: '🐘', sound: 'С', pos: 1 },
  { word: 'ЛИСА', emoji: '🦊', sound: 'Л', pos: 1 },
  { word: 'ВОДА', emoji: '💧', sound: 'В', pos: 1 },
  { word: 'СОВА', emoji: '🦉', sound: 'С', pos: 1 },
  { word: 'ЛУНА', emoji: '🌙', sound: 'Л', pos: 1 },
  { word: 'ЗМЕЯ', emoji: '🐍', sound: 'З', pos: 1 },
  { word: 'ЧАЙ', emoji: '🍵', sound: 'Ч', pos: 1 },
  // ── Звук в середине ──
  { word: 'ГРИБ', emoji: '🍄', sound: 'Р', pos: 2 },
  { word: 'АРБУЗ', emoji: '🍉', sound: 'Р', pos: 2 },
  { word: 'УТКА', emoji: '🦆', sound: 'Т', pos: 2 },
  { word: 'МАШИНА', emoji: '🚗', sound: 'Ш', pos: 2 },
  { word: 'КОРОВА', emoji: '🐄', sound: 'Р', pos: 2 },
  { word: 'УХО', emoji: '👂', sound: 'Х', pos: 2 },
  { word: 'ЛИМОН', emoji: '🍋', sound: 'М', pos: 2 },
  { word: 'СНЕГ', emoji: '❄️', sound: 'Н', pos: 2 },
  { word: 'СОБАКА', emoji: '🐶', sound: 'Б', pos: 2 },
  { word: 'ГОРА', emoji: '⛰️', sound: 'Р', pos: 2 },
  { word: 'КРОЛИК', emoji: '🐰', sound: 'Р', pos: 2 },
  { word: 'МОЛОКО', emoji: '🥛', sound: 'К', pos: 2 },
  { word: 'ЗЕБРА', emoji: '🦓', sound: 'Б', pos: 2 },
  { word: 'ЗИМА', emoji: '⛄', sound: 'М', pos: 2 },
  { word: 'ВИШНЯ', emoji: '🍒', sound: 'Ш', pos: 2 },
  // ── Звук в конце ──
  { word: 'КОТ', emoji: '🐱', sound: 'Т', pos: 3 },
  { word: 'ДОМ', emoji: '🏠', sound: 'М', pos: 3 },
  { word: 'СЫР', emoji: '🧀', sound: 'Р', pos: 3 },
  { word: 'ШАР', emoji: '🎈', sound: 'Р', pos: 3 },
  { word: 'СТУЛ', emoji: '🪑', sound: 'Л', pos: 3 },
  { word: 'СУП', emoji: '🍲', sound: 'П', pos: 3 },
  { word: 'ТИГР', emoji: '🐯', sound: 'Р', pos: 3 },
  { word: 'ПАРОВОЗ', emoji: '🚂', sound: 'З', pos: 3 },
  { word: 'ЛЕС', emoji: '🌲', sound: 'С', pos: 3 },
  { word: 'ВОЛК', emoji: '🐺', sound: 'К', pos: 3 },
  { word: 'КИТ', emoji: '🐋', sound: 'Т', pos: 3 },
  { word: 'ПЕТУХ', emoji: '🐓', sound: 'Х', pos: 3 },
  { word: 'ПЁС', emoji: '🐕', sound: 'С', pos: 3 },
  { word: 'ВИНОГРАД', emoji: '🍇', sound: 'Д', pos: 3 },
  { word: 'ПЕРСИК', emoji: '🍑', sound: 'К', pos: 3 },
  { word: 'ШАРФ', emoji: '🧣', sound: 'Ф', pos: 3 },
];

// На вебе ребёнок ищет произнесённый согласный. Не смешиваем твёрдый звук
// с мягким (МЯЧ, ЛИСА, ГРИБ, СНЕГ) и избегаем неоднозначности в ЗМЕЯ.
// В ПАРОВОЗ и ВИНОГРАД на конце слышны [с] и [т]. Для [д] берём ПОДАРОК.
// МЯЧ и ПАРОВОЗ меняются вагонами. Ч всегда мягкий, Ш всегда твёрдый.
const WEB_REPLACEMENTS: Partial<Record<string, ParovozikRound>> = {
  МЯЧ: { word: 'ПАРОВОЗ', emoji: '🚂', sound: 'П', pos: 1 },
  ЛИСА: { word: 'ЛОЖКА', emoji: '🥄', sound: 'Л', pos: 1 },
  ЗМЕЯ: { word: 'ЗОНТИК', emoji: '☂️', sound: 'З', pos: 1 },
  ГРИБ: { word: 'ПОДАРОК', emoji: '🎁', sound: 'Д', pos: 2 },
  СНЕГ: { word: 'ПАНДА', emoji: '🐼', sound: 'Н', pos: 2 },
  ПАРОВОЗ: { word: 'МЯЧ', emoji: '⚽', sound: 'Ч', pos: 3 },
  ВИНОГРАД: { word: 'НОС', emoji: '👃', sound: 'С', pos: 3 },
};

export const PAROVOZIK_WEB_ROUNDS = NATIVE_ROUNDS.map((round) => WEB_REPLACEMENTS[round.word] ?? round);
export const PAROVOZIK_ROUNDS = Platform.OS === 'web' ? PAROVOZIK_WEB_ROUNDS : NATIVE_ROUNDS;

/** Слова для прогрева записей маршрута (ключи WORD_AUDIO нормализуются сами). */
export const PAROVOZIK_WARM_WORDS: string[] = PAROVOZIK_ROUNDS.map((r) => r.word);

/** Звуки для прогрева подсказок до первого раунда. */
export const PAROVOZIK_WARM_SOUNDS: string[] = [...new Set(PAROVOZIK_ROUNDS.map((r) => r.sound))];

/**
 * Порядок прохода: по PAROVOZIK_PER_POS грузов на каждое положение,
 * внутри прохода - вперемешку. `shuffleFn` передаёт экран.
 */
export function parovozikSessionOrder(shuffleFn: <T>(arr: T[]) => T[]): ParovozikRound[] {
  const byPos = (pos: ParovozikPos) =>
    shuffleFn(PAROVOZIK_ROUNDS.filter((r) => r.pos === pos)).slice(0, PAROVOZIK_PER_POS);
  return shuffleFn([...byPos(1), ...byPos(2), ...byPos(3)]);
}
