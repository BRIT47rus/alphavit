import { useEffect, useState } from 'react';
import { Stack, usePathname } from 'expo-router';
import Head from 'expo-router/head';
import { useOrientationLock } from '../utils/orientation';
import { initAudio } from '../utils/audioEngine';
import { loadSoundSettings } from '../utils/sounds';
import { initYandexSDK, markGameReady, setGameplayScreen } from '../utils/yandex';
import { bootstrapCloudProgress } from '../utils/cloudSave';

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
  'syllables',
  'build-word',
  'missing-letter',
  'memory',
  'trace-letter',
  'snake',
  'mosaic',
]);

export default function RootLayout() {
  const pathname = usePathname();
  const [booted, setBooted] = useState(false);

  // Управляет ориентацией: на телефонах — только landscape, на планшетах — обе
  useOrientationLock();

  useEffect(() => {
    let alive = true;

    void (async () => {
      // Звук: один AudioContext + предзагрузка WAV в фоне (рендер не ждём).
      // Настройку «звук вкл/выкл» тоже прогреваем, чтобы первый клик не ждал AsyncStorage.
      //
      // Облако читаем до первого экрана: иначе меню покажет нули, а прогресс
      // приедет позже и само не перерисуется. Внутри — таймауты, поэтому без
      // сети/вне Яндекса игра стартует на локальных данных без задержки.
      await Promise.all([initAudio(), loadSoundSettings(), bootstrapCloudProgress()]);
      if (alive) setBooted(true);
    })();

    return () => {
      alive = false;
    };
  }, []);

  // Yandex Games SDK: инициализация + Game Ready.
  // ready() отправляем, когда первый экран уже готов к взаимодействию (после
  // облачного бутстрапа): по правилам платформы это момент, когда игрок реально
  // может начать играть. Без requestAnimationFrame: в фоновой вкладке rAF не
  // вызывается вообще, и Game Ready не ушёл бы никогда.
  useEffect(() => {
    if (!booted) return;
    void initYandexSDK();
    markGameReady();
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
        <title>Азбука — учим буквы</title>
      </Head>
      {booted ? (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="study" />
          <Stack.Screen name="bubbles" />
          <Stack.Screen name="match3" />
          <Stack.Screen name="game" />
          <Stack.Screen name="syllables" />
          <Stack.Screen name="build-word" />
          <Stack.Screen name="missing-letter" />
          <Stack.Screen name="memory" />
          <Stack.Screen name="trace-letter" />
          <Stack.Screen name="snake" />
          <Stack.Screen name="mosaic" />
          <Stack.Screen name="word-album" />
          <Stack.Screen name="parent-zone" />
          <Stack.Screen name="trophies" />
          <Stack.Screen name="parents" />
        </Stack>
      ) : null}
    </>
  );
}
