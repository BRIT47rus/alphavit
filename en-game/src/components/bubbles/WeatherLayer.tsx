import React, { useEffect, useMemo } from 'react';
// expo-image: картинка-молния без «дыры» (fade отключён — гаснет со вспышкой слоя)
import { Image } from 'expo-image';
import {
  StyleSheet,
  Text,
  View,
  type ImageStyle,
} from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  clamp,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { hasWeatherImage, WEATHER_ICONS, WEATHER_ICONS_AVAILABLE } from '../../utils/weatherIcons';
import { pickVariant } from '../../utils/pickVariant';
import type { Weather } from '../../data/bubbles';
import { buildWeatherField, type FallFx, type FogFx, type TwinkleFx } from './weatherField';
import RainbowArc from './RainbowArc';
import WeatherParticle from '../weather/WeatherParticle';

/**
 * Размеры частиц-картинок (волна 3C): эмодзи-кегель мал для стикера, поэтому
 * картинные глифы рисуются в 1.5× от прежнего fontSize. Эмодзи-fallback
 * остаётся в исходном кегле (уменьшение «только для картинок»).
 */
const IMAGE_SCALE = 1.5;

/**
 * Слой погоды на Reanimated 4.
 *
 * В отличие от Animated-версии здесь нет ни одного JS-таймера и перезапускаемых
 * из замыкания последовательностей: каждая частица — одно бесконечное
 * `withRepeat(withTiming(1))` («пила» 0→1), позицию и прозрачность считает
 * worklet на UI-потоке. `phase` сдвигает каждую частицу на её путь, поэтому
 * поле выглядит живым с первого кадра. Родительский рендер экрана (очки,
 * шарики) не пересоздаёт анимации — слой и частицы мемоизированы.
 *
 * «Уменьшить движение»: частицы статичны (берётся их phase), дуга радуги дышит
 * очень медленно либо замирает, вспышки/вращение/лучи отключены.
 */

type Props = {
  weather: Weather;
  fieldH: number;
  screenW: number;
  /** проявление/исчезновение всего слоя (управляется из bubbles.tsx) */
  fade: SharedValue<number>;
  /** крупный эмодзи погоды при её появлении */
  introEmoji: string | null;
  introAnim: SharedValue<number>;
  s: (n: number) => number;
  reduceMotion: boolean;
};

const FALL_TOP = -70; // старт падения — над полем

/** Порывы ветра — один общий SV на слой: все частицы наклоняются согласно ему. */
function useWind(strength: number, reduceMotion: boolean): SharedValue<number> {
  const wind = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion || strength <= 0) {
      wind.value = 0;
      return;
    }
    wind.value = withRepeat(
      withSequence(
        withTiming(strength, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(-strength * 0.55, { duration: 2100, easing: Easing.inOut(Easing.sin) }),
        withTiming(strength * 0.7, { duration: 1700, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2300, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(wind);
  }, [wind, strength, reduceMotion]);
  return wind;
}

/** Пилящий прогресс 0→1; при reduceMotion не запускается (см. progressAt). */
function useLoop(dur: number, reduceMotion: boolean): SharedValue<number> {
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    p.value = withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(p);
  }, [p, dur, reduceMotion]);
  return p;
}

/** Точка на пути 0..1 с фазовым сдвигом; в статичном режиме — сама фаза. */
function progressAt(p: SharedValue<number>, phase: number, reduceMotion: boolean): number {
  'worklet';
  return reduceMotion ? phase : (p.value + phase) % 1;
}

