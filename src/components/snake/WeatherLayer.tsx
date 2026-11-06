import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import type { SnakeWeather } from '../../data/snakeWeather';
import { buildSnakeWeatherField } from './weatherField';
import WeatherParticle from '../weather/WeatherParticle';
import { hasWeatherImage } from '../../utils/weatherIcons';

/**
 * Размеры частиц-картинок (волна 3C): картинка-стикер в 1.5× эмодзи-кегля;
 * эмодзи-fallback — в исходном размере. Физика/количество не менялись.
 */
const IMAGE_SCALE = 1.5;

/**
 * Погодный слой змейки — адаптация bubbles/WeatherLayer.
 * Как и в bubbles: ни одного JS-таймера и перезапускаемых последовательностей —
 * каждая частица живёт на worklet'ах (пила 0→1 через withRepeat), позицию
 * считает useAnimatedStyle; `phase` размазывает частицы по пути, поэтому
 * поле живое с первого кадра. Слой и частицы мемоизированы — рендеры экрана
 * (очки, ход змейки через shared values) анимации не пересоздают.
 *
 * «Уменьшить движение»: частиц меньше, они статичны (стоят на своей phase),
 * лучи солнца не пульсируют, интро появляется без пружинки-масштаба.
 */

type Props = {
  weather: SnakeWeather;
  boardSize: number;
  /** проявление/исчезновение всего слоя — общий shared value из snake.tsx */
  fade: SharedValue<number>;
  introEmoji: string | null;
  introAnim: SharedValue<number>;
  reduceMotion: boolean;
};

/** Старт падения — над холстом, чтобы сnee капли «въезжали» */
const FALL_TOP = -30;

/**
 * Пилящий парусный прогресс 0→1. При reduceMotion не запускается:
 * частица замрёт на своей phase (см. phaseAt).
 */
