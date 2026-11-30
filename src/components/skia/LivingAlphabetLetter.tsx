import React, { useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  Fill,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Skia,
  FillType,
  vec,
} from '@shopify/react-native-skia';
import Animated, {
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { ALPHABET_EFFECTS, type AlphabetEngine } from '../../constants/alphabetEffects';
import { ALPHABET_LETTER_PATHS } from '../../constants/alphabetLetterPaths';
import { sparklePathD } from './particles';

/** Высота глифа относительно кегля статичной буквы: живая буква не крупнее обычной. */
const GLYPH_TO_FONT = 0.74;

type Props = {
  /** Заглавная буква А-Я (глиф из ALPHABET_LETTER_PATHS). */
  letter: string;
  /** Ширина зоны буквы, px. */
  width: number;
  /** Высота зоны буквы, px (может отличаться от ширины). */
  height: number;
  /** Кегль статичной буквы клетки - живая буква берёт тот же визуальный размер. */
  font?: number;
  reduceMotion: boolean;
};

type Bounds = { x: number; y: number; width: number; height: number };

/**
 * Живая буква «Буквоши»: процедурная анимация-ассоциация внутри силуэта
 * буквы (слово из ALPHABET_EFFECTS совпадает с видео буквы).
 *
 * - Силуэт: глиф из alphabetLetterPaths (Nunito Bold, округлый детский),
 *   FillType.EvenOdd - внутренние просветы А, В, О, Ф, Ю... прозрачны,
 *   ребёнок не перепутает «О» с кругом.
 * - Анимация: одна SharedValue времени + useDerivedValue на фигуры -
 *   60 FPS без перерисовки React-дерева; канвас смонтирован только пока
 *   живой режим активен (~2 с в «Азбуке»), рамкбэк stops на размонтировании.
 * - Поверх маски - читаемость: внутренняя тень (толстый тёмный штрих,
 *   обрезанный клипом) + аккуратный светлый контур.
 * - reduceMotion: статичные градиенты без анимации.
 *
 * ВНИМАНИЕ (веб): модуль вычисляется только после загрузки canvaskit.wasm -
 * импортировать его статически из экранов нельзя (в RN Skia 2.6.2 Skia.web
 * инициализируется при вычислении модуля). Экраны подключают через
 * require() по готовности (паттерн LetterTrace/LetterCell).
 */
export default function LivingAlphabetLetter({ letter, width, height, font, reduceMotion }: Props) {
  const effect = ALPHABET_EFFECTS[letter];
  const entry = ALPHABET_LETTER_PATHS[letter];

  // Глиф-маска: evenodd держит просветы прозрачными (А, В, О, Ф, Ю...).
  const path = useMemo(() => {
    const p = Skia.Path.MakeFromSVGString(entry.d);
    if (p) p.setFillType(FillType.EvenOdd);
    return p;
  }, [entry.d]);

  // Пружинка-«желе» на появление живого режима (монтаж = активация).
  // Мягкий вход без перелёта: раньше 0.84 + damping 7 раздувал букву до ~1.1.
  const jelly = useSharedValue(0.94);
  useEffect(() => {
    if (reduceMotion) {
      jelly.value = 1;
      return;
    }
    jelly.value = withSpring(1, { damping: 16, stiffness: 180, mass: 0.8 });
    // jelly - стабильный SharedValue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  const t = useSharedValue(0);
  // rAF - только для анимации; reduce-motion обходит его (постоянные канвасы
  // на карточках не жгут кадры в статике).
  useFrameCallback(
    (frame) => {
      t.value = frame.timeSinceFirstFrame / 1000;
    },
    !reduceMotion,
  );
  useEffect(() => {
    if (reduceMotion) t.value = 0.35;
    // t - стабильный SharedValue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  const bounds: Bounds | null = useMemo(() => {
    if (!path) return null;
    const b = path.getBounds();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  }, [path]);

  // Все хуки - до раннего возврата (правила хуков). Преобразования работают
  // с nullable bounds, пока глиф не готов.
  const jellyScale = useDerivedValue(() => [{ scale: jelly.value }]);

  if (!effect || !path || !bounds) return null;

  // Глиф вписан в кегль статичной буквы (а не в 92% клетки - это и было «увеличение»).
  const cell = Math.min(width, height);
  const target = font ? font * GLYPH_TO_FONT : cell * 0.6;
  const fit = Math.min(target, cell * 0.9) / Math.max(bounds.width, bounds.height, 1);
  const tx = (width - bounds.width * fit) / 2 - bounds.x * fit;
  const ty = (height - bounds.height * fit) / 2 - bounds.y * fit;
  const transform = [{ translateX: tx }, { translateY: ty }, { scale: fit }];
  // Контуры рисуются в координатах глифа, поэтому толщина в px делится на fit.
  // Раньше обводка задавалась в px прямо в глифе и при fit≈0.16 становилась
  // тоньше полпикселя - отсюда «невнятная» отрисовка.
  const px = (v: number) => v / fit;
  const outlineW = px(Math.max(2, cell * 0.028));
  const innerW = px(Math.max(1, cell * 0.012));
  const shadowW = px(Math.max(4, cell * 0.08));

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { width, height, transform: jellyScale }]}>
      {/* Явные пиксельные размеры: веб-рендерер снимает clientWidth в onLayout */}
      <Canvas style={{ width, height }}>
        {/* Мягкая тень буквы на подложке: глубина без рамок */}
        <Group transform={transform}>
          <Group opacity={0.32} transform={[{ translateY: bounds.height * 0.035 }]}>
            <Path path={path} color="#1B2A4A">
              <BlurMask blur={px(cell * 0.035)} style="normal" />
            </Path>
          </Group>
          {/* Анимация строго внутри силуэта; просветы evenodd прозрачны */}
          <Group clip={path}>
            <EngineLayer engine={effect.engine} theme={effect.theme} colors={effect.colors} t={t} reduceMotion={reduceMotion} size={cell} bounds={bounds} />
            {/* Объём: светлый верх, тёплый низ */}
            <Fill>
              <LinearGradient
                start={vec(0, bounds.y)}
                end={vec(0, bounds.y + bounds.height)}
                colors={['#FFFFFF40', '#FFFFFF00', '#00000038']}
              />
            </Fill>
            {/* Блик, который медленно проходит по букве */}
            <Sheen t={t} bounds={bounds} reduceMotion={reduceMotion} />
            {/* Внутренняя тень: толстый тёмный штрих, обрезанный клипом */}
            <Path path={path} style="stroke" strokeWidth={shadowW} color="#00000026" />
          </Group>
          {/* Двойной контур: тёмная тонкая кромка + светлая линия - буква читается на любом фоне */}
          <Path path={path} style="stroke" strokeWidth={outlineW * 1.5} color="#1B2A4A40" />
          <Path path={path} style="stroke" strokeWidth={outlineW} color="#FFFFFFE6" />
          <Path path={path} style="stroke" strokeWidth={innerW} color="#FFFFFF" opacity={0.55} />
        </Group>
        {/* Искорки по углам буквы: в координатах канваса, мигают по фазе */}
        {reduceMotion
          ? null
          : SPARKLE_SPOTS.map((s, i) => (
              <Sparkle
                key={i}
                x={tx + (bounds.x + bounds.width * s[0]) * fit}
                y={ty + (bounds.y + bounds.height * s[1]) * fit}
                r={cell * (0.045 + (i % 2) * 0.02)}
                phase={i * 1.7}
                t={t}
              />
            ))}
      </Canvas>
    </Animated.View>
  );
}

