/**
 * RN-фолбэк конфетти (волна 5, 2026-12-08) - тот же контракт, что у
 * SkiaConfetti (trigger/reduceMotion/count/visibleMs), но на чистом
 * react-native Animated. Подключается в SkiaEffects: на телефонах (веб)
 * и старых браузерах/сборках без Skia вместо ПУСТОТЫ теперь лёгкий
 * дождь конфетти - победа не должна зависеть от CanvasKit.
 *
 * Бюджет волны - жёсткий: не больше 16 частиц (MAX_RN_CONFETTI) при
 * любом count. Во время салюта считаем средний кадр rAF: медленнее
 * 25 мс (~<40 FPS) - бюджет режется на следующий салют (16 → 10 → 4 → 0,
 * «тишина лучше лагов»); быстрее 16 мс - возвращается по 2 до потолка.
 * Бюджет модульный - живёт между салютами и экранами.
 *
 * Частица - View 5-10 px (кружок или полоска) в цветах темы: падение
 * с ускорением (Easing.in quad), кувырок, таяние в последних 30%.
 * Один Animated.Value на частицу, без Skia/Reanimated-зависимостей.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { useTimers } from '../../hooks/useTimers';
import { mulberry32 } from './particles';
import type { SkiaConfettiProps } from './SkiaConfetti';

/** Жёсткий бюджет волны: частиц не больше 16 при любом count. */
export const MAX_RN_CONFETTI = 16;
/** Планка деградации: средний кадр медленнее 25 мс (~<40 FPS) - режем бюджет. */
export const SLOW_FRAME_MS = 25;
/** Быстрый салют возвращает по 2 частицы (до потолка). */
const FAST_FRAME_MS = 16;
/** Сколько кадров смотрим, чтобы вынести вердикт о скорости. */
const FRAME_SAMPLES = 20;
/** Меньше столько валидных кадров (троттлинг/сворачивание) - не судим. */
const FRAME_SAMPLES_MIN = 8;

/** Палитра - та же, что у Skia-версии (только токены темы). */
const PALETTE = [
  APP_THEME.accentGold,
  APP_THEME.accentRed,
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentCyan,
];

/** Бюджет частиц: модульный, живёт между салютами и экранами. */
let particleBudget = MAX_RN_CONFETTI;

/** Текущий бюджет (для теста и диагностики). */
export function getParticleBudget(): number {
  return particleBudget;
}

/** Сброс бюджета к потолку (для теста). */
export function resetParticleBudget(): void {
  particleBudget = MAX_RN_CONFETTI;
}

/**
 * Шаг бюджета по среднему кадру салюта. null - выборок мало (rAF
 * троттлится сворацией вкладки/фокусом) - вердикт не выносим, бюджет
 * не трогаем. Чистая функция - покрыта тестом.
 */
export function nextBudget(avgFrameMs: number | null, current: number): number {
  if (avgFrameMs === null) return current;
  if (avgFrameMs > SLOW_FRAME_MS) return Math.max(0, current - 6);
  if (avgFrameMs < FAST_FRAME_MS) return Math.min(MAX_RN_CONFETTI, current + 2);
  return current;
}

type PieceSpec = {
  x: number;
  drift: number;
  w: number;
  h: number;
  round: boolean;
  color: string;
  delayMs: number;
  fallMs: number;
  spinDeg: number;
};

/** Дождь из n частиц: детерминирован seed'ом (как spawnRain у Skia-версии). */
export function spawnPieces(n: number, width: number, seed: number): PieceSpec[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const w = 5 + Math.floor(rnd() * 5);
    const round = rnd() < 0.4;
    return {
      x: Math.round(rnd() * (width * 0.9) + width * 0.05),
      drift: Math.round((rnd() - 0.5) * 60),
      w,
      h: round ? w : Math.round(w * 1.7),
      round,
      color: PALETTE[Math.floor(rnd() * PALETTE.length)],
      delayMs: Math.floor(rnd() * 500),
      fallMs: 1600 + Math.floor(rnd() * 900),
      spinDeg: Math.round((rnd() - 0.5) * 720),
    };
  });
}

/**
 * Замер кадров во время салюта: возвращает «собрать вердикт» - средний
 * кадр по samples или null, если накопили слишком мало (rAF троттлится
 * при сворачивании вкладки/потере фокуса).
 */
function sampleFrames(): () => number | null {
  if (typeof requestAnimationFrame !== 'function' || typeof performance === 'undefined') {
    return () => null;
  }
  let last = performance.now();
  const samples: number[] = [];
  let raf = requestAnimationFrame(function tick(now: number) {
    const dt = now - last;
    last = now;
    // Разовые выбросы (сворачивание вкладки) в вердикт не идут
    if (dt > 0 && dt < 400) samples.push(dt);
    if (samples.length < FRAME_SAMPLES) raf = requestAnimationFrame(tick);
  });
  return () => {
    cancelAnimationFrame(raf);
    if (samples.length < FRAME_SAMPLES_MIN) return null;
    return samples.reduce((a, b) => a + b, 0) / samples.length;
  };
}

/** Одна частица дождя: падение с ускорением, кувырок, таяние в конце. */
function Piece({ p, height }: { p: PieceSpec; height: number }) {
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(p.delayMs),
      Animated.timing(v, { toValue: 1, duration: p.fallMs, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start();
    // Спецификация частицы не меняется: компонент живёт один салют
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const y = v.interpolate({ inputRange: [0, 1], outputRange: [-24, height + 30] });
  const x = v.interpolate({ inputRange: [0, 1], outputRange: [p.x, p.x + p.drift] });
  const rot = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spinDeg}deg`] });
  const op = v.interpolate({ inputRange: [0, 0.7, 0.92, 1], outputRange: [1, 1, 0.9, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: p.w,
        height: p.h,
        borderRadius: p.round ? p.w / 2 : 2,
        backgroundColor: p.color,
        opacity: op,
        transform: [{ translateX: x }, { translateY: y }, { rotate: rot }],
      }}
    />
  );
}

/**
 * Лёгкий конфетти-дождь на RN Animated - фолбэк SkiaConfetti для
 * телефонов и сборок без Skia. Контракт тот же (токен-инкремент).
 */
export default function RNConfetti({ trigger, reduceMotion, count = 70, visibleMs = 2600 }: SkiaConfettiProps) {
  const { width, height } = useWindowDimensions();
  const { schedule } = useTimers();
  const [burst, setBurst] = useState<{ seed: number; pieces: PieceSpec[] } | null>(null);

  useEffect(() => {
    if (!trigger || reduceMotion) return;
    // Бюджет: сколько частиц нам сейчас можно (16 и меньше; 0 - тишина)
    const n = Math.min(count, particleBudget);
    if (n <= 0) return;
    const seed = (trigger * 2654435761) >>> 0;
    setBurst({ seed, pieces: spawnPieces(n, width, seed) });
    // Замер кадров салюта → шаг бюджета по его среднему кадру
    const judge = sampleFrames();
    const apply = () => {
      const avg = judge();
      particleBudget = nextBudget(avg, particleBudget);
    };
    const id = schedule(() => {
      apply();
      setBurst(null);
    }, Math.max(800, Math.min(visibleMs, 3200)));
    return () => {
      clearTimeout(id);
      apply();
    };
    // Салют живёт по токену trigger: смена reduceMotion/размеров его не
    // перезапускает (как у Skia-версии - там эффект тоже только по токену)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  if (!burst) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {burst.pieces.map((p, i) => (
        <Piece key={`${burst.seed}-${i}`} p={p} height={height} />
      ))}
    </View>
  );
}
