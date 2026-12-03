import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { useReduceMotion } from '../../utils/motion';
import { SIZES } from '../../utils/sharedStyles';

/**
 * Дружелюбный лоадер на время загрузки canvaskit.wasm (веб): карточка
 * «Буквоши» с буквой и прыгающими точками - вместо пустого места или белого
 * экрана, если ребёнок вошёл в мини-игру раньше, чем догрузился WASM.
 *
 * Без картинок: public/main-logo.png (0.9 МБ) в бандл не тянем - лоадер
 * показывается максимум пару секунд (обычно wasm уже в кеше: фоновый
 * preloadSkia качает его уже при старте приложения).
 *
 * Показывается только на вебе (нативному гейту грузить нечего - Skia через
 * JSI доступен сразу).
 */
export default function SkiaLoader() {
  const reduceMotion = useReduceMotion();
  // Пульс буквы и три точки с рассинхроном фаз - как в boot-splash (+html.tsx).
  const pulse = useRef(new Animated.Value(0)).current;
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];

  useEffect(() => {
    if (reduceMotion) return;
    const letter = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    letter.start();
    const anims = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.delay((2 - i) * 150),
        ]),
      ),
    );
    anims.forEach((a) => a.start());
    return () => {
      letter.stop();
      anims.forEach((a) => a.stop());
    };
    // pulse/dots - стабильные Animated.Value по ссылкам
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  const pulseScale = useMemo(
    () => pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }),
    [pulse],
  );
  const dotYs = useMemo(
    () => dots.map((dot) => dot.interpolate({ inputRange: [0, 1], outputRange: [0, -7] })),
    // dots - стабильные Animated.Value (useRef), см. комментарий выше
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <View style={styles.root} accessibilityRole="text" accessibilityLabel="Загружаем волшебные буквы">
      <View style={styles.badge}>
        <Animated.Text
          style={[
            styles.letter,
            reduceMotion ? null : { transform: [{ scale: pulseScale }] },
          ]}
        >
          Б
        </Animated.Text>
      </View>
      <Text style={styles.caption}>Рисуем волшебные буквы…</Text>
      <View style={styles.dots}>
        {dotYs.map((dotY, i) => (
          <Animated.View
            key={i}
            style={[
              styles.dot,
              reduceMotion ? null : { transform: [{ translateY: dotY }] },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    backgroundColor: APP_THEME.backgroundGradient.colors[0],
  },
  badge: {
    width: 120,
    height: 120,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowLg,
  },
  letter: {
    fontSize: 64,
    fontWeight: '800',
    color: APP_THEME.accentViolet,
  },
  caption: {
    fontSize: 17,
    fontWeight: '600',
    color: APP_THEME.textPrimary,
  },
  dots: { flexDirection: 'row', gap: 10 },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: APP_THEME.accentPeriwinkle,
  },
});
