import { findWordImage, type WordImage } from '../utils/wordImages';

/**
 * Слова тренажёра «Слова с картинками». Берём только те, у которых есть
 * все три записи: картинка (LETTER_VARIANTS → assets/images/words), английское
 * слово (WORD_AUDIO) и русский перевод с записью (RU_TRANSLATION_AUDIO).
 * Тест-гард `wordsTrainer.test.ts` следит за этим правилом.
 */
export type VocabWord = {
  /** Стабильный ключ (хранится в списке «Мой список»). */
  id: string;
  /** Английское слово в том виде, как его ищут WORD_AUDIO/LETTER_VARIANTS. */
  en: string;
  /** Русский перевод (текст карточки и фолбэк TTS). */
  ru: string;
  /** Эмодзи-запасной вариант, если картинки нет. */
  emoji: string;
  /** Ассет-картинка слова (native id / web URL) или null. */
  image: WordImage | null;
};

const RAW_VOCAB: { en: string; ru: string; emoji: string }[] = [
  { en: 'Apple', ru: 'яблоко', emoji: '🍎' },
  { en: 'Airplane', ru: 'самолёт', emoji: '✈️' },
  { en: 'Banana', ru: 'банан', emoji: '🍌' },
  { en: 'Butterfly', ru: 'бабочка', emoji: '🦋' },
  { en: 'Cat', ru: 'кот', emoji: '🐱' },
  { en: 'Cow', ru: 'корова', emoji: '🐮' },
  { en: 'Dog', ru: 'собака', emoji: '🐶' },
  { en: 'Dolphin', ru: 'дельфин', emoji: '🐬' },
  { en: 'Elephant', ru: 'слон', emoji: '🐘' },
  { en: 'Fox', ru: 'лиса', emoji: '🦊' },
  { en: 'Fish', ru: 'рыба', emoji: '🐟' },
  { en: 'Giraffe', ru: 'жираф', emoji: '🦒' },
  { en: 'Grapes', ru: 'виноград', emoji: '🍇' },
  { en: 'House', ru: 'дом', emoji: '🏠' },
  { en: 'Hen', ru: 'курица', emoji: '🐔' },
  { en: 'Ice cream', ru: 'мороженое', emoji: '🍦' },
  { en: 'Koala', ru: 'коала', emoji: '🐨' },
  { en: 'Lion', ru: 'лев', emoji: '🦁' },
  { en: 'Lemon', ru: 'лимон', emoji: '🍋' },
  { en: 'Mouse', ru: 'мышь', emoji: '🐭' },
  { en: 'Monkey', ru: 'обезьяна', emoji: '🐵' },
  { en: 'Octopus', ru: 'осьминог', emoji: '🐙' },
  { en: 'Penguin', ru: 'пингвин', emoji: '🐧' },
  { en: 'Panda', ru: 'панда', emoji: '🐼' },
  { en: 'Rabbit', ru: 'кролик', emoji: '🐰' },
  { en: 'Rocket', ru: 'ракета', emoji: '🚀' },
  { en: 'Sun', ru: 'солнце', emoji: '☀️' },
  { en: 'Snake', ru: 'змея', emoji: '🐍' },
  { en: 'Tiger', ru: 'тигр', emoji: '🐯' },
  { en: 'Train', ru: 'поезд', emoji: '🚂' },
  { en: 'Unicorn', ru: 'единорог', emoji: '🦄' },
  { en: 'Wolf', ru: 'волк', emoji: '🐺' },
  { en: 'Watermelon', ru: 'арбуз', emoji: '🍉' },
  { en: 'Yogurt', ru: 'йогурт', emoji: '🥛' },
  { en: 'Zebra', ru: 'зебра', emoji: '🦓' },
];

export const VOCAB_WORDS: VocabWord[] = RAW_VOCAB.map((w) => ({
  id: w.en.toLowerCase().replace(/\s+/g, '-'),
  en: w.en,
  ru: w.ru,
  emoji: w.emoji,
  image: findWordImage(w.en),
}));

export function getVocabWord(id: string): VocabWord | undefined {
  return VOCAB_WORDS.find((w) => w.id === id);
}
