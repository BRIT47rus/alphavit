/**
 * Сопоставление «слово → картинка» из LETTER_VARIANTS (data/alphabet.ts).
 *
 * В LETTER_VARIANTS поле `emoji` — string (эмодзи) ИЛИ number (require
 * картинки из assets/images/words/*.webp, webp-волна 2026-11-09). Картинка
 * нужна как number; строковый эмодзи картинкой не считается.
 *
 * Регистр слов не совпадает намеренно: в SPOT_OBJECTS — UPPERCASE
 * («КОРОВА»), в LETTER_VARIANTS — Capitalized («Корова»), поэтому
 * сравнение в нижнем регистре.
 */
import { LETTER_VARIANTS } from '../data/alphabet';

/** 64 уникальных слова spot-it — кэш, чтобы не гонять 33 списка на каждый объект. */
const imageCache = new Map<string, number | null>();

/**
 * require()-идентификатор картинки слова или null — рисуем эмодзи.
 * Первый вариант с картинкой выигрывает (у «Медведь» в алфавите два
 * варианта — берём первый с webp).
 */
export function findWordImage(word: string): number | null {
  const key = word.trim().toLowerCase();
  const cached = imageCache.get(key);
  if (imageCache.has(key)) return cached ?? null;

  let result: number | null = null;
  for (const variants of Object.values(LETTER_VARIANTS)) {
    const found = variants.find((v) => v.word.toLowerCase() === key);
    // У LetterVariant поле emoji: string | number — number = require() картинки.
    if (found && typeof found.emoji === 'number') {
      result = found.emoji;
      break;
    }
  }
  imageCache.set(key, result);
  return result;
}
