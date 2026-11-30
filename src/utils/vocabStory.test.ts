/// <reference types="jest" />
import { VOCAB_WORDS, type VocabWord } from '../data/vocabWords';
import { getVocabAssociation } from '../data/vocabAssociations';
import {
  buildRoundStory,
  STORY_MAX_WORDS,
  storyLineText,
  storyToSpeech,
  type VocabStory,
} from './vocabStory';

const sample = VOCAB_WORDS.slice(0, 6);

describe('сказка-контекст: сборка из слов раунда', () => {
  it('из 6 слов делает сказку максимум из 5 строк, слова без повторов', () => {
    const story = buildRoundStory(sample) as VocabStory;
    expect(story.lines.length).toBeGreaterThan(1);
    expect(story.lines.length).toBeLessThanOrEqual(STORY_MAX_WORDS);
    const ids = new Set(story.lines.map((l) => l.word.id));
    expect(ids.size).toBe(story.lines.length);
  });

  it('каждое слово сказки есть в исходном раунде', () => {
    const story = buildRoundStory(sample) as VocabStory;
    const roundIds = new Set(sample.map((w) => w.id));
    for (const line of story.lines) {
      expect(roundIds.has(line.word.id)).toBe(true);
    }
  });

  it('настроения без повторов внутри одной сказки', () => {
    for (let i = 0; i < 20; i += 1) {
      const story = buildRoundStory(VOCAB_WORDS.slice(0, 5)) as VocabStory;
      const moods = story.lines.map((l) => l.mood);
      expect(new Set(moods).size).toBe(moods.length);
    }
  });

  it('меньше двух слов - сказки нет', () => {
    expect(buildRoundStory([])).toBeNull();
    expect(buildRoundStory([VOCAB_WORDS[0]])).toBeNull();
  });

  it('фраза непустая у каждой строки; у слов базы - из ассоциаций', () => {
    const story = buildRoundStory(VOCAB_WORDS.slice(0, 5)) as VocabStory;
    for (const line of story.lines) {
      expect(line.phrase.length).toBeGreaterThan(0);
      const association = getVocabAssociation(line.word.word);
      if (association) {
        expect(line.phrase).toBe(association.phrase);
      }
    }
  });

  it('пользовательское слово без ассоциации - общая фраза-фолбэк', () => {
    const custom: VocabWord = { id: 'custom-1', word: 'ёлки-палки', grade: 0, tricky: [0], custom: true };
    const story = buildRoundStory([custom, VOCAB_WORDS[0]]) as VocabStory;
    const line = story.lines.find((l) => l.word.id === 'custom-1');
    expect(line?.phrase).toContain('хитрая буква');
  });

  it('озвучка включает слова и фразы, опенинг и концовку', () => {
    const story = buildRoundStory(VOCAB_WORDS.slice(0, 3)) as VocabStory;
    const speech = storyToSpeech(story);
    expect(speech).toContain(story.opener);
    for (const line of story.lines) {
      expect(speech).toContain(line.word.word);
      expect(speech).toContain(line.phrase);
    }
    expect(speech).toContain(story.ending);
  });

  it('строка сказки показывает слово с заглавной буквы', () => {
    const story = buildRoundStory(VOCAB_WORDS.slice(0, 2)) as VocabStory;
    const line = story.lines[0];
    expect(storyLineText(line)).toContain(`Слово «${line.word.word.charAt(0).toUpperCase()}`);
  });

  it('20 прогонов - сказка всегда собирается', () => {
    for (let i = 0; i < 20; i += 1) {
      expect(buildRoundStory(VOCAB_WORDS.slice(0, 6))).not.toBeNull();
    }
  });
});
