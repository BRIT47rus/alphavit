import React, { useEffect, useMemo, useState } from 'react';
import { Animated } from 'react-native';
import Svg, { Circle, Defs, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import {
  conePolygon,
  DOG_BEAM_HALF_ANGLE,
  DOG_BEAM_RANGE,
  visibilityPolygon,
  wallSegments,
  type Cell,
  type MazeGrid,
  type Point,
} from '../../utils/mazeEngine';

// ─────────────────────────────────────────────────────────
// Темнота ночного режима: видно только то, что освещено.
//
// Свет кота - ПОЛИГОН ВИДИМОСТИ: веер лучей от кота упирается
// в стены (castRay), поэтому свет не проходит сквозь стены и не
// подсвечивает соседние коридоры за ними. Пёсик тоже носит фонарик:
// его конус света обрезается стенами так же. Полигоны
// пересчитываются при движении с троттлингом - подписки на Animated
// живут внутри этого компонента, экран не перерисовывается.
//
// Фонарики светят постоянно после зажигания: их дыры в маске -
// простые круги с мягким градиентом.
// ─────────────────────────────────────────────────────────

/** Радиус света фонарика кота и зажжённого фонарика в клетках. */
export const FLASH_RADIUS = 2.4;
export const LAMP_RADIUS = 2.8;

/** Как часто пересчитывать свет (мс), пока кто-то едет. */
const UPDATE_MS = 90;

type Props = {
  grid: MazeGrid;
  boardSide: number;
  /** Позиция левого верха фишки кота в пикселях (Animated). */
  catAnim: Animated.ValueXY;
  /** Зажжённые фонарики (клетки). */
  litLamps: readonly Cell[];
  /** Звезда-финиш: когда слово собрано, она светится сквозь темноту. */
  goalCell?: Cell | null;
  /** Фонарик пёсика: позиция (левый верх квадрата луча) и поворот. */
  dogAnim?: Animated.ValueXY;
  dogRotate?: Animated.Value;
  dogActive?: boolean;
};

type View = {
  origin: Point;
  poly: Point[];
  dog: { origin: Point; poly: Point[] } | null;
};

export default function NightLayer({
  grid,
  boardSide,
  catAnim,
  litLamps,
  goalCell,
  dogAnim,
  dogRotate,
  dogActive = false,
}: Props) {
  const size = grid.size;
  const cell = boardSide / size;
  const segments = useMemo(() => wallSegments(grid), [grid]);

  const [view, setView] = useState<View>(() => {
    const origin: Point = { x: 0.5, y: 0.5 };
    return {
      origin,
      poly: visibilityPolygon(segments, origin, FLASH_RADIUS),
      dog: dogActive
        ? {
            origin: { x: 0.5, y: 0.5 },
            poly: conePolygon(segments, { x: 0.5, y: 0.5 }, 0, DOG_BEAM_HALF_ANGLE, DOG_BEAM_RANGE),
          }
        : null,
    };
  });

  useEffect(() => {
    let ax = 0;
    let ay = 0;
    let dx = 0;
    let dy = 0;
    let rot = 0;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const compute = () => {
      const origin: Point = { x: ax / cell + 0.5, y: ay / cell + 0.5 };
      // dogAnim - левый верх клетки-фишки собаки: центр = +0.5 клетки.
      const dogOrigin: Point = { x: dx / cell + 0.5, y: dy / cell + 0.5 };
      setView({
        origin,
        poly: visibilityPolygon(segments, origin, FLASH_RADIUS),
        dog: dogActive
          ? {
              origin: dogOrigin,
              poly: conePolygon(segments, dogOrigin, (rot * Math.PI) / 180, DOG_BEAM_HALF_ANGLE, DOG_BEAM_RANGE),
            }
          : null,
      });
    };
    const schedule = () => {
      const wait = UPDATE_MS - (Date.now() - last);
      if (wait <= 0) {
        last = Date.now();
        compute();
        return;
      }
      // Хвостовое обновление: последняя позиция не теряется.
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        last = Date.now();
        compute();
      }, wait);
    };

    const cleanups: (() => void)[] = [];
    const watch = (value: Animated.Value, set: (v: number) => void) => {
      const id = value.addListener(({ value: v }) => {
        set(v);
        schedule();
      });
      cleanups.push(() => value.removeListener(id));
    };
    watch(catAnim.x, (v) => { ax = v; });
    watch(catAnim.y, (v) => { ay = v; });
    if (dogActive && dogAnim && dogRotate) {
      watch(dogAnim.x, (v) => { dx = v; });
      watch(dogAnim.y, (v) => { dy = v; });
      watch(dogRotate, (v) => { rot = v; });
    }
    return () => {
      for (const c of cleanups) c();
      if (timer) clearTimeout(timer);
    };
  }, [catAnim, cell, dogActive, dogAnim, dogRotate, segments]);

  const lightPath = (origin: Point, poly: Point[]) =>
    `M ${origin.x} ${origin.y} ${poly.map((p) => `L ${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join(' ')} Z`;

  return (
    <Svg
      pointerEvents="none"
      width={boardSide}
      height={boardSide}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: 'absolute', left: 0, top: 0 }}
    >
      <Defs>
        {/* Дыра света фонариков: по границам круга (objectBoundingBox) */}
        <RadialGradient id="nightHole">
          <Stop offset="0" stopColor="black" stopOpacity="1" />
          <Stop offset="0.6" stopColor="black" stopOpacity="1" />
          <Stop offset="1" stopColor="white" stopOpacity="1" />
        </RadialGradient>
        {/* Дыра света кота: градиент из центра полигона в клетках */}
        <RadialGradient
          id="nightFlash"
          gradientUnits="userSpaceOnUse"
          cx={view.origin.x}
          cy={view.origin.y}
          r={FLASH_RADIUS}
        >
          <Stop offset="0" stopColor="black" stopOpacity="1" />
          <Stop offset="0.55" stopColor="black" stopOpacity="1" />
          <Stop offset="1" stopColor="white" stopOpacity="1" />
        </RadialGradient>
        {/* Дыра света пёсика: конус, обрезанный стенами */}
        <RadialGradient
          id="nightDog"
          gradientUnits="userSpaceOnUse"
          cx={view.dog ? view.dog.origin.x : 0}
          cy={view.dog ? view.dog.origin.y : 0}
          r={DOG_BEAM_RANGE}
        >
          <Stop offset="0" stopColor="black" stopOpacity="1" />
          <Stop offset="0.6" stopColor="black" stopOpacity="1" />
          <Stop offset="1" stopColor="white" stopOpacity="1" />
        </RadialGradient>
        <Mask id="nightMask" maskUnits="userSpaceOnUse" x="0" y="0" width={size} height={size}>
          {/* Белое - темнота видна */}
          <Rect x="0" y="0" width={size} height={size} fill="white" />
          {litLamps.map((c, i) => (
            <Circle key={`lamp-${i}`} cx={c.x + 0.5} cy={c.y + 0.5} r={LAMP_RADIUS} fill="url(#nightHole)" />
          ))}
          {goalCell && (
            <Circle cx={goalCell.x + 0.5} cy={goalCell.y + 0.5} r={1.4} fill="url(#nightHole)" />
          )}
          {view.dog && <Path d={lightPath(view.dog.origin, view.dog.poly)} fill="url(#nightDog)" />}
          {/* Свет кота: только видимая по коридорам область */}
          <Path d={lightPath(view.origin, view.poly)} fill="url(#nightFlash)" />
          {/* Ближний круг у самого кота - фишка не «стоит в темноте» */}
          <Circle cx={view.origin.x} cy={view.origin.y} r={0.5} fill="black" />
        </Mask>
      </Defs>
      <Rect x="0" y="0" width={size} height={size} fill={APP_THEME.nightOverlay} mask="url(#nightMask)" />
    </Svg>
  );
}