/** Точки искорок в долях глифа (x, y): верх-право, низ-лево, середина-лево, низ-право. */
const SPARKLE_SPOTS: readonly (readonly [number, number])[] = [
  [1.02, 0.02],
  [-0.04, 0.98],
  [-0.06, 0.4],
  [1.04, 0.72],
];

/** Блик: диагональная полоса света проходит по букве раз в ~4 с. */
function Sheen({ t, bounds, reduceMotion }: { t: SharedValue<number>; bounds: Bounds; reduceMotion: boolean }) {
  const band = bounds.width * 0.32;
  const transform = useDerivedValue(() => {
    const p = ((t.value * 0.25) % 1.6) - 0.3;
    return [{ translateX: bounds.x - band + p * (bounds.width + band * 2) }];
  });
  if (reduceMotion) return null;
  return (
    <Group transform={transform}>
      <Rect x={0} y={bounds.y} width={band} height={bounds.height}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(band, 0)}
          colors={['#FFFFFF00', '#FFFFFFB0', '#FFFFFF00']}
        />
      </Rect>
    </Group>
  );
}

/** Искорка-четырёхлучевка: пульсирует по своей фазе, без setState. */
function Sparkle({ x, y, r, phase, t }: { x: number; y: number; r: number; phase: number; t: SharedValue<number> }) {
  const scale = useDerivedValue(() => {
    const s = 0.35 + 0.65 * Math.max(0, Math.sin(t.value * 2.6 + phase));
    return [{ scale: s }];
  });
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group transform={scale}>
        <Path path={sparklePathD(r)} color="#FFFFFF" />
      </Group>
    </Group>
  );
}

