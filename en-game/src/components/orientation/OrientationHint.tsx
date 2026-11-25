import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import {
  getStreakPhase,
  subscribeStreakPhase,
  type StreakPhase,
} from '../../utils/streakGate';

export const ORIENTATION_HINT_KEY = '@alphabet_en_orientation_hint_dismissed';

/** Сколько ждём решения о ежедневной награде на главном меню, прежде чем показать подсказку. */
const STREAK_WAIT_MS = 4000;

const subscribeNoop = () => () => {};
const streakServerSnapshot = (): StreakPhase => 'unknown';

/**
 * Мягкая рекомендация «играть горизонтально» (волна orientation-soft).
 * Мобильный телефон в портрете - модалка с кнопкой «Продолжить»; после нажатия
 * показываем игру в портрете и больше не напоминаем (флаг в AsyncStorage).
 *
 * • Планшет/десктоп и landscape - null: поведение как раньше.
 * • До чтения флага - null: модалка не мелькает у тех, кто уже нажимал.
 * • Ошибка чтения - показываем (безопасный дефолт).
 * • SSG/гидрация: до клиентского snapshot - null (React #418).
 */
export default function OrientationHint() {
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const r = useResponsive();
  const [loaded, setLoaded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const buttonRef = useRef<View>(null);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(ORIENTATION_HINT_KEY)
      .then((value) => {
        if (!alive) return;
        setDismissed(value === '1');
        setLoaded(true);
      })
      .catch(() => {
        if (!alive) return;
        setDismissed(false);
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Ежедневная награда (index.tsx) - RN-модалка поверх всего: подсказка ждёт её закрытия.
  // На главном меню ждём решения (unknown), но не дольше STREAK_WAIT_MS.
  const streakPhase = useSyncExternalStore(subscribeStreakPhase, getStreakPhase, streakServerSnapshot);
  const onMenu = (usePathname().split('/')[1] ?? '') === '';
  const [waitExpired, setWaitExpired] = useState(false);
  const waitingStreak = onMenu && streakPhase === 'unknown' && !waitExpired;

  useEffect(() => {
    if (!onMenu || streakPhase !== 'unknown') return;
    const timer = setTimeout(() => setWaitExpired(true), STREAK_WAIT_MS);
    return () => clearTimeout(timer);
  }, [onMenu, streakPhase]);

  const visible =
    isClient &&
    loaded &&
    r.isMobilePhone &&
    !r.isLandscape &&
    !dismissed &&
    streakPhase !== 'open' &&
    !waitingStreak;

  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    (buttonRef.current as unknown as { focus?: () => void } | null)?.focus?.();
  }, [visible]);

  if (!visible) return null;

  const onContinue = () => {
    setDismissed(true);
    void AsyncStorage.setItem(ORIENTATION_HINT_KEY, '1').catch(() => {});
  };

  return (
    <View
      pointerEvents="auto"
      style={styles.root}
      role="dialog"
      aria-modal={true}
      accessibilityLabel="Лучше горизонтально"
    >
      <View style={styles.card}>
        <Text style={styles.icon}>📱</Text>
        <Text style={styles.title}>Лучше горизонтально</Text>
        <Text style={styles.text}>
          Поверни телефон, чтобы играть удобнее. Можно продолжить и так.
        </Text>
        <Pressable
          ref={buttonRef}
          onPress={onContinue}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel="Продолжить, использовать вертикальную ориентацию"
        >
          <Text style={styles.buttonText}>Продолжить</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 1100,
    elevation: 1100,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    ...SIZES.shadowLg,
  },
  icon: {
    fontSize: 56,
    transform: [{ rotate: '90deg' }],
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  text: {
    fontSize: 15,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  button: {
    width: '100%',
    minHeight: 48,
    marginTop: 8,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.accentBlue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
});
