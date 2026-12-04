import { AppState } from 'react-native';
import * as ExpoSpeech from 'expo-speech';
import { getLang } from '../i18n/language';
import { isSoundEnabled } from './sounds';
import { duckMusic, unduckMusic } from './musicPlayer';
import { checkVoiceGesture } from './phantomAudioGuard';

// ─────────────────────────────────────────────────────────
// Единая точка озвучки (TTS).
//
// Родительский тумблер «Включить озвучку» (`Settings.soundEnabled`) должен
// глушить и голос, а не только эффекты: раньше выключенный звук оставлял
// expo-speech говорящим, и настройка врала («Голос читает буквы и слова»).
//
// Экраны импортируют `Speech` отсюда - API тот же (`speak`/`stop`),
// поэтому вызовы на местах не меняются:
//     import { Speech } from '../utils/speech';
//
// `stop()` работает всегда: прервать уже начатую фразу нужно и при
// выключенном звуке (уход с экрана, реклама, пауза платформы).
//
// Ducking музыки: каждая фраза на время речи приглушает фоновую музыку
// (musicPlayer.duckMusic / unduckMusic). Обёртка здесь, а не на местах
// вызова, - экраны не знают про музыку вообще. Подсчёт активных фраз -
// счётчиком: быстрые тапы по буквам дают stop()+speak() внахлёст, и
// unduck от прерванной фразы не должен глушить duck новой.
// ─────────────────────────────────────────────────────────

/** Сколько фраз сейчас говорит (налагаются при быстрых тапах ребёнка). */
let activeUtterances = 0;
/** Страховка: TTS-движок не отдал ни onDone, ни onStopped, ни onError -
 *  музыка не должна остаться приглушённой навсегда. */
let duckResetTimer: ReturnType<typeof setTimeout> | null = null;
const DUCK_MAX_MS = 30_000;

function duckForSpeech(): void {
  activeUtterances += 1;
  duckMusic();
  if (duckResetTimer) clearTimeout(duckResetTimer);
  duckResetTimer = setTimeout(() => {
    duckResetTimer = null;
    if (activeUtterances > 0) {
      activeUtterances = 0;
      unduckMusic();
    }
  }, DUCK_MAX_MS);
}

function unduckForSpeech(): void {
  activeUtterances = Math.max(0, activeUtterances - 1);
  if (activeUtterances === 0) {
    if (duckResetTimer) {
      clearTimeout(duckResetTimer);
      duckResetTimer = null;
    }
    unduckMusic();
  }
}

/** Общий выход в expo-speech: ducking + проброс колбэков вызывающего. */
function speakUtterance(
  text: string,
  options: ExpoSpeech.SpeechOptions | undefined,
  language: string | undefined,
): void {
  duckForSpeech();
  ExpoSpeech.speak(text, {
    ...options,
    language,
    onDone: () => {
      unduckForSpeech();
      options?.onDone?.();
    },
    onStopped: () => {
      unduckForSpeech();
      options?.onStopped?.();
    },
    onError: (e: Error) => {
      unduckForSpeech();
      options?.onError?.(e);
    },
  });
}

export const Speech = {
  speak(text: string, options?: ExpoSpeech.SpeechOptions): void {
    // Кэш настроек прогревается в _layout до первого экрана,
    // поэтому синхронной проверки достаточно (см. AGENTS: звук).
    if (!isSoundEnabled()) return;
    // EN-режим: русский текст не синтезируем - русские фразы уже записаны,
    // а английский голос читал бы кириллицу бессмысленно
    if (getLang() === 'en' && /[а-яё]/i.test(text)) return;
    checkVoiceGesture('tts', text);

    // EN-режим: голос всегда английский, русские опции вызовов игнорируем
    speakUtterance(text, options, getLang() === 'en' ? 'en-US' : options?.language);
  },

  /**
   * Русская фраза, которая обязана прозвучать и в EN-режиме: перевод
   * английского слова (задача владельца 2026-11-24, ruWordAudio.ts).
   * Обход гейта «EN: русский TTS молчит» + принудительный ru-RU.
   * Зовут только playRuWordSound и шаг { kind: 'ru' } voiceSequence -
   * экраны напрямую не используют.
   */
  speakRussian(text: string): void {
    if (!isSoundEnabled()) return;
    checkVoiceGesture('tts', text);
    speakUtterance(text, { language: 'ru-RU', pitch: 1.1, rate: 0.9 }, 'ru-RU');
  },

  stop(): Promise<void> {
    // onStopped активной фразы сработает и снимет ducking сам.
    return ExpoSpeech.stop();
  },
};

let lifecycleInstalled = false;

/**
 * Свернуть вкладку / уйти в фон - голос обязан замолчать.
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
    // Стоп голоса через обёртку: onStopped активной фразы снимет ducking.
    void Speech.stop();
    // lifecycle-пауза сбрасывает ducking, иначе счётчик не уменьшается колбэками:
    // при уходе в фон expo-speech может не отдать onStopped (фраза убита), и
    // музыка осталась бы приглушённой до 30-секундной страховки.
    activeUtterances = 0;
    if (duckResetTimer) {
      clearTimeout(duckResetTimer);
      duckResetTimer = null;
    }
    unduckMusic();
  });
}
