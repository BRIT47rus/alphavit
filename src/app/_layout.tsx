import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, usePathname, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import Head from 'expo-router/head';
import KidAlertHost from '../components/KidAlertHost';
import { useOrientationLock } from '../utils/orientation';
import { initAudio } from '../utils/audioEngine';
import { initSpeechLifecycle } from '../utils/speech';
import { loadSoundSettings } from '../utils/sounds';
import { loadMusicSettings, startMusic, stopMusic } from '../utils/musicPlayer';
import { MusicProvider } from '../contexts/MusicContext';
import { initYandexSDK, markGameReady, setGameplayScreen } from '../utils/yandex';
import { bootstrapCloudProgress } from '../utils/cloudSave';
import { preloadBestScores } from '../utils/storage';
import {
  preloadTier0,
  preloadTier0Capped,
  preloadTier1Background,
  scheduleIdlePreload,
} from '../utils/mediaPreloader';
import { trackClientError } from '../utils/analytics';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

/** Логотипы меню (Tier 0) — потолок ожидания в boot (как у облачного бутстрапа). */
const TIER0_BOOT_LIMIT_MS = 2500;

/**
 * Экраны с игровым процессом — для разметки геймплея Яндекс Игр (п. 1.19.3).
 * Меню, альбомы, трофеи и родительские зоны геймплеем не считаются:
 * на них платформа должна видеть `GameplayAPI.stop()`.
 */
const GAMEPLAY_ROUTES = new Set([
  'study',
  'bubbles',
  'match3',
  'game',
  'build-word',
  'build-sentence',
  'missing-letter',
  'memory',
  'trace-letter',
  'snake',
  'mosaic',
  'zaitsev-cubes',
]);

