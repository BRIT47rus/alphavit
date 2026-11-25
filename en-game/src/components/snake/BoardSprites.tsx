import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { EventCube, Obstacle, PixelPoint } from '../../utils/snakeEngine';
import { CUBE_VIEW, OBSTACLE_EMOJI } from '../../data/snakeMechanics';
import { useCenteredStyle } from './chaserStyle';
import EventCubePulse from './EventCubePulse';

/**
 * 1.4: покачивание кота - «дыхание» scale; при шаге - лёгкий боб.
 * 3.3: когда кот в 2 клетках - красная пульсирующая обводка (при
 * reduceMotion - статичная, без пульса).
 */
export function CatSprite({
  x,
  y,
  cell,
  reduceMotion,
  alarm,
}: {
  /** Центр кота в пикселях холста (плавно, см. chaserStyle) */
  x: SharedValue<number>;
  y: SharedValue<number>;
  cell: number;
  reduceMotion: boolean;
  alarm: boolean;
}) {
  const bob = useSharedValue(0);
  const ringPulse = useSharedValue(0.8);
  const placed = useCenteredStyle(x, y, cell);

  useEffect(() => {
    if (reduceMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(cell * 0.06, { duration: 500, easing: Easing.inOut(Easing.quad) }),
        withTiming(-cell * 0.04, { duration: 500, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [bob, cell, reduceMotion]);

  // 3.3: пульс обводки - только если кот рядом и движение не уменьшено
  useEffect(() => {
    if (!alarm) {
      ringPulse.value = 0.8;
      return;
    }
    if (reduceMotion) {
      ringPulse.value = 0.9;
      return;
    }
    ringPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.35, { duration: 420, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [alarm, reduceMotion, ringPulse]);

  const catStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringPulse.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel={alarm ? 'Кот совсем рядом' : 'Кот'}
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: cell,
          height: cell,
          alignItems: 'center',
          justifyContent: 'center',
        },
        placed,
      ]}
    >
      {/* 3.3: красная обводка-«опасность» */}
      {alarm && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: -cell * 0.12,
              top: -cell * 0.12,
              width: cell * 1.24,
              height: cell * 1.24,
              borderRadius: cell * 0.62,
              borderWidth: Math.max(2, cell * 0.08),
              borderColor: APP_THEME.danger,
            },
            ringStyle,
          ]}
        />
      )}
      <Animated.View style={catStyle}>
        <Text style={{ fontSize: cell * 0.9 }}>🐱</Text>
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Волна v3 (E): змейка-подруга 🐍 - полупрозрачная (0.7, чтобы не путать
 * с игроком), хвост из 2 кружков, при переноске - буква над головой.
 * reduceMotion - статичные позиции (шаги и так мгновенные).
 */
