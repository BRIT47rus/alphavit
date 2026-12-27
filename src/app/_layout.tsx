import { Fragment, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, usePathname, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import Head from 'expo-router/head';
import KidAlertHost from '../components/KidAlertHost';
import { useOrientationLock } from '../utils/orientation';
import { initAudio } from '../utils/audioEngine';
import { initSpeechLifecycle } from '../utils/speech';
import { markRouteChanged } from '../utils/firstGesture';
import { loadSoundSettings } from '../utils/sounds';
import { loadMusicSettings, startMusic, stopMusic } from '../utils/musicPlayer';
import { MusicProvider } from '../contexts/MusicContext';
import { initYandexSDK, markGameReady, setGameplayScreen } from '../utils/yandex';
import { hideVkBanner, initVkBridge, onVkViewHide, showVkBanner } from '../utils/vk';
import { IS_VK_BUILD, VK_BANNER_RESERVE_PX } from '../config/platform';
import { loadLang, useLang } from '../i18n/language';
import { preloadSkia } from '../components/vocab/skiaLoad';
import { bootstrapCloudProgress, syncCloudNow } from '../utils/cloudSave';
import { warmJourneyCache } from '../utils/journey';
import { checkSubscription, loadSubscriptionCache } from '../utils/subscription';
import { activateFromPaymentReturn } from '../utils/paymentReturn';
import { showKidAlert } from '../utils/kidAlert';
import { preloadBestScores } from '../utils/storage';
import {
  recordGameplayVisit,
  setTimeTrackingActive,
  startActivityTicker,
} from '../utils/gameplayTime';
import GameLoadingOverlay, { type GameLoadingProgress } from '../components/GameLoadingOverlay';
import { releaseRouteGate } from '../utils/routeGate';
import {
  hasRouteWarmSet,
  isRoutePreloaded,
  preloadRouteCapped,
  preloadStartup,
  preloadStartupCapped,
  preloadTier1Background,
  scheduleIdlePreload,
} from '../utils/mediaPreloader';
import { ROUTE_LOGOS } from '../data/mediaWarm';
import { trackClientError } from '../utils/analytics';
import { setMetrikaRoute, ymGameStart } from '../utils/metrikaGame';
import { setGameSeo, gameSeoTitle } from '../utils/gameSeo';
import { installBrowserFullscreen } from '../utils/browserFullscreen';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

/**
 * Стартовый минимум (логотипы + 33 буквы + первые actions + первый трек
 * музыки) - потолок ожидания в boot. Больше НЕ блокируем никогда: по истечении
 * splash снимается принудительно (недогруженное дообслуживается по требованию:
 * плейсхолдеры/тишина/decode на тапе), ошибка уходит в reportError.
 */
const STARTUP_MEDIA_LIMIT_MS = 8000;

/** Пакет маршрута (mp3 слов/слогов игры) - потолок ожидания оверлея. */
const ROUTE_MEDIA_LIMIT_MS = 6000;
/** Потолок гейта по маршрутам, где обычных 6 с мало. «Собери предложение»
 * греет 23 mp4-петли (~4.3 МБ суммарно) - на медленной сети 6 с не хватает;
 * если и 15 с не хватило, гейт снимается, недогруженное видео доигрывает
 * в фоне (fallback-эмодзи на карточке - только пока файл не приехал). */
const ROUTE_MEDIA_LIMITS_MS: Record<string, number> = {
  'build-sentence': 15000,
};

/** Прогресс стартового минимума - в статичный splash веб-сборки (DOM до
 * монтирования React). На native статичного splash нет - там прогресс не
 * виден (нативная заставка статична), это осознанно. */
function setBootSplashProgress(done: number, total: number): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const fill = document.getElementById('boot-splash-bar');
  if (!fill) return;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  fill.style.width = `${Math.max(6, Math.min(100, pct))}%`;
}

/**
 * Экраны с игровым процессом - для разметки геймплея Яндекс Игр (п. 1.19.3).
 * Меню, альбомы, трофеи и родительские зоны геймплеем не считаются:
 * на них платформа должна видеть `GameplayAPI.stop()`.
 */
