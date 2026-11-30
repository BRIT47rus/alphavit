/**
 * «Сказка-контекст» для «Словарных слов» (методика: короткая абсурдная
 * история, объединяющая 4–5 новых слов, запоминается лучше столбика).
 *
 * Формат: слова раунда становятся персонажами сказки и по очереди
 * «хвастаются своим секретом» - фразой-ассоциацией из
 * data/vocabAssociations.ts. Все словарные слова стоят в исходной форме
 * (в кавычках), склоняются только служебные слова - грамматика
 * гарантируется конструкцией.
 *
 * Чистая логика без React/AsyncStorage - покрывается jest-тестами.
 */
import type { VocabWord } from '../data/vocabWords';
import { getVocabAssociation } from '../data/vocabAssociations';
import { shuffle } from './randomize';

/** Настроения-глаголы персонажей (женский род: «слово» → «слово хвасталось»). */
const MOODS = [
  'хвасталось',
  'шептало',
  'мечтало',
  'хихикало',
  'обещало',
  'напоминало',
  'гордилось',
  'подмигивало',
  'болтало без умолку',
  'признавалось',
] as const;

/** Начала и концовки - разбавляют подборку слов. */
const OPENERS = [
  'Жили-были слова',
  'В стране Буквографии жили слова',
  'Однажды слова собрались на чаепитие',
  'В тетради по русскому жили слова',
  'Как-то раз слова встретились на перемене',
] as const;

const ENDINGS = [
  'И с тех пор их все пишут правильно!',
  'Вот такие разговоры ведут слова, когда никто не видит.',
  'И слово запомнилось само собой!',
  'После чаепития каждое слово стало роднее.',
  'Вот такая история - а слова и правда запомнились!',
] as const;

/** Фраза для слов без ассоциации (пользовательские слова). */
const CUSTOM_PHRASE = 'Пиши меня аккуратно - во мне спрятана хитрая буква!';

export type VocabStoryLine = {
  word: VocabWord;
  mood: string;
  phrase: string;
};

export type VocabStory = {
  opener: string;
  lines: VocabStoryLine[];
  ending: string;
};

/** Максимум слов в одной сказке (методика: 4-5 слов). */
export const STORY_MAX_WORDS = 5;

/**
 * Собирает сказку из слов раунда: до 5 слов, настроения без повторов,
 * фразы - из ассоциаций (у всех слов базы), для пользовательских слов -
 * безопасная общая фраза. Меньше двух слов - сказки не получается.
 */
export function buildRoundStory(words: VocabWord[]): VocabStory | null {
  const uniqueWords: VocabWord[] = [];
  const seen = new Set<string>();
  for (const w of words) {
    if (seen.has(w.id)) continue;
    seen.add(w.id);
    uniqueWords.push(w);
  }
  if (uniqueWords.length < 2) return null;

  const picked = shuffle(uniqueWords).slice(0, STORY_MAX_WORDS);
  const moods = shuffle([...MOODS]);
  const opener = OPENERS[Math.floor(Math.random() * OPENERS.length)];
  const ending = ENDINGS[Math.floor(Math.random() * ENDINGS.length)];

  const lines: VocabStoryLine[] = picked.map((word, i) => {
    const association = getVocabAssociation(word.word);
    return {
      word,
      mood: moods[i % moods.length],
      phrase: association?.phrase ?? CUSTOM_PHRASE,
    };
  });

  return { opener, lines, ending };
}

/** Полный текст сказки для озвучки (TTS). */
export function storyToSpeech(story: VocabStory): string {
  const parts = [`${story.opener}.`];
  for (const line of story.lines) {
    parts.push(`Слово ${line.word.word} ${line.mood}: ${line.phrase}`);
  }
  parts.push(`${story.ending}`);
  return parts.join(' ');
}

/** Видимая строка сказки: «Слово „X“ хвасталось: …». */
export function storyLineText(line: VocabStoryLine): string {
  return `Слово «${capitalizeFirst(line.word.word)}» ${line.mood}:`;
}

function capitalizeFirst(word: string): string {
  const first = word.charAt(0).toUpperCase();
  return word.length > 1 ? first + word.slice(1) : first;
}
