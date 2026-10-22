import * as Haptics from 'expo-haptics';
import { getSettings } from './storage';
import { playSound, stopAllSounds, type AudioKey } from './audioEngine';

// ─────────────────────────────────────────────────────────
// Звуковые эффекты приложения.
//
// Сам звук живёт в audioEngine (react-native-audio-api):
// один AudioContext, предзагруженные WAV-буферы, новый source-узел
// на каждое воспроизведение. Здесь — только имена, настройка
// «звук вкл/выкл» и вибрация (она от аудио не зависит).
// ─────────────────────────────────────────────────────────

export type SoundName = 'click' | 'correct' | 'wrong' | 'star' | 'win' | 'pop' | 'bonk';

/** Старые имена → ключи аудио-движка */
const AUDIO_KEYS: Record<SoundName, AudioKey> = {
  click: 'click',
  correct: 'correct',
  wrong: 'wrong',
  star: 'star',
  win: 'win',
  pop: 'pop',
  bonk: 'bonk',
};

/** Загрузить настройки звука один раз (кэш) */
let soundEnabledCache = true;
let soundLoaded = false;

export async function loadSoundSettings() {
  const s = await getSettings();
  soundEnabledCache = s.soundEnabled;
  soundLoaded = true;
}

export function isSoundEnabled() {
  return soundEnabledCache;
}

/** Обновить кэш, если родитель поменял настройки */
export async function refreshSoundSettings() {
  const s = await getSettings();
  soundEnabledCache = s.soundEnabled;
  soundLoaded = true;
}

/** Воспроизвести звук + тактильный отклик. */
export async function playSfx(name: SoundName) {
  if (!soundLoaded) await loadSoundSettings();
  // Родитель выключил звук — молчим (и не вибрируем, как раньше).
  if (!soundEnabledCache) return;

  playSound(AUDIO_KEYS[name]);

  // Вибрация для тактильного отклика
  try {
    switch (name) {
      case 'click':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'correct':
      case 'star':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'wrong':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case 'win':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'pop':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'bonk':
        // «Бонк» о стену — тяжёлый удар (отличается от предупреждения 'wrong')
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
    }
  } catch {
    // Haptics может не работать на эмуляторе — это нормально
  }
}

export function stopAllSfx() {
  stopAllSounds();
}