type EngineProps = {
  engine: AlphabetEngine;
  theme?: 'watermelon';
  colors: string[];
  t: SharedValue<number>;
  reduceMotion: boolean;
  size: number;
  bounds: Bounds;
};

/** Выбор движка текстуры; всё рисуется в координатах глифа (bounds). */
function EngineLayer({ engine, theme, colors, t, reduceMotion, size, bounds }: EngineProps) {
  if (engine === 'fire') return <FireEngine colors={colors} t={t} reduceMotion={reduceMotion} bounds={bounds} />;
  if (engine === 'water') return <WaterEngine colors={colors} t={t} reduceMotion={reduceMotion} bounds={bounds} />;
  if (engine === 'nature') return <NatureEngine colors={colors} t={t} reduceMotion={reduceMotion} bounds={bounds} />;
  if (engine === 'sweet_magic' && theme === 'watermelon') {
    return <WatermelonEngine colors={colors} t={t} reduceMotion={reduceMotion} bounds={bounds} />;
  }
  return <StaticEngine engine={engine} colors={colors} t={t} reduceMotion={reduceMotion} bounds={bounds} size={size} />;
}

type BaseProps = {
  colors: string[];
  t: SharedValue<number>;
  reduceMotion: boolean;
  bounds: Bounds;
};

