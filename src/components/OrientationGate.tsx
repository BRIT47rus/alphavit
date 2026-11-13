import React, { useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import GradientBackground from './GradientBackground';
import { useOrientationGate } from '../utils/orientation';
import { APP_THEME } from '../utils/theme';

const subscribeNoop = () => () => {};

/**
 * Полноэкранный оверлей «Поверни телефон!» (волна D) — мобильный телефон
 * на вебе в портрете. В iframe Яндекса Screen Orientation API недоступен,
 * поэтому игра в портрете не раскладывается — честнее заблокировать экран
 * крупной иконкой поворота, чем рвать раскладку и отгибать контент.
 *
 * • Натив не показывается: поворот залочен `useOrientationLock`.
 * • Планшеты/десктоп не показываются: там портрет — норма.
 * • `pointerEvents="auto"` — перехватываем касания, игра под ним не тапается.
 * • Голоса нет: записи «Поверни телефон» в actions/ нет (по решению владельца —
 *   тишина вместо выдуманного ключа); текст — для родителя, ребёнку — иконка.
 * • Анимации нет: иконка статичная (reduceMotion-правило волн D: перекрытие —
 *   это инструкция, не игрушка).
 */
export default function OrientationGate() {
  // SSG и гидрация: на сервере размеров окна нет, и оверлей попадал в HTML
  // (расхождение с клиентом → React #418). Поэтому на сервере и при гидрации
  // рисуем null, оверлей появляется только уже на клиенте.
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const { shouldRotate } = useOrientationGate();
  if (!isClient || !shouldRotate) return null;

  return (
    <View
      pointerEvents="auto"
      style={styles.root}
      accessibilityLiveRegion="polite"
      accessibilityLabel="Поверни телефон горизонтально"
    >
      <GradientBackground animated={false} style={styles.fill}>
        <View style={styles.center} accessible>
          <Text style={styles.icon}>🔄</Text>
          <Text style={styles.title}>Поверни телефон!</Text>
          <Text style={styles.subtitle}>Игра идёт горизонтально</Text>
        </View>
      </GradientBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 1100,
    elevation: 1100,
  },
  fill: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  icon: {
    fontSize: 96,
    transform: [{ rotate: '90deg' }],
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  subtitle: {
    fontSize: 15,
    color: APP_THEME.textSecondary,
  },
});
