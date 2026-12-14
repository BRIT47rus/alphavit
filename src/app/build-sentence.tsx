import { StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { APP_THEME } from '../utils/theme';

/**
 * Заглушка для нативной сборки: игра вырезана из APK ради размера
 * (2026-12-11, коммит e34fefbe) и живёт только на сайте bukwosha.ru.
 * Полный экран для web - рядом, в build-sentence.web.tsx (код в src/archive).
 * Маршрут нужен и для deep-link, и чтобы web-export видел «парного
 * соседа» без платформенного расширения.
 */
export default function BuildSentenceStubScreen() {
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: 'Собери предложение' }} />
      <Text style={styles.emoji}>📝</Text>
      <Text style={styles.title}>«Собери предложение» - на сайте</Text>
      <Text style={styles.text}>
        Откройте bukwosha.ru в браузере: там игра собирает слова в предложения.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  emoji: { fontSize: 56, lineHeight: 64 },
  title: { fontSize: 22, fontWeight: '800', color: APP_THEME.textPrimary, textAlign: 'center' },
  text: { fontSize: 16, lineHeight: 22, color: APP_THEME.textSecondary, textAlign: 'center' },
});