/** Язык пламени: капля, колышется по синусу времени. */
function Flame({ color, cx, top, height, width, phase, t, reduceMotion }: {
  color: string;
  cx: number;
  top: number;
  height: number;
  width: number;
  phase: number;
  t: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const transform = useDerivedValue(() => {
    const sway = reduceMotion ? 0 : Math.sin(t.value * 2.2 + phase);
    return [
      { translateX: cx + sway * width * 0.15 },
      { translateY: top - Math.abs(sway) * height * 0.03 },
      { rotate: sway * 0.1 },
    ];
  });
  const scaleY = useDerivedValue(() => [{ scaleY: reduceMotion ? 1 : 1 + Math.sin(t.value * 3 + phase) * 0.08 }]);
  const d = `M 0 ${height.toFixed(1)} C ${(-width).toFixed(1)} ${(height * 0.75).toFixed(1)}, ${(-width * 0.55).toFixed(1)} ${(height * 0.3).toFixed(1)}, 0 0 C ${(width * 0.55).toFixed(1)} ${(height * 0.3).toFixed(1)}, ${width.toFixed(1)} ${(height * 0.75).toFixed(1)}, 0 ${height.toFixed(1)} Z`;
  return (
    <Group transform={transform}>
      <Group transform={scaleY}>
        <Path path={d} color={color} opacity={0.85}>
          <BlurMask blur={Math.max(2, width * 0.25)} style="normal" />
        </Path>
      </Group>
    </Group>
  );
}

/** Пламя: градиент снизу вверх + колышущиеся языки + поднимающиеся искры. */
function FireEngine({ colors, t, reduceMotion, bounds }: BaseProps) {
  const { x, y, width: w, height: h } = bounds;
  const flames = [0, 1, 2].map((i) => ({
    cx: x + w * (0.24 + i * 0.26),
    top: y + h * 0.14,
    height: h * (0.42 + i * 0.09),
    width: w * 0.19,
    phase: i * 2.1,
  }));
  return (
    <Group>
      <Fill>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={[colors[0], colors[1], colors[2]]} />
      </Fill>
      {flames.map((f, i) => (
        <Flame key={i} color={i === 0 ? colors[0] : colors[1]} cx={f.cx} top={f.top} height={f.height} width={f.width} phase={f.phase} t={t} reduceMotion={reduceMotion} />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <Riser
          key={i}
          t={t}
          reduceMotion={reduceMotion}
          phase={(i * 0.137) % 1}
          x0={x + w * (0.14 + ((i * 0.31) % 0.72))}
          yBottom={y + h * 0.85}
          rise={h * 0.75}
          r={Math.max(1.5, w * 0.022) + (i % 3)}
          color="#FFF7C2"
          wobble={w * 0.05}
        />
      ))}
      <Circle cx={x + w / 2} cy={y + h * 0.9} r={w * 0.16} color={colors[0]} opacity={0.6}>
        <BlurMask blur={w * 0.1} style="normal" />
      </Circle>
    </Group>
  );
}

/** Слой волн: синусоида с запасом ширины, течёт по X без стыка. */
function WaveLayer({ color, x, topY, width, amp, periods, speed, opacity, phase, t, reduceMotion }: {
  color: string;
  x: number;
  topY: number;
  width: number;
  amp: number;
  periods: number;
  speed: number;
  opacity: number;
  phase: number;
  t: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const span = width * 2.4;
  const step = span / (periods * 2);
  let d = `M 0 0`;
  for (let i = 0; i < periods * 2; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    d += ` Q ${(step * (i + 0.5)).toFixed(1)} ${(dir * amp).toFixed(1)} ${(step * (i + 1)).toFixed(1)} 0`;
  }
  d += ` L ${span.toFixed(1)} ${(amp * 2 + 6).toFixed(1)} L 0 ${(amp * 2 + 6).toFixed(1)} Z`;
  const transform = useDerivedValue(() => {
    // Движение влево со склейкой: запас span-ширины закрывает букву целиком.
    const drift = reduceMotion ? phase : (t.value * speed + phase) % (span - width);
    return [{ translateX: x - drift }, { translateY: topY }];
  });
  return (
    <Group transform={transform} opacity={opacity}>
      <Path path={d} color={color} />
    </Group>
  );
}

/** Вода: два слоя синусоидальных волн (течение) + всплывающие пузырьки. */
function WaterEngine({ colors, t, reduceMotion, bounds }: BaseProps) {
  const { x, y, width: w, height: h } = bounds;
  return (
    <Group>
      <Fill>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={['#E8F7FF', colors[0], colors[1]]} />
      </Fill>
      {/* Волны двигаются по X, обрезка - клипом буквы (группа выше) */}
      <WaveLayer color={colors[1]} x={x} topY={y + h * 0.42} width={w} amp={h * 0.05} periods={3} speed={w * 0.5} opacity={0.5} phase={0} t={t} reduceMotion={reduceMotion} />
      <WaveLayer color={colors[2]} x={x} topY={y + h * 0.58} width={w} amp={h * 0.04} periods={2.5} speed={w * 0.32} opacity={0.45} phase={w * 0.6} t={t} reduceMotion={reduceMotion} />
      <WaveLayer color={colors[2]} x={x} topY={y + h * 0.74} width={w} amp={h * 0.035} periods={2} speed={w * 0.22} opacity={0.4} phase={w * 0.3} t={t} reduceMotion={reduceMotion} />
      {Array.from({ length: 6 }, (_, i) => (
        <Riser
          key={i}
          t={t}
          reduceMotion={reduceMotion}
          phase={(i * 0.173) % 1}
          x0={x + w * (0.12 + ((i * 0.27) % 0.76))}
          yBottom={y + h * 0.9}
          rise={h * 0.6}
          r={Math.max(1.5, w * 0.02) + (i % 3) * 0.8}
          color="#FFFFFF"
          wobble={w * 0.04}
        />
      ))}
    </Group>
  );
}

/** Травинка: качается вокруг нижней точки. */
function Blade({ color, cx, baseY, height, phase, t, reduceMotion }: {
  color: string;
  cx: number;
  baseY: number;
  height: number;
  phase: number;
  t: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const transform = useDerivedValue(() => {
    const sway = reduceMotion ? 0 : Math.sin(t.value * 1.8 + phase);
    return [{ translateX: cx }, { translateY: baseY }, { rotate: sway * 0.22 }];
  });
  return (
    <Group transform={transform}>
      <Path path={`M -2.5 0 Q -1 ${(-height * 0.55).toFixed(1)} 0 ${(-height).toFixed(1)} Q 1 ${(-height * 0.55).toFixed(1)} 2.5 0 Z`} color={color} opacity={0.8} />
    </Group>
  );
}

/** Цветок: 5 лепестков вокруг центра, мягкий пульс. */
function Flower({ cx, cy, r, color, phase, t, reduceMotion }: {
  cx: number;
  cy: number;
  r: number;
  color: string;
  phase: number;
  t: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const scale = useDerivedValue(() => [{ scale: reduceMotion ? 1 : 1 + Math.sin(t.value * 2.4 + phase) * 0.12 }]);
  const petals = [0, 1, 2, 3, 4].map((p) => {
    const a = (p / 5) * Math.PI * 2;
    return <Circle key={p} cx={Math.cos(a) * r * 1.4} cy={Math.sin(a) * r * 1.4} r={r} color={color} opacity={0.9} />;
  });
  return (
    <Group origin={vec(cx, cy)} transform={scale}>
      <Group transform={[{ translateX: cx }, { translateY: cy }]}>
        {petals}
        <Circle r={r * 0.75} color="#FFE773" />
      </Group>
    </Group>
  );
}

/** Природа: травинки качаются снизу, цветы пульсируют бутонами. */
function NatureEngine({ colors, t, reduceMotion, bounds }: BaseProps) {
  const { x, y, width: w, height: h } = bounds;
  const flowerColor = colors[2] ?? colors[0];
  return (
    <Group>
      <Fill>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={['#F2FBDF', colors[0], colors[1]]} />
      </Fill>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Blade
          key={i}
          color={i % 2 === 0 ? colors[1] : '#2E7D3A'}
          cx={x + w * (0.1 + i * 0.13)}
          baseY={y + h * 0.94}
          height={h * (0.2 + (i % 3) * 0.05)}
          phase={i * 1.7}
          t={t}
          reduceMotion={reduceMotion}
        />
      ))}
      {[0.22, 0.5, 0.78].map((fx, i) => (
        <Flower
          key={i}
          cx={x + w * fx}
          cy={y + h * (0.3 + (i % 2) * 0.22)}
          r={Math.max(3.5, w * 0.035)}
          color={flowerColor}
          phase={i * 2.2}
          t={t}
          reduceMotion={reduceMotion}
        />
      ))}
    </Group>
  );
}

/** Семечка арбуза: чёрная капелька с лёгким покачиванием. */
function Seed({ x, y, size, phase, t, reduceMotion }: {
  x: number;
  y: number;
  size: number;
  phase: number;
  t: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const transform = useDerivedValue(() => {
    const sway = reduceMotion ? 0 : Math.sin(t.value * 1.4 + phase);
    return [{ translateX: x + sway * size * 0.4 }, { translateY: y }, { rotate: sway * 0.3 }];
  });
  return (
    <Group transform={transform}>
      <Path path={`M 0 ${(-size * 0.7).toFixed(1)} Q ${(size * 0.55).toFixed(1)} 0 0 ${(size).toFixed(1)} Q ${(-size * 0.55).toFixed(1)} 0 0 ${(-size * 0.7).toFixed(1)} Z`} color="#2B2B2B" />
    </Group>
  );
}

/** Арбуз (sweet_magic/watermelon): мякоть, корка снизу, семечки. */
function WatermelonEngine({ colors, t, reduceMotion, bounds }: BaseProps) {
  const { x, y, width: w, height: h } = bounds;
  return (
    <Group>
      {/* Мякоть: радиальный градиент от центра */}
      <Group origin={vec(x + w / 2, y + h / 2)} transform={useDerivedValue(() => [{ scale: reduceMotion ? 1 : 1 + Math.sin(t.value * 1.6) * 0.03 }])}>
        <Circle cx={x + w / 2} cy={y + h / 2} r={Math.max(w, h) * 0.75}>
          <RadialGradient c={vec(x + w / 2, y + h / 2)} r={Math.max(w, h) * 0.8} colors={['#FFB2A8', colors[0], '#E83A3A']} />
        </Circle>
      </Group>
      {/* Корка: зелёная дуга снизу буквы */}
      <Path
        path={`M ${(x - w * 0.1).toFixed(1)} ${(y + h * 0.82).toFixed(1)} Q ${(x + w / 2).toFixed(1)} ${(y + h * 1.02).toFixed(1)} ${(x + w * 1.1).toFixed(1)} ${(y + h * 0.82).toFixed(1)} L ${(x + w * 1.1).toFixed(1)} ${(y + h * 1.1).toFixed(1)} L ${(x - w * 0.1).toFixed(1)} ${(y + h * 1.1).toFixed(1)} Z`}
        color={colors[1]}
      />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Seed
          key={i}
          x={x + w * (0.18 + ((i * 0.23) % 0.64))}
          y={y + h * (0.3 + ((i * 0.19) % 0.45))}
          size={w * 0.024}
          phase={i * 2.1}
          t={t}
          reduceMotion={reduceMotion}
        />
      ))}
    </Group>
  );
}

