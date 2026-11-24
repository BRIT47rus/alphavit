/**
 * Погодные картинки-частицы (assets/images/weather/).
 * Пути - по фактическому содержимому папки (ls 2026-11-06): у каждой группы
 * номера файлов. Варианты (капля, снежинка, лист...) размешиваются
 * pickVariant'ом на каждую частицу - поле живое.
 *
 * EMOJI_TO_WEATHER_KEY - маппинг эмодзи на ключ: если файла с нужным key
 * нет (ключ не попал в WEATHER_ICONS), WeatherParticle рисует эмодзи-fallback.
 */

export const WEATHER_ICONS = {
  drop: [
    require('../../assets/images/weather/weather-drop-1.webp'),
    require('../../assets/images/weather/weather-drop-2.webp'),
    require('../../assets/images/weather/weather-drop-3.webp'),
    require('../../assets/images/weather/weather-drop-4.webp'),
    require('../../assets/images/weather/weather-drop-5.webp'),
    require('../../assets/images/weather/weather-drop-6.webp'),
  ] as number[],
  snowflake: [
    require('../../assets/images/weather/weather-snowflake-1.webp'),
    require('../../assets/images/weather/weather-snowflake-2.webp'),
    require('../../assets/images/weather/weather-snowflake-3.webp'),
  ] as number[],
  sun: [
    require('../../assets/images/weather/weather-sun-1.webp'),
    require('../../assets/images/weather/weather-sun-2.webp'),
    require('../../assets/images/weather/weather-sun-3.webp'),
  ] as number[],
  moon: [
    require('../../assets/images/weather/weather-moon-1.webp'),
    require('../../assets/images/weather/weather-moon-2.webp'),
  ] as number[],
  cloud: [
    require('../../assets/images/weather/weather-cloud-1.webp'),
    require('../../assets/images/weather/weather-cloud-2.webp'),
    require('../../assets/images/weather/weather-cloud-3.webp'),
    require('../../assets/images/weather/weather-cloud-4.webp'),
  ] as number[],
  lightning: [
    require('../../assets/images/weather/weather-lightning-1.webp'),
    require('../../assets/images/weather/weather-lightning-2.webp'),
  ] as number[],
  leaf: [
    require('../../assets/images/weather/weather-leaf-1.webp'),
    require('../../assets/images/weather/weather-leaf-2.webp'),
    require('../../assets/images/weather/weather-leaf-3.webp'),
    require('../../assets/images/weather/weather-leaf-4.webp'),
  ] as number[],
  star: [
    require('../../assets/images/weather/weather-star-1.webp'),
    require('../../assets/images/weather/weather-star-2.webp'),
    require('../../assets/images/weather/weather-star-3.webp'),
    require('../../assets/images/weather/weather-star-4.webp'),
    require('../../assets/images/weather/weather-star-5.webp'),
  ] as number[],
} as const;

export const WEATHER_ICONS_AVAILABLE = {
  drop: true,
  snowflake: true,
  sun: true,
  moon: true,
  cloud: true,
  lightning: true,
  leaf: true,
  star: true,
} as const;

/**
 * Маппинг эмодзи -> ключ WEATHER_ICONS.
 * Пополнен по факту: 'leaf' рисуется тремя эмодзи (bubbles/weatherField
 * микшует '🍂'/'🍃'/'🍁'), '🌧️' (интро дождя змейки) ведёт на cloud,
 * '🌟'/'✨' - на star.
 */
export const EMOJI_TO_WEATHER_KEY: Record<string, keyof typeof WEATHER_ICONS> = {
  '💧': 'drop',
  '💦': 'drop',
  '❄️': 'snowflake',
  '🌨️': 'snowflake',
  '☀️': 'sun',
  '🌞': 'sun',
  '🌙': 'moon',
  '☁️': 'cloud',
  '🌧️': 'cloud',
  '🌫️': 'cloud',
  '⚡': 'lightning',
  '🍂': 'leaf',
  '🍃': 'leaf',
  '🍁': 'leaf',
  '⭐': 'star',
  '✨': 'star',
  '🌟': 'star',
};

/** Есть ли у эмодзи картинка (родитель решает, масштабировать ли размер). */
export function hasWeatherImage(emoji: string): boolean {
  const key = EMOJI_TO_WEATHER_KEY[emoji];
  return key != null && WEATHER_ICONS_AVAILABLE[key];
}
