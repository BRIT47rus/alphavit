import AsyncStorage from '@react-native-async-storage/async-storage';

import { scheduleCloudSync } from './cloudSave';

// ─── Статистика ответов по буквам для «Отчёта родителю» ───
// Игровые экраны сообщают о верных/неверных ответах на букву
// (reportLetterAnswer), родительская зона читает сводку.
//
// Почему отдельно от gameplayTime: этот модуль зовёт scheduleCloudSync
// (мгновенный перенос в облако), а yandex.ts ставит паузу тикеру времени -
// при объединении получился бы цикл yandex → letterStats → cloudSave → yandex.
//
// Латиница и кириллица не пересекаются (A = U+0041, А = U+0410), поэтому
// RU и EN буквы живут в одной записи без конфликтов; версию (RU/EN)
// выбирает читатель (fullAlphabetFor(getLang())).

const LETTER_STATS_KEY = '@alphabet_letter_stats';

/** С какого числа ошибок буква считается «путается». */
export const CONFUSED_MIN_ERRORS = 2;

export type LetterStat = { ok: number; err: number; last: string };
export type LetterStats = Record<string, LetterStat>; // ключ - буква

export type ConfusedLetter = { letter: string; err: number; ok: number };

export async function loadLetterStats(): Promise<LetterStats> {
  try {
    const raw = await AsyncStorage.getItem(LETTER_STATS_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw) as LetterStats;
    if (!data || typeof data !== 'object') return {};
    return data;
  } catch {
    return {};
  }
}

/**
 * Верный/неверный ответ на букву (игровые экраны, fire-and-forget:
 * `void reportLetterAnswer(letter, ok)`). Ошибка относится к ЦЕЛЕВОЙ букве
 * раунда - «ребёнок не нашёл М», а не «ребёнок нажал Щ».
 */
export async function reportLetterAnswer(letter: string, ok: boolean): Promise<void> {
  if (!letter) return;
  try {
    const stats = await loadLetterStats();
    const stat = stats[letter] ?? { ok: 0, err: 0, last: '' };
    if (ok) stat.ok += 1;
    else stat.err += 1;
    const d = new Date();
    stat.last = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`;
    stats[letter] = stat;
    await AsyncStorage.setItem(LETTER_STATS_KEY, JSON.stringify(stats));
    scheduleCloudSync();
  } catch {
    // Отчёт не критичен - молча
  }
}

/** Буквы, которые в играх встречались (ok > 0) - «букв в игре N из 33». */
export function playedLetters(stats: LetterStats): string[] {
  return Object.keys(stats).filter((letter) => (stats[letter]?.ok ?? 0) > 0);
}

/**
 * «Путается»: ошибок не меньше CONFUSED_MIN_ERRORS и больше верных ответов.
 * Тяжелее та, у которой больше перевес ошибок; при равенстве - больше ошибок.
 */
export function confusedLetters(stats: LetterStats, limit = 3): ConfusedLetter[] {
  const list: ConfusedLetter[] = [];
  for (const letter of Object.keys(stats)) {
    const { ok, err } = stats[letter];
    if (err >= CONFUSED_MIN_ERRORS && err > ok) {
      list.push({ letter, err, ok });
    }
  }
  return list
    .sort((a, b) => b.err - b.ok - (a.err - a.ok) || b.err - a.err)
    .slice(0, limit);
}