function useLoop(dur: number, reduceMotion: boolean): SharedValue<number> {
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    p.value = withRepeat(
      withTiming(1, { duration: dur, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(p);
  }, [p, dur, reduceMotion]);
  return p;
}

/** Точка на пути 0..1 с фазовым сдвигом; в статичном режиме — сама фаза */
function phaseAt(p: SharedValue<number>, phase: number, reduceMotion: boolean): number {
  'worklet';
  return reduceMotion ? phase : (p.value + phase) % 1;
}

/** Падающая частица: 💧 дождь / ❄️ снег (качается) / 🍂 лист (крутится) */
const FallGlyph = React.memo(function FallGlyph({
  fx,
  reduceMotion,
}: {
  fx: {
    x: number;
    emoji: string;
    fontSize: number;
    travelY: number;
    dur: number;
    phase: number;
    sway: number;
    swayCycles: number;
    spin: number;
    opacity: number;
  };
  reduceMotion: boolean;
}) {
  const p = useLoop(fx.dur, reduceMotion);

  // Картинный глиф крупнее эмодзи-кегля (C); fallback — исходный размер
  const size = hasWeatherImage(fx.emoji) ? fx.fontSize * IMAGE_SCALE : fx.fontSize;

  const style = useAnimatedStyle(() => {
    const t = phaseAt(p, fx.phase, reduceMotion);
    // мягкое появление/уход по краям пути — без «выключателя» в кадре
    const opacity = interpolate(
      t,
      [0, 0.08, 0.9, 1],
      [0, fx.opacity, fx.opacity, 0],
      Extrapolation.CLAMP,
    );
    const sway =
      fx.swayCycles > 0
        ? Math.sin((t * fx.swayCycles + fx.phase * 3) * Math.PI * 2) * fx.sway
        : 0;
    return {
      opacity,
      transform: [
        { translateX: sway },
        { translateY: t * fx.travelY },
        { rotate: `${fx.spin * t}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.particle, { left: fx.x, top: FALL_TOP, width: size, height: size }, style]}
    >
      <WeatherParticle emoji={fx.emoji} size={size} />
    </Animated.View>
  );
});

/** Звезда ⭐ ночного неба: стоит на месте, мигает по cos — без скачков на стыке */
const TwinkleStar = React.memo(function TwinkleStar({
  fx,
  reduceMotion,
}: {
  fx: {
    x: number;
    y: number;
    fontSize: number;
    dur: number;
    phase: number;
    opacityMin: number;
    opacityMax: number;
  };
  reduceMotion: boolean;
}) {
  const p = useLoop(fx.dur, reduceMotion);

  // Звезда — картинный стикер в 1.5× (C); fallback — исходный размер
  const size = hasWeatherImage('⭐') ? fx.fontSize * IMAGE_SCALE : fx.fontSize;

  const style = useAnimatedStyle(() => {
    // cos на полном цикле непрерывен: мигание 0.2 ↔ 1 без рывков
    const k = 0.5 - 0.5 * Math.cos(phaseAt(p, fx.phase, reduceMotion) * Math.PI * 2);
    return {
      opacity: reduceMotion
        ? fx.opacityMax * 0.7
        : fx.opacityMin + (fx.opacityMax - fx.opacityMin) * k,
      transform: [{ scale: reduceMotion ? 1 : 0.8 + 0.35 * k }],
    };
  });

  return (
    <Animated.View
      style={[styles.particle, { left: fx.x, top: fx.y, width: size, height: size }, style]}
    >
      <WeatherParticle emoji="⭐" size={size} />
    </Animated.View>
  );
});

/** Полоса тумана: плывёт по горизонтали, на стыке цикла fades (прыжок незаметен) */
const FogBand = React.memo(function FogBand({
  fx,
  boardSize,
  reduceMotion,
}: {
  fx: { y: number; h: number; w: number; dur: number; phase: number; opacity: number };
  boardSize: number;
  reduceMotion: boolean;
}) {
  const p = useLoop(fx.dur, reduceMotion);

  const style = useAnimatedStyle(() => {
    const t = phaseAt(p, fx.phase, reduceMotion);
    return {
      opacity:
        fx.opacity *
        interpolate(t, [0, 0.12, 0.86, 1], [0, 1, 1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: t * (boardSize + fx.w) - fx.w }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.fogBand,
        { left: -fx.w / 2, top: fx.y, width: fx.w, height: fx.h },
        style,
      ]}
    />
  );
});

/** Лучи «Солнца»: 3 диагональные полосы, пульс прозрачности 0.1 ↔ 0.25 */
const SunRays = React.memo(function SunRayBlock({
  boardSize,
  reduceMotion,
}: {
  boardSize: number;
  reduceMotion: boolean;
}) {
  // У каждого луча свой пульс с несоизмеримым периодом — дышат не синхронно.
  // Пульсируем именно opacity (цвет луча — непрозрачный токен), иначе
  // полупрозрачный фон × opacity даёт почти невидимую полоску.
  const pulse1 = useSharedValue(0);
  const pulse2 = useSharedValue(0);
  const pulse3 = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    pulse1.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    pulse2.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    pulse3.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(pulse1);
      cancelAnimation(pulse2);
      cancelAnimation(pulse3);
    };
  }, [pulse1, pulse2, pulse3, reduceMotion]);

  const op = (base: number, k: number) => (reduceMotion ? base : base + 0.15 * k);
  const style1 = useAnimatedStyle(() => ({ opacity: op(0.1, pulse1.value) }));
  const style2 = useAnimatedStyle(() => ({ opacity: op(0.08, pulse2.value) }));
  const style3 = useAnimatedStyle(() => ({ opacity: op(0.12, pulse3.value) }));

  const rayW = boardSize * 1.5;
  const rayH = Math.max(28, boardSize * 0.07);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        pointerEvents="none"
        style={[styles.sunRay, { width: rayW, height: rayH, top: boardSize * 0.12, left: -rayW * 0.2 }, style1]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.sunRay, { width: rayW, height: rayH, top: boardSize * 0.42, left: -rayW * 0.35 }, style2]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.sunRay, { width: rayW, height: rayH, top: boardSize * 0.7, left: -rayW * 0.05 }, style3]}
      />
    </View>
  );
});

/** Крупный эмодзи погоды при её появлении — пружинка 0.3 → 1.2 (как в bubbles) */
const WeatherIntro = React.memo(function WeatherIntro({
  emoji,
  anim,
  boardSize,
  reduceMotion,
}: {
  emoji: string;
  anim: SharedValue<number>;
  boardSize: number;
  reduceMotion: boolean;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: anim.value,
    transform: reduceMotion
      ? []
      : [{ scale: interpolate(anim.value, [0, 1], [0.3, 1.2], Extrapolation.CLAMP) }],
  }));
  return (
    <View style={styles.introWrap} pointerEvents="none">
      <Animated.View
        style={[styles.intro, { width: boardSize * 0.3, height: boardSize * 0.3 }, style]}
        accessibilityElementsHidden
      >
        <WeatherParticle emoji={emoji} size={boardSize * 0.3} />
      </Animated.View>
    </View>
  );
});

export default React.memo(function SnakeWeatherLayer({
  weather,
  boardSize,
  fade,
  introEmoji,
  introAnim,
  reduceMotion,
}: Props) {
  const field = useMemo(
    () => buildSnakeWeatherField(weather.key, boardSize, reduceMotion),
    [weather.key, boardSize, reduceMotion],
  );

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: fade }]}>
      {weather.key === 'sunny' && <SunRays boardSize={boardSize} reduceMotion={reduceMotion} />}

      {field.stars.map((st) => (
        <TwinkleStar key={st.id} fx={st} reduceMotion={reduceMotion} />
      ))}

      {field.fogBands.map((b) => (
        <FogBand key={b.id} fx={b} boardSize={boardSize} reduceMotion={reduceMotion} />
      ))}

      {field.fall.map((particle) => (
        <FallGlyph key={particle.id} fx={particle} reduceMotion={reduceMotion} />
      ))}

      {/* Интро-эмодзи — поверх всех частиц */}
      {introEmoji != null && (
        <WeatherIntro
          emoji={introEmoji}
          anim={introAnim}
          boardSize={boardSize}
          reduceMotion={reduceMotion}
        />
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  particle: { position: 'absolute' },
  fogBand: {
    position: 'absolute',
    borderRadius: 50,
    backgroundColor: APP_THEME.weatherFogBand,
  },
  sunRay: {
    position: 'absolute',
    borderRadius: 20,
    backgroundColor: APP_THEME.weatherSunRay,
    opacity: 0.15, // статичное значение до первого кадра worklet'а
    transform: [{ rotate: '-30deg' }],
  },
  introWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  intro: { alignItems: 'center', justifyContent: 'center' },
});
