import { playSound, type AudioKey } from './audioEngine';

// ─────────────────────────────────────────────────────────
// Тонкая обёртка над audioEngine: единая точка вызова эффектов.
// Голосовых записей и TTS в «Лабиринтах» нет (решение владельца
// 2026-12-04) - только музыка (musicPlayer) и эти лёгкие SFX.
//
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
  // Поверхности
  slide_ice: 'slide_ice',   // скольжение по льду
  splash_mud: 'splash_mud', // шаг в грязь
  trampoline: 'trampoline', // отскок от трамплина
};

/**
 * Проиграть эффект. Тихо молчит, если движок недоступен или вкладка
 * свёрнута (пауза в audioEngine).
 */
export function playSfx(name: SoundName): void {
  playSound(AUDIO_KEYS[name]);
}
