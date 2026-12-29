import { playSound, type AudioKey } from './audioEngine';

// ─────────────────────────────────────────────────────────
// Тонкая обёртка над audioEngine: единая точка вызова эффектов.
// Имена 1:1 с ключами движка; громкости/варианты - в SOUND_PARAMS.
// ─────────────────────────────────────────────────────────

export type SoundName = AudioKey;

/** Имена → ключи аудио-движка (1:1). */
const AUDIO_KEYS: Record<SoundName, AudioKey> = {
  click: 'click',
  correct: 'correct',
  wrong: 'wrong',
  star: 'star',
  win: 'win',
  bonk: 'bonk',
  chomp: 'chomp',
  magic: 'magic',
  step: 'step',
  rustle: 'rustle',
  snowStep: 'snowStep',
  jump: 'jump',
  bone: 'bone',
  sniff: 'sniff',
  dogAlert: 'dogAlert',
  // Новые SFX для улучшений лабиринта
  letter_vowel: 'letter_vowel',   // сбор гласной
  letter_consonant: 'letter_consonant', // сбор согласной
  secret_passage: 'secret_passage', // активация секретного прохода
  powerup_slow: 'powerup_slow', // Slow Motion эффект
  powerup_freeze: 'powerup_freeze', // Freeze Dog эффект
  pet: 'pet', // мурр при поглаживании котика
  whoosh: 'whoosh', // портал
  bonus: 'bonus', // награда-наклейка
};

/**
 * Проиграть эффект. Тихо молчит, если движок недоступен или вкладка
 * свёрнута (пауза в audioEngine).
 */
export function playSfx(name: SoundName): void {
  playSound(AUDIO_KEYS[name]);
}