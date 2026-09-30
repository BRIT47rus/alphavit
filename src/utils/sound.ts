import * as Speech from 'expo-speech';
import { AudioPlayer, createAudioPlayer } from 'expo-audio';

// Здесь указываете свои записанные файлы.
// Что закомментировано — для того звука используется TTS.
export const SOUND_FILES: { [key: string]: any } = {
  // 'ма': require('../assets/audio/ma.mp3'),
  па: require('@/assets/audio/pa.mp3'),
  // 'ба': require('../assets/audio/ba.mp3'),
  // 'ры': require('../assets/audio/ry.mp3'),
  // 'лу': require('../assets/audio/lu.mp3'),
  // 'на': require('../assets/audio/na.mp3'),
  // 'ру': require('../assets/audio/ru.mp3'),
  // 'ка': require('../assets/audio/ka.mp3'),
  // 'но': require('../assets/audio/no.mp3'),
  // 'га': require('../assets/audio/ga.mp3'),
  // 'го': require('../assets/audio/go.mp3'),
  // 'ра': require('../assets/audio/ra.mp3'),
  // 'во': require('../assets/audio/vo.mp3'),
  // 'да': require('../assets/audio/da.mp3'),
  // 'зи': require('../assets/audio/zi.mp3'),
  // 'ли': require('../assets/audio/li.mp3'),
  // 'са': require('../assets/audio/sa.mp3'),
  // 'ко': require('../assets/audio/ko.mp3'),
  // 'за': require('../assets/audio/za.mp3'),
  // 'ро': require('../assets/audio/ro.mp3'),
  // 'со': require('../assets/audio/so.mp3'),
  // 'ва': require('../assets/audio/va.mp3'),
  // 'ки': require('../assets/audio/ki.mp3'),
  // 'ча': require('../assets/audio/cha.mp3'),
  // 'све': require('../assets/audio/sve.mp3'),
  // 'ре': require('../assets/audio/re.mp3'),
  // 'се': require('../assets/audio/se.mp3'),
  // 'ло': require('../assets/audio/lo.mp3'),
  // 'мо': require('../assets/audio/mo.mp3'),
  // 'не': require('../assets/audio/ne.mp3'),
  // 'бо': require('../assets/audio/bo.mp3'),
  // 'ши': require('../assets/audio/shi.mp3'),
  // 'ца': require('../assets/audio/ca.mp3'),
  // 'бан': require('../assets/audio/ban.mp3'),
  // 'кар': require('../assets/audio/kar.mp3'),
  // 'ти': require('../assets/audio/ti.mp3'),
  // 'молодец': require('../assets/audio/molodec.mp3'),
};

const playerCache: { [key: string]: AudioPlayer } = {};

/** Есть ли записанный файл для этого ключа */
export function hasSound(key: string): boolean {
  return !!SOUND_FILES[key];
}

/** Воспроизвести записанный файл. Возвращает true, если файл был и проигрался. */
export async function playSound(key: string): Promise<boolean> {
  const file = SOUND_FILES[key];
  if (!file) return false;
  try {
    let player = playerCache[key];
    if (!player) {
      player = createAudioPlayer(file);
      playerCache[key] = player;
    }
    player.seekTo(0);
    player.play();
    return true;
  } catch (e) {
    console.warn('playSound error:', e);
    return false;
  }
}

/** Остановить все играющие звуки */
export function stopAllSounds() {
  Object.values(playerCache).forEach((p) => {
    try {
      p.pause();
    } catch {}
  });
}

/**
 * Универсальная функция: если есть записанный файл — играем его,
 * иначе используем TTS.
 */
export async function speakOrPlay(
  key: string,
  speechOptions?: Speech.SpeechOptions,
): Promise<void> {
  const played = await playSound(key);
  if (!played) {
    Speech.speak(key, speechOptions);
  }
}