/**
 * Статичная текстура для движков, которые ещё не оживили (волна 2):
 * мягкий градиент + медленный блик - буква уже «предметная», анимация
 * движков подключается по очереди.
 */
function StaticEngine({ engine, colors, t, reduceMotion, bounds, size }: BaseProps & { engine: AlphabetEngine; size: number }) {
  const { x, y, width: w, height: h } = bounds;
  const angle = engine === 'frost' || engine === 'sound_wave' ? 0.35 : 0.6;
  const shineX = useDerivedValue(() => x + w * (0.3 + (reduceMotion ? 0.1 : Math.sin(t.value * 0.9) * 0.16)));
  const shineY = useDerivedValue(() => y + h * 0.3);
  return (
    <Group>
      <Fill>
        <LinearGradient
          start={vec(x, y)}
          end={vec(x + w * angle, y + h)}
          colors={[colors[0], colors[1] ?? colors[0], colors[2] ?? colors[1] ?? colors[0]]}
        />
      </Fill>
      <Circle cx={shineX} cy={shineY} r={size * 0.16} color="#FFFFFF55">
        <BlurMask blur={size * 0.1} style="normal" />
      </Circle>
    </Group>
  );
}

/** Поднимающаяся частица (искра/пузырёк): жизнь циклична по phase. */
function Riser({
  t,
  reduceMotion,
  phase,
  x0,
  yBottom,
  rise,
  r,
  color,
  wobble,
}: {
  t: SharedValue<number>;
  reduceMotion: boolean;
  phase: number;
  x0: number;
  yBottom: number;
  rise: number;
  r: number;
  color: string;
  wobble: number;
}) {
  const cy = useDerivedValue(() => {
    const lt = reduceMotion ? phase : (t.value * 0.5 + phase) % 1;
    return yBottom - lt * rise;
  });
  const cx = useDerivedValue(() => {
    const lt = reduceMotion ? phase : (t.value * 0.5 + phase) % 1;
    return x0 + Math.sin(lt * Math.PI * 2.5 + phase * 9) * wobble;
  });
  const opacity = useDerivedValue(() => {
    const lt = reduceMotion ? phase : (t.value * 0.5 + phase) % 1;
    return Math.sin(Math.min(1, lt * 1.15) * Math.PI) * 0.85;
  });
  return (
    <Circle cx={cx} cy={cy} r={r} color={color} opacity={opacity}>
      <BlurMask blur={r} style="normal" />
    </Circle>
  );
}
