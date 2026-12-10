import { useEffect } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import { APP_THEME } from '../utils/theme';
import ColoredWord from '../components/ColoredWord';
import { SIZES } from '../utils/sharedStyles';
import { playSfx } from '../utils/sounds';

// ─────────────────────────────────────────────────────────
// «Лабиринты» теперь живут отдельной игрой: game.bukwosha.ru/laberint/
// (папка laberint-game/). Этот маршрут оставлен только как мост для
// старых ссылок и закладок - своего геймплея здесь больше нет, чтобы
// не поддерживать две разные игры.
//
// ВЕБ-ONLY (2026-12-10, задача RuStore): файл живёт как
// labyrinth.web.tsx - в нативную (RuStore) сборку маршрут не попадает
// вовсе: metro отсекает платформенные расширения при сборке под
// android/ios (getRoutesCore: platformExtension !== platform).
// Ветка Linking ниже на вебе недостижима - страховка на случай
// возвращения файла в общую сборку.
//
// На вебе в проде сразу уводим на /laberint/. В dev-режиме автопереход
// не делаем (локальный /laberint/ не существует) - показываем кнопку.
//
// ВАЖНО (2026-12-07): prefetch маршрутов монтирует экраны без перехода
// (правило 16 AGENTS). Редирект только когда /labyrinth - активный
// маршрут (usePathname), иначе prefetch-лесница уводила страницу на
// лабиринты прямо из меню (поймано локальным прогоном планшета).
// ─────────────────────────────────────────────────────────

const LABYRINTH_PATH = '/laberint/';
const LABYRINTH_URL = 'https://game.bukwosha.ru/laberint/';

export default function LabyrinthRedirectScreen() {
  const pathname = usePathname();

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (__DEV__) return;
    // Префetch-монтирование: активный маршрут ещё меню - не уходим.
    if (pathname !== '/labyrinth') return;
    window.location.replace(LABYRINTH_PATH);
  }, [pathname]);

  const open = () => {
    playSfx('click');
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.assign(LABYRINTH_PATH);
      return;
    }
    void Linking.openURL(LABYRINTH_URL).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.card}>
        <Text style={styles.emoji}>🐱🧩</Text>
        <ColoredWord text="Лабиринты Буквоша" style={styles.title} withShadow />
        <Text style={styles.text}>
          Игра переехала на отдельную страницу. Нажми кнопку - и котёнок уже ждёт у входа.
        </Text>
        <Pressable
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel="Открыть игру Лабиринты"
          style={({ pressed }) => [styles.button, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
        >
          <Text style={styles.buttonText}>▶ Открыть лабиринт</Text>
        </Pressable>
        <Text style={styles.hint}>{LABYRINTH_URL}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
    backgroundColor: APP_THEME.surfaceLight,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    padding: SIZES.paddingXl,
    ...SIZES.shadowLg,
  },
  emoji: { fontSize: 52 },
  title: {
    marginTop: SIZES.paddingSm,
    fontSize: 24,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  text: {
    marginTop: SIZES.paddingSm,
    fontSize: 15,
    lineHeight: 22,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  button: {
    marginTop: SIZES.paddingLg,
    minHeight: 52,
    paddingHorizontal: SIZES.paddingXl,
    paddingVertical: SIZES.paddingMd,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.accentGreen,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  hint: {
    marginTop: SIZES.paddingMd,
    fontSize: 12,
    color: APP_THEME.textMuted,
    textAlign: 'center',
  },
});
