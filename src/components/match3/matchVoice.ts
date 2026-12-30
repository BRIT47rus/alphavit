import { getWordAudio } from '../../utils/letterAudio';
import type { VoiceStep } from '../../utils/voiceSequence';

/** На поле — буква и слово, при повторе из коллекции — чтение по слогам. */
export function matchVoice(tile: { letter: string; word: string; syllables: string[] }, repeat: boolean): VoiceStep[] {
  const result: VoiceStep[] = [];
  if (repeat) result.push({ kind: 'action', key: 'bukva' });
  result.push({ kind: 'letter', letter: tile.letter });
  if (!repeat && getWordAudio(tile.word) != null) return [...result, { kind: 'word', word: tile.word }];
  for (const part of tile.syllables) {
    // Разделительный твёрдый знак в «подъезд» не образует звука.
    const text = part === 'ЪЕЗД' ? 'ЕЗД' : part;
    result.push(text.length === 1 ? { kind: 'letter', letter: text } : { kind: 'syllable', text });
  }
  return result;
}
