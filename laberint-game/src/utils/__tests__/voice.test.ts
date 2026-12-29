import { describe, expect, it, jest } from '@jest/globals';
import { LEVELS } from '../../data/levels';
import { playSpeech } from '../audioEngine';
import { playHintVoice, playLetterVoice, playMission, playSyllableVoice, playVictoryVoice } from '../voice';
import { splitSyllables } from '../wordMazeEngine';

jest.mock('../audioEngine', () => ({ playSpeech: jest.fn(), stopSpeech: jest.fn() }));

describe('Записи для заданий', () => {
  const last = () => {
    const calls = jest.mocked(playSpeech).mock.calls;
    return calls[calls.length - 1]![0];
  };
  it('для каждой буквы в словах есть голос, включая Ы', () => {
    for (const letter of new Set(LEVELS.map(l => l.word.toUpperCase()).join(''))) {
      playLetterVoice(letter);
      expect(last()[0]).toBeDefined();
      playHintVoice(letter);
      expect(last()).toHaveLength(2);
      expect(last()).not.toContain(undefined);
    }
  });
  it('задание и похвала передают две записи одной последовательностью', () => {
    for (const { slug, number } of LEVELS) {
      playMission(slug);
      const mission = last();
      playVictoryVoice(slug, number);
      const victory = last();
      expect(mission).toHaveLength(2);
      expect(mission).not.toContain(undefined);
      expect(victory[0]).toBeDefined();
      expect(victory[1]).toBe(mission[1]);
    }
  });
  it('для последнего слога есть запись слога или целого слова', () => {
    for (const { slug, word } of LEVELS) {
      const syllables = splitSyllables(word);
      expect(playSyllableVoice(syllables[syllables.length - 1]!, slug)).toBe(true);
    }
    expect(playSyllableVoice('пинг')).toBe(false);
  });
});
