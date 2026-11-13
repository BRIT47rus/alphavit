import { APP_THEME } from '../utils/theme';

// ─────────────────────────────────────────────────────────
// Данные «Пианино» (letter-piano, 2026-11-13): 8 клавиш — гласные
// А, Е, И, О, У, Ы, Э, Ю на одной октаве C4–C5.
//
// Почему 8: для 2–7 лет одна октава белых клавиш — «как пианино», без
// чёрных (диезы/бемоли) и хроматики. Ё и Я убраны — составные (Й+О, Й+А),
// оставлены самые «поющиеся» гласные.
//
// Ноты — СИНТЕЗ (audioEngine.playTone, Web Audio API), не mp3:
// 8 файлов не пишем, питч/длительность меняются кодом.
// Озвучка буквы — записанные mp3 (LETTER_AUDIO, 33/33 — все 8 гласных есть).
// ─────────────────────────────────────────────────────────

export type PianoKeyData = {
  /** Гласная буква на клавише (регистр — как в LETTER_AUDIO). */
  letter: string;
  /** Имя ноты по-русски — для accessibilityLabel («Клавиша А, нота до»). */
  note: string;
  /** Частота в Гц: C4=261.63 … C5=523.25. */
  frequency: number;
  /** Цвет клавиши (токен темы). */
  color: string;
};

/**
 * Цвета клавиш — радуга из токенов темы (по одному на клавишу).
 *
 * НЕ LETTER_COLORS[letter]: та палитра красит гласные по остатку
 * `index % 5`, и на 8 гласных даёт 5 красных/2 оранжевых/1 золотую
 * клавишу («А» и «Е» — соседние одинаковые). «Радужный ксилофон»
 * (рекомендация R5) требует различимых соседей — цвета берём
 * РАЗНЫМИ токенами APP_THEME, hex в экран не попадает (правило
 * дизайн-системы). Буква на клавише — `textOnAccent`: по контракту
 * LETTER_COLORS тёмный текст проходит на всех подложках (3.9–9.5:1).
 */
export const PIANO_KEYS: PianoKeyData[] = [
  { letter: 'А', note: 'до', frequency: 261.63, color: APP_THEME.accentRed },
  { letter: 'Е', note: 'ре', frequency: 293.66, color: APP_THEME.accentTangerine },
  { letter: 'И', note: 'ми', frequency: 329.63, color: APP_THEME.accentGold },
  { letter: 'О', note: 'фа', frequency: 349.23, color: APP_THEME.accentGreen },
  { letter: 'У', note: 'соль', frequency: 392.0, color: APP_THEME.accentCyan },
  { letter: 'Ы', note: 'ля', frequency: 440.0, color: APP_THEME.accentBlue },
  { letter: 'Э', note: 'си', frequency: 493.88, color: APP_THEME.accentPurple },
  { letter: 'Ю', note: 'до (выше)', frequency: 523.25, color: APP_THEME.accentRose },
];

/** Быстрый поиск клавиши по букве (задание «Сыграй»). */
export const PIANO_KEY_BY_LETTER: Record<string, PianoKeyData> = Object.fromEntries(
  PIANO_KEYS.map((k) => [k.letter, k]),
);

/**
 * Задание «Сыграй»: случайные 3 буквы без повтора ПОДРЯД (А-А-О сложно
 * для малыша — соседние одинаковые не различить; О-А-О — ок, это задание
 * на поиск, не на память).
 */
export function buildSequence(count = 3): string[] {
  const seq: string[] = [];
  while (seq.length < count) {
    const next = PIANO_KEYS[Math.floor(Math.random() * PIANO_KEYS.length)].letter;
    if (seq.length === 0 || seq[seq.length - 1] !== next) seq.push(next);
  }
  return seq;
}

/** Сколько нот подряд (без паузы > 2 с) дают «ты музыкант». */
export const MUSICIAN_STREAK = 10;
