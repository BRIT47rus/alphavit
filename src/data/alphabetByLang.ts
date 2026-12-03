import { useLang, type Lang } from '../i18n/language';
import * as RU from './alphabet';
import * as EN from './alphabetEn';

/**
 * Данные экрана «Азбука» для выбранного языка. Оба набора экспортируют один и
 * тот же контракт; ключи RU (кириллица) и EN (латиница) не пересекаются, поэтому
 * карты озвучки общие (см. utils/letterAudio.ts).
 */
export type AlphabetData = {
  ALPHABET: string[];
  VOWELS: string[];
  LETTER_VARIANTS: Record<string, RU.LetterVariant[]>;
  VIDEO_MAP: Record<string, number>;
};

const RU_DATA: AlphabetData = {
  ALPHABET: RU.ALPHABET,
  VOWELS: RU.VOWELS,
  LETTER_VARIANTS: RU.LETTER_VARIANTS,
  VIDEO_MAP: RU.VIDEO_MAP,
};

const EN_DATA: AlphabetData = {
  ALPHABET: EN.ALPHABET,
  VOWELS: EN.VOWELS,
  LETTER_VARIANTS: EN.LETTER_VARIANTS,
  VIDEO_MAP: EN.VIDEO_MAP,
};

export function alphabetFor(lang: Lang): AlphabetData {
  return lang === 'en' ? EN_DATA : RU_DATA;
}

export function useAlphabet(): AlphabetData {
  return alphabetFor(useLang());
}
