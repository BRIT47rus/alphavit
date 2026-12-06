import React, { useEffect, useMemo, useState } from 'react';
import { Animated } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import {
  castRay,
  DOG_BEAM_HALF_ANGLE,
  DOG_BEAM_RANGE,
  wallSegments,
  type MazeGrid,
  type Point,
} from '../../utils/mazeEngine';

// ─────────────────────────────────────────────────────────
// Луч-«взгляд» пёсика: конус, который честно упирается в стены.
//
// Каждый луч конуса обрезается castRay по стенам лабиринта, поэтому
// свет не «просвечивает» сквозь стены - видно ровно то, что пёсик
// реально видит (та же логика, что у inVisionCone для поимки).
// Полигон пересчитывается при движении/повороте с троттлингом:
// подписка на Animated живёт внутри компонента, экран не
// перерисовывается.
// ─────────────────────────────────────────────────────────

/** Как часто пересчитывать конус (мс). */
const UPDATE_MS = 90;
/** Число лучей конуса: больше - глаже край, но дороже. */
const RAYS = 18;

type Props = {
  /** Левый верх квадрата луча (как раньше beamPx): центр = + DOG_BEAM_RANGE. */
  anim: Animated.ValueXY;
  /** Поворот в градусах (Animated.Value). */
  rotate: Animated.Value;
  opacity: Animated.Value;
  cell: number;
  grid: MazeGrid;
  boardSide: number;
};

export default function DogBeam({ anim, rotate, opacity, cell, grid, boardSide }: Props) {
  const size = grid.size;
  const segments = useMemo(() => wallSegments(grid), [grid]);

  const [view, setView] = useState<{ origin: Point; poly: Point[] }>(() => {
    const origin: Point = { x: 0.5, y: 0.5 };
    return {
      origin,
      poly: Array.from({ length: RAYS + 1 }, (_, i) => {
        const a = -DOG_BEAM_HALF_ANGLE + (2 * DOG_BEAM_HALF_ANGLE * i) / RAYS;
        return castRay(segments, origin, a, DOG_BEAM_RANGE);
      }),
    };
  });

  useEffect(() => {
    let ax = 0;
    let ay = 0;
    let rot = 0;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const compute = () => {
      const origin: Point = { x: ax / cell + DOG_BEAM_RANGE, y: ay / cell + DOG_BEAM_RANGE };
      const base = (rot * Math.PI) / 180;
      const poly = Array.from({ length: RAYS + 1 }, (_, i) => {
        const a = base - DOG_BEAM_HALF_ANGLE + (2 * DOG_BEAM_HALF_ANGLE * i) / RAYS;
        return castRay(segments, origin, a, DOG_BEAM_RANGE);
      });
      setView({ origin, poly });
    };
    const schedule = () => {
      const wait = UPDATE_MS - (Date.now() - last);
      if (wait <= 0) {
        last = Date.now();
        compute();
        return;
      }
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        last = Date.now();
        compute();
      }, wait);
    };

    const idX = anim.x.addListener(({ value }) => {
      ax = value;
      schedule();
    });
    const idY = anim.y.addListener(({ value }) => {
      ay = value;
      schedule();
    });
    const idR = rotate.addListener(({ value }) => {
      rot = value;
      schedule();
    });
    return () => {
      anim.x.removeListener(idX);
      anim.y.removeListener(idY);
      rotate.removeListener(idR);
      if (timer) clearTimeout(timer);
    };
  }, [anim, cell, rotate, segments]);

  const path = `M ${view.origin.x} ${view.origin.y} ${view.poly
    .map((p) => `L ${p.x.toFixed(3)} ${p.y.toFixed(3)}`)
    .join(' ')} Z`;

  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: boardSide, height: boardSide, opacity }}
    >
      <Svg width={boardSide} height={boardSide} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <RadialGradient
            id="mazeDogBeam"
            gradientUnits="userSpaceOnUse"
            cx={view.origin.x}
            cy={view.origin.y}
            r={DOG_BEAM_RANGE}
          >
            <Stop offset="0" stopColor={APP_THEME.mazeCurrentBg} stopOpacity={0.62} />
            <Stop offset="0.72" stopColor={APP_THEME.mazeVowelBg} stopOpacity={0.2} />
            <Stop offset="1" stopColor={APP_THEME.mazeVowelBg} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Path
          d={path}
          fill="url(#mazeDogBeam)"
          stroke={APP_THEME.mazeVowelBorder}
          strokeWidth={Math.max(0.01, 0.02)}
          strokeOpacity={0.28}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}