const GAMEPLAY_ROUTES = new Set([
  'study',
  'bubbles',
  'match3',
  'find-cats',
  'game',
  'build-word',
  'build-sentence',
  'missing-letter',
  'memory',
  'trace-letter',
  'snake',
  'mosaic',
  'zaitsev-cubes',
  'spot-it',
  'draw-letter',
  'words-play',
  'letter-piano',
  // «Сказки по слогам» (2026-12-22): чтение с фонариком - геймплей
  'skazki-po-slogam',
  // Логопедия (2026-12-22): игры категории «Логопедия и игры с буквами» - геймплей
  'logopediya-bukvy',
  'logopediya-parol-bukv',
  'logopediya-parol-slogi',
  'logopediya-volshebnaya-bukva',
  'logopediya-kruzhochki',
  'logopediya-glasnye-soglasnye',
  'logopediya-pervyj-zvuk',
  'logopediya-tverdye-myagkie',
  'logopediya-mozaika',
  // «Разбуди букву» (2026-12-07): три тапа по спящей букве - геймплей
  'wake-letter',
  // «Печатная машинка» (2026-12-07): диктант по клавиатуре - геймплей
  'typewriter',
  // «Поезд слов» (2026-12-08): вагоны-слоги прицепляются к составу - геймплей
  'word-train',
  // «Раскраски»: альбом выбора - как word-album/меню, НЕ геймплей;
  // холст раскрашивания - геймплей
  'coloring-canvas',
  // «Словарные слова»: открытая бета с 2026-12-04 - прямой ссылкой
  // /slovarnye-slova-beta, без пароля (в меню по-прежнему нет). Геймплей.
  'slovarnye-slova-beta',
  // «Ребусы» (2026-12-15): шифр картинка+буква → выбор слова - геймплей
  'rebus',
  // «Тянем дорожку» (2026-12-15): тренажёр слияния слогов - геймплей
  'dorozhka',
  // «Паровозик звуков» (2026-12-15): груз в вагон по месту звука - геймплей
  'parovozik-zvukov',
  // «Тренажёр. Задания по буквам» (2026-12-22, web-only RU): задания по букве
  'logopediya-bukvy',
]);

/**
 * Пересоздаёт содержимое экрана при смене языка (РУ ↔ EN).
 *
 * Зачем: на вебе `router.prefetch` из меню не просто грузит маршрут, а монтирует
 * экран и держит его в `preloadedRoutes` стека; при переходе Stack переиспользует
 * ту же route-запись (тот же key), поэтому состояние экрана, собранное до смены
 * языка (колода «Мемори», кубики «3 в ряд», раунд «Найди букву» и т.п.),
 * переживало переключение и показывало буквы чужой версии. `key={lang}` на
 * обёртке заставляет React размонтировать и заново смонтировать содержимое
 * каждого экрана (включая prefetch-нутые) уже с новым языком.
 */
function LanguageScreenLayout({ children }: { children: React.ReactElement }) {
  const lang = useLang();
  // Android edge-to-edge (2026-12-10, QA S22/Android 16): окно приложения
  // рисует под статус-баром и ВЫРЕЗОМ камеры (layoutInDisplayCutoutMode=
  // always, opt-out на targetSdk 36 нет), а RN SafeAreaView на Android
  // инсетов НЕ даёт - шапки, слоты и кнопки обрезались у дырки камеры
  // («всё обрезается» на экранах сбора). Один паддинг на общем врапере
  // экранов чинит все экраны разом. useResponsive на Android вычитает те
  // же инсеты - экраны считают раскладки по КОНТЕНТНОЙ площади.
  // iOS: RN SafeAreaView работает, паддинг/вычитание не делаем (иначе
  // двойной отступ). Веб: инсеты 0 - без изменений.
  // Полосы инсетов закрашены верхней точкой общего градиента фона.
  const insets = useSafeAreaInsets();
  const isAndroid = Platform.OS === 'android';
  const insetTop = isAndroid ? insets.top : 0;
  const insetBottom = isAndroid ? insets.bottom : 0;
  const insetLeft = isAndroid ? insets.left : 0;
  const insetRight = isAndroid ? insets.right : 0;
  return (
    <Fragment key={lang}>
      <View
        style={{
          flex: 1,
          paddingTop: insetTop,
          paddingLeft: insetLeft,
          paddingRight: insetRight,
          paddingBottom: insetBottom,
          backgroundColor: APP_THEME.backgroundGradient.colors[0],
        }}
      >
        {children}
      </View>
    </Fragment>
  );
}

