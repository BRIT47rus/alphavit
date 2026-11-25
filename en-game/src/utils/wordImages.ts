/**
 * Сопоставление «слово → картинка» из LETTER_VARIANTS (data/alphabet.ts).
 *
 * В LETTER_VARIANTS поле `emoji` - эмодзи-строка ИЛИ require() картинки
 * (assets/images/words/*.webp, webp-волна 2026-11-09). ВАЖНО про платформы:
 * на нативе require ассета возвращает ЧИСЛО (asset id), на вебе - СТРОКУ-URL
 * ('/assets/assets/images/words/a1.<hash>.webp') - поэтому проверка
 * «typeof === 'number'» на вебе отсекает все картинки. Кросс-платформенный
 * признак картинки: number, либо строка, содержащая путь ассета (эмодзи-
 * глиф путь содержать не может).
 *
 * Регистр слов не совпадает намеренно: в SPOT_OBJECTS - UPPERCASE
 * («КОРОВА»), в LETTER_VARIANTS - Capitalized («Корова»), поэтому
 * сравнение в нижнем регистре.
 */
import { LETTER_VARIANTS } from '../data/alphabet';

/** Ассет-картинка: число на нативе (asset id), URL-строка на вебе. */
export type WordImage = number | string;

/** 64 уникальных слова spot-it - кэш, чтобы не гонять 33 списка на каждый объект. */
const imageCache = new Map<string, WordImage | null>();

/**
 * Проверка одного варианта: картинка или эмодзи-глиф.
 * Нативный require ассета → number (asset id). Веб-require → объект
 * { uri, width, height } (метро-модуль картинки), поэтому смотрим `.uri`.
 * Эмодзи-глиф - примитивная строка без пути ассета.
 */
function asImage(emoji: unknown): WordImage | null {
  if (typeof emoji === 'number') return emoji; // нативный require → asset id
  if (typeof emoji === 'object' && emoji !== null && 'uri' in emoji) {
    const uri = (emoji as { uri?: unknown }).uri;
    if (typeof uri === 'string') return uri; // веб: экспо-модуль картинки
  }
  if (typeof emoji === 'string' && emoji.includes('/assets/')) return emoji; // страховка: URL-строка
  return null; // эмодзи-глиф (и любой другой примитив)
}

/**
 * Ассет-картинка слова (native id / web URL) или null - рисуем эмодзи.
 * Первый вариант слова с картинкой выигрывает (у «Медведь» в алфавите
 * два варианта - берём первый с webp).
 */
export function findWordImage(word: string): WordImage | null {
  const key = word.trim().toLowerCase();
  const cached = imageCache.get(key);
  if (imageCache.has(key)) return cached ?? null;

  let result: WordImage | null = null;
  for (const variants of Object.values(LETTER_VARIANTS)) {
    for (const v of variants) {
      if (v.word.toLowerCase() !== key) continue;
      const img = asImage(v.emoji);
      if (img !== null) {
        result = img;
        break;
      }
    }
    if (result !== null) break;
  }
  imageCache.set(key, result);
  return result;
}