const FallParticle = React.memo(function FallParticle({
  fx,
  wind,
  reduceMotion,
}: {
  fx: FallFx;
  wind: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const p = useLoop(fx.dur, reduceMotion);

  const style = useAnimatedStyle(() => {
    const winStart = fx.visible ? fx.visible[0] : 0;
    const winSpan = fx.visible ? fx.visible[1] - fx.visible[0] : 1;
    const u = (progressAt(p, fx.phase, reduceMotion) - winStart) / (winSpan > 0 ? winSpan : 1);
    const pathT = clamp(u, 0, 1);

    const opacity =
      u <= 0 || u >= 1
        ? 0
        : interpolate(u, [0, 0.08, 0.86, 1], [0, fx.opacity, fx.opacity, 0], Extrapolation.CLAMP);

    const sway =
      fx.swayCycles > 0
        ? Math.sin((pathT * fx.swayCycles + fx.phase * 3) * Math.PI * 2) * fx.sway
        : 0;
    const windX = wind.value * fx.drift * 30;
    const rotate =
      fx.spin !== 0
        ? `${fx.spin * pathT}deg`
        : fx.travelX != null
          ? `${(Math.atan2(-fx.travelX, fx.travelY) * 180) / Math.PI}deg`
          : '0deg';

    return {
      opacity,
      transform: [
        { translateX: (fx.travelX ?? 0) * pathT + sway + windX },
        { translateY: fx.travelY * pathT },
        { rotate },
      ],
    };
  });

  if (fx.kind === 'glyph') {
    const rawSize = fx.fontSize ?? 16;
    // Только для картинок (C): стикер в 1.5× крупнее эмодзи-кегля;
    // эмодзи-фолбэк — в исходном кегле
    const size = hasWeatherImage(fx.glyph ?? '') ? rawSize * IMAGE_SCALE : rawSize;
    // Погодная картинка (частица H): снежинки/листья — webp с размешиванием;
    // нет маппинга — эмодзи-фолбэк с тем же кеглем
    return (
      <Animated.View
        style={[styles.fall, { left: fx.x, top: FALL_TOP, width: size, height: size }, style]}
      >
        <WeatherParticle emoji={fx.glyph ?? ''} size={size} />
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.fall,
        {
          left: fx.x,
          top: FALL_TOP,
          width: fx.w,
          height: fx.h,
          borderRadius: Math.max(fx.w, fx.h) / 2,
          backgroundColor: fx.color,
          borderWidth: fx.edge ? 1 : 0,
          borderColor: fx.edge ? APP_THEME.snowEdge : 'transparent',
        },
        style,
      ]}
    />
  );
  // Волна 3D/B: в bubbles дождь/гроза — ПОЛОСКИ-СТРУИ из weatherField.ts
  // (rainDrop/stormDrop) + добавленные капли-стикеры 💧/💦 (glyph →
  // weather-drop, крупнее эмодзи-кегля). В snake капли 💧 — тоже
  // картинки из weather-drop.
});

const Twinkle = React.memo(function Twinkle({ fx, reduceMotion }: { fx: TwinkleFx; reduceMotion: boolean }) {
  const p = useLoop(fx.dur, reduceMotion);

  const style = useAnimatedStyle(() => {
    // cos на полном цикле «пилы» непрерывен на стыке — мерцание без скачков
    const k = 0.5 - 0.5 * Math.cos(progressAt(p, fx.phase, reduceMotion) * Math.PI * 2);
    return {
      opacity: fx.opacity * (0.25 + 0.75 * k),
      transform: [
        { scale: 0.75 + 0.45 * k },
        ...(fx.sparkle ? [{ rotate: `${(k - 0.5) * 36}deg` }] : []),
      ],
    };
  });

  if (fx.sparkle) {
    const rawSize = fx.fontSize ?? 14;
    const size = hasWeatherImage('✨') ? rawSize * IMAGE_SCALE : rawSize;
    return (
      <Animated.View
        style={[styles.fall, { left: fx.x, top: fx.y, width: size, height: size }, style]}
      >
        <WeatherParticle emoji="✨" size={size} />
      </Animated.View>
    );
  }
  return (
    <Animated.View
      style={[
        styles.fall,
        {
          left: fx.x,
          top: fx.y,
          width: fx.size,
          height: fx.size,
          borderRadius: fx.size / 2,
          backgroundColor: fx.color,
        },
        style,
      ]}
    />
  );
});

