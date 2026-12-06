import React, { useEffect, useMemo, useState } from 'react';
import { Animated } from 'react-native';
import Svg, { Circle, Defs, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import {
  visibilityPolygon,
  wallSegments,
  type Cell,
  type MazeGrid,
  type Point,
} from '../../utils/mazeEngine';

// ─────────────────────────────────────────────────────────
// Темнота ночного режима: видно только то, что освещает фонарик.
//
// Свет кота - это ПОЛИГОН ВИДИМОСТИ: веер лучей от кота упирается
// в стены (castRay), поэтому свет не проходит сквозь стены и не
// подсвечивает соседние коридоры за ними. Полигон пересчитывается
// при движении кота с троттлингом (подписка на catAnim внутри этого
// компонента - экран не перерисовывается).
//
// Фонарики, наоборот, светят постоянно после зажигания: их дыры в
// маске - простые круги с мягким градиентом.
// ─────────────────────────────────────────────────────────

/** Радиус света фонарика кота и зажжённого фонарика в клетках. */
export const FLASH_RADIUS = 3.2;
export const LAMP_RADIUS = 2.8;

/** Как часто пересчитывать полигон света (мс), пока кот едет. */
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
};

export default function NightLayer({ grid, boardSide, catAnim, litLamps, goalCell }: Props) {
  const size = grid.size;
  const cell = boardSide / size;
  const segments = useMemo(() => wallSegments(grid), [grid]);

  const [view, setView] = useState<{ origin: Point; poly: Point[] }>(() => {
    const origin: Point = { x: 0.5, y: 0.5 };
    return { origin, poly: visibilityPolygon(segments, origin, FLASH_RADIUS) };
  });

  useEffect(() => {
    let ax = 0;
    let ay = 0;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const compute = () => {
      const origin: Point = { x: ax / cell + 0.5, y: ay / cell + 0.5 };
      setView({ origin, poly: visibilityPolygon(segments, origin, FLASH_RADIUS) });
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

    const idX = catAnim.x.addListener(({ value }) => {
      ax = value;
      schedule();
    });
    const idY = catAnim.y.addListener(({ value }) => {
      ay = value;
      schedule();
    });
    return () => {
      catAnim.x.removeListener(idX);
      catAnim.y.removeListener(idY);
      if (timer) clearTimeout(timer);
    };
  }, [catAnim, cell, segments]);

  const lightPath = `M ${view.origin.x} ${view.origin.y} ${view.poly
    .map((p) => `L ${p.x.toFixed(3)} ${p.y.toFixed(3)}`)
    .join(' ')} Z`;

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
        <Mask id="nightMask" maskUnits="userSpaceOnUse" x="0" y="0" width={size} height={size}>
          {/* Белое - темнота видна */}
          <Rect x="0" y="0" width={size} height={size} fill="white" />
          {litLamps.map((c, i) => (
            <Circle key={`lamp-${i}`} cx={c.x + 0.5} cy={c.y + 0.5} r={LAMP_RADIUS} fill="url(#nightHole)" />
          ))}
          {goalCell && (
            <Circle cx={goalCell.x + 0.5} cy={goalCell.y + 0.5} r={1.4} fill="url(#nightHole)" />
          )}
          {/* Свет кота: только видимая по коридорам область */}
          <Path d={lightPath} fill="url(#nightFlash)" />
          {/* Ближний круг у самого кота - чтобы фишка не «стояла в темноте» */}
          <Circle cx={view.origin.x} cy={view.origin.y} r={0.5} fill="black" />
        </Mask>
      </Defs>
      <Rect x="0" y="0" width={size} height={size} fill={APP_THEME.nightOverlay} mask="url(#nightMask)" />
    </Svg>
  );
}
