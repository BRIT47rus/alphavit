import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import GradientBackground from '../components/GradientBackground';
import BrandTitle from '../components/BrandTitle';
import { GAME_PASSWORD, unlock } from '../utils/accessGate';
import { GAME_ART } from '../data/gameArt';
import { playSfx } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';
import { CARD_STYLES, SIZES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

// ─────────────────────────────────────────────────────────
// Экран входа: игра закрыта паролем до релиза (решение владельца
// 2026-12-04 - пароль спрашивается КАЖДЫЙ визит, не запоминается).
//
// Дизайн - как у всех детских экранов Буквоша: крупная клавиатура
// (кнопки ≥ 56 px + hitSlop), никаких мелких текстовых ссылок, первый
// звук - только на осознанный тап (правило «запуск молча»).
// ─────────────────────────────────────────────────────────

const MAX_DIGITS = GAME_PASSWORD.length;

/** «Тряска» карточки при неверном пароле. */
function playShake(value: Animated.Value): void {
  value.setValue(0);
  Animated.sequence([
    Animated.timing(value, { toValue: 9, duration: 55, easing: Easing.linear, useNativeDriver: true }),
    Animated.timing(value, { toValue: -9, duration: 110, easing: Easing.linear, useNativeDriver: true }),
    Animated.timing(value, { toValue: 7, duration: 90, easing: Easing.linear, useNativeDriver: true }),
    Animated.timing(value, { toValue: -7, duration: 90, easing: Easing.linear, useNativeDriver: true }),
    Animated.timing(value, { toValue: 0, duration: 70, easing: Easing.linear, useNativeDriver: true }),
  ]).start();
}

/** Вибрация - на вебе тихий no-op (catch обязателен). */
function haptic(kind: 'light' | 'error' | 'success'): void {
  const run = () => {
    if (kind === 'light') return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (kind === 'error') return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };
  run().catch(() => {});
}

export default function PasswordScreen() {
  const router = useRouter();
  const r = useResponsive();
  const [digits, setDigits] = useState('');
  const [wrong, setWrong] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;
  /** Сброс ошибки: таймер чистится на unmount (второй ✓ его не дублирует). */
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
  }, []);

  /** Проверка введённого значения. */
  const check = useCallback(
    (value: string) => {
      if (value === GAME_PASSWORD) {
        playSfx('correct');
        haptic('success');
        unlock();
        router.replace('/menu');
      } else {
        playSfx('wrong');
        haptic('error');
        setWrong(true);
        playShake(shake);
        // Сброс через полсекунды: ошибку видно, ввод чистый.
        if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = setTimeout(() => {
          setDigits('');
          setWrong(false);
        }, 550);
      }
    },
    [router, shake],
  );

  /** Добавить цифру (автопроверка на последней). */
  const pressDigit = useCallback(
    (d: string) => {
      if (digits.length >= MAX_DIGITS || wrong) return;
      playSfx('click');
      haptic('light');
      const next = digits + d;
      setDigits(next);
      if (next.length === MAX_DIGITS) check(next);
    },
    [check, digits, wrong],
  );

  const erase = useCallback(() => {
    if (digits.length === 0) return;
    playSfx('click');
    setDigits(digits.slice(0, -1));
  }, [digits]);

  const submit = useCallback(() => {
    // Окно «неверный пароль» уже трясётся и само очистит ввод: повторный ✓
    // не должен дублировать звук и тряску (цифры при этом заблокированы).
    if (wrong || digits.length === 0) return;
    check(digits);
  }, [check, digits, wrong]);

  // Ввод с физической клавиатуры (web): родителю удобнее набрать цифрами.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        erase();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pressDigit, erase, submit]);

  const btnSize = r.s(r.isSmall ? 56 : 66);
  const slotSize = r.s(r.isSmall ? 34 : 40);
  // Баннер прячем на низких экранах (телефон в портрете/ландшафте):
  // иначе карточка входа выше экрана и клавиатура уезжает за край.
  const showHero = r.height >= 620;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.center}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={{ width: '100%', alignItems: 'center', transform: [{ translateX: shake }] }}>
            <View style={[CARD_STYLES.base, styles.card, { padding: SIZES.paddingLg }]}>
              {/* Баннер игры: лабиринт-изгородь с золотой буквой */}
              {showHero && (
                <View style={styles.heroBox}>
                  <Image
                    source={GAME_ART.hero}
                    style={styles.heroImg}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                    accessibilityLabel="Лабиринт-изгородь: котёнок у входа"
                  />
                </View>
              )}
              <BrandTitle size={r.s(r.isSmall ? 23 : 27)} />
              <Text style={[styles.subtitle, wrong && styles.subtitleWrong]}>
                {wrong ? '🙀 Неверный пароль - попробуй ещё' : 'Введи пароль, чтобы играть'}
              </Text>

              {/* Набранные цифры */}
              <View style={[styles.slots, { minHeight: slotSize * 1.4 }]}>
                {Array.from({ length: MAX_DIGITS }, (_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.slot,
                      {
                        width: slotSize,
                        height: slotSize * 1.4,
                        borderRadius: slotSize * 0.25,
                        borderColor: wrong ? APP_THEME.danger : APP_THEME.borderWarm,
                        backgroundColor:
                          i < digits.length ? APP_THEME.surfaceLight : APP_THEME.surfaceMuted,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.slotText,
                        {
                          fontSize: slotSize * 0.7,
                          color: wrong ? APP_THEME.danger : APP_THEME.accentBlueDark,
                        },
                      ]}
                    >
                      {digits[i] ?? ''}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Клавиатура 1..9 + ⌫ 0 ✓ */}
              <View style={styles.keypad}>
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <KeypadKey key={d} label={d} size={btnSize} onPress={() => pressDigit(d)} />
                ))}
                <KeypadKey label="⌫" size={btnSize} tone="orange" a11y="Стереть цифру" onPress={erase} />
                <KeypadKey label="0" size={btnSize} onPress={() => pressDigit('0')} />
                <KeypadKey label="✓" size={btnSize} tone="green" a11y="Войти в игру" onPress={submit} />
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

