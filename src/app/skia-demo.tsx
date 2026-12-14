import { StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { APP_THEME } from '../utils/theme';

/**
 * Заглушка для нативной сборки: демо-экран Skia живёт только на сайте
 * bukwosha.ru (canvaskit.wasm грузится там по гейту). Полный экран для
 * web - рядом, в skia-demo.web.tsx. Маршрут нужен и для deep-link, и чтобы
 * web-export видел «парного соседа» без платформенного расширения
 * (иначе статический экспорт падает: ./skia-demo.web.tsx does not have
 * a fallback sibling file).
 */
export default function SkiaDemoStubScreen() {
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: 'Демо Skia' }} />
      <Text style={styles.emoji}>🎨</Text>
      <Text style={styles.title}>Демо Skia - на сайте</Text>
      <Text style={styles.text}>
        Технический экран проверки графики. Откройте bukwosha.ru в браузере.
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
