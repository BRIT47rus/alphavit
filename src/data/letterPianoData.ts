import { APP_THEME } from '../utils/theme';

// ─────────────────────────────────────────────────────────
// Данные «Пианино» (letter-piano, 2026-11-13): 8 клавиш — слоги
// (перемешиваются из пула ~40 простых слогов) и 8 нот (До–Си, До выше).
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

/** 8 цветов клавиш (радуга из токенов темы). */
export const PIANO_KEY_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentOrange,
  APP_THEME.accentViolet,
  APP_THEME.accentRose,
  APP_THEME.accentCyan,
  APP_THEME.accentPink,
  APP_THEME.accentAmber,
] as const;

/** 8 нот C4–C5 (русские имена). */
export const PIANO_NOTES = [
  { note: 'До', frequency: 261.63 },
  { note: 'Ре', frequency: 293.66 },
  { note: 'Ми', frequency: 329.63 },
  { note: 'Фа', frequency: 349.23 },
  { note: 'Соль', frequency: 392.0 },
  { note: 'Ля', frequency: 440.0 },
  { note: 'Си', frequency: 493.88 },
  { note: 'До', frequency: 523.25 },
] as const;

/**
 * Пул простых слогов (2 буквы), которые есть в SYLLABLE_AUDIO.
 * 43 слога — все с одной гласной, «поющиеся» для 2–7 лет.
 */
export const SYLLABLE_POOL = [
  'МА', 'ПА', 'БА', 'ДА', 'КА', 'ТА', 'НА', 'ЛА',
  'РА', 'СА', 'ЗА', 'ВА', 'ГА', 'ЖА', 'ША', 'ЩА',
  'ЧА', 'ЦА', 'ХА', 'ФА',
  'ЛО', 'ЛУ', 'ЛИ', 'РО', 'НО', 'НУ',
  'ДО', 'ДУ', 'ДИ', 'КО', 'КУ', 'КИ',
  'ТО', 'ТУ', 'ТИ', 'СО', 'СИ', 'ЗИ',
  'ВО', 'ВИ', 'МО', 'МИ', 'ПО',
];

/** 8 нотных клавиш (До, Ре, Ми, Фа, Соль, Ля, Си, До) — без голоса, по порядку. */
export const NOTE_KEYS: NoteKeyData[] = PIANO_NOTES.map((n, i) => ({
  kind: 'note',
  note: n.note,
  frequency: n.frequency,
  color: PIANO_KEY_COLORS[i],
}));

/** Выбрать 8 случайных слогов из пула (без повтора, в случайном порядке). */
export function pickRandomSyllableKeys(count = 8): SyllableKeyData[] {
  const shuffled = [...SYLLABLE_POOL].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, count);
  return picked.map((syllable, i) => ({
    kind: 'syllable',
    syllable,
    note: PIANO_NOTES[i].note,
    frequency: PIANO_NOTES[i].frequency,
    color: PIANO_KEY_COLORS[i],
  }));
}

/** Фиксированные 8 слогов (для обратной совместимости и первого кадра). */
export const SYLLABLE_KEYS: SyllableKeyData[] = pickRandomSyllableKeys(8);

/** Музыкальные эмодзи для взрыва при нажатии на клавишу. */
export const MUSIC_EMOJIS = ['🎵', '🎶', '🎼', '⭐', '✨', '🎉'];

// ─────────────────────────────────────────────────────────
// Мелодии для режима «Мелодия» (8–12 нот, C4–C5).
// Каждая нота — индекс в PIANO_NOTES (0=До/C4 … 7=До/C5).
// ─────────────────────────────────────────────────────────

export type Melody = {
  id: string;
  title: string;
  /** Индексы нот (0–7) в PIANO_NOTES. */
  notes: number[];
};

export const MELODIES: Melody[] = [
  {
    id: 'karavay',
    title: 'Каравай',
    notes: [0, 0, 1, 0, 4, 3], // До До Ре До Соль Фа
  },
  {
    id: 'dva-gusya',
    title: 'Два весёлых гуся',
    notes: [0, 2, 4, 2, 0, 2, 4, 2], // До Ми Соль Ми До Ми Соль Ми
  },
  {
    id: 'gamma',
    title: 'Гамма',
    notes: [0, 1, 2, 3, 4, 5, 6, 7], // До Ре Ми Фа Соль Ля Си До
  },
];
