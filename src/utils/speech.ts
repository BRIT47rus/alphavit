import { AppState } from 'react-native';
import * as ExpoSpeech from 'expo-speech';
import { isSoundEnabled } from './sounds';

// ─────────────────────────────────────────────────────────
// Единая точка озвучки (TTS).
//
// Родительский тумблер «Включить озвучку» (`Settings.soundEnabled`) должен
// глушить и голос, а не только эффекты: раньше выключенный звук оставлял
// expo-speech говорящим, и настройка врала («Голос читает буквы и слова»).
//
// Экраны импортируют `Speech` отсюда — API тот же (`speak`/`stop`),
// поэтому вызовы на местах не меняются:
//     import { Speech } from '../utils/speech';
//
// `stop()` работает всегда: прервать уже начатую фразу нужно и при
// выключенном звуке (уход с экрана, реклама, пауза платформы).
// ─────────────────────────────────────────────────────────

export const Speech = {
  speak(text: string, options?: ExpoSpeech.SpeechOptions): void {
    // Кэш настроек прогревается в _layout до первого экрана,
    // поэтому синхронной проверки достаточно (см. AGENTS: звук).
    if (!isSoundEnabled()) return;
    ExpoSpeech.speak(text, options);
  },

  stop(): Promise<void> {
    return ExpoSpeech.stop();
  },
};

let lifecycleInstalled = false;

/**
 * Свернуть вкладку / уйти в фон — голос обязан замолчать.
 *
 * Эффекты глушит `audioEngine` по тому же событию (`pauseAudio('hidden')`),
 * но TTS живёт в expo-speech и раньше продолжал читать букву уже без ребёнка:
 * вернувшись, он слышал середину давно закончившегося задания.
 *
 * Ставится один раз из `_layout` (как `initAudio`). Возврат во вкладку ничего
 * не возобновляет: фраза короткая, а новую игру/букву ребёнок выберет сам.
 */
export function initSpeechLifecycle(): void {
  if (lifecycleInstalled) return;
  lifecycleInstalled = true;

  AppState.addEventListener('change', (state) => {
    if (state === 'active') return;
    void ExpoSpeech.stop();
  });
}
