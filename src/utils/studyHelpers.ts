import AsyncStorage from '@react-native-async-storage/async-storage';

export type Schedule = (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;

export const MIN_TAP = 44;

export async function saveJson(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

/** DEV-предупреждение: записи нет - тишина, TTS-подмены нет (решение владельца). */
// 2026-12-08: kinds += 'syllable' | 'verse' (экран «Поезд слов» рапортует
// как build-word локальным колбэком раньше; union расширен, вызовы-соседи
// не менялись - параметр только расширился).
export function reportMissingVoice(
  kind: 'letter' | 'word' | 'syllable' | 'action' | 'verse' | 'rhyme',
  key: string,
): void {
  if (__DEV__) console.warn(`[study] нет mp3: ${kind}/${key}`);
}
