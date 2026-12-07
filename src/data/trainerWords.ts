import type { ImageSource } from 'expo-image';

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
  /** Картинка слова (assets/images/words) или null. */
  image: ImageSource | null;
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

/** Картинки слов: файлы assets/images/words (те же, что у EN-букв). */
const IMAGE_BY_EN: Partial<Record<string, ImageSource>> = {
  Apple: require('../../assets/images/words/ya1.webp'),
  Airplane: require('../../assets/images/words/c4.webp'),
  Banana: require('../../assets/images/words/b1.webp'),
  Butterfly: require('../../assets/images/words/b2.webp'),
  Cat: require('../../assets/images/words/k2.webp'),
  Cow: require('../../assets/images/words/k1.webp'),
  Dog: require('../../assets/images/words/c3.webp'),
  Dolphin: require('../../assets/images/words/d2.webp'),
  Elephant: require('../../assets/images/words/c1.webp'),
  Fox: require('../../assets/images/words/lisa.webp'),
  Fish: require('../../assets/images/words/r1.webp'),
  Giraffe: require('../../assets/images/words/je1.webp'),
  Grapes: require('../../assets/images/words/v1.webp'),
  House: require('../../assets/images/words/d1.webp'),
  Hen: require('../../assets/images/words/kurica.webp'),
  'Ice cream': require('../../assets/images/words/m3.webp'),
  Koala: require('../../assets/images/words/k3.webp'),
  Lion: require('../../assets/images/words/l1.webp'),
  Lemon: require('../../assets/images/words/l2.webp'),
  Mouse: require('../../assets/images/words/m1.webp'),
  Monkey: require('../../assets/images/words/obezyana.webp'),
  Octopus: require('../../assets/images/words/o2.webp'),
  Penguin: require('../../assets/images/words/p1.webp'),
  Panda: require('../../assets/images/words/panda.webp'),
  Rabbit: require('../../assets/images/words/krolik.webp'),
  Rocket: require('../../assets/images/words/r3.webp'),
  Sun: require('../../assets/images/words/solnce.webp'),
  Snake: require('../../assets/images/words/z3.webp'),
  Tiger: require('../../assets/images/words/t1.webp'),
  Train: require('../../assets/images/words/poezd.webp'),
  Unicorn: require('../../assets/images/words/e3.webp'),
  Wolf: require('../../assets/images/words/v2.webp'),
  Watermelon: require('../../assets/images/words/a1.webp'),
  Yogurt: require('../../assets/images/words/yo1.webp'),
  Zebra: require('../../assets/images/words/z1.webp'),
};

export const VOCAB_WORDS: VocabWord[] = RAW_VOCAB.map((w) => ({
  id: w.en.toLowerCase().replace(/\s+/g, '-'),
  en: w.en,
  ru: w.ru,
  emoji: w.emoji,
  image: IMAGE_BY_EN[w.en] ?? null,
}));

export function getVocabWord(id: string): VocabWord | undefined {
  return VOCAB_WORDS.find((w) => w.id === id);
}
