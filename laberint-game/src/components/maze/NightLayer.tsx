import React from 'react';
import { Animated } from 'react-native';
import Svg, { Circle, Defs, Mask, RadialGradient, Rect, Stop } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import type { Cell } from '../../utils/mazeEngine';

// ─────────────────────────────────────────────────────────
// Темнота ночного режима: полупрозрачный тёмный слой с «дырами»
// света - вокруг котёнка (фонарик) и зажжённых фонариков.
//
// Дыры - чёрные круги в маске (белое = темнота видна, чёрное =
// дыра), край мягкий через радиальный градиент. Позиция фонарика -
// интерполяция catAnim (Animated), поэтому свет едет за котом в
// каждом кадре без re-render экрана.
// ─────────────────────────────────────────────────────────

// RNW добавляет `collapsable` в пропсы анимированных компонентов,
// для DOM-элементов SVG это невалидный атрибут - снимаем (паттерн
// RainbowWalls).
type CircleProps = React.ComponentProps<typeof Circle>;
const CircleClean = React.forwardRef<Circle, CircleProps>((props, ref) => {
  const clean = { ...props } as CircleProps & { collapsable?: boolean };
  delete clean.collapsable;
  return <Circle ref={ref} {...clean} />;
});
CircleClean.displayName = 'CircleClean';

const AnimatedCircle = Animated.createAnimatedComponent(CircleClean);

/** Радиус света фонарика и зажжённого фонарика в клетках. */
export const FLASH_RADIUS = 2.4;
export const LAMP_RADIUS = 2.8;

type Props = {
  /** Сторона поля в клетках. */
  size: number;
  /** Сторона поля в пикселях. */
  boardSide: number;
  /** Позиция левого верха фишки кота в пикселях (Animated). */
  catAnim: Animated.ValueXY;
  /** Зажжённые фонарики (клетки). */
  litLamps: readonly Cell[];
};

export default function NightLayer({ size, boardSide, catAnim, litLamps }: Props) {
  const cell = boardSide / size;
  const maxPx = Math.max(1, (size - 1) * cell);
  const toCell = (v: Animated.Value) =>
    v.interpolate({ inputRange: [0, maxPx], outputRange: [0.5, size - 0.5], extrapolate: 'clamp' });

  return (
    <Svg
      pointerEvents="none"
      width={boardSide}
      height={boardSide}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: 'absolute', left: 0, top: 0 }}
    >
      <Defs>
        {/* Дыра света: чёрное ядро (маска скрывает темноту) с мягким краем */}
        <RadialGradient id="nightHole">
          <Stop offset="0" stopColor="black" stopOpacity="1" />
          <Stop offset="0.62" stopColor="black" stopOpacity="1" />
          <Stop offset="1" stopColor="white" stopOpacity="1" />
        </RadialGradient>
        <Mask id="nightMask" maskUnits="userSpaceOnUse" x="0" y="0" width={size} height={size}>
          {/* Белое - темнота видна */}
          <Rect x="0" y="0" width={size} height={size} fill="white" />
          {litLamps.map((c, i) => (
            <Circle
              key={`lamp-${i}`}
              cx={c.x + 0.5}
              cy={c.y + 0.5}
              r={LAMP_RADIUS}
              fill="url(#nightHole)"
            />
          ))}
          <AnimatedCircle cx={toCell(catAnim.x)} cy={toCell(catAnim.y)} r={FLASH_RADIUS} fill="url(#nightHole)" />
        </Mask>
      </Defs>
      <Rect x="0" y="0" width={size} height={size} fill={APP_THEME.nightOverlay} mask="url(#nightMask)" />
    </Svg>
  );
}
