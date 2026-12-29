import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import {
  conePolygon,
  DOG_BEAM_HALF_ANGLE,
  DOG_BEAM_RANGE,
  gridWidth,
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
  origin?: Point;
  /** Начальное направление в радианах, т.к. Animated не публикует старое значение новым слушателям. */
  direction?: number;
  night?: boolean;
};

function DogBeam({ anim, rotate, opacity, cell, grid, boardSide,
  origin = { x: 0.5, y: 0.5 }, direction = 0, night = false }: Props) {
  const size = grid.size;
  const columns = gridWidth(grid);
  const boardWidth = columns * cell;
  const segments = useMemo(() => wallSegments(grid), [grid]);

  const pose = useRef({ x: origin.x, y: origin.y, angle: direction });
  const [view, setView] = useState<{ origin: Point; poly: Point[] }>(() => ({
    origin, poly: conePolygon(segments, origin, direction, DOG_BEAM_HALF_ANGLE, DOG_BEAM_RANGE, RAYS),
  }));

  useEffect(() => {
    const p = pose.current;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    // ValueXY публикует x и y последовательно. Считаем конус только после
    // обеих координат и поворота, чтобы луч на один кадр не прыгал за стену.
    const schedule = () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        last = Date.now();
        const from = { x: p.x, y: p.y };
        setView({ origin: from, poly: conePolygon(segments, from, p.angle, DOG_BEAM_HALF_ANGLE, DOG_BEAM_RANGE, RAYS) });
      }, Math.max(0, UPDATE_MS - (Date.now() - last)));
    };

    const position = anim.addListener(({ x, y }) => {
      const nextX = x / cell + DOG_BEAM_RANGE;
      const nextY = y / cell + DOG_BEAM_RANGE;
      if (nextX === p.x && nextY === p.y) return;
      p.x = nextX;
      p.y = nextY;
      schedule();
    });
    const idR = rotate.addListener(({ value }) => {
      const angle = value * Math.PI / 180;
      if (p.angle === angle) return;
      p.angle = angle;
      schedule();
    });
    return () => {
      anim.removeListener(position);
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
      style={{ position: 'absolute', left: 0, top: 0, width: boardWidth, height: boardSide, opacity }}
    >
      <Svg width={boardWidth} height={boardSide} viewBox={`0 0 ${columns} ${size}`}>
        <Defs>
          <RadialGradient
            id="mazeDogBeam"
            gradientUnits="userSpaceOnUse"
            cx={view.origin.x}
            cy={view.origin.y}
            r={DOG_BEAM_RANGE}
          >
            <Stop offset="0" stopColor={night ? APP_THEME.brightGold : APP_THEME.mazeCurrentBg} stopOpacity={night ? 0.86 : 0.62} />
            <Stop offset="0.72" stopColor={night ? APP_THEME.honey : APP_THEME.mazeVowelBg} stopOpacity={night ? 0.38 : 0.2} />
            <Stop offset="1" stopColor={APP_THEME.mazeVowelBg} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Path
          d={path}
          fill="url(#mazeDogBeam)"
          stroke={night ? APP_THEME.brightGold : APP_THEME.mazeVowelBorder}
          strokeWidth={night ? 0.03 : 0.02}
          strokeOpacity={night ? 0.56 : 0.28}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}

export default memo(DogBeam);
