// ─────────────────────────────────────────────────────────
// EN-версия (2026-11-23): записи слогов пустые.
// Слоги английских слов (match3, memory) озвучивает TTS en-US — фолбэк
// в utils/sounds.ts (playSyllableSound).
// Когда появятся записи (en-game/docs/VOICING.md): положить mp3 в
// en-game/assets/audio/en/syllables/ и заполнить карту:
//   SYLLABLE_AUDIO['but'] = require('../../assets/audio/en/syllables/but.mp3')
// ─────────────────────────────────────────────────────────

export const SYLLABLE_AUDIO: Record<string, number> = {};

/** Длительности записей слогов в мс — пусто, пока нет записей (TTS-оценка). */
export const SYLLABLE_DURATIONS_MS: Record<string, number> = {};

/** Есть ли для слога записанный аудиофайл (иначе — TTS fallback). */
export function hasSyllableAudio(syllable: string): boolean {
  return syllable in SYLLABLE_AUDIO;
}

/** Asset-модуль аудио слога или undefined, если файла нет. */
export function getSyllableAudio(syllable: string): number | undefined {
  return SYLLABLE_AUDIO[syllable.trim().toLowerCase()];
}

/** Длительность записи слога в мс (0 — записи нет, TTS-оценка). */
export function getSyllableDuration(syllable: string): number {
  return SYLLABLE_DURATIONS_MS[syllable.trim().toLowerCase()] ?? 0;
}

