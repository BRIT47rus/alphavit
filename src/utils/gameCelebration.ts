import { letterWordsFor } from '../data/bubbles';
import type { Lang } from '../i18n/language';

/**
 * Эмодзи для праздника угаданной буквы («Найди букву»): берём из словаря слов
 * LETTER_WORDS (data/bubbles.ts - единственный источник, словарь не дублируем).
 * Возвращаем ровно `count` (сколько есть уникальных - до count); для малых
 * пулов (Ъ/Ы/Ь - 1–2) повторяем имеющиеся, чтобы burst не выглядел «бедно» -
 * позиции/задержки у повторов всё равно различаются (волна v2, Фаза 2).
 */
export function pickEmojisForLetter(letter: string, count = 4, lang: Lang = 'ru'): string[] {
  const list = letterWordsFor(lang)[letter];
  if (!list || list.length === 0) return [];
  const unique: string[] = [];
  for (const entry of list) {
    if (!entry.emoji || unique.includes(entry.emoji)) continue;
    unique.push(entry.emoji);
    if (unique.length >= count) break;
  }
  const emojis: string[] = [];
  for (let i = 0; i < count; i++) emojis.push(unique[i % unique.length]);
  return emojis;
}
