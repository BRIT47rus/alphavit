import type { SnakeWeatherKey } from '../../data/snakeWeather';

/**
 * Чистые спецификации частиц погод змейки (копия подхода bubbles/weatherField).
 * Никакой анимации тут нет — анимации живёт в WeatherLayer.tsx.
 *
 * Поле детерминировано seed-PRNG (seed = погодный ключ), поэтому частицы
 * стабильны между рендерами и пересобираются только при смене погоды/размера.
 * У каждой частицы `phase` (0..1) — стартовая точка пути: поле живое с
 * первого кадра, без «заполнения сверху».
 */

export type SnakeFallFx = {
  id: number;
  /** статичный left, px (движение — только transform) */
  x: number;
  emoji: string;
  fontSize: number;
  /** полная высота пути падения, px */
  travelY: number;
  /** мс на полный цикл */
  dur: number;
  /** стартовая точка пути 0..1 */
  phase: number;
  /** амплитуда покачивания по X, px */
  sway: number;
  /** сколько волн покачивания за цикл */
  swayCycles: number;
  /** суммарный поворот за цикл, deg */
  spin: number;
  /** базовая непрозрачность */
  opacity: number;
};

export type SnakeStarFx = {
  id: number;
  x: number;
  y: number;
  fontSize: number;
  dur: number;
  phase: number;
  /** границы мигания прозрачности */
  opacityMin: number;
  opacityMax: number;
};

export type SnakeFogBandFx = {
  id: number;
  y: number;
  h: number;
  w: number;
  dur: number;
  phase: number;
  opacity: number;
};

export type SnakeWeatherField = {
  fall: SnakeFallFx[]; // дождь 💧 / снег ❄️ / листья 🍂
  stars: SnakeStarFx[]; // ночь ⭐
  fogBands: SnakeFogBandFx[]; // туман
  /** сила покачивания ветра — общий дрейф (не используется в статике) */
  wind: number;
};

/** mulberry32 — дешёвый seed-PRNG (как в bubbles/weatherField) */
function makeRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const rnd = (r: () => number, min: number, max: number) => min + r() * (max - min);

/**
 * Собрать поле: 20 капель / 20 снежинок / 12 листьев / 25 звёзд / 3 полосы.
 * Количество одинаковое, не зависящее от размера холста (масштаб — через
 * fontSize от boardSize), «Уменьшить движение» — вдвое меньше частиц.
 */
export function buildSnakeWeatherField(
  key: SnakeWeatherKey,
  boardSize: number,
  reduceMotion: boolean,
): SnakeWeatherField {
  const r = makeRandom(hashKey(key) ^ Math.round(boardSize));
  const density = reduceMotion ? 0.55 : 1;
  const field: SnakeWeatherField = { fall: [], stars: [], fogBands: [], wind: 0 };
  const count = (n: number) => Math.max(1, Math.round(n * density));
  const pathY = boardSize + boardSize * 0.15; // запас нижу холста

  switch (key) {
    case 'rain': {
      // 20 капель 💧: падают быстро (1.2–2 с)
      for (let i = 0; i < count(20); i++) {
        field.fall.push({
          id: i,
          x: rnd(r, 0, boardSize),
          emoji: '💧',
          fontSize: rnd(r, 12, 20),
          travelY: pathY,
          dur: rnd(r, 1200, 2000),
          phase: r(),
          sway: 0,
          swayCycles: 0,
          spin: 0,
          opacity: rnd(r, 0.5, 0.9),
        });
      }
      return field;
    }
    case 'snow': {
      // 20 снежинок ❄️: медленно + покачивание
      for (let i = 0; i < count(20); i++) {
        const size = rnd(r, 12, 22);
        field.fall.push({
          id: i,
          x: rnd(r, 0, boardSize),
          emoji: '❄️',
          fontSize: size,
          travelY: pathY,
          dur: rnd(r, 3000, 5000),
          phase: r(),
          sway: size * 0.3,
          swayCycles: rnd(r, 0.8, 1.6),
          spin: 0,
          opacity: rnd(r, 0.6, 1),
        });
      }
      return field;
    }
    case 'autumn': {
      // 12 листьев 🍂: падают крутятся + качаются быстрее снега
      for (let i = 0; i < count(12); i++) {
        const size = rnd(r, 14, 24);
        field.fall.push({
          id: i,
          x: rnd(r, 0, boardSize),
          emoji: '🍂',
          fontSize: size,
          travelY: pathY,
          dur: rnd(r, 2500, 4000),
          phase: r(),
          sway: size * 0.45,
          swayCycles: rnd(r, 1, 2),
          spin: rnd(r, 180, 360) * (r() > 0.5 ? 1 : -1),
          opacity: rnd(r, 0.75, 1),
        });
      }
      return field;
    }
    case 'night': {
      // 25 звёзд ⭐: фиксированные позиции, мигают 0.2 ↔ 1
      for (let i = 0; i < count(25); i++) {
        field.stars.push({
          id: i,
          x: rnd(r, 0, Math.max(1, boardSize - 14)),
          y: rnd(r, 0, Math.max(1, boardSize * 0.8)),
          fontSize: rnd(r, 8, 16),
          dur: rnd(r, 1500, 3000),
          phase: r(),
          opacityMin: 0.2,
          opacityMax: rnd(r, 0.7, 1),
        });
      }
      return field;
    }
    case 'fog': {
      // 3 горизонтальные полосы: плывут слева направо (8–12 с)
      for (let i = 0; i < count(3); i++) {
        field.fogBands.push({
          id: i,
          y: boardSize * (0.2 + i * 0.26),
          h: rnd(r, 60, 100),
          w: boardSize * 0.6,
          dur: rnd(r, 8000, 12000),
          phase: r(),
          opacity: rnd(r, 0.5, 0.8),
        });
      }
      return field;
    }
    default:
      // sunny — только лучи (рисуются в WeatherLayer без поля)
      return field;
  }
}
