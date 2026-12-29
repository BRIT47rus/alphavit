import React, { useLayoutEffect, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import ScreenBackground from './ScreenBackground';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';
import { useLang } from '../i18n/language';

/**
 * Блокирующий экран загрузки игры (волна 2026-11-09): показывается над
 * игровым экраном, пока не готов «пакет этой игры» (mp3 слов/слогов -
 * `preloadRouteCapped` в `_layout`). Игра под ним уже монтируется -
 * оверлей только перехватывает касания (`pointerEvents="auto"`) и гаснет
 * fade-out'ом по готовности.
 *
 * • Появление - МГНОВЕННОЕ (без fade-in): гейт ставится синхронно со сменой
 * маршрута (_layout, render-phase update), и оверлей обязан накрыть новый
 * экран в том же кадре. Раньше был fade-in 160 мс - сквозь прозрачный
 * оверлей мигал кадр игры («показывается мельком экран игры, а потом бац
 * и загрузка», 2026-12-02). Уходит оверлей плавно (fade-out).
 * • Логотип (проп logo) - логотип той игры, чей пакет грузится; файл уже
 * в кэше (карточку с ним ребёнок только что тапнул в меню). Нет логотипа -
 * просто точки и полоса.
 * • Текст «Загружаем игру…» - для родителя; ребёнку 2–7 лет он не озвучивается
 * (TTS нет осознанно: загрузка - не задание). Ребёнку - точки и полоса.
 * • Прогресс реальный (файлы пакета), пока пакет не доложил первый файл -
 * полоса скрыта, играют только точки.
 * • reduceMotion: без пульсации точек и fade'ов - мгновенные состояния.
 * • Потолок ожидания (6 с) - на стороне `_layout`: оверлей снимется
 * принудительно, а недогруженное дообслужится по требованию.
 */

export type GameLoadingProgress = { done: number; total: number } | null;

type Props = {
  visible: boolean;
  progress: GameLoadingProgress;
  /** Логотип грузимой игры (require-модуль из data/mediaWarm.ts ROUTE_LOGOS). */
  logo?: number;
};

/** Три пружинящие точки - как на статичном boot-splash, но на RN Animated. */
function PulsingDots({ reduceMotion }: { reduceMotion: boolean }) {
  const values = useRef<Animated.Value[]>(
    Array.from({ length: 3 }, () => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    if (reduceMotion) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const stops: (() => void)[] = [];
    values.forEach((value, i) => {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration: 480,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 480,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      );
      timers.push(
        setTimeout(() => {
          anim.start();
          stops.push(() => anim.stop());
        }, i * 160),
      );
    });
    return () => {
      timers.forEach(clearTimeout);
      stops.forEach((stop) => stop());
    };
  }, [reduceMotion, values]);

  const dotStyles = useMemo(
    () =>
      values.map((value) => ({
        opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
        transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }],
      })),
    [values],
  );

  return (
    <View style={styles.dots}>
      {values.map((_, i) => (
        <Animated.View
          key={i}
          style={reduceMotion ? [styles.dot, styles.dotStatic] : [styles.dot, dotStyles[i]]}
        />
      ))}
    </View>
  );
}

export default function GameLoadingOverlay({ visible, progress, logo }: Props) {
  const lang = useLang();
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(0)).current;
  // Смонтирован только пока показан или доигрывает fade-out. Раньше дерево
  // оставалось смонтированным под opacity 0 навсегда: фон с бесконечными
  // анимациями и пульсация точек крутились на каждом экране до перезапуска.
  const [mounted, setMounted] = useState(false);

  // useLayoutEffect - до пейнта: накрытие нового экрана обязано случиться
  // в том же кадре, иначе кадр игры «мелькает» под прозрачным оверлеем.
  useLayoutEffect(() => {
    if (reduceMotion) {
      opacity.setValue(visible ? 1 : 0);
      setMounted(visible);
      return;
    }
    if (visible) {
      // Показ мгновенный, fade только на уход.
      setMounted(true);
      opacity.setValue(1);
      return;
    }
    const anim = Animated.timing(opacity, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    });
    anim.start(({ finished }) => {
      if (finished) setMounted(false);
    });
    return () => anim.stop();
  }, [visible, reduceMotion, opacity]);

  if (!mounted) return null;

  const pct = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, { opacity }]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityViewIsModal={visible}
      accessibilityLabel="Загрузка игры"
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
    >
      <ScreenBackground preset="menu" decor={Platform.OS === 'web'} animated={!reduceMotion}>
        <View style={styles.center}>
          {logo != null && (
            <View style={styles.logoBadge}>
              <Image
                source={logo}
                style={styles.logo}
                contentFit="contain"
                accessible={false}
                transition={0}
              />
            </View>
          )}
          <PulsingDots reduceMotion={reduceMotion} />
          {pct !== null && (
            <View
              style={styles.bar}
              accessibilityRole="progressbar"
              accessibilityLabel="Загрузка игры"
              accessibilityValue={{ min: 0, max: 100, now: pct }}
            >
              <View style={[styles.barFill, { width: `${Math.max(8, pct)}%`}]} />
            </View>
          )}
          <Text style={styles.caption}>{lang === 'en' ? 'Loading game…' : 'Загружаем игру…'}</Text>
        </View>
      </ScreenBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 1000,
    elevation: 1000,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  // Белый бейдж со скруглением (как у логотипа на boot-splash): логотип
  // читается на любом фоне градиента, углы скруглены (запрос владельца).
  logoBadge: {
    width: 132,
    height: 132,
    borderRadius: SIZES.radiusXl,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowLg,
  },
  logo: {
    width: 112,
    height: 112,
    borderRadius: SIZES.radiusLg,
    // clip: img внутри expo-image не наследует радиус - срезаем углы явно
    overflow: 'hidden',
  },
  dots: {
    flexDirection: 'row',
    gap: 14,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.accentPeriwinkle,
  },
  dotStatic: {
    opacity: 0.8,
  },
  bar: {
    width: '72%',
    maxWidth: 420,
    height: 16,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.glassLight,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.accentViolet,
  },
  caption: {
    fontSize: 17,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
});
