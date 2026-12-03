import { APP_THEME, WEATHER_PALETTES } from '../utils/theme';

/** Пара «слово + эмодзи» для озвучки и визуального подарка */
export type WordEntry = { word: string; emoji: string };

/** Слова с тематическими эмодзи при правильном лопании (выбираются случайно, без повторов в раунде).
 * EN-версия (2026-11-23): английские слова на каждую букву A–Z; озвучка -
 * TTS en-US (utils/sounds.ts). */
export const LETTER_WORDS: { [key: string]: WordEntry[] } = {
  A: [
    { word: 'Apple', emoji: '🍎' },
    { word: 'Airplane', emoji: '✈️' },
    { word: 'Ant', emoji: '🐜' },
    { word: 'Apron', emoji: '🧑‍🍳' },
  ],
  B: [
    { word: 'Banana', emoji: '🍌' },
    { word: 'Butterfly', emoji: '🦋' },
    { word: 'Ball', emoji: '⚽' },
    { word: 'Bear', emoji: '🐻' },
  ],
  C: [
    { word: 'Cat', emoji: '🐱' },
    { word: 'Cow', emoji: '🐮' },
    { word: 'Cake', emoji: '🎂' },
    { word: 'Car', emoji: '🚗' },
  ],
  D: [
    { word: 'Dog', emoji: '🐶' },
    { word: 'Dolphin', emoji: '🐬' },
    { word: 'Duck', emoji: '🦆' },
    { word: 'Door', emoji: '🚪' },
  ],
  E: [
    { word: 'Elephant', emoji: '🐘' },
    { word: 'Egg', emoji: '🥚' },
    { word: 'Earth', emoji: '🌍' },
  ],
  F: [
    { word: 'Fox', emoji: '🦊' },
    { word: 'Fish', emoji: '🐟' },
    { word: 'Flower', emoji: '🌸' },
    { word: 'Frog', emoji: '🐸' },
  ],
  G: [
    { word: 'Giraffe', emoji: '🦒' },
    { word: 'Grapes', emoji: '🍇' },
    { word: 'Gift', emoji: '🎁' },
  ],
  H: [
    { word: 'House', emoji: '🏠' },
    { word: 'Hat', emoji: '🎩' },
    { word: 'Hen', emoji: '🐔' },
    { word: 'Heart', emoji: '❤️' },
  ],
  I: [
    { word: 'Ice cream', emoji: '🍦' },
    { word: 'Igloo', emoji: '🧊' },
    { word: 'Island', emoji: '🏝️' },
  ],
  J: [
    { word: 'Juice', emoji: '🧃' },
    { word: 'Jacket', emoji: '🧥' },
    { word: 'Jellyfish', emoji: '🪼' },
  ],
  K: [
    { word: 'Koala', emoji: '🐨' },
    { word: 'Kite', emoji: '🪁' },
    { word: 'Key', emoji: '🔑' },
  ],
  L: [
    { word: 'Lion', emoji: '🦁' },
    { word: 'Lemon', emoji: '🍋' },
    { word: 'Leaf', emoji: '🍃' },
  ],
  M: [
    { word: 'Mouse', emoji: '🐭' },
    { word: 'Monkey', emoji: '🐵' },
    { word: 'Moon', emoji: '🌙' },
    { word: 'Milk', emoji: '🥛' },
  ],
  N: [
    { word: 'Nest', emoji: '🪺' },
    { word: 'Nose', emoji: '👃' },
    { word: 'Nut', emoji: '🥜' },
  ],
  O: [
    { word: 'Octopus', emoji: '🐙' },
    { word: 'Orange', emoji: '🍊' },
    { word: 'Owl', emoji: '🦉' },
  ],
  P: [
    { word: 'Penguin', emoji: '🐧' },
    { word: 'Panda', emoji: '🐼' },
    { word: 'Pizza', emoji: '🍕' },
    { word: 'Pig', emoji: '🐷' },
  ],
  Q: [
    { word: 'Queen', emoji: '👑' },
    { word: 'Quilt', emoji: '🛏️' },
    { word: 'Question', emoji: '❓' },
  ],
  R: [
    { word: 'Rabbit', emoji: '🐰' },
    { word: 'Rocket', emoji: '🚀' },
    { word: 'Rain', emoji: '🌧️' },
    { word: 'Robot', emoji: '🤖' },
  ],
  S: [
    { word: 'Sun', emoji: '☀️' },
    { word: 'Snake', emoji: '🐍' },
    { word: 'Star', emoji: '⭐' },
    { word: 'Snowman', emoji: '⛄' },
  ],
  T: [
    { word: 'Tiger', emoji: '🐯' },
    { word: 'Train', emoji: '🚂' },
    { word: 'Tree', emoji: '🌳' },
    { word: 'Turtle', emoji: '🐢' },
  ],
  U: [
    { word: 'Unicorn', emoji: '🦄' },
    { word: 'Umbrella', emoji: '☂️' },
    { word: 'Up', emoji: '⬆️' },
  ],
  V: [
    { word: 'Violin', emoji: '🎻' },
    { word: 'Volcano', emoji: '🌋' },
    { word: 'Van', emoji: '🚐' },
  ],
  W: [
    { word: 'Wolf', emoji: '🐺' },
    { word: 'Watermelon', emoji: '🍉' },
    { word: 'Water', emoji: '💧' },
    { word: 'Window', emoji: '🪟' },
  ],
  X: [
    { word: 'Xylophone', emoji: '🪇' },
    { word: 'X-ray', emoji: '🩻' },
    { word: 'Box', emoji: '📦' },
  ],
  Y: [
    { word: 'Yo-yo', emoji: '🪀' },
    { word: 'Yogurt', emoji: '🥛' },
    { word: 'Yak', emoji: '🐂' },
  ],
  Z: [
    { word: 'Zebra', emoji: '🦓' },
    { word: 'Zucchini', emoji: '🥒' },
    { word: 'Zoo', emoji: '🦓' },
  ],
};

