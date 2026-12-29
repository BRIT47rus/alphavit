import { isAudioPaused, playWordAsset, warmVoiceAssets } from './audioEngine';
import { hasUserGesture } from './firstGesture';
import { getWordAudio, getWordDuration } from './letterAudio';
import { isSoundEnabled, stopWordSound } from './sounds';
import { Speech } from './speech';
import { VOCAB_AUDIO, VOCAB_DURATIONS_MS } from './vocabAudio';
import type { VocabMode } from './vocabGame';

const instructions: Record<VocabMode, string> = {
  insert: 'Вставь пропущенную букву.',
  corrector: 'Найди правильное написание слова.',
  assemble: 'Собери слово.',
  dictation: 'Слушай и напиши слово.',
};
const options = { language: 'ru-RU', pitch: 1.05, rate: 0.9 } as const;

let version = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

export function stopVocabVoice() {
  version++;
  clearTimeout(timer);
  stopWordSound();
  void Speech.stop();
}

/** Задание: инструкция → слово. Карточка: слово → ассоциация.
 * Повтор и уход отменяют также отложенный старт и незавершённую загрузку. */
export function speakVocabWord(
  word: string,
  { mode, hint, delay = 0 }: { mode?: VocabMode; hint?: string; delay?: number } = {},
) {
  if (!hasUserGesture()) return;
  stopVocabVoice();
  const id = version;
  const active = () => id === version && isSoundEnabled() && !isAudioPaused() && hasUserGesture();
  const source = VOCAB_AUDIO[word] ?? getWordAudio(word);
  const duration = VOCAB_DURATIONS_MS[word] ?? getWordDuration(word);
  const instruction = mode && instructions[mode];

  function fallback() {
    if (active()) Speech.speak([word, hint].filter(Boolean).join('. '), options);
  }

  async function play(asset: number, ms: number) {
    if (!active()) return;
    try {
      // Прогрев не запускает звук. Проверяем отмену, пока файл ещё в сети.
      let ready = false;
      await warmVoiceAssets('word', [asset], (ok) => {
        ready = ok;
      });
      if (!active()) return;
      if (!ready || !(await playWordAsset(asset))) return fallback();
      if (hint && active()) {
        timer = setTimeout(() => {
          if (active()) Speech.speak(hint, options);
        }, ms + 100);
      }
    } catch {
      fallback();
    }
  }

  function start() {
    if (!active()) return;
    if (source == null || !duration) {
      // Свои слова и пробелы в словаре читаются одной фразой, как раньше.
      const text = [instruction, word + '.', hint].filter(Boolean).join(' ');
      Speech.speak(text, options);
      return;
    }
    if (!instruction) return void play(source, duration);
    // У синтезатора нет гарантированной длительности. Ждём реального конца.
    let started = false;
    const next = () => {
      if (started || !active()) return;
      started = true;
      void play(source, duration);
    };
    Speech.speak(instruction, { ...options, onDone: next, onError: next });
  }
  if (delay) timer = setTimeout(start, delay);
  else start();
}
