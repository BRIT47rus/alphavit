import React, { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { readableTextOn } from '../../utils/contrast';
import type { PixelPoint } from '../../utils/snakeEngine';
import { TRAIL_MS } from '../../data/snakeMechanics';

/**
 * Один сегмент змейки (анти-джиттер). Позиция живёт ТОЛЬКО в shared values:
 * тик обновляет массив targetsShared в UI-потоке, и каждый сегмент через
 * useAnimatedReaction мгновенно (±1 кадр, без ожидания React-рендера)
 * запускает tween к новой клетке. Wrap-around / портал (прыжок > 1,5 клетки)
 * - мгновенный телепорт, чтобы не «скользить» через весь холст.
 * Обёрнут в React.memo - рендер только при смене видимых пропсов
 * (позиция в пропсы больше не входит, поэтому тик НЕ перерисовывает сегменты).
 */
export const SnakeSegment = React.memo(
  function SnakeSegmentInner({
    index,
    targetsShared,
    durationShared,
    headAngle,
    cell,
    diameter,
    color,
    isHead,
    reduceMotion,
    letter,
    blink,
    gulpEpoch,
    initX,
    initY,
  }: {
    /** Позиция сегмента в змейке: 0 - голова */
    index: number;
    /** Целевые ПИКСЕЛЬНЫЕ позиции всех сегментов - тик пишет их в UI-поток */
    targetsShared: SharedValue<PixelPoint[]>;
    /** Длительность tween текущего шага (мс) - ровно задержка шага */
    durationShared: SharedValue<number>;
    /** Общий угол головы (радианы) - глаза следят на worklet-е */
    headAngle: SharedValue<number>;
    cell: number;
    diameter: number;
    color: string;
    isHead: boolean;
    reduceMotion: boolean;
    /** Буква слова, уже «съеденная» этим кругом (undefined - пустой круг) */
    letter?: string;
    /** 5.1: ребёнок гладит голову - глаза закрыты */
    blink?: boolean;
    /** 2026-11-12: инкремент при съедании буквы - голова делает «глоток» */
    gulpEpoch?: number;
    /** Начальная позиция этого сегмента (снимок того же тика; проп, не
     *  чтение shared value - чтение .value в рендере запрещено Reanimated
     *  и спамило предупреждениями каждый шаг змейки на web). */
    initX: number;
    initY: number;
  }) {
    const pad = (cell - diameter) / 2;

    // Инициализация - сразу на целевой пиксельной позиции (из пропа): новый
    // сегмент (при росте змейки) появляется на месте, без «въезда».
    // Читали targetsShared.value[index] прямо в рендере - Reanimated strict
    // ронял предупреждение (и джанк) на КАЖДЫЙ шаг: позиция ведётся
    // useAnimatedReaction, снимок на монтирование даёт родитель.
    const x = useSharedValue(initX);
    const y = useSharedValue(initY);

    // ГЛАВНОЕ (анти-джиттер): реакция срабатывает МГНОВЕННО, как только тик
    // обновил targetsShared - tween стартует в UI-потоке с точностью ±1 кадр.
    // Раньше: tick → setState → render → useLayoutEffect → tween (20–80 мс
    // гуляющей задержки = рывки). Цели уже в пикселях - без cell-умножений.
    useAnimatedReaction(
      () => targetsShared.value[index],
      (curr) => {
        if (!curr) return;
        const tx = curr.x;
        const ty = curr.y;
        // Прыжок через край (wrap/портал > 1,5 клетки) или «Уменьшить
        // движение» - телепорт без анимации
        const jumped =
          Math.abs(tx - x.value) > cell * 1.5 ||
          Math.abs(ty - y.value) > cell * 1.5;
        cancelAnimation(x);
        cancelAnimation(y);
        if (reduceMotion || jumped) {
          x.value = tx;
          y.value = ty;
          return;
        }
        const dur = durationShared.value;
        x.value = withTiming(tx, { duration: dur, easing: Easing.linear });
        y.value = withTiming(ty, { duration: dur, easing: Easing.linear });
      },
    );

    // 2026-11-12: «глоток» головы при съедании буквы - scale 1→1.15→1 за 200 мс
    const gulpScale = useSharedValue(1);
    useEffect(() => {
      if (!isHead || !gulpEpoch || reduceMotion) return;
      gulpScale.value = withSequence(
        withTiming(1.15, { duration: 100, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 100, easing: Easing.in(Easing.quad) }),
      );
    }, [gulpEpoch, isHead, reduceMotion, gulpScale]);

    const style = useAnimatedStyle(() => ({
      transform: [
        { translateX: x.value },
        { translateY: y.value },
        { scale: gulpScale.value },
      ],
    }));

    // ── Глаза головы (правка B): смотрят по НЕПРЕРЫВНОМУ углу ──
    // headAngle - общий shared value: cos/sin считаются на worklet-е,
    // глаза следят за рулением мгновенно и плавно без ре-рендеров.
    const half = diameter / 2;
    const fwd = diameter * 0.2; // смещение глаза вперёд по направлению
    const side = diameter * 0.2; // и в стороны
    const eyeD = Math.max(4, diameter * 0.3);
    const pupilD = eyeD * 0.5;
    const eyes = isHead
      ? [1, -1].map((sign) => (
          <AnimatedEye
            key={sign}
            headAngle={headAngle}
            sign={sign}
            diameter={diameter}
            eyeD={eyeD}
            pupilD={pupilD}
            fwd={fwd}
            side={side}
            blink={blink ?? false} // 5.1: закрытые глаза при гладьбе
          />
        ))
      : null;

    // 2026-11-12: свечение головы - статичный glow, не анимирует движение
    const headGlow = isHead
      ? {
          boxShadow: [
            {
              offsetX: 0,
              offsetY: 0,
              blurRadius: diameter * 0.55,
              color: APP_THEME.snakeHeadGlow,
            },
          ],
        }
      : undefined;

    return (
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            width: diameter,
            height: diameter,
            borderRadius: diameter / 2,
            backgroundColor: color,
            alignItems: 'center', // буква по центру круга
            justifyContent: 'center',
          },
          headGlow,
          style,
        ]}
      >
        {eyes}
        {/* Собранная буква живёт прямо в круге змейки (контраст - WCAG) */}
        {letter !== undefined && (
          <Text
            style={{
              fontSize: Math.max(Math.round(diameter * 0.62), Math.round(cell * 0.6)),
              fontWeight: 'bold',
              color: readableTextOn(color, APP_THEME.surface, APP_THEME.textDark),
            }}
          >
            {letter}
          </Text>
        )}
      </Animated.View>
    );
  },
  // Мемо-компаратор: позиция (pos) в пропсах больше не живёт - тик не
  // должен перерисовывать сегменты. targetsShared/durationShared/headAngle -
  // stable shared values (identity не меняется), их сравнивать не нужно.
  (prev, next) =>
    prev.index === next.index &&
    prev.cell === next.cell &&
    prev.diameter === next.diameter &&
    prev.color === next.color &&
    prev.isHead === next.isHead &&
    prev.letter === next.letter &&
    prev.blink === next.blink &&
    prev.gulpEpoch === next.gulpEpoch &&
    prev.reduceMotion === next.reduceMotion,
);

