import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import Head from 'expo-router/head';
import { MusicProvider } from '../contexts/MusicContext';
import { initAudio } from '../utils/audioEngine';
import { loadMusicSettings, startMusic, stopMusic } from '../utils/musicPlayer';
import { isUnlocked } from '../utils/accessGate';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

// ─────────────────────────────────────────────────────────
// Корневой layout «Лабиринтов». Много проще азбуки: нет платформенных
// SDK (Яндекс/VK), рекламы, облачных сохранений и слоистой предзагрузки -
// бутстрап сводится к аудио-движку и настройке музыки.
//
// • Заставку держим до `booted` (нативную и статичный #boot-splash);
// • музыка стартует после снятия сплэша - первый трек уже прогрет
//   декодом в initAudio-очереди, заиграет с первого тапа пароля;
// • гейт пароля: закрытые маршруты уводит на `/` сам useRequireUnlock
//   в каждом экране - сюда не дублируем.
// ─────────────────────────────────────────────────────────

/**
 * Заставку держим до `booted`: пока читается настройка музыки, ребёнок
 * видит котёнка, а не белый экран. На вебе вызов - no-op: там снимается
 * статичный `#boot-splash` из `src/app/+html.tsx`.
 */
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [booted, setBooted] = useState(false);

  // Бутстрап: один AudioContext + настройка «музыка вкл/выкл» до первого
  // экрана (кнопка в шапке не мигает). Облачного бустрепа тут нет.
  useEffect(() => {
    let alive = true;

    void (async () => {
      try {
        await Promise.all([initAudio(), loadMusicSettings()]);
      } catch (e) {
        // Ошибка старта не должна оставить ребёнка на пустом экране.
        console.warn('[boot] audio init failed', e);
      } finally {
        if (alive) setBooted(true);
      }
    })();

    return () => {
      alive = false;
      // Полное размонтирование корня: музыка не должна остаться играть.
      stopMusic();
    };
  }, []);

  // Первый экран готов - снимаем заставку: нативную и статичный
  // веб-лоадер из `+html.tsx` (fade + remove, чтобы не мешал тапам).
  useEffect(() => {
    if (!booted) return;
    void SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const splash = document.getElementById('boot-splash');
    if (!splash) return;
    splash.classList.add('hide');
    const timer = setTimeout(() => splash.remove(), 400);
    return () => clearTimeout(timer);
  }, [booted]);

  // Музыка - после бутстрапа: на вебе контекст до первого тапа
  // suspended, трек стартует сразу, как только audioEngine возобновит
  // его по первому указателю (экран пароля - осознанное действие).
  useEffect(() => {
    if (booted) void startMusic();
  }, [booted]);

  return (
    <>
      {/* Заголовок вкладки для веба. Без Head-менеджера вкладка безымянная. */}
      <Head>
        <title>{isUnlocked() ? 'Лабиринты — Буквоша' : 'Лабиринты'}</title>
      </Head>
      <MusicProvider>
        {booted ? (
          <Stack screenOptions={{ headerShown: false, freezeOnBlur: true }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="menu" />
            <Stack.Screen name="maze" />
            <Stack.Screen name="maze-run" />
            <Stack.Screen name="album" />
          </Stack>
        ) : null}
      </MusicProvider>
    </>
  );
}

/**
 * Ловит ошибки рендера всего дерева маршрутов: вместо белого экрана
 * ребёнок видит кнопку «Попробовать снова».
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.warn('[laberint] render error', error);
  }, [error]);

  return (
    <View style={styles.errorRoot}>
      <Text style={styles.errorEmoji}>😿</Text>
      <Text style={styles.errorTitle}>Что-то сломалось</Text>
      <Text style={styles.errorText}>Нажми кнопку - попробуем ещё раз. Прогресс не потеряется.</Text>
      <Pressable
        onPress={() => {
          void retry();
        }}
        style={styles.errorButton}
        accessibilityRole="button"
        accessibilityLabel="Попробовать снова"
      >
        <Text style={styles.errorButtonText}>Попробовать снова</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  errorRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: APP_THEME.surfaceLight,
  },
  errorEmoji: { fontSize: 56 },
  errorTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: 12,
  },
  errorText: {
    fontSize: 15,
    color: APP_THEME.textPrimary,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 420,
  },
  errorButton: {
    marginTop: 20,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.accentViolet,
    ...SIZES.shadowMd,
  },
  errorButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
});
