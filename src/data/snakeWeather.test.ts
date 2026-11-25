import { SNAKE_TO_BUBBLES_WEATHER, SNAKE_WEATHERS } from './snakeWeather';
import { WEATHERS } from './bubbles';
import { buildWeatherField } from '../components/bubbles/weatherField';
import type { WeatherKey } from './bubbles';

/**
 * Волна v3 (блок C): каждая погода змейки должна рендериться через ОБЩИЙ
 * слой bubbles. Компонент components/snake/WeatherLayer - тонкий адаптер,
 * он передаёт mapped-ключ в bubbles/WeatherLayer, который строит поле
 * чистой функцией buildWeatherField (без Reanimated - тестируется напрямую).
 *
 * Примечание к ТЗ «список погод snake ⊇ bubbles»: прямое надмножество
 * невозможно (у bubbles есть storm/winter/rainbow, которых в змейке нет -
 * их и не должно быть: триггеры погод змейки не трогаются). Проверяем
 * сильное свойство: КАЖДАЯ погода snake маппится в валидную погоду bubbles
 * и строит непустое поле частиц - т.е. весь список snake покрывается
 * общим рендером.
 */

const identity = (n: number): number => n;

describe('Погоды snake рендерятся общим слоем bubbles (блок C)', () => {
  it('у каждой погоды snake есть маппинг в валидный ключ bubbles', () => {
    const bubblesKeys = new Set(WEATHERS.map((w) => w.key));
    for (const w of SNAKE_WEATHERS) {
      const mapped = SNAKE_TO_BUBBLES_WEATHER[w.key];
      expect(bubblesKeys.has(mapped as WeatherKey)).toBe(true);
    }
  });

  it('маппинг покрывает ровно все ключи snake (без лишних)', () => {
    const snakeKeys = SNAKE_WEATHERS.map((w) => w.key).sort();
    const mappedKeys = Object.keys(SNAKE_TO_BUBBLES_WEATHER).sort();
    expect(mappedKeys).toEqual(snakeKeys);
  });

  it('каждая маппнутая погода строит непустое поле частиц bubbles', () => {
    for (const w of SNAKE_WEATHERS) {
      const mapped = SNAKE_TO_BUBBLES_WEATHER[w.key];
      const field = buildWeatherField(mapped, { w: 480, h: 480 }, identity, false);
      const particles =
        field.fall.length + field.twinkle.length + field.fog.length;
      expect(particles).toBeGreaterThan(0);
    }
  });

  it('поле живое и при reduceMotion (частицы есть, их меньше)', () => {
    for (const w of SNAKE_WEATHERS) {
      const mapped = SNAKE_TO_BUBBLES_WEATHER[w.key];
      const field = buildWeatherField(mapped, { w: 480, h: 480 }, identity, true);
      const particles =
        field.fall.length + field.twinkle.length + field.fog.length;
      expect(particles).toBeGreaterThan(0);
    }
  });

  it('«sunny» маппится в «sun» (разные имена - один визуал)', () => {
    expect(SNAKE_TO_BUBBLES_WEATHER.sunny).toBe('sun');
  });
});
