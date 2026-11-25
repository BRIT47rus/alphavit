import type { WeatherKey } from '../../data/bubbles';
import { APP_THEME } from '../../utils/theme';

/**
 * Данные поля погодных эффектов (Reanimated-версия WeatherLayer).
 * Здесь только чистые спецификации частиц - анимации живут в WeatherLayer.tsx.
 *
 * Частицы генерируются детерминированным PRNG (seed = погодный ключ), поэтому
 * поле стабильно между рендерами и пересобирается только при смене погоды/размера.
 * Каждая частица получает `phase` (0..1) - стартовая точка пути: поле выглядит
 * живым с первого кадра (без «заполнения сверху» как в Animated-версии).
 */

export type FallKind = 'drop' | 'dot' | 'glyph' | 'meteor';

export type FallFx = {
  id: number;
  kind: FallKind;
  /** px - статичный left (движение только через transform) */
  x: number;
  /** px - размер фигурки (drop/dot) */
  w: number;
  h: number;
  /** для kind === 'glyph' | 'meteor' */
  fontSize?: number;
  glyph?: string;
  color: string;
  /** нужен ли контур (снежинки) */
  edge?: boolean;
  /** полный путь падения, px (0 → travelY) */
  travelY: number;
  /** смещение по X за цикл (meteors) */
  travelX?: number;
  /** мс на полный цикл */
  dur: number;
  /** стартовая точка на пути 0..1 */
  phase: number;
  /** амплитуда покачивания, px */
  sway: number;
  /** сколько волн покачивания за цикл */
  swayCycles: number;
  /** суммарный поворот за цикл, deg */
  spin: number;
  /** чувствительность к ветру 0..1 */
  drift: number;
  /** базовая непрозрачность (множитель) */
  opacity: number;
  /** окно видимости в долях цикла [from, to] - для метеоров */
  visible?: [number, number];
};

export type TwinkleFx = {
  id: number;
  x: number;
  y: number;
  size: number;
  dur: number;
  phase: number;
  color: string;
  opacity: number;
  /** ✨-искры вместо кружка */
  sparkle?: boolean;
  fontSize?: number;
};

export type FogFx = {
  id: number;
  x: number;
  y: number;
  size: number;
  dur: number;
  phase: number;
  opacity: number;
};

export type WeatherField = {
  fall: FallFx[];
  twinkle: TwinkleFx[];
  fog: FogFx[];
  /** сила ветра: множитель для наклона/сноса частиц и порывов фона */
  wind: number;
};

export type FieldSize = { w: number; h: number };

/** mulberry32 - дешёвый seed-PRNG, одно поле на (погоду, размер) */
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
const pick = <T,>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)];

/**
 * Палитра частиц по погоде. `s` - scale-функция из useResponsive,
 * чтобы размеры росли на планшете вместе с интерфейсом.
 */
