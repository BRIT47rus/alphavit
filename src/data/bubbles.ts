import { APP_THEME, WEATHER_PALETTES } from '../utils/theme';

/** Пара «слово + эмодзи» для озвучки и визуального подарка */
export type WordEntry = { word: string; emoji: string };

/** Слова с тематическими эмодзи при правильном лопании (выбираются случайно, без повторов в раунде) */
export const LETTER_WORDS: { [key: string]: WordEntry[] } = {
  А: [
    { word: 'Арбуз', emoji: '🍉' },
    { word: 'Ананас', emoji: '🍍' },
    { word: 'Аист', emoji: '🦢' },
    { word: 'Астра', emoji: '🌸' },
  ],
  Б: [
    { word: 'Банан', emoji: '🍌' },
    { word: 'Бабочка', emoji: '🦋' },
    { word: 'Белка', emoji: '🐿️' },
    { word: 'Барабан', emoji: '🥁' },
  ],
  В: [
    { word: 'Волк', emoji: '🐺' },
    { word: 'Вода', emoji: '💧' },
    { word: 'Виноград', emoji: '🍇' },
    { word: 'Ворона', emoji: '🐦' },
  ],
  Г: [
    { word: 'Гриб', emoji: '🍄' },
    { word: 'Гора', emoji: '⛰️' },
    { word: 'Гном', emoji: '🧙' },
    { word: 'Груша', emoji: '🍐' },
  ],
  Д: [
    { word: 'Дом', emoji: '🏠' },
    { word: 'Дельфин', emoji: '🐬' },
    { word: 'Дерево', emoji: '🌳' },
    { word: 'Дятел', emoji: '🐦' },
  ],
  Е: [
    { word: 'Енот', emoji: '🦝' },
    { word: 'Ель', emoji: '🌲' },
    { word: 'Ежевика', emoji: '🫐' },
  ],
  Ё: [
    { word: 'Ёжик', emoji: '🦔' },
    { word: 'Ёлка', emoji: '🎄' },
  ],
  Ж: [
    { word: 'Жук', emoji: '🪲' },
    { word: 'Жираф', emoji: '🦒' },
    { word: 'Жаба', emoji: '🐸' },
  ],
  З: [
    { word: 'Заяц', emoji: '🐇' },
    { word: 'Зебра', emoji: '🦓' },
    { word: 'Зима', emoji: '⛄' },
    { word: 'Зонтик', emoji: '☂️' },
  ],
  И: [
    { word: 'Игрушка', emoji: '🧸' },
    { word: 'Индюк', emoji: '🦃' },
    { word: 'Ива', emoji: '🌿' },
  ],
  Й: [
    { word: 'Йогурт', emoji: '🥛' },
    { word: 'Йо-йо', emoji: '🪀' },
  ],
  К: [
    { word: 'Корова', emoji: '🐄' },
    { word: 'Кот', emoji: '🐱' },
    { word: 'Кит', emoji: '🐳' },
    { word: 'Коза', emoji: '🐐' },
    { word: 'Коала', emoji: '🐨' },
  ],
  Л: [
    { word: 'Лев', emoji: '🦁' },
    { word: 'Лиса', emoji: '🦊' },
    { word: 'Лимон', emoji: '🍋' },
    { word: 'Луна', emoji: '🌙' },
  ],
  М: [
    { word: 'Мышка', emoji: '🐭' },
    { word: 'Медведь', emoji: '🐻' },
    { word: 'Мяч', emoji: '⚽' },
    { word: 'Молоко', emoji: '🥛' },
  ],
  Н: [
    { word: 'Нос', emoji: '👃' },
    { word: 'Носорог', emoji: '🦏' },
    { word: 'Носки', emoji: '🧦' },
  ],
  О: [
    { word: 'Облако', emoji: '☁️' },
    { word: 'Олень', emoji: '🦌' },
    { word: 'Орех', emoji: '🥜' },
    { word: 'Осьминог', emoji: '🐙' },
  ],
  П: [
    { word: 'Пингвин', emoji: '🐧' },
    { word: 'Пёс', emoji: '🐕' },
    { word: 'Птица', emoji: '🐦' },
    { word: 'Пицца', emoji: '🍕' },
  ],
  Р: [
    { word: 'Рыба', emoji: '🐟' },
    { word: 'Роза', emoji: '🌹' },
    { word: 'Рак', emoji: '🦀' },
    { word: 'Ракета', emoji: '🚀' },
  ],
  С: [
    { word: 'Солнце', emoji: '☀️' },
    { word: 'Слон', emoji: '🐘' },
    { word: 'Сова', emoji: '🦉' },
    { word: 'Сыр', emoji: '🧀' },
  ],
  Т: [
    { word: 'Тигр', emoji: '🐯' },
    { word: 'Торт', emoji: '🎂' },
    { word: 'Трава', emoji: '🌿' },
    { word: 'Тучи', emoji: '☁️' },
  ],
  У: [
    { word: 'Утка', emoji: '🦆' },
    { word: 'Ухо', emoji: '👂' },
    { word: 'Улитка', emoji: '🐌' },
  ],
  Ф: [
    { word: 'Флаг', emoji: '🚩' },
    { word: 'Футбол', emoji: '⚽' },
    { word: 'Фонарь', emoji: '🏮' },
  ],
  Х: [
    { word: 'Хлеб', emoji: '🍞' },
    { word: 'Хомяк', emoji: '🐹' },
    { word: 'Хвост', emoji: '🦊' },
  ],
  Ц: [
    { word: 'Цветок', emoji: '🌸' },
    { word: 'Цыплёнок', emoji: '🐣' },
    { word: 'Цапля', emoji: '🦢' },
  ],
  Ч: [
    { word: 'Часы', emoji: '🕐' },
    { word: 'Черепаха', emoji: '🐢' },
    { word: 'Чай', emoji: '🍵' },
  ],
  Ш: [
    { word: 'Шарик', emoji: '🎈' },
    { word: 'Шапка', emoji: '🧢' },
    { word: 'Шоколад', emoji: '🍫' },
  ],
  Щ: [
    { word: 'Щенок', emoji: '🐶' },
    { word: 'Щука', emoji: '🐟' },
    { word: 'Щётка', emoji: '🪥' },
  ],
  Ъ: [{ word: 'Подъезд', emoji: '🏢' }],
  Ы: [{ word: 'Сыр', emoji: '🧀' }],
  Ь: [{ word: 'Коньки', emoji: '⛸️' }],
  Э: [
    { word: 'Эскимо', emoji: '🍨' },
    { word: 'Этаж', emoji: '🏢' },
  ],
  Ю: [
    { word: 'Юла', emoji: '🪀' },
    { word: 'Юбка', emoji: '👗' },
  ],
  Я: [
    { word: 'Яблоко', emoji: '🍎' },
    { word: 'Ягода', emoji: '🍓' },
  ],
};

export const LETTER_SOUNDS: { [key: string]: string } = {
  А: 'а', Б: 'бэ', В: 'вэ', Г: 'гэ', Д: 'дэ',
  Е: 'е', Ё: 'ё', Ж: 'жэ', З: 'зэ', И: 'и',
  Й: 'й', К: 'ка', Л: 'эль', М: 'эм', Н: 'эн',
  О: 'о', П: 'пэ', Р: 'эр', С: 'эс', Т: 'тэ',
  У: 'у', Ф: 'эф', Х: 'ха', Ц: 'цэ', Ч: 'че',
  Ш: 'ша', Щ: 'ща', Ъ: 'твёрдый знак', Ы: 'ы',
  Ь: 'мягкий знак', Э: 'э', Ю: 'ю', Я: 'я',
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
  /** Свои позиции цветов (для радуги — 7 цветов) */
  locations?: readonly number[];
};

export const WEATHERS: Weather[] = [
  // Лето (солнце) — тёплые тона, зима — холодные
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
