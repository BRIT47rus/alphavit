import * as Haptics from 'expo-haptics';
import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import { getSettings } from './storage';

// ─────────────────────────────────────────────────────────
// Звуковые файлы. Положите свои mp3 в assets/sounds/ и раскомментируйте.
// Пока файлов нет — работает только вибрация.
// ─────────────────────────────────────────────────────────
const SOUND_FILES: { [key: string]: any } = {
  // click:    require('../assets/sounds/click.mp3'),
  // correct:  require('../assets/sounds/correct.mp3'),
  // wrong:    require('../assets/sounds/wrong.mp3'),
  // star:     require('../assets/sounds/star.mp3'),
  // win:      require('../assets/sounds/win.mp3'),
  // pop:      require('../assets/sounds/pop.mp3'),
};

export type SoundName = 'click' | 'correct' | 'wrong' | 'star' | 'win' | 'pop';

const players: { [key: string]: AudioPlayer } = {};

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
}

/** Воспроизвести звук. Если файла нет — просто вибрируем (если можно). */
export async function playSfx(name: SoundName) {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return;

  const file = SOUND_FILES[name];

  // Воспроизведение файла, если он есть
  if (file) {
    try {
      let player = players[name];
      if (!player) {
        player = createAudioPlayer(file);
        players[name] = player;
      }
      player.seekTo(0);
      player.play();
    } catch (e) {
      // тихо
    }
  }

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
    }
  } catch {
    // Haptics может не работать на эмуляторе — это нормально
  }
}

export function stopAllSfx() {
  Object.values(players).forEach((p) => {
    try {
      p.pause();
    } catch {}
  });
}
