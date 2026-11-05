// ─────────────────────────────────────────────────────────
// Аудио СТИХОВ «Кубики Зайцева» (assets/audio/styhi_zaitsev/,
// набор 2026-11-05, 13 записей).
//
// Ключ — слово в нижнем регистре (word.text.toLowerCase() из
// zaitsevData.ts), файл — транслит slug'а слова (тот же, что в
// bukvi/words/ и styhi_words/), но ТЕКСТЫ свои: стихи
// zaitsevData.ts не совпадают с buildWords.ts (12 из 13 — другие
// двустишия, «кот» в build-word отсутствует вовсе), поэтому
// assets/audio/styhi_words/ (verseAudio.ts) на этом экране НЕ
// используется.
//
// Формат: mp3 44.1 кГц моно 192 кбит/с, двустишия 3.44–4.64 с
// (ffprobe 2026-11-05, округление вверх до 50 мс). Играют через
// playVerseZaitsevAsset (свой канал verseZaitsevChannel: стих не
// обрывает букву/слово/фразу/слог) на громкости 1, rate 1 — в
// SOUND_PARAMS НЕ вносятся, это записи «голоса».
//
// Не путать: assets/audio/styhi/ — стихи на БУКВЫ Алфавита
// (rhymeAudio.ts, study); styhi_words/ — на слова build-word
// (verseAudio.ts, build-word).
// ─────────────────────────────────────────────────────────

/** Записи стихов: ключ = слово в нижнем регистре, файл — assets/audio/styhi_zaitsev/. */
export const VERSE_ZAITSEV_AUDIO: Record<string, number> = {
  'ёжик': require('../../assets/audio/styhi_zaitsev/ejik.mp3'),
  'заяц': require('../../assets/audio/styhi_zaitsev/zayaz.mp3'),
  'кот': require('../../assets/audio/styhi_zaitsev/kot.mp3'),
  'корова': require('../../assets/audio/styhi_zaitsev/korova.mp3'),
  'лимон': require('../../assets/audio/styhi_zaitsev/limon.mp3'),
  'медведь': require('../../assets/audio/styhi_zaitsev/medved.mp3'),
  'мышка': require('../../assets/audio/styhi_zaitsev/mishka.mp3'),
  'облако': require('../../assets/audio/styhi_zaitsev/oblako.mp3'),
  'петух': require('../../assets/audio/styhi_zaitsev/petuh.mp3'),
  'ракета': require('../../assets/audio/styhi_zaitsev/raketa.mp3'),
  'рыба': require('../../assets/audio/styhi_zaitsev/ryba.mp3'),
  'сова': require('../../assets/audio/styhi_zaitsev/sova.mp3'),
  'яблоко': require('../../assets/audio/styhi_zaitsev/yabloko.mp3'),
};

/** Длительности стихов в мс (ffprobe 2026-11-05, округление вверх до 50).
 *  Нет ключа → оценка 4500 мс (среднее двустишие). */
export const VERSE_ZAITSEV_DURATIONS_MS: Record<string, number> = {
  'ёжик': 4000, // ejik.mp3 4.00
  'заяц': 3450, // zayaz.mp3 3.44
  'кот': 3800, // kot.mp3 3.76
  'корова': 4250, // korova.mp3 4.24
  'лимон': 3950, // limon.mp3 3.92
  'медведь': 4250, // medved.mp3 4.24
  'мышка': 3800, // mishka.mp3 3.76
  'облако': 3950, // oblako.mp3 3.92
  'петух': 4650, // petuh.mp3 4.64
  'ракета': 4100, // raketa.mp3 4.08
  'рыба': 3800, // ryba.mp3 3.76
  'сова': 3950, // sova.mp3 3.92
  'яблоко': 4350, // yabloko.mp3 4.32
};

/** Есть ли запись стиха (регистр не важен: 'мышка' и 'МЫШКА' — одно и то же). */
export function hasVerseZaitsevAudio(word: string): boolean {
  return word.toLowerCase() in VERSE_ZAITSEV_AUDIO;
}

/** Asset-модуль записи стиха или null, если записи нет. */
export function getVerseZaitsevAudio(word: string): number | null {
  return VERSE_ZAITSEV_AUDIO[word.toLowerCase()] ?? null;
}

/**
 * Длительность записи стиха в мс — для цепочек «стих → следующий звук».
 * Нет записи (тишина) → 4500 мс, оценка среднего двустишия набора.
 */
export function getVerseZaitsevDuration(word: string): number {
  return VERSE_ZAITSEV_DURATIONS_MS[word.toLowerCase()] ?? 4500;
}