/** Кнопка клавиатуры: крупная, с «вдавленностью» при нажатии. */
function KeypadKey({
  label,
  size,
  onPress,
  tone = 'plain',
  a11y,
}: {
  label: string;
  size: number;
  onPress: () => void;
  tone?: 'plain' | 'orange' | 'green';
  a11y?: string;
}) {
  const bg =
    tone === 'green'
      ? APP_THEME.accentGreen
      : tone === 'orange'
        ? APP_THEME.accentOrange
        : APP_THEME.surface;
  const fg = tone === 'plain' ? APP_THEME.textPrimary : APP_THEME.textOnColor;

  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? `Цифра ${label}`}
      style={({ pressed }) => [
        styles.key,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor: bg,
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
        tone === 'plain' ? { borderWidth: 2, borderColor: APP_THEME.borderWarm } : null,
      ]}
    >
      <Text style={[styles.keyText, { fontSize: size * 0.4, color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  card: {
    alignItems: 'center',
    maxWidth: 420,
    width: '100%',
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  heroBox: {
    width: '100%',
    aspectRatio: 2.6,
    borderRadius: SIZES.radiusMd,
    overflow: 'hidden',
    marginBottom: SIZES.paddingMd,
    backgroundColor: APP_THEME.surfaceLight,
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  subtitle: {
    fontSize: 14,
    color: APP_THEME.textSecondary,
    marginTop: SIZES.paddingXs,
    marginBottom: SIZES.paddingLg,
    textAlign: 'center',
  },
  subtitleWrong: {
    color: APP_THEME.danger,
    fontWeight: 'bold',
  },
  slots: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    justifyContent: 'center',
    marginBottom: SIZES.paddingLg,
  },
  slot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    ...SIZES.shadowSm,
  },
  slotText: {
    fontWeight: 'bold',
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    maxWidth: 240,
  },
  key: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  keyText: {
    fontWeight: 'bold',
  },
});
