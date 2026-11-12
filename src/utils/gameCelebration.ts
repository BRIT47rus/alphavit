import { LETTER_WORDS } from '../data/bubbles';

/**
 * Эмодзи для праздника угаданной буквы («Найди букву»): берём из словаря слов
 * LETTER_WORDS (data/bubbles.ts — единственный источник, словарь не дублируем).
 * Возвращаем до `count` уникальных эмодзи; если слов меньше (Ъ/Ы/Ь — по одному),
 * возвращаем сколько есть.
 */
export function pickEmojisForLetter(letter: string, count = 4): string[] {
  const list = LETTER_WORDS[letter];
  if (!list || list.length === 0) return [];
  const emojis: string[] = [];
  for (const entry of list) {
    if (!entry.emoji || emojis.includes(entry.emoji)) continue;
    emojis.push(entry.emoji);
    if (emojis.length >= count) break;
  }
  return emojis;
}