export type WeatherKey =
  | 'sun'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'winter'
  | 'autumn'
  | 'night'
  | 'fog'
  | 'rainbow';

/** Погода для волшебного квадрата */
export type Weather = {
  key: WeatherKey;
  emoji: string;
  label: string;
  colors: readonly string[];
  /** Свои позиции цветов (для радуги - 7 цветов) */
  locations?: readonly number[];
};

export const WEATHERS: Weather[] = [
  // Лето (солнце) - тёплые тона, зима - холодные
  { key: 'sun', emoji: '☀️', label: 'Солнце!', colors: WEATHER_PALETTES.sun },
  { key: 'rain', emoji: '🌧️', label: 'Дождь!', colors: WEATHER_PALETTES.rain },
  { key: 'snow', emoji: '🌨️', label: 'Снег!', colors: WEATHER_PALETTES.snow },
  { key: 'storm', emoji: '⚡', label: 'Молнии!', colors: WEATHER_PALETTES.storm },
  { key: 'winter', emoji: '❄️', label: 'Зима!', colors: WEATHER_PALETTES.winter },
  { key: 'autumn', emoji: '🍂', label: 'Осень!', colors: WEATHER_PALETTES.autumn },
  { key: 'night', emoji: '🌙', label: 'Ночь!', colors: WEATHER_PALETTES.night },
  { key: 'fog', emoji: '🌫️', label: 'Туман!', colors: WEATHER_PALETTES.fog },
  {
    key: 'rainbow',
    emoji: '🌈',
    label: 'Радуга!',
    colors: WEATHER_PALETTES.rainbow,
    locations: [0, 0.17, 0.33, 0.5, 0.66, 0.83, 1],
  },
];

export const BUBBLE_COLORS = [
  APP_THEME.accentRed,
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentGold,
  APP_THEME.accentPurple,
  APP_THEME.accentOrange,
  APP_THEME.accentTurquoise,
];

/** Сколько верно лопнутых шариков нужно для смены буквы */
export const TARGET_HITS_PER_LETTER = 3;
