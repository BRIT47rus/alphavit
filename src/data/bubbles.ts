import { APP_THEME, WEATHER_PALETTES } from '../utils/theme';

/** Слова для озвучки при правильном лопании (отличаются от study — здесь короче для игры) */
export const LETTER_WORDS: { [key: string]: string } = {
  А: 'Арбуз', Б: 'Банан', В: 'Виноград', Г: 'Гриб', Д: 'Дом',
  Е: 'Енот', Ё: 'Ёжик', Ж: 'Жираф', З: 'Зебра', И: 'Игрушка',
  Й: 'Йогурт', К: 'Корова', Л: 'Лев', М: 'Медведь', Н: 'Носорог',
  О: 'Облако', П: 'Пингвин', Р: 'Рыба', С: 'Слон', Т: 'Тигр',
  У: 'Утка', Ф: 'Футбол', Х: 'Хлеб', Ц: 'Цветок', Ч: 'Часы',
  Ш: 'Шапка', Щ: 'Щенок', Ъ: 'Подъезд', Ы: 'Сыр', Ь: 'Коньки',
  Э: 'Эскимо', Ю: 'Юла', Я: 'Яблоко',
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

/**
 * Эмодзи-«подарки» за лопнувший целевой шарик: русские названия начинаются с буквы.
 * По 1–5 на букву, чтобы три шарика одной буквы дарили три РАЗНЫХ эмодзи.
 */
export const LETTER_EMOJI: { [key: string]: string[] } = {
  А: ['🍉', '🍍', '🍊', '👨‍🚀'],
  Б: ['🍌', '🥁', '🦋', '🦛'],
  В: ['🍇', '🚲', '🐺', '🌋'],
  Г: ['🍄', '🎸', '🕊️', '🍐'],
  Д: ['🏠', '🐉', '🍈', '🐬'],
  Е: ['🦝'],
  Ё: ['🦔', '🎄'],
  Ж: ['🦒', '🪲'],
  З: ['🦓', '🏰', '☂️'],
  И: ['🧸', '🦃'],
  Й: ['🥛'],
  К: ['🐄', '🐱', '🦘', '🎠'],
  Л: ['🦁', '🍋', '🦢', '💡'],
  М: ['🐻', '🍦', '🚗', '🍝'],
  Н: ['🦏', '👃', '🔪'],
  О: ['☁️', '🐙', '🥒', '🐑'],
  П: ['🐧', '🍕', '🐔', '🚂'],
  Р: ['🐟', '🌹', '🤖'],
  С: ['🐘', '☀️', '✈️', '🧂', '⛄'],
  Т: ['🐯', '🍅', '🚕', '🎂'],
  У: ['🦆', '🐌', '👂'],
  Ф: ['⚽', '🚩', '🏮'],
  Х: ['🍞', '🐹', '🏒'],
  Ц: ['🌼', '🎪', '🐣', '🔢'],
  Ч: ['🕐', '🍵', '🐢'],
  Ш: ['🧢', '🎈', '🎩'],
  Щ: ['🐶', '🪥'],
  Ъ: ['🏢'],
  Ы: ['🧀'],
  Ь: ['⛸️'],
  Э: ['🍨'],
  Ю: ['🪀', '🛖'],
  Я: ['🍎', '🍓', '⚓', '🦎'],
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
