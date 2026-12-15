/**
 * Карта «слово → картинка» для игры «Собери слово» (build-word, волна
 * 2026-11-16): слова пула, у которых нет картинки в LETTER_VARIANTS, но есть
 * выделенный webp в assets/images/words (79 старых + 35 новых, волны
 * 2026-11-09/13). Полный резолвер - getBuildWordImage: сначала эта карта,
 * затем общий findWordImage (LETTER_VARIANTS), иначе null → эмодзи-фолбэк.
 *
 * ТОЛЬКО статические require(): Metro не умеет динамических путей с шаблонной
 * строкой ни на web, ни на native. Имена файлов - нижний регистр, латиница
 * (транслит), сверены с диском 2026-11-16.
 */
import type { WordImage } from '../utils/wordImages';
import { findWordImage } from '../utils/wordImages';

/** Ключи - ТОЧНЫЕ text из BUILD_WORDS (data/buildWords.ts), верхний регистр. */
export const BUILD_WORD_IMAGES: Record<string, WordImage> = {
  МЯЧ: require('../../assets/images/words/myach.webp'),
  СЫР: require('../../assets/images/words/syr.webp'),
  ЛУНА: require('../../assets/images/words/luna.webp'),
  ЛИСА: require('../../assets/images/words/lisa.webp'),
  МОРКОВЬ: require('../../assets/images/words/morkov.webp'),
  ПОЕЗД: require('../../assets/images/words/poezd.webp'),
  КРОЛИК: require('../../assets/images/words/krolik.webp'),
  МАШИНА: require('../../assets/images/words/mashina.webp'),
  КУРИЦА: require('../../assets/images/words/kurica.webp'),
  КАРТИНА: require('../../assets/images/words/kartina.webp'),
  // «Ребусы» (2026-12-15): элементы без картинки в алфавите (KIT/ЁЖ от
  // владельца, webp 1024×1024, ~22/32 КБ); до этого были эмодзи 🐳/🦔
  КИТ: require('../../assets/images/words/kit.webp'),
  ЁЖ: require('../../assets/images/words/ezh.webp'),
};

/**
 * Картинка слова для карточки «Собери слово» (native asset id / web URI) или
 * null - рисуем эмодзи (поле `emoji` у слова). Дедуп-кэш findWordImage уже
 * внутри; отдельный кэш не нужен - вызовов на кадр единицы.
 */
export function getBuildWordImage(word: string): WordImage | null {
  const direct = BUILD_WORD_IMAGES[word];
  if (direct !== undefined) return direct;
  return findWordImage(word);
}
