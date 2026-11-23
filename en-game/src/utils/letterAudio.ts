// ─────────────────────────────────────────────────────────
// EN-версия (2026-11-23): карты записей букв/слов ПУСТЫЕ.
// Английские буквы и слова озвучиваются TTS (en-US) — см. `utils/sounds.ts`
// (playLetterSound / playWordSound) и `utils/voiceSequence.ts`.
// Записей в en-game/assets/audio/en/ пока нет; когда владелец их запишет,
// заполнить карты ниже по схеме из `docs/VOICING.md`:
//   LETTER_AUDIO[letter] = require('../../assets/audio/en/letters/a.mp3')
//   WORD_AUDIO[word]     = require('../../assets/audio/en/words/apple.mp3')
// и перенести TTS-фолбэки на записи (behavior как в русской версии).
//
// require() возвращает номер bundled-модуля; на web Metro отдаёт ассет
// по URL, на native — по модулю expo-asset.
// ─────────────────────────────────────────────────────────

export const LETTER_AUDIO: Record<string, number> = {};

export const WORD_AUDIO: Record<string, number> = {};

/** Есть ли для буквы записанный аудиофайл (иначе — TTS fallback). */
export function hasLetterAudio(letter: string): boolean {
  return letter in LETTER_AUDIO;
}

/** Asset-модуль аудио буквы или null, если файла нет. */
export function getLetterAudio(letter: string): number | null {
  return LETTER_AUDIO[letter] ?? null;
}

/** Asset-модуль аудио слова или null, если файла нет. */
export function getWordAudio(word: string): number | null {
  return WORD_AUDIO[normalizeWordKey(word)] ?? null;
}

/**
 * Ключ карты слов: нижний регистр, без случайных пробелов по краям.
 * `WORD_AUDIO` заполняется ключами из `LETTER_VARIANTS[...].word` — там слова
 * с заглавной буквы («Apple»), поэтому нормализация обязательна.
 */
function normalizeWordKey(word: string): string {
  return word.trim().toLowerCase();
}

/** Длительность записи слова в мс (0 — записи нет; вызывающий берёт запас). */
export function getWordDuration(word: string): number {
  return WORD_DURATIONS_MS[normalizeWordKey(word)] ?? 0;
}

/**
 * Длительности записей букв в мс. EN-версия: записей нет — карта пустая,
 * TTS-фолбэк длится по оценке (см. voiceSequence.stepDuration).
 * Когда появятся записи — заполнять по ffprobe (округление вверх до 50 мс).
 */
export const LETTER_DURATIONS_MS: Record<string, number> = {};

/**
 * Длительности записей слов в мс. EN-версия: записей нет — карта пустая.
 * Кто читает: `game.tsx` (запас, пока задание следующего раунда не заговорит)
 * и `missing-letter.tsx` (задержка фразы «Какая буква потерялась?» после
 * слова-награды) — пустая карта даёт дефолтную оценку вместо измеренной.
 */
export const WORD_DURATIONS_MS: Record<string, number> = {};
