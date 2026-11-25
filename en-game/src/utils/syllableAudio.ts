// ─────────────────────────────────────────────────────────
// Записи слогов (assets/audio/en/syllables/) - схема и полный список
// файлов (76 шт): en-game/docs/VOICING.md § 4.
// Ключ - слог строчными ('ap', 'ple'…). Карта пуста, пока владелец
// не запишет файлы; до тех пор playSyllableSound (utils/sounds.ts)
// играет слог TTS en-US, односложные «слоги» (= целое слово) - записью
// слова из WORD_AUDIO, одинарные гласные - записью буквы.
// ─────────────────────────────────────────────────────────

export const SYLLABLE_AUDIO: Record<string, number> = {};

/** Длительности записей слогов в мс - пусто, пока нет записей (TTS-оценка). */
export const SYLLABLE_DURATIONS_MS: Record<string, number> = {};

/** Есть ли для слога записанный аудиофайл (иначе - TTS fallback). */
export function hasSyllableAudio(syllable: string): boolean {
  return syllable in SYLLABLE_AUDIO;
}

/** Asset-модуль аудио слога или undefined, если файла нет. */
export function getSyllableAudio(syllable: string): number | undefined {
  return SYLLABLE_AUDIO[syllable.trim().toLowerCase()];
}

/** Длительность записи слога в мс (0 - записи нет, TTS-оценка). */
export function getSyllableDuration(syllable: string): number {
  return SYLLABLE_DURATIONS_MS[syllable.trim().toLowerCase()] ?? 0;
}

