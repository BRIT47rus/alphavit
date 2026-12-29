import { releaseSyllable } from '../../utils/audioEngine';
import { playSyllableSound, stopSyllableSound } from '../../utils/sounds';
import { releaseOffset, sustainedSyllables } from './sustain';

// Палец меняет положение машинки. Звук идёт по аудиочасам даже при
// паузе в движении, развороте или низкой частоте кадров.
export function startRoadVoice(syllable: string) {
  const take = sustainedSyllables[syllable];
  let finished = false;
  let cancelled = false;
  let release: (() => void) | undefined;
  let fade: (() => void) | undefined;
  if (take) {
    void playSyllableSound(syllable, {
      source: take.source,
      prepare(context, node, buffer, gain) {
        // Если загрузка заняла всю поездку, играем только конец слога.
        if (cancelled) return buffer.duration;
        if (finished) return take.release;
        // Web Audio вправе отсоединить исходный массив при node.start().
        const samples = buffer.getChannelData(0).slice();
        const start = context.currentTime;
        node.loopStart = take.start;
        node.loopEnd = take.end;
        node.loop = true;
        release = () => {
          const offset = releaseOffset(take, context.currentTime - start, samples, buffer.sampleRate);
          releaseSyllable(node, offset);
        };
        fade = () => {
          const now = context.currentTime;
          gain.gain.setValueAtTime(1, now);
          gain.gain.linearRampToValueAtTime(0, now + .02);
          node.stop(now + .025);
        };
        return 0;
      },
    });
  }
  return {
    finish() {
      if (finished || cancelled) return;
      finished = true;
      if (take) release?.();
      else void playSyllableSound(syllable);
    },
    cancel() {
      if (finished || cancelled) return;
      cancelled = true;
      if (fade) fade();
      else stopSyllableSound();
    },
  };
}
