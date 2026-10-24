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