const FogBlob = React.memo(function FogBlob({
  fx,
  screenW,
  reduceMotion,
}: {
  fx: FogFx;
  screenW: number;
  reduceMotion: boolean;
}) {
  const p = useLoop(fx.dur, reduceMotion);

  const style = useAnimatedStyle(() => {
    const t = progressAt(p, fx.phase, reduceMotion);
    return {
      // на стыке цикла блоб невидим — «прыжок» назад незаметен
      opacity: fx.opacity * interpolate(t, [0, 0.1, 0.88, 1], [0, 1, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: t * screenW },
        { translateY: Math.sin(t * Math.PI * 4 + fx.phase * 6) * fx.size * 0.05 },
        { scale: 1 + 0.06 * Math.cos(t * Math.PI * 6 + fx.phase * 4) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.fall,
        {
          left: fx.x,
          top: fx.y,
          width: fx.size,
          height: fx.size,
          borderRadius: SIZES.radiusRound,
          backgroundColor: APP_THEME.fogCloud,
        },
        style,
      ]}
    />
  );
});

/** Солнце: вращающиеся лучи + пульсирующие ореол и диск. */
const SunFx = React.memo(function SunFx({ s, reduceMotion }: { s: (n: number) => number; reduceMotion: boolean }) {
  const spin = useSharedValue(0);
  const pulse = useSharedValue(reduceMotion ? 0.5 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    spin.value = withRepeat(withTiming(1, { duration: 26000, easing: Easing.linear }), -1, false);
    pulse.value = withRepeat(withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(spin);
      cancelAnimation(pulse);
    };
  }, [spin, pulse, reduceMotion]);

  const core = s(54);
  const halo = s(152);
  const rayW = s(4);
  const rayH = s(18);

  const raysStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
    opacity: reduceMotion ? 0.55 : 0.45 + 0.25 * pulse.value,
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: reduceMotion ? 0.5 : 0.4 + 0.45 * pulse.value,
    transform: [{ scale: 0.9 + 0.16 * pulse.value }],
  }));
  const emojiStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : 1 + 0.07 * pulse.value }],
  }));

  return (
    <View pointerEvents="none" style={[styles.sunWrap, { width: core, height: core }]}>
      <Animated.View
        style={[
          styles.halo,
          {
            width: halo,
            height: halo,
            borderRadius: halo / 2,
            left: -(halo - core) / 2,
            top: -(halo - core) / 2,
            backgroundColor: APP_THEME.sunHalo,
          },
          haloStyle,
        ]}
      />
      <Animated.View
        style={[styles.rays, { width: halo, height: halo, left: -(halo - core) / 2, top: -(halo - core) / 2 }, raysStyle]}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <View
            key={i}
            style={[
              styles.ray,
              {
                width: rayW,
                height: rayH,
                borderRadius: rayW / 2,
                left: (halo - rayW) / 2,
                top: (halo - rayH) / 2,
                transform: [{ rotate: `${i * 45}deg` }, { translateY: -(halo / 2 - s(9)) }],
              },
            ]}
          />
        ))}
      </Animated.View>
      <Animated.View style={[styles.sunCore, { width: core, height: core }, emojiStyle]}>
        <WeatherParticle emoji="☀️" size={core} />
      </Animated.View>
    </View>
  );
});

/** Луна ночью: медленное «дыхание» ореола. */
const MoonFx = React.memo(function MoonFx({ s, reduceMotion }: { s: (n: number) => number; reduceMotion: boolean }) {
  const pulse = useSharedValue(reduceMotion ? 0.5 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.value = withRepeat(withTiming(1, { duration: 3400, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse, reduceMotion]);

  const core = s(46);
  const halo = s(130);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: reduceMotion ? 0.55 : 0.35 + 0.5 * pulse.value,
    transform: [{ scale: 0.92 + 0.12 * pulse.value }],
  }));

  return (
    <View pointerEvents="none" style={[styles.sunWrap, { width: core, height: core }]}>
      <Animated.View
        style={[
          styles.halo,
          {
            width: halo,
            height: halo,
            borderRadius: halo / 2,
            left: -(halo - core) / 2,
            top: -(halo - core) / 2,
            backgroundColor: APP_THEME.moonHalo,
          },
          haloStyle,
        ]}
      />
      <Animated.View style={[styles.sunCore, { width: core, height: core }]}>
        <WeatherParticle emoji="🌙" size={core} />
      </Animated.View>
    </View>
  );
});

/** Картинка молнии (волна 3E): источник фиксируется на монтирование
 * (useState + pickVariant). Рендерится как ребёнок StormFlash — появляется и
 * гаснет вместе со вспышкой, без собственного таймера. SVG StormFlash не
 * тронут, частота вспышек не менялась. */
const LightningBolt = React.memo(function LightningBolt({
  size,
  style,
}: {
  size: number;
  style?: ImageStyle;
}) {
  const src = React.useState(() =>
    WEATHER_ICONS_AVAILABLE.lightning ? pickVariant(WEATHER_ICONS.lightning) : null,
  )[0];
  if (src === null) return null;
  return (
    <Image source={src} style={[style, { width: size, height: size }]} contentFit="contain" transition={0} />
  );
});

/**
 * Вспышка грозы. Два слоя с несоизмеримыми периодами (3.3 с и 5.4 с) дают
 * «неслучайно-случайные» удары — без единого таймера. children (картинка
 * молнии) живут в том же слое и гаснут вместе со вспышкой.
 */
