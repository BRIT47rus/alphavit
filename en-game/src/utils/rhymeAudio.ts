// ─────────────────────────────────────────────────────────
// EN-версия (2026-11-23): записи стихов букв пустые.
// Стихи EN-алфавита (русские тексты про английские буквы, RHYMES в
// data/alphabet.ts) читает TTS ru-RU — RhymeModal уходит в TTS, когда
// playRhymeSound вернул false.
// Когда появятся записи (en-game/docs/VOICING.md): положить mp3 в
// en-game/assets/audio/en/rhymes/ и заполнить карту:
//   RHYME_AUDIO[letter] = require('../../assets/audio/en/rhymes/a.mp3')
// ─────────────────────────────────────────────────────────

export const RHYME_AUDIO: Record<string, number> = {};

/** Длительности записей стихов в мс — пусто, пока нет записей (TTS-оценка). */
export const RHYME_DURATIONS_MS: Record<string, number> = {};

/** Asset-модуль аудио стиха буквы или null, если файла нет (TTS fallback). */
export function getRhymeAudio(letter: string): number | null {
  return RHYME_AUDIO[letter] ?? null;
}