export function buildWeatherField(
  key: WeatherKey,
  size: FieldSize,
  s: (n: number) => number,
  reduceMotion: boolean,
): WeatherField {
  const r = makeRandom(hashKey(key) ^ Math.round(size.w * 7 + size.h * 13));
  const { w: fieldW, h: fieldH } = size;
  const fall: FallFx[] = [];
  const twinkle: TwinkleFx[] = [];
  const fog: FogFx[] = [];

  /** В статичном режиме («Уменьшить движение») частиц меньше - они не двигаются */
  const density = reduceMotion ? 0.55 : 1;
  const pathY = fieldH + s(90);

  const addDrop = (opts: {
    color: string;
    dur: [number, number];
    drift?: number;
    opacity?: number;
  }) => {
    const near = r() > 0.55;
    fall.push({
      id: fall.length,
      kind: 'drop',
      x: rnd(r, 0, Math.max(1, fieldW)),
      w: s(near ? 2.5 : 1.5),
      h: s(rnd(r, near ? 14 : 8, near ? 24 : 14)),
      color: opts.color,
      travelY: pathY,
      dur: rnd(r, opts.dur[0], opts.dur[1]),
      phase: r(),
      sway: 0,
      swayCycles: 0,
      spin: 0,
      drift: opts.drift ?? 0.9,
      opacity: opts.opacity ?? (near ? 0.85 : 0.45),
    });
  };

  /**
   * Капля-стикер (💧/💦 → weather-drop, волна 3 по запросу владельца):
   * добавляется К СТРУЯМ, не вместо. Рендерится глифом через
   * WeatherParticle; картинка крупнее эмодзи-кегля (IMAGE_SCALE в слое).
   */
  const addDropGlyph = (opts: { count: number; dur: [number, number] }) => {
    for (let i = 0; i < Math.round(opts.count * density); i++) {
      const near = r() > 0.45;
      fall.push({
        id: fall.length,
        kind: 'glyph',
        x: rnd(r, 0, Math.max(1, fieldW)),
        w: 0,
        h: 0,
        fontSize: s(rnd(r, 13, 21)),
        glyph: pick(r, ['💧', '💦']),
        color: APP_THEME.surface,
        travelY: pathY,
        dur: rnd(r, opts.dur[0], opts.dur[1]),
        phase: r(),
        sway: s(rnd(r, 2, 8)),
        swayCycles: rnd(r, 0.4, 1),
        spin: 0,
        drift: 0.9,
        opacity: near ? rnd(r, 0.85, 1) : rnd(r, 0.5, 0.75),
      });
    }
  };

  const addFlake = (glyph?: string) => {
    const near = r() > 0.5;
    fall.push({
      id: fall.length,
      kind: glyph ? 'glyph' : 'dot',
      x: rnd(r, 0, Math.max(1, fieldW)),
      w: s(glyph ? 0 : rnd(r, near ? 5 : 2.5, near ? 9 : 5)),
      h: s(glyph ? 0 : rnd(r, near ? 5 : 2.5, near ? 9 : 5)),
      fontSize: glyph ? s(rnd(r, 12, 22)) : undefined,
      glyph,
      color: glyph ? APP_THEME.surface : r() > 0.7 ? APP_THEME.snowGlow : APP_THEME.snowFlake,
      edge: !glyph && near,
      travelY: pathY,
      dur: rnd(r, 3600, 7200),
      phase: r(),
      sway: s(rnd(r, 8, 26)),
      swayCycles: rnd(r, 0.8, 2.2),
      spin: glyph ? rnd(r, -220, 220) : 0,
      drift: rnd(r, 0.2, 0.45),
      opacity: near ? rnd(r, 0.75, 1) : rnd(r, 0.4, 0.65),
    });
  };

  const addLeaf = () => {
    fall.push({
      id: fall.length,
      kind: 'glyph',
      x: rnd(r, 0, Math.max(1, fieldW)),
      w: 0,
      h: 0,
      fontSize: s(rnd(r, 15, 26)),
      glyph: pick(r, ['🍂', '🍃', '🍁']),
      color: APP_THEME.textPrimary,
      travelY: pathY,
      dur: rnd(r, 3400, 6400),
      phase: r(),
      sway: s(rnd(r, 14, 34)),
      swayCycles: rnd(r, 1, 2),
      spin: rnd(r, -420, 420),
      drift: rnd(r, 0.55, 0.85),
      opacity: rnd(r, 0.8, 1),
    });
  };

  const addSparkle = () => {
    twinkle.push({
      id: twinkle.length,
      x: rnd(r, 0, Math.max(1, fieldW)),
      y: rnd(r, 0, Math.max(1, fieldH * 0.85)),
      size: 0,
      fontSize: s(rnd(r, 11, 20)),
      sparkle: true,
      dur: rnd(r, 1400, 2600),
      phase: r(),
      color: APP_THEME.surface,
      opacity: rnd(r, 0.7, 1),
    });
  };

  switch (key) {
    case 'rain': {
      const n = Math.round(24 * density);
      for (let i = 0; i < n; i++) {
        addDrop({
          color: i % 3 === 0 ? APP_THEME.rainDropFar : APP_THEME.rainDrop,
          dur: [700, 1300],
        });
      }
      // Капли-стикеры к струям (волна 3B, по запросу владельца)
      addDropGlyph({ count: 7, dur: [900, 1500] });
      return { fall, twinkle, fog, wind: 0.5 };
    }
    case 'storm': {
      const n = Math.round(18 * density);
      for (let i = 0; i < n; i++) {
        addDrop({ color: APP_THEME.stormDrop, dur: [520, 900], drift: 1.15, opacity: 0.9 });
      }
      // Капли-стикеры к струям (волна 3B); в шторм их чуть меньше и они быстрее
      addDropGlyph({ count: 5, dur: [600, 1000] });
      return { fall, twinkle, fog, wind: 1 };
    }
    case 'snow': {
      const n = Math.round(20 * density);
      for (let i = 0; i < n; i++) addFlake(i % 6 === 0 ? '❄️' : undefined);
      return { fall, twinkle, fog, wind: 0.35 };
    }
    case 'winter': {
      const n = Math.round(17 * density);
      for (let i = 0; i < n; i++) addFlake(i % 4 === 0 ? '❄️' : undefined);
      return { fall, twinkle, fog, wind: 0.22 };
    }
    case 'autumn': {
      const n = Math.round(14 * density);
      for (let i = 0; i < n; i++) addLeaf();
      return { fall, twinkle, fog, wind: 0.6 };
    }
    case 'night': {
      const stars = Math.round(28 * density);
      for (let i = 0; i < stars; i++) {
        twinkle.push({
          id: i,
          x: rnd(r, 0, Math.max(1, fieldW)),
          y: rnd(r, 0, Math.max(1, fieldH * 0.72)),
          size: s(rnd(r, 2, 5.5)),
          dur: rnd(r, 900, 2400),
          phase: r(),
          color: r() > 0.8 ? APP_THEME.starWarm : APP_THEME.surface,
          opacity: rnd(r, 0.35, 0.95),
        });
      }
      // 3 метеора: видны только в начале своего цикла - «падает» не часто
      const meteors = reduceMotion ? 0 : 3;
      for (let i = 0; i < meteors; i++) {
        const fromX = rnd(r, fieldW * 0.25, fieldW);
        fall.push({
          id: fall.length,
          kind: 'meteor',
          x: fromX,
          w: s(2.5),
          h: s(rnd(r, 40, 72)),
          color: APP_THEME.starWarm,
          travelY: rnd(r, fieldH * 0.35, fieldH * 0.7),
          travelX: -rnd(r, fieldW * 0.18, fieldW * 0.3),
          dur: rnd(r, 2800, 4400),
          phase: r(),
          sway: 0,
          swayCycles: 0,
          spin: 0,
          drift: 0,
          opacity: 0.9,
          visible: [0, 0.18],
        });
      }
      return { fall, twinkle, fog, wind: 0 };
    }
    case 'fog': {
      const blobs = reduceMotion ? 3 : 6;
      for (let i = 0; i < blobs; i++) {
        fog.push({
          id: i,
          x: rnd(r, 0, Math.max(1, fieldW * 0.9)),
          y: rnd(r, 0, Math.max(1, fieldH * 0.82)),
          size: s(rnd(r, 90, 190)),
          dur: rnd(r, 14000, 26000),
          phase: r(),
          opacity: rnd(r, 0.22, 0.5),
        });
      }
      return { fall, twinkle, fog, wind: 0.15 };
    }
    case 'sun': {
      const sparkles = Math.round(6 * density);
      for (let i = 0; i < sparkles; i++) addSparkle();
      return { fall, twinkle, fog, wind: 0.1 };
    }
    case 'rainbow': {
      const sparkles = Math.round(14 * density);
      for (let i = 0; i < sparkles; i++) addSparkle();
      return { fall, twinkle, fog, wind: 0.15 };
    }
    default: {
      const n = Math.round(18 * density);
      for (let i = 0; i < n; i++) addFlake(i % 5 === 0 ? '❄️' : undefined);
      return { fall, twinkle, fog, wind: 0.3 };
    }
  }
}