/**
 * Заставку держим до `booted`: пока читаются сохранения и облако (до 2.5 с),
 * ребёнок видит иконку приложения, а не белый экран. На вебе вызов — no-op:
 * там снимается статичный `#boot-splash` из `src/app/+html.tsx`.
 */
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const pathname = usePathname();
  const [booted, setBooted] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [bootAttempt, setBootAttempt] = useState(0);

  // Управляет ориентацией: на телефонах — только landscape, на планшетах — обе
  useOrientationLock();

  useEffect(() => {
    let alive = true;

    // Голос молчит, когда вкладка/приложение уходит в фон (эффекты глушит
    // audioEngine). Ставим синхронно — до любых await, чтобы подписка была
    // на месте, даже если старт упадёт на чтении сохранений.
    initSpeechLifecycle();

    // Tier 0: логотипы меню — качаем сразу, НЕ дожидаясь boot: раньше они
    // стартовали только после booted, и Game Ready мог уйти раньше картинок.
    // Пока идут initAudio/облако, браузер успевает скачать ~1 МБ webp —
    // меню монтируется с логотипами из кэша. Параллельно со всем, ничего не ждёт.
    void preloadTier0();

    void (async () => {
      // Звук: один AudioContext + предзагрузка WAV в фоне (рендер не ждём).
      // Настройку «звук вкл/выкл» тоже прогреваем, чтобы первый клик не ждал AsyncStorage.
      //
      // Облако читаем до первого экрана: иначе меню покажет нули, а прогресс
      // приедет позже и само не перерисуется. Внутри — таймауты, поэтому без
      // сети/вне Яндекса игра стартует на локальных данных без задержки.
      try {
        const [, , cloudOk] = await Promise.all([
          initAudio(),
          loadSoundSettings(),
          bootstrapCloudProgress(),
          // «Музыка вкл/выкл» — отдельная настройка (не «Включить озвучку»),
          // читается до первого экрана, чтобы кнопка в шапке не мигала.
          loadMusicSettings(),
          // Tier 0: splash держится, пока логотипы меню не в кэше (потолок,
          // как у облака — на холодной сети не блокируемся дольше лимита).
          preloadTier0Capped(TIER0_BOOT_LIMIT_MS),
        ]);
        // Рекорды — в синхронный кэш: стартовый уровень «Собери предложение»
        // (по 2 или по 3 слова) выбирается в первом кадре экрана. Греем после
        // облачного бутстрапа: если облако привезло прогресс, кэш получит
        // уже актуальное значение. Не ждём — экран меню и так грузится дольше.
        void preloadBestScores();
        if (alive) setStorageFailed(!cloudOk);
        // Музыку переносим за Game Ready — см. эффект [booted]: её первый
        // трек не должен забирать полосу у Tier 0 в окне бутстрапа.
      } catch (e) {
        // Ошибка старта не должна оставить ребёнка на пустом экране.
        trackClientError(e);
      } finally {
        if (alive) setBooted(true);
      }
    })();

    return () => {
      alive = false;
      // Полный размонтирование корня (закрытие приложения): музыка не должна
      // оставаться играть. Ретрай бутстрапа — тоже честный рестарт плеера.
      stopMusic();
    };
  }, [bootAttempt]);

  // Первый экран готов — снимаем заставку: нативную (expo-splash-screen) и
  // статичный веб-лоадер из `+html.tsx` (fade + remove, чтобы не мешал тапам).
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

  // Yandex Games SDK: инициализация + Game Ready.
  // boot уже дождался Tier 0 (логотипы в кэше — см. boot-эффект), поэтому
  // ready() уходит сразу при снятии splash: платформа получает Game Ready
  // тогда, когда игрок реально видит интерфейс с картинками.
  // Без requestAnimationFrame: в фоновой вкладке rAF не вызывается вообще,
  // и Game Ready не ушёл бы никогда.
  useEffect(() => {
    if (!booted) return;
    void initYandexSDK();
    markGameReady();
    // Музыка — Tier 3 по времени старта: после Game Ready её первый трек
    // (~1 МБ) не забирает полосу у Tier 0; звучит только с первым тапом.
    void startMusic();
    // Tier 1 (фон, ничего не ждёт): 33 mp3 букв + слова первого варианта
    // каждой буквы + постеры видео + картинки дефолтных вариантов — первый
    // тап в study/game обслужен полностью из памяти.
    preloadTier1Background();
    // Tier 3: картинки всех вариантов слов (~15 МБ в HTTP-кэш) — по idle/таймеру.
    scheduleIdlePreload();
  }, [booted]);

  // Разметка геймплея: вошёл в игру — start(), вернулся в меню — stop().
  useEffect(() => {
    const route = pathname.split('/')[1] ?? '';
    setGameplayScreen(GAMEPLAY_ROUTES.has(route));
  }, [pathname]);

  return (
    <>
      {/* Заголовок вкладки для веба. Без него шаблон страницы отдаёт пустой <title>. */}
      <Head>
        <title>Буквоша — от буквы к слову, играя</title>
      </Head>
      <MusicProvider>
        {booted ? (
          storageFailed ? (
            <View style={styles.errorRoot}>
              <Text style={styles.errorEmoji}>💾</Text>
              <Text style={styles.errorTitle}>Не удалось прочитать сохранения</Text>
              <Text style={styles.errorText}>
                Попробуй перезапустить приложение. Прогресс не потеряется.
              </Text>
              <Pressable
                onPress={() => setBootAttempt((n) => n + 1)}
                style={styles.errorButton}
                accessibilityRole="button"
                accessibilityLabel="Попробовать прочитать сохранения ещё раз"
              >
                <Text style={styles.errorButtonText}>Попробовать снова</Text>
              </Pressable>
            </View>
          ) : (
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="study" />
              <Stack.Screen name="bubbles" />
              <Stack.Screen name="match3" />
              <Stack.Screen name="game" />
              <Stack.Screen name="build-word" />
              <Stack.Screen name="build-sentence" />
              <Stack.Screen name="missing-letter" />
              <Stack.Screen name="memory" />
              <Stack.Screen name="trace-letter" />
              <Stack.Screen name="snake" />
              <Stack.Screen name="mosaic" />
              <Stack.Screen name="zaitsev-cubes" />
              <Stack.Screen name="word-album" />
              <Stack.Screen name="parent-zone" />
              <Stack.Screen name="trophies" />
              <Stack.Screen name="parents" />
            </Stack>
          )
        ) : null}
        {/* Детские диалоги вместо системного Alert: крупный текст + озвучка */}
        <KidAlertHost />
      </MusicProvider>
    </>
  );
}

/**
 * Ловит ошибки рендера всего дерева маршрутов: вместо белого экрана ребёнок
 * видит кнопку «Попробовать снова» (в iframe Яндекса нет даже кнопки браузера).
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    trackClientError(error);
  }, [error]);

  return (
    <View style={styles.errorRoot}>
      <Text style={styles.errorEmoji}>😿</Text>
      <Text style={styles.errorTitle}>Что-то сломалось</Text>
      <Text style={styles.errorText}>Нажми кнопку — попробуем ещё раз. Прогресс не потеряется.</Text>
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