/**
 * Заставку держим до `booted`: пока читаются сохранения и облако (до 2.5 с),
 * ребёнок видит иконку приложения, а не белый экран. На вебе вызов - no-op:
 * там снимается статичный `#boot-splash` из `src/app/+html.tsx`.
 */
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const pathname = usePathname();
  const activeRoute = pathname.split('/')[1] ?? '';
  // В VK-сборке баннер ВК показывается вне игр (см. эффект по pathname): под него резервируем место
  const vkBannerReserve = IS_VK_BUILD && !GAMEPLAY_ROUTES.has(activeRoute) ? VK_BANNER_RESERVE_PX : 0;
  const [booted, setBooted] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [bootAttempt, setBootAttempt] = useState(0);
  // Гейт игрового маршрута: какой экран грузится (null - оверлей скрыт).
  // Решение принимается СИНХРОННО со сменой маршрута: render-phase update
  // (setState во время рендера - React доуточняет его до коммита), поэтому
  // оверлей загрузки накрывает новый экран в том же кадре. Раньше гейт
  // ставился в useEffect - после пейнта, и экран игры успевал мигнуть
  // кадром до появления загрузки («нажал на игру - мелькнул экран - бац
  // и загрузка», 2026-12-02).
  const [gateRoute, setGateRoute] = useState<string | null>(() =>
    hasRouteWarmSet(activeRoute) && !isRoutePreloaded(activeRoute) ? activeRoute : null,
  );
  const [gateProgress, setGateProgress] = useState<GameLoadingProgress>(null);
  // Маршрут, для которого гейт уже рассчитан (начальное значение - тот же
  // путь, чтобы на монтировании render-phase update не срабатывал).
  const [gatedForPath, setGatedForPath] = useState(pathname);
  if (pathname !== gatedForPath) {
    setGatedForPath(pathname);
    setGateRoute(hasRouteWarmSet(activeRoute) && !isRoutePreloaded(activeRoute) ? activeRoute : null);
    setGateProgress(null);
  }

  // Управляет ориентацией: на телефонах - только landscape, на планшетах - обе
  useOrientationLock();

  // VK: при уходе из мини-приложения (VKWebAppViewHide) сбрасываем прогресс
  // в VK Storage сразу, не дожидаясь 60-секундного тика/AppState.
  useEffect(() => {
    if (!IS_VK_BUILD) return;
    return onVkViewHide(() => {
      void syncCloudNow();
    });
  }, []);

  // canvaskit.wasm (~8 МБ) грузим сразу при старте (фоном), а не после меню:
  // к первому входу в Skia-игру он обычно уже в кэше. Boot его НЕ ждёт
  // (решение владельца 2026-12-04): на медленной сети сплэш снимается по
  // медиа-лимиту, а гейт Skia-игры покажет SkiaLoader/SVG-фолбэк и
  // переключится на живые буквы по готовности wasm.
  useEffect(() => {
    preloadSkia();
  }, []);

  // Отчёт родителю (2026-12-09): минутный тикер времени геймплея - один на
  // приложение. Считает ТОЛЬКО пока активно (ставится эффектом ниже по
  // игровым маршрутам), вкладка видима (AppState внутри тикера) и не идёт
  // реклама (beginAd/endAd в yandex.ts).
  useEffect(() => {
    startActivityTicker();
  }, []);

  // Активность тикера + счётчик запусков игр: только игровые маршруты.
  // Меню/альбомы/родительские зоны временем геймплея не считаются.
  useEffect(() => {
    const isGameplay = GAMEPLAY_ROUTES.has(activeRoute);
    setTimeTrackingActive(isGameplay);
    if (isGameplay) void recordGameplayVisit();
  }, [activeRoute]);

  useEffect(() => {
    let alive = true;

    // Полноэкранный режим мобильного браузера (просьба владельца 2026-11-11):
    // первый жест пользователя уходит в requestFullscreen (Android) - адресная
    // строка и панель навигации прячутся. Внутри iframe и на десктопе - no-op
    // (см. utils/browserFullscreen.ts). iOS Safari строку не прячет - там
    // standalone через манифест (public/manifest.webmanifest + мета в +html).
    installBrowserFullscreen();

    // Голос молчит, когда вкладка/приложение уходит в фон (эффекты глушит
    // audioEngine). Ставим синхронно - до любых await, чтобы подписка была
    // на месте, даже если старт упадёт на чтении сохранений.
    initSpeechLifecycle();

    // Стартовый минимум: логотипы меню + буквы/первые фразы ПО ЯЗЫКУ + первый
    // трек музыки. Греем сразу после loadLang (один AsyncStorage.getItem,
    // единицы мс - boot не ждёт заметно): буквы/слова EN-режима тоже должны
    // быть в памяти к первому тапу. Промис идемпотентен: preloadStartupCapped
    // в Promise.all ниже вернёт тот же job, прогресс продолжает течь в splash.
    const langReady = loadLang();
    void langReady.then(() => preloadStartup(setBootSplashProgress));

    // VK: VKWebAppInit уходит первым событием бриджа (п. 2.2.1 правил VK) и
    // ДО облачного бутстрапа: bootstrapCloudProgress ниже читает VK Storage,
    // а событие до init на мобильных клиентах молча теряется - новое
    // устройство не восстановило бы прогресс (отказ ВК 2026-12-05, п. 2.3.8).
    // Идемпотентно: vkStorage перед Storage-событиями ждёт тот же промис.
    if (IS_VK_BUILD) void initVkBridge();

    void (async () => {
      // Звук: один AudioContext + предзагрузка WAV в фоне (рендер не ждём).
      // Настройку «звук вкл/выкл» тоже прогреваем, чтобы первый клик не ждал AsyncStorage.
      //
      // Облако читаем до первого экрана: иначе меню покажет нули, а прогресс
      // приедет позже и само не перерисуется. Внутри - таймауты, поэтому без
      // сети/вне Яндекса игра стартует на локальных данных без задержки.
      try {
        const [, , cloudOk] = await Promise.all([
          initAudio(),
          loadSoundSettings(),
          bootstrapCloudProgress(),
          // «Музыка вкл/выкл» - отдельная настройка (не «Включить озвучку»),
          // читается до первого экрана, чтобы кнопка в шапке не мигала.
          loadMusicSettings(),
          // Стартовый минимум: splash держится, пока логотипы не в кэше, буквы
          // и первый трек музыки не декодированы (потолок 8 с - на холодной
          // сети не блокируемся дольше; недогруженное догреется в фоне).
          // Цепочка после langReady: наборы берутся по сохранённому языку.
          langReady.then(() => preloadStartupCapped(STARTUP_MEDIA_LIMIT_MS)),
          // Подписка - только кэш (без сети): меню до первого кадра знает,
          // открыты ли premium-игры и идёт ли реклама. Сеть - после booted.
          loadSubscriptionCache(),
          // CanvasKit (веб, ~8 МБ / ~2.5 МБ brotli) со старта НЕ ждём
          // (решение владельца 2026-12-04): загрузка стартует сразу при
          // монтировании (preloadSkia) и докачивается, пока ребёнок в меню;
          // boot больше не держит сплэш ради него. Если на медленной сети
          // к первому входу в Skia-игру wasm не приехал - гейт экрана
          // показывает SkiaLoader (готовый лоадер) либо SVG-фолбэк букв,
          // затем переключает на живые эффекты на лету.
          // Язык - до первого экрана: иначе экран тренажёра выберет букву
          // русского алфавита на холодном старте (прямая ссылка на EN).
          langReady,
        ]);
        // Рекорды - в синхронный кэш: стартовый уровень «Собери предложение»
        // (по 2 или по 3 слова) выбирается в первом кадре экрана. Греем после
        // облачного бутстрапа: если облако привезло прогресс, кэш получит
        // уже актуальное значение. Не ждём - экран меню и так грузится дольше.
        void preloadBestScores();
        // Скин маскота кампании «Путь Буквоши» - ПОСЛЕ облачного бутстрапа:
        // если облако привезло прогресс, кэш получит актуальный скин.
        void warmJourneyCache();
        if (alive) setStorageFailed(!cloudOk);
        // Музыку переносим за Game Ready - см. эффект [booted]: её первый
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
      // оставаться играть. Ретрай бутстрапа - тоже честный рестарт плеера.
      stopMusic();
    };
  }, [bootAttempt]);

  // Первый экран готов - снимаем заставку: нативную (expo-splash-screen) и
  // статичный веб-лоадер из `+html.tsx` (fade + remove, чтобы не мешал тапам).
  // Прогресс-бар splash перед уходом добивается до 100% (эстетика финала).
  useEffect(() => {
    if (!booted) return;
    setBootSplashProgress(1, 1);
    void SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const splash = document.getElementById('boot-splash');
    if (!splash) return;
    splash.classList.add('hide');
    const timer = setTimeout(() => splash.remove(), 400);
    return () => clearTimeout(timer);
  }, [booted]);

  // Yandex Games SDK: инициализация + Game Ready.
  // boot теперь дождался стартового минимума (логотипы в кэше, буквы и первый
  // трек музыки декодированы - потолок 8 с), поэтому ready() уходит при снятии
  // splash: платформа получает Game Ready тогда, когда ребёнок реально видит
  // готовый интерфейс и первый тап озвучен из памяти. На холодной сети потолок
  // ограничивает ожидание; решение по таймингу - docs/blocking-loading-screens-2026-11-09.md.
  // Без requestAnimationFrame: в фоновой вкладке rAF не вызывается вообще,
  // и Game Ready не ушёл бы никогда.
  useEffect(() => {
    if (!booted) return;
    // VK-ветка (initVkBridge) уже ушла в boot-эффекте - раньше чтения облака.
    if (!IS_VK_BUILD) void initYandexSDK();
    markGameReady();
    // Холодный старт: проверка подписки по коду/e-mail. Не блокирует игру:
    // статус из кэша уже применён, ответ сервера догоняет в фоне.
    if (!IS_VK_BUILD) void checkSubscription();
    // Возврат с оплаты (?ref=…): код забирается у сервера и подписка включается сама.
    void activateFromPaymentReturn().then((result) => {
      if (result === 'active') {
        showKidAlert('Подписка активна', 'Реклама выключена, все игры открыты.');
      }
    });
    // Музыка - после Game Ready: её плеер стартует, но первый трек УЖЕ декодирован
    // в стартовом минимуме (prewarmFirstTrack) - заиграет с первого тапа мгновенно.
    void startMusic();
    // Tier 1 (фон, ничего не ждёт): слова первого варианта каждой буквы + постеры
    // видео + картинки дефолтных вариантов. Буквы уже в стартовом минимуме -
    // этот прогрев их просто пропустит (идемпотентно).
    preloadTier1Background();
    // Tier 3: картинки всех вариантов слов (~15 МБ в HTTP-кэш) - по idle/таймеру.
    scheduleIdlePreload();
  }, [booted]);

  // Разметка геймплея: вошёл в игру - start(), вернулся в меню - stop().
  useEffect(() => {
    const route = pathname.split('/')[1] ?? '';
    setGameplayScreen(GAMEPLAY_ROUTES.has(route));
    if (IS_VK_BUILD) {
      if (GAMEPLAY_ROUTES.has(route)) void hideVkBanner();
      else void showVkBanner();
    }
    // Гейт звука - по маршруту (utils/firstGesture.ts): смена пути = новый экран
    markRouteChanged(pathname);
    // Статистика SPA: каждый маршрут - отдельный просмотр; вход в игру - цель
    setMetrikaRoute(pathname);
    setGameSeo(pathname);
    if (GAMEPLAY_ROUTES.has(route)) ymGameStart();
  }, [pathname]);

  // Прогрев пакета маршрута (блокирующая загрузка игры, 2026-11-09): экран
  // монтируется ПОД оверлеем и греет свои анимации; касания перехватывает
  // оверлей. Решение «гейтить/не гейтить» принято синхронно в рендере
  // (выше) - здесь только запуск preloadRouteCapped и снятие по готовности.
  // У маршрута без пакета (меню/трофеи/родзоны) и уже прогретого оверлея
  // нет вовсе; потолок 6 с снимает его принудительно.
  useEffect(() => {
    const route = pathname.split('/')[1] ?? '';
    if (!hasRouteWarmSet(route) || isRoutePreloaded(route)) {
      setGateRoute((prev) => (prev === null ? prev : null));
      return;
    }
    let alive = true;
    setGateRoute(route);
    setGateProgress(null);
    void preloadRouteCapped(route, ROUTE_MEDIA_LIMITS_MS[route] ?? ROUTE_MEDIA_LIMIT_MS, (done, total) => {
      if (alive) setGateProgress({ done, total });
    }).then(
      () => {
        if (!alive) return;
        setGateRoute((prev) => (prev === route ? null : prev));
        releaseRouteGate(route);
      },
      () => {
        if (!alive) return;
        setGateRoute((prev) => (prev === route ? null : prev));
        releaseRouteGate(route);
      },
    );
    return () => {
      alive = false;
    };
  }, [pathname]);

  return (
    <>
      {/* Заголовок вкладки для веба. Без него шаблон страницы отдаёт пустой <title>.
          Title - МАРШРУТНЫЙ (из GAME_SEO): Head-менеджер ре-рендерится и
          переустанавливает свой <title>, поэтому источник правды - сам <Head>,
          а не императивный document.title в setGameSeo (SEO-волна 2026-12-04). */}
      <Head>
        <title>{gameSeoTitle(pathname) ?? 'Буквоша - от буквы к слову, играя'}</title>
      </Head>
      <MusicProvider>
        {/* Корневой SafeAreaProvider (2026-12-10): useResponsive читает инсеты
            (контентная площадь на Android) - хук бросает исключение без
            провайдера, а оверлеи уровня корня (GameLoadingOverlay, KidAlertHost)
            живут ВНЕ провайдера навигатора. Вложенность с внутренним
            SafeAreaProviderCompat безвредна. */}
        <SafeAreaProvider>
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
            <View style={{ flex: 1, paddingBottom: vkBannerReserve }}>
            <Stack
              screenOptions={{ headerShown: false, freezeOnBlur: true }}
              // Смена языка РУ↔EN пересоздаёт содержимое всех экранов, включая
              // уже смонтированные prefetch'ем: иначе состояние мини-игр
              // (колода/раунд/кубики) остаётся от прежней версии.
              screenLayout={({ children }) => <LanguageScreenLayout>{children}</LanguageScreenLayout>}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="study" />
              <Stack.Screen name="bubbles" />
              <Stack.Screen name="match3" />
              <Stack.Screen name="find-cats" />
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
          <Stack.Screen name="journey" />
              <Stack.Screen name="spot-it" />
              <Stack.Screen name="draw-letter" />
              <Stack.Screen name="wake-letter" />
              <Stack.Screen name="typewriter" />
              <Stack.Screen name="word-train" />
              <Stack.Screen name="trainer-hub" />
              <Stack.Screen name="words-trainer" />
              <Stack.Screen name="words-play" />
              <Stack.Screen name="words-custom" />
              <Stack.Screen name="letter-piano" />
              <Stack.Screen name="coloring" />
              <Stack.Screen name="coloring-canvas" />
            </Stack>
            </View>
          )
        ) : null}
        {/* Блокирующая загрузка игры: поверх Stack'а, пока пакет медиа
            маршрута не готов (решение о показе - синхронно в рендере, запуск
            прогрева - эффект [pathname] выше). Логотип - грузимой игры
            (ROUTE_LOGOS: файл уже в кэше с карточки меню). После
            KidAlertHost нет - детские диалоги важнее загрузки. */}
        <GameLoadingOverlay
          visible={gateRoute !== null}
          progress={gateProgress}
          logo={gateRoute ? ROUTE_LOGOS[gateRoute] : undefined}
        />
        {/* Детские диалоги вместо системного Alert: крупный текст + озвучка */}
        <KidAlertHost />
        </SafeAreaProvider>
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
    color: APP_THEME.white,
  },
});
