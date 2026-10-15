import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import type { Weather } from '../../data/bubbles';

/**
 * Анимации фона погоды (частицы, звёзды, туман, пульс солнца, вспышки грозы).
 * При «Уменьшить движение» всё движущееся отключается — остаётся статичный фон.
 */
export function useWeatherFx(weather: Weather | null, reduceMotion: boolean) {
  const key = weather?.key ?? null;
  const sunAnim = useRef(new Animated.Value(0)).current;
  const flashAnim = useRef(new Animated.Value(0)).current;

  const particles = useMemo(() => {
    if (!weather || reduceMotion) return [];
    if (weather.key === 'sun' || weather.key === 'fog') return [];
    const isLeaf = weather.key === 'autumn';
    const isSnowEmoji = weather.key === 'winter';
    const isMeteo = weather.key === 'night';
    const isSparkle = weather.key === 'rainbow';
    const count =
      weather.key === 'rain' ? 26 : weather.key === 'storm' ? 14 : isMeteo ? 3 : isSparkle ? 12 : 18;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      xPct: Math.random() * 96,
      delay: isMeteo ? 1500 + Math.random() * 5000 : Math.random() * 3500,
      duration:
        weather.key === 'rain' || weather.key === 'storm'
          ? 800 + Math.random() * 600
          : isMeteo
            ? 1400 + Math.random() * 1200
            : 3800 + Math.random() * 2600,
      size: 6 + Math.random() * 8,
      emoji: isLeaf ? (i % 2 === 0 ? '🍂' : '🍃') : isSnowEmoji ? '❄️' : isMeteo ? '🌠' : isSparkle ? '✨' : null,
      anim: new Animated.Value(0),
    }));
  }, [weather, reduceMotion]);

  const nightStars = useMemo(() => {
    if (key !== 'night' || reduceMotion) return [];
    return Array.from({ length: 30 }, (_, i) => ({
      id: i,
      xPct: Math.random() * 96,
      yPct: Math.random() * 68,
      size: 3 + Math.random() * 4,
      anim: new Animated.Value(0),
    }));
  }, [key, reduceMotion]);

  const fogBlobs = useMemo(() => {
    if (key !== 'fog' || reduceMotion) return [];
    return Array.from({ length: 6 }, (_, i) => ({
      id: i,
      size: 90 + Math.random() * 90,
      topPct: Math.random() * 85,
      duration: 12000 + Math.random() * 8000,
      anim: new Animated.Value(0),
    }));
  }, [key, reduceMotion]);

  useEffect(() => {
    if (nightStars.length === 0) return;
    let alive = true;
    const loops: (() => void)[] = [];
    nightStars.forEach((s) => {
      const run = () => {
        if (!alive) return;
        Animated.sequence([
          Animated.timing(s.anim, { toValue: 1, duration: 900 + Math.random() * 1400, useNativeDriver: true }),
          Animated.timing(s.anim, { toValue: 0, duration: 900 + Math.random() * 1400, useNativeDriver: true }),
        ]).start(({ finished }) => {
          if (finished && alive) run();
        });
      };
      s.anim.setValue(Math.random());
      run();
      loops.push(() => s.anim.stopAnimation());
    });
    return () => {
      alive = false;
      loops.forEach((fn) => fn());
    };
  }, [nightStars]);

  useEffect(() => {
    if (fogBlobs.length === 0) return;
    let alive = true;
    const loops: (() => void)[] = [];
    fogBlobs.forEach((f) => {
      const run = () => {
        if (!alive) return;
        Animated.timing(f.anim, {
          toValue: 1,
          duration: f.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && alive) {
            f.anim.setValue(0);
            run();
          }
        });
      };
      run();
      loops.push(() => f.anim.stopAnimation());
    });
    return () => {
      alive = false;
      loops.forEach((fn) => fn());
    };
  }, [fogBlobs]);

  useEffect(() => {
    if (particles.length === 0) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const loops: (() => void)[] = [];
    particles.forEach((p) => {
      const run = () => {
        if (!alive) return;
        Animated.timing(p.anim, {
          toValue: 1,
          duration: p.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && alive) {
            p.anim.setValue(0);
            run();
          }
        });
      };
      timers.push(setTimeout(run, p.delay));
      loops.push(() => p.anim.stopAnimation());
    });
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      loops.forEach((fn) => fn());
    };
  }, [particles]);

  useEffect(() => {
    if (key !== 'sun' || reduceMotion) return;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      Animated.sequence([
        Animated.timing(sunAnim, { toValue: 1, duration: 1600, useNativeDriver: true }),
        Animated.timing(sunAnim, { toValue: 0, duration: 1600, useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (finished && alive) loop();
      });
    };
    loop();
    return () => {
      alive = false;
      sunAnim.setValue(0);
    };
  }, [key, reduceMotion, sunAnim]);

  useEffect(() => {
    if (key !== 'storm' || reduceMotion) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      if (!alive) return;
      Animated.sequence([
        Animated.timing(flashAnim, { toValue: 0.75, duration: 60, useNativeDriver: true }),
        Animated.timing(flashAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.delay(90),
        Animated.timing(flashAnim, { toValue: 0.45, duration: 60, useNativeDriver: true }),
        Animated.timing(flashAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
      timers.push(setTimeout(run, 1800 + Math.random() * 2200));
    };
    timers.push(setTimeout(run, 500));
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      flashAnim.setValue(0);
    };
  }, [key, reduceMotion, flashAnim]);

  return { particles, nightStars, fogBlobs, sunAnim, flashAnim };
}

export type WeatherFx = ReturnType<typeof useWeatherFx>;