const StormFlash = React.memo(function StormFlash({
  period,
  delay,
  peak,
  color,
  children,
}: {
  period: number;
  delay: number;
  peak: number;
  color: string;
  children?: React.ReactNode;
}) {
  const f = useSharedValue(0);

  useEffect(() => {
    const gap = Math.max(200, period - 560);
    f.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(peak, { duration: 70, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 170 }),
          withTiming(peak * 0.55, { duration: 70 }),
          withTiming(0, { duration: 250 }),
          withTiming(0, { duration: gap }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(f);
  }, [f, period, delay, peak]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: color }, { opacity: f }]}
    >
      {children}
    </Animated.View>
  );
});

/** Крупный эмодзи погоды при её включении — пружинное появление. */
const WeatherIntro = React.memo(function WeatherIntro({
  emoji,
  anim,
  s,
  reduceMotion,
}: {
  emoji: string;
  anim: SharedValue<number>;
  s: (n: number) => number;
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
      <Animated.View style={[styles.intro, { width: s(90), height: s(90) }, style]} accessibilityElementsHidden>
        <WeatherParticle emoji={emoji} size={s(90)} />
      </Animated.View>
    </View>
  );
});

export default React.memo(function WeatherLayer({
  weather,
  fieldH,
  screenW,
  fade,
  introEmoji,
  introAnim,
  s,
  reduceMotion,
}: Props) {
  const field = useMemo(
    () => buildWeatherField(weather.key, { w: screenW, h: fieldH }, s, reduceMotion),
    [weather.key, screenW, fieldH, s, reduceMotion],
  );
  const wind = useWind(field.wind, reduceMotion);

  const hasTrees = weather.key === 'winter' || weather.key === 'snow' || weather.key === 'autumn';

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: fade }]}>
      {weather.key === 'rainbow' && <RainbowArc screenW={screenW} s={s} reduceMotion={reduceMotion} />}

      {/* мягкие полосы дымки (туман) */}
      {weather.key === 'fog' && (
        <>
          <View
            style={[styles.haze, { top: fieldH * 0.22, height: fieldH * 0.3, backgroundColor: APP_THEME.hazeSoft }]}
          />
          <View
            style={[styles.haze, { top: fieldH * 0.62, height: fieldH * 0.26, backgroundColor: APP_THEME.hazeSoft }]}
          />
        </>
      )}

      {weather.key === 'sun' && <SunFx s={s} reduceMotion={reduceMotion} />}
      {weather.key === 'night' && <MoonFx s={s} reduceMotion={reduceMotion} />}

      {field.fog.map((f) => (
        <FogBlob key={f.id} fx={f} screenW={screenW} reduceMotion={reduceMotion} />
      ))}

      {field.twinkle.map((st) => (
        <Twinkle key={st.id} fx={st} reduceMotion={reduceMotion} />
      ))}

      {field.fall.map((particle) => (
        <FallParticle key={particle.id} fx={particle} wind={wind} reduceMotion={reduceMotion} />
      ))}

      {hasTrees && (
        <Text style={[styles.trees, { fontSize: s(20) }]} numberOfLines={1}>
          🌲 🌳 🌲 🌳 🌲 🌳 🌲 🌳 🌲
        </Text>
      )}

      {weather.key === 'storm' && !reduceMotion && (
        <>
          {/* Средняя молния с сильной вспышкой (волна 3E, доработка по
              фидбеку: крупнее — 35 % ширины / 50 % высоты поля, прижата к
              верхнему правому углу, центр поля свободен; ребёнок StormFlash
              гаснет вместе со вспышкой; reduceMotion сюда не попадает) */}
          <StormFlash period={3300} delay={420} peak={0.6} color={APP_THEME.flashWhite}>
            <LightningBolt
              size={Math.min(screenW * 0.35, fieldH * 0.5)}
              style={{ position: 'absolute', top: fieldH * 0.03, right: screenW * 0.07 }}
            />
          </StormFlash>
          <StormFlash period={5400} delay={1200} peak={0.4} color={APP_THEME.flashSoft} />
        </>
      )}

      {introEmoji != null && <WeatherIntro emoji={introEmoji} anim={introAnim} s={s} reduceMotion={reduceMotion} />}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  fall: { position: 'absolute' },
  trees: {
    position: 'absolute',
    bottom: 2,
    left: 0,
    right: 0,
    textAlign: 'center',
    opacity: 0.85,
  },
  haze: { position: 'absolute', left: 0, right: 0 },
  sunWrap: { position: 'absolute', top: 10, right: 18, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute' },
  rays: { position: 'absolute' },
  ray: { position: 'absolute', backgroundColor: APP_THEME.sunRay },
  sunCore: { alignItems: 'center', justifyContent: 'center' },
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