export function FriendSnakeSprite({
  x,
  y,
  trail,
  carrying,
  cell,
}: {
  /** Центр головы подруги в пикселях (плавно) */
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** Хвост - последние центры головы, от головы назад (≤ FRIEND_TRAIL_LEN) */
  trail: PixelPoint[];
  /** Буква, которую подруга несёт игроку (null - не несёт) */
  carrying: string | null;
  cell: number;
  /** Движение уже учитывает reduceMotion на стороне движка (шаг без tween) */
  reduceMotion: boolean;
}) {
  const placed = useCenteredStyle(x, y, cell);
  return (
    <View
      pointerEvents="none"
      accessibilityLabel={
        carrying ? `Помощник несёт букву ${carrying}` : 'Помощник ползёт за буквой'
      }
      style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
    >
      {/* Хвост - зелёные кружки (не эмодзи, чтобы не путать с игроком) */}
      {trail.map((t, i) => {
        const d = cell * (0.64 - i * 0.08);
        return (
          <View
            key={`trail-${i}`}
            style={{
              position: 'absolute',
              left: t.x - d / 2,
              top: t.y - d / 2,
              width: d,
              height: d,
              borderRadius: d / 2,
              backgroundColor: APP_THEME.accentEmerald,
              opacity: 0.7 - i * 0.2,
            }}
          />
        );
      })}
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            width: cell,
            height: cell,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0.7,
          },
          placed,
        ]}
      >
        <Text style={{ fontSize: cell * 0.62 }}>🐍</Text>
        {carrying && (
          <Text
            style={{
              position: 'absolute',
              top: -cell * 0.55,
              fontSize: cell * 0.52,
              fontWeight: 'bold',
              color: APP_THEME.textPrimary,
            }}
          >
            {carrying}
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

/** 2.2: одна лужица; «живая» - потрескивается-покачивается на месте */
export function ObstacleSprite({ o, cell, reduceMotion }: { o: Obstacle; cell: number; reduceMotion: boolean }) {
  const bob = useSharedValue(0);

  useEffect(() => {
    if (!o.moving || reduceMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(cell * 0.07, { duration: 380, easing: Easing.inOut(Easing.quad) }),
        withTiming(-cell * 0.05, { duration: 380, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [bob, o.moving, cell, reduceMotion]);

  const wob = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: o.x * cell,
        top: o.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: 0.6,
      }}
    >
      <Animated.View style={wob}>
        <Text style={{ fontSize: cell * 0.6 }}>{OBSTACLE_EMOJI[o.type]}</Text>
      </Animated.View>
    </View>
  );
}

/**
 * Этап 2 (2.5): событийный кубик на холсте. Вид по типу: молния ⚡ - синий
 * РОМБ (rotate 45°, accentBlue), ⭐/🎈 - квадраты-«подарки» (gold/orange).
 * Прогресс тапов - КРУГОВОЕ кольцо: SVG-окружность с strokeDasharray,
 * strokeDashoffset анимируется Reanimated (по числу тапов).
 */
const CubeRing = Animated.createAnimatedComponent(Circle);

export function EventCubeSprite({
  cube,
  cell,
  reduceMotion,
}: {
  cube: EventCube;
  cell: number;
  reduceMotion: boolean;
}) {
  const view = CUBE_VIEW[cube.kind];
  const size = cell * 0.9;
  const half = cell / 2;

  // Кольцо-прогресс: растёт с каждым тапом (0 → полная окружность)
  const ringR = cell * 0.55;
  const ringCircumference = 2 * Math.PI * ringR;
  const strokeWidth = Math.max(3, cell * 0.09);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(cube.taps / cube.tapsNeeded, {
      duration: 220,
      easing: Easing.out(Easing.quad),
    });
  }, [cube.taps, cube.tapsNeeded, progress]);
  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: ringCircumference * (1 - progress.value),
  }));

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: cube.x * cell,
        top: cube.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 60,
      }}
    >
      {/* Круговое кольцо прогресса (2.5) - вокруг кубика, отсчёт с «12 часов» */}
      <Svg
        pointerEvents="none"
        width={cell}
        height={cell}
        style={{ position: 'absolute', left: 0, top: 0 }}
      >
        {/* Серая подложка-дорожка (видна и ночью - textSoft) */}
        <Circle
          cx={half}
          cy={half}
          r={ringR}
          stroke={APP_THEME.textSoft}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${ringCircumference} ${ringCircumference}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${half} ${half})`}
        />
        {/* Заполненная часть - по числу тапов, пружинит с 30 % overshoot */}
        <CubeRing
          cx={half}
          cy={half}
          r={ringR}
          stroke={APP_THEME.accentGreen}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${ringCircumference} ${ringCircumference}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${half} ${half})`}
          animatedProps={ringProps}
        />
      </Svg>

      {/* Тело кубика: ромб (молния) или квадрат; эмодзи компенсирует поворот */}
      <EventCubePulse reduceMotion={reduceMotion}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size * (view.diamond ? 0.24 : 0.2),
            backgroundColor: view.bg,
            alignItems: 'center',
            justifyContent: 'center',
            transform: view.diamond ? [{ rotate: '45deg' }] : undefined,
            ...SIZES.shadowMd,
          }}
        >
          <Text
            style={{
              fontSize: cell * 0.55,
              transform: view.diamond ? [{ rotate: '-45deg' }] : undefined,
            }}
          >
            {view.emoji}
          </Text>
        </View>
      </EventCubePulse>
    </View>
  );
}
