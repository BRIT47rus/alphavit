import React, { useMemo } from 'react';
import { useResponsive } from '../../utils/responsive';
import { WEATHERS, type Weather, type WeatherKey } from '../../data/bubbles';
import type { SnakeWeather } from '../../data/snakeWeather';
import { SNAKE_TO_BUBBLES_WEATHER } from '../../data/snakeWeather';
import BubblesWeatherLayer from '../bubbles/WeatherLayer';
import type { SharedValue } from 'react-native-reanimated';

/**
 * Погодный слой змейки - ТОНКИЙ АДАПТЕР над общим слоем bubbles
 * (волна v3, блок C: «погода должна быть такой же, как в bubbles»).
 *
 * Раньше snake держал собственную копию слоя/поля частиц
 * (WeatherLayer.tsx + weatherField.ts) - физика и размеры отличались.
 * Теперь визуал единый: частицы, картинки-стикеры (weatherIcons), ветер,
 * интро-эмодзи - всё считается bubbles/WeatherLayer из bubbles/weatherField.
 * Своё у змейки остаются только ТРИГГЕРЫ (по уровню слов) и тонировка
 * фона холста (boardBg в snakeWeather.ts) - они не тронуты.
 *
 * Props совместимы с прежним слоем: snake.tsx меняет только
 * boardSize → boardW/boardH (поле стало прямоугольным, блок 0).
 */
type Props = {
  weather: SnakeWeather;
  boardW: number;
  boardH: number;
  /** проявление/исчезновение всего слоя - общий shared value из snake.tsx */
  fade: SharedValue<number>;
  introEmoji: string | null;
  introAnim: SharedValue<number>;
  reduceMotion: boolean;
};

/** Погоды bubbles по ключу (объекты стабильны - WEATHERS статичен) */
function bubblesWeatherByKey(key: WeatherKey): Weather {
  const found = WEATHERS.find((w) => w.key === key);
  // Все ключи маппинга существуют в WEATHERS (покрыто тестом weatherMapping)
  return found ?? WEATHERS[0]!;
}

export default React.memo(function SnakeWeatherLayer({
  weather,
  boardW,
  boardH,
  fade,
  introEmoji,
  introAnim,
  reduceMotion,
}: Props) {
  const r = useResponsive();
  const bubblesWeather = useMemo(
    () => bubblesWeatherByKey(SNAKE_TO_BUBBLES_WEATHER[weather.key]),
    [weather.key],
  );

  return (
    <BubblesWeatherLayer
      weather={bubblesWeather}
      fieldH={boardH}
      screenW={boardW}
      fade={fade}
      introEmoji={introEmoji}
      introAnim={introAnim}
      s={r.s}
      reduceMotion={reduceMotion}
    />
  );
});
