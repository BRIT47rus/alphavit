import { APP_THEME } from '../utils/theme';

// ─────────────────────────────────────────────────────────
// Данные «Пианино» (letter-piano, 2026-11-13): 8 клавиш — слоги
// (МА, ПА, БА, ДА, КА, ТА, НА, ЛА) и 8 нот (До–Си, До выше).
//
// Оба режима — свободная игра: нет заданий, прогресса и побед.
// Ноты — СИНТЕЗ (audioEngine.startTone/stopTone, Web Audio API), не mp3.
// Слоги — записи из assets/audio/slogi/ (SYLLABLE_AUDIO).
// ─────────────────────────────────────────────────────────

export type SyllableKeyData = {
  kind: 'syllable';
  /** Слог на клавише (2 буквы, верхний регистр). */
  syllable: string;
  /** Имя ноты по-русски — для accessibilityLabel. */
  note: string;
  /** Частота в Гц: C4=261.63 … C5=523.25. */
  frequency: number;
  /** Цвет клавиши (токен темы). */
  color: string;
};

export type NoteKeyData = {
  kind: 'note';
  /** Имя ноты по-русски («До», «Ре»…). */
  note: string;
  frequency: number;
  color: string;
};

export type PianoKeyData = SyllableKeyData | NoteKeyData;

/**
 * 8 слоговых клавиш — все с 'А' (простые, «поющиеся» для 2–7 лет).
 * Каждая своя нота C4–C5, чтобы «мелодия похожа на слог».
 */
export const SYLLABLE_KEYS: SyllableKeyData[] = [
  { kind: 'syllable', syllable: 'МА', note: 'до', frequency: 261.63, color: APP_THEME.accentBlue },
  { kind: 'syllable', syllable: 'ПА', note: 'ре', frequency: 293.66, color: APP_THEME.accentGreen },
  { kind: 'syllable', syllable: 'БА', note: 'ми', frequency: 329.63, color: APP_THEME.accentOrange },
  { kind: 'syllable', syllable: 'ДА', note: 'фа', frequency: 349.23, color: APP_THEME.accentViolet },
  { kind: 'syllable', syllable: 'КА', note: 'соль', frequency: 392.0, color: APP_THEME.accentRose },
  { kind: 'syllable', syllable: 'ТА', note: 'ля', frequency: 440.0, color: APP_THEME.accentCyan },
  { kind: 'syllable', syllable: 'НА', note: 'си', frequency: 493.88, color: APP_THEME.accentPink },
  { kind: 'syllable', syllable: 'ЛА', note: 'до', frequency: 523.25, color: APP_THEME.accentAmber },
];

/** 8 нотных клавиш (До, Ре, Ми, Фа, Соль, Ля, Си, До) — без голоса. */
export const NOTE_KEYS: NoteKeyData[] = [
  { kind: 'note', note: 'До', frequency: 261.63, color: APP_THEME.accentBlue },
  { kind: 'note', note: 'Ре', frequency: 293.66, color: APP_THEME.accentGreen },
  { kind: 'note', note: 'Ми', frequency: 329.63, color: APP_THEME.accentOrange },
  { kind: 'note', note: 'Фа', frequency: 349.23, color: APP_THEME.accentViolet },
  { kind: 'note', note: 'Соль', frequency: 392.0, color: APP_THEME.accentRose },
  { kind: 'note', note: 'Ля', frequency: 440.0, color: APP_THEME.accentCyan },
  { kind: 'note', note: 'Си', frequency: 493.88, color: APP_THEME.accentPink },
  { kind: 'note', note: 'До', frequency: 523.25, color: APP_THEME.accentAmber },
];

/** Музыкальные эмодзи для взрыва при нажатии на клавишу. */
export const MUSIC_EMOJIS = ['🎵', '🎶', '🎼', '⭐', '✨', '🎉'];
