import { APP_THEME } from '../utils/theme';
import type { WeatherKey } from './bubbles';

/**
 * Погоды змейки (этап погод): копия подхода bubbles — волшебный 🌈
 * триггерит смену погоды, погода живёт до конца раунда и красит холст,
 * добавляя частицы (components/snake/WeatherLayer.tsx).
 *
 * speedMultiplier — множитель СКОРОСТИ хода: 1 = обычная, 0.8 = на 20 %
 * медленнее (метель и туман «вяжут» змейку). Все множители ≥ 0.8 —
 * быстрее базового хода погода никогда не делает (450/380 не меняются).
 */

export type SnakeWeatherKey = 'sunny' | 'rain' | 'snow' | 'fog' | 'autumn' | 'night';

export type SnakeWeather = {
  key: SnakeWeatherKey;
  /** Бейдж в шапке / интро-эмодзи */
  emoji: string;
  /** Голос называет погоду (дети не читают) */
  introLabel: string;
  /** Множитель скорости хода (1 = обычная, 0.8 = −20 %) */
  speedMultiplier: number;
  /** Фон холста на погоду (null — обычный белый) */
  boardBg: string | null;
  /** Цвет линий сетки на погоду */
  gridColor: string;
};

/** Сетки «Солнце» и «Осень» — тёплый песок (токен theme.ts) */
const GRID_SAND = APP_THEME.snakeGridSand;

export const SNAKE_WEATHERS: SnakeWeather[] = [
  {
    key: 'sunny',
    emoji: '☀️',
    introLabel: 'Солнечно!',
    speedMultiplier: 1,
    boardBg: null,
    gridColor: GRID_SAND,
  },
  {
    key: 'rain',
    emoji: '🌧️',
    introLabel: 'Дождь!',
    speedMultiplier: 1,
    boardBg: APP_THEME.weatherRainBoard,
    gridColor: APP_THEME.weatherRainGrid,
  },
  {
    key: 'snow',
    emoji: '❄️',
    introLabel: 'Снег!',
    speedMultiplier: 0.8, // метель замедляет ход
    boardBg: APP_THEME.weatherSnowBoard,
    gridColor: APP_THEME.weatherSnowGrid,
  },
  {
    key: 'fog',
    emoji: '🌫️',
    introLabel: 'Туман!',
    speedMultiplier: 0.9, // туман чуть вяжет
    boardBg: APP_THEME.weatherFogBoard,
    gridColor: APP_THEME.weatherFogGrid,
  },
  {
    key: 'autumn',
    emoji: '🍂',
    introLabel: 'Осень!',
    speedMultiplier: 1,
    boardBg: APP_THEME.weatherAutumnBoard,
    gridColor: GRID_SAND,
  },
  {
    key: 'night',
    emoji: '🌙',
    introLabel: 'Ночь!',
    speedMultiplier: 1,
    boardBg: APP_THEME.nightBoardBg,
    gridColor: APP_THEME.nightGrid,
  },
];

/**
 * Случайная погода — кроме текущей (два одинаковых подряд не бывает).
 * `allowedKeys` — фильтр по уровню слов (этап 6: WEATHERS_BY_LEVEL); без него —
 * все погоды.
 */
/**
 * Волна v4 (A): иконка погодной карточки на панели событий — вместо 🌈
 * показываем значок выбранной погоды (осень — листик, снег — снежинка…).
 */
export const SNAKE_WEATHER_ICON: Record<SnakeWeatherKey, string> = {
  sunny: '☀️',
  rain: '🌧️',
  snow: '❄️',
  fog: '🌫️',
  autumn: '🍂',
  night: '🌙',
};

export function pickSnakeWeather(
  exclude: SnakeWeatherKey | null,
  allowedKeys?: readonly SnakeWeatherKey[],
): SnakeWeather {
  const pool = SNAKE_WEATHERS.filter(
    (w) => w.key !== exclude && (!allowedKeys || allowedKeys.includes(w.key)),
  );
  return pool[Math.floor(Math.random() * pool.length)]!;
}

/**
 * Волна v3 (блок C): визуал погод змейки — общий со «Шариками» через
 * bubbles/WeatherLayer. Маппинг ключей: у snake «солнце» зовётся `sunny`,
 * у bubbles — `sun`; остальные (rain/snow/fog/autumn/night) совпадают 1:1.
 * Погод bubbles, которых у змейки нет (storm/winter/rainbow), маппинг не
 * трогает — они просто не выпадают на уровнях змейки (WEATHERS_BY_LEVEL).
 */
export const SNAKE_TO_BUBBLES_WEATHER: Record<SnakeWeatherKey, WeatherKey> = {
  sunny: 'sun',
  rain: 'rain',
  snow: 'snow',
  fog: 'fog',
  autumn: 'autumn',
  night: 'night',
};