/**
 * Один глаз головы (2.2) - правка B: позиция глаза и зрачка считаются
 * на worklet-е из НЕПРЕРЫВНОГО угла (cos/sin shared value): при 360°
 * рулении глаза следят за направлением мгновенно и плавно.
 */
function AnimatedEye({
  headAngle,
  sign,
  diameter,
  eyeD,
  pupilD,
  fwd,
  side,
  blink,
}: {
  headAngle: SharedValue<number>;
  sign: number;
  diameter: number;
  eyeD: number;
  pupilD: number;
  fwd: number;
  side: number;
  /** 5.1: глаз закрыт (гладим голову) */
  blink: boolean;
}) {
  const half = diameter / 2;
  // Позиция при угле 0 - в стиле (layout не меняется); поворот головы - translate
  // в worklet. left/top из worklet пересчитывали бы раскладку на каждом кадре.
  const eyeLeft0 = half + fwd - eyeD / 2;
  const eyeTop0 = half + side * sign - eyeD / 2;
  const pupilLeft0 = (eyeD - pupilD) / 2 + pupilD * 0.35;
  const pupilTop0 = (eyeD - pupilD) / 2;
  const eyeStyle = useAnimatedStyle(() => {
    const ux = Math.cos(headAngle.value);
    const uy = Math.sin(headAngle.value);
    return {
      transform: [
        { translateX: (ux - 1) * fwd - uy * side * sign },
        { translateY: uy * fwd + (ux - 1) * side * sign },
      ],
    };
  });
  const pupilStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: (Math.cos(headAngle.value) - 1) * pupilD * 0.35 },
      { translateY: Math.sin(headAngle.value) * pupilD * 0.35 },
    ],
  }));

  if (blink) {
    // Закрытый глаз - узкая «полоска» без зрачка (позицию даёт eyeStyle)
    return (
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: eyeLeft0,
            top: eyeTop0,
            width: eyeD,
            height: eyeD * 0.35,
            borderRadius: eyeD / 2,
            backgroundColor: APP_THEME.textDark,
          },
          eyeStyle,
        ]}
      />
    );
  }

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: eyeLeft0,
          top: eyeTop0,
          width: eyeD,
          height: eyeD,
          borderRadius: eyeD / 2,
          backgroundColor: APP_THEME.surface,
        },
        eyeStyle,
      ]}
    >
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: pupilLeft0,
            top: pupilTop0,
            width: pupilD,
            height: pupilD,
            borderRadius: pupilD / 2,
            backgroundColor: APP_THEME.playerBg, // чёрный зрачок (токен)
          },
          pupilStyle,
        ]}
      />
    </Animated.View>
  );
}

/**
 * Исчезающий кружок следа (2.1): полупрозрачная точка на месте хвоста,
 * растворяющаяся за TRAIL_MS. Родитель сам убирает её из массива.
 */
export function TrailDot({ pos, cell, color }: { pos: PixelPoint; cell: number; color: string }) {
  // Правка B: pos в пикселях - кружок центрируем на точке хвоста
  const d = cell * 0.5;
  const opacity = useSharedValue(0.4);
  const scale = useSharedValue(1);

  useEffect(() => {
    opacity.value = withTiming(0, { duration: TRAIL_MS, easing: Easing.in(Easing.quad) });
    scale.value = withTiming(0.5, { duration: TRAIL_MS, easing: Easing.in(Easing.quad) });
  }, [opacity, scale]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: pos.x - d / 2,
          top: pos.y - d / 2,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
