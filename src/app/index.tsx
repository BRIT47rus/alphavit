import { petAvailable, petRoom, petCollection } from '../utils/petRewards';
import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import ScreenBackground from '../components/ScreenBackground';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { isYandexPlatform } from '../utils/yandex';
import MusicButton from '../components/MusicButton';
import ColoredWord from '../components/ColoredWord';
import LanguageSwitch from '../components/LanguageSwitch';
import { IS_VK_BUILD, IS_RUSTORE_BUILD } from '../config/platform';
// Логотип шапки: web - публичный URL (одна копия в dist), native - require
import { MENU_LOGO } from '../utils/menuLogo';
import HeaderSheet, { SheetRow } from '../components/HeaderSheet';
import PremiumLockModal from '../components/PremiumLockModal';
import { GiftPreview } from '../components/menu/GiftPreview';
import { GameButton } from '../components/menu/GameButton';
import { CategoryButton, type MenuCat } from '../components/menu/CategoryButton';
// Данные главного меню (перенос в src/data/menuGames.ts, поведение не менялось)
import {
  getGames,
  getGameCategories,
  isWipGame,
  CATEGORY_LOGOS,
  CATEGORY_BORDER,
  CATEGORY_FALLBACK_BORDER,
  BEST_SCORE_KEY,
  CATEGORY_VOICE_KEY,
  GAME_VOICE_KEY,
  TRAINER_GAME,
  type GameEntry,
  type CategoryDef,
  type MenuEntry,
} from '../data/menuGames';
// Задание дня (2026-12-09): кнопка 📅 в шапке (широкие экраны) и пункт в меню
// шестерёнки (телефоны) - переход в игру дня с буквой дня (daily=1)
import {
  dailyTaskRoute,
  isDailyTaskDone,
} from '../utils/dailyTask';
// Трофеи на телефоне открываются модалкой - тот же экран, что и маршрут /trophies
import TrophiesScreen from './trophies';
import HeaderDropdown, { type DropdownAnchor } from '../components/HeaderDropdown';
import { declOfDays, formatShortTimer } from '../utils/menuTime';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
// Плейсхолдер + плавное появление картинок (Task «Долгая загрузка медиа»):
// expo-image вместо RN Image - «дыр» на web при загрузке нет.
import { Image } from 'expo-image';
import { showRewardedAd } from '../utils/ads';
import { showKidAlert } from '../utils/kidAlert';
import FlowButton from '../components/common/FlowButton';
import { isGameUnlocked } from '../utils/premium';
import { checkSubscription, useSubscriptionActive } from '../utils/subscription';
import { playActionSound, playSfx, stopActionSound } from '../utils/sounds';
import { useMusic } from '../contexts/MusicContext';
import { setLang, useLang } from '../i18n/language';
import { getActionAudioDuration } from '../utils/actionAudio';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { hasAnyGesture, hasMenuGesture } from '../utils/firstGesture';
import { useResponsive, isPhoneRole } from '../utils/responsive';
import MenuScroller from '../components/MenuScroller';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { RSY_PHONE_ID } from '../utils/rsyConfig';
import { phoneGameTile, pickColumns } from '../utils/gameGrid';
import { addStars, getStars, updateStreak, getBestScores, BestScores } from '../utils/storage';
import { APP_THEME } from '../utils/theme';
import { setThemeMode, useThemeMode } from '../utils/themeMode';
import { SIZES, SCREEN_STYLES, SKY_HEADING, SKY_LETTER, textShadowStyle } from '../utils/sharedStyles';
import { getDailyGiftStatus } from '../utils/dailyGift';
import { useReduceMotion } from '../utils/motion';
import { setStreakPhase } from '../utils/streakGate';
import { useTimers } from '../hooks/useTimers';
import { useIdlePulse, useIdleBreathScale } from '../hooks/useIdlePulse';
import MenuMascot from '../components/menu/MenuMascot';
import MenuSnow, { isSnowSeason } from '../components/menu/MenuSnow';
import Reanimated, {
  cubicBezier,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { pickPrimary } from '../utils/pickVariant';
import { UI_ICONS, UI_ICONS_AVAILABLE } from '../utils/uiIcons';
import PressButton from '../components/common/PressButton';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Modal,
  Animated,
  ActivityIndicator,
  Linking,
  Platform,
  type LayoutChangeEvent,
} from 'react-native';
import {
  getStarRewardStatus,
  markStarRewardClaimed,
  STAR_REWARD_VALUE,
} from '../utils/adRewards';

// ─── Константы масштаба для веба ────────────────────────
// HIDE_SITE_LINKS: ссылки на bukwosha.ru есть только в веб-сборках
// (Яндекс/VK-веб живёт отдельно). В VK- и RuStore-сборках сайта нет:
// глобус, тап по лого и строка «Сайт Буквоша» скрыты (RuStore - решение
// владельца 2026-12-10).
const HIDE_SITE_LINKS = IS_VK_BUILD || IS_RUSTORE_BUILD;
const BUKVOSHA_SITE_URL = HIDE_SITE_LINKS ? '' : 'https://bukwosha.ru/';


/**
 * Открыть сайт «Буквоша» без referrer: сайт назначения не узнаёт, с какой
 * страницы пришёл переход. На web — скрытая ссылка с rel="noopener noreferrer"
 * (Linking.openURL в react-native-web передаёт только 'noopener', и Referer
 * уходит; window.open с 'noopener' возвращает null, поэтому ссылка надёжнее).
 * На native заголовка Referer нет вовсе.
 */
function openBukvoshaSite() {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = BUKVOSHA_SITE_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }
  Linking.openURL(BUKVOSHA_SITE_URL);
}

function openExternalUrl(url: string) {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }
  void Linking.openURL(url).catch(() => {});
}

/** Коты за карточками категорий (по порядку: Учимся, Играем, Читаем, Тренажер). */
const MENU_CATS: MenuCat[] = [
  { source: require('../../assets/images/mascot-game/cat-peek-top-face-1.webp'), ratio: 0.95, side: 'top', offset: 70 },
  { source: require('../../assets/images/mascot-game/cat-peek-right-hero-s1.webp'), ratio: 0.867, side: 'right', offset: 40 },
  { source: require('../../assets/images/mascot-game/cat-peek-left-hero-left.webp'), ratio: 1.146, side: 'left', offset: 50 },
  { source: require('../../assets/images/mascot-game/cat-peek-right-peek-c3.webp'), ratio: 1.268, side: 'right', offset: 60 },
];

const WEB_SCALE_BASE = 1200;
const WEB_SCALE_MIN = 0.9;
const WEB_SCALE_MAX = 1.4;

// Короткая волна в начале цикла. Остальное время надпись неподвижна.
const LOGO_WAVE = {
  animationName: {
    from: { transform: [{ translateY: '0%' }] },
    '2%': { transform: [{ translateY: '-12%' }] },
    '4%': { transform: [{ translateY: '0%' }] },
    to: { transform: [{ translateY: '0%' }] },
  },
  animationTimingFunction: cubicBezier(0.77, 0, 0.175, 1),
  animationDuration: 10000,
  animationIterationCount: 'infinite',
} as const;

// ─── Idle-«дыхание» меню (унифицированная пульсация, 2026-11-10) ────────
// Триггеры + параметры breathe-анимаций живут в hooks/useIdlePulse
// (экранный триггер useIdlePulse + пер-элементный useIdleBreathScale).
/** Триггер уровней меню (категории/игры): мс без касания до старта дыхания. */
const MENU_IDLE_TRIGGER_MS = 6000;
/** Триггер 🎬 в шапке - реже, чтобы не отвлекать ребёнка постоянно. */
const AD_IDLE_TRIGGER_MS = 8000;
/** Триггер маскота-картинки (волна 5): приходит после дыхания карточек
 *  и 🎬 - «последний довод» для замершего ребёнка. Молча, без звука. */
const MASCOT_IDLE_TRIGGER_MS = 9000;
/** Полный цикл дыхания карточек (категории и игры), 1→max→1. */
const MENU_BREATH_CYCLE_MS = 2400;
/** Амплитуда карточек: категории чуть заметнее, игры тоньше. */
const CATEGORY_BREATH_MAX_SCALE = 1.04;
const GAME_BREATH_MAX_SCALE = 1.025;
/** Шаг волны: карточка с номером k начинает дышать на k·шаг позже. */
const CATEGORY_BREATH_STEP_MS = 300;
const GAME_BREATH_STEP_MS = 200;
/** Дыхание 🎬: цикл 3 с, амплитуда 1.12 (маленькая кнопка заметнее). */
const AD_BREATH_CYCLE_MS = 3000;
const AD_BREATH_MAX_SCALE = 1.12;

/**
 * Амплитуда «дыхания» по роли (2026-11-10): percent-scale от большой карточки
 * растёт в пиксели - на десктопе scale 1.04 на карточке ~632 px давал +12.6 px
 * в каждую сторону (соседи наезжали на зазор 12, пик overlap ≈ −13 px, верхний
 * ряд подбирался к шапке). Клампим по ширине окна: мобильные - как было
 * (карточки мелкие), планшет/десктоп - заметно тише. Разница прироста на пике:
 * телефон 112 px → ±2.3 px, телефонный 844 (181 px) → ±3.6, планнолёт
 * 768 (336 px) → ±4.2, десктоп (632 px) → ±3.8 - везде < половины зазора 12.
 */
const BREATH_MAX_DESKTOP = 1.012;
const BREATH_MAX_TABLET_CATEGORY = 1.025;
const BREATH_MAX_TABLET_GAME = 1.02;

/** Задержка голоса названия карточки после click (playSfx - в самой кнопке). */
const MENU_VOICE_DELAY_MS = 80;

// ─── Переход в игру (задача 4, 2026-11-10) ──────────────
/** Фейд-аут списка при входе в игру и фейд-ин при возврате (мс). */
const GAME_EXIT_FADE_MS = 320;
/** Сдвиг списка при входе в игру - «вперёд = влево», как переход категорий (−80). */
const GAME_EXIT_SHIFT_X = 60;
/** Голос названия не держит ребёнка дольше 1,5 с (рекомендация R1). */
const NAVIGATE_VOICE_CAP_MS = 1500;

/** Флаг «подсказку 👇 в меню уже показывали» (как study, но отдельный ключ:
    study пишет в @alphabet_hints_shown свой JSON и затёр бы новое поле). */
const MENU_HINT_KEY = '@alphabet_menu_hint_shown';

// ─── Категории игр ──────────────────────────────────────
/** Зазор сетки категорий (styles.categoriesGrid.gap - держим в одной константе, чтобы ширина 2×2 сходилась). */
const CATEGORY_GAP = 12;
/** Запас внутри уровня категорий: коты выглядывают за края карточек на ~22–25 px,
 *  а уровень режет всё, что вне его границ (overflow hidden для переходов). */
const CATEGORY_CAT_ROOM = 26;

// Подбор раскладки категорий на телефоне («категории горизонтально, как игры»):
/** Целевая пропорция карточки (ширина/высота) - горизонтальная, не квадрат. */
const CATEGORY_TARGET_ASPECT = 1.4;
/** Детские минимумы карточки категории (ширина × высота) - как у сетки игр. */
const CATEGORY_MIN_W = 64;
const CATEGORY_MIN_H = 56;
/** Игры на телефоне, px (не r.s: тот на узком экране уменьшает плитки до нечитаемых).
 *  Меньше порога сетки - прокрутка: ландшафт - одна строка, портрет - одна колонка. */
const GAME_TILE_PHONE_MIN_W = 130;
const GAME_TILE_PHONE_MIN_H = 100;
const GAME_TILE_PHONE_MAX_W = 240;
const GAME_TILE_PHONE_MAX_H = 170;
const GAME_TILE_PHONE_COL_MAX_W = 260;
const GAME_TILE_PHONE_COL_MAX_H = 150;
/** Потолок размера карточки категории на телефоне (большие карточки «гигантят»). */
const CATEGORY_PHONE_MAX_W = 320;
const CATEGORY_PHONE_MAX_H = 260;

/**
 * Цвета букв названия «Буквоша» - по одному <Text> на букву (решение владельца
 * 2026-11-09; вложенный <Text> с разными цветами на web рисуется нестабильно).
 * Все цвета - существующие акцентные токены APP_THEME. Пастель на светлом
 * градиенте даёт 1.3–3.1:1 - читаемость держит тёмная тень текста
 * (textShadowStyle, как у подписей кнопок); контраст-таблица в отчёте
 * docs/menu-ux-signals-2026-11-09.md, приёмка на градиенте - за владельцем.
 */
const TITLE_LETTERS: { letter: string; color: string }[] = [
  { letter: 'Б', color: APP_THEME.accentBlue },
  { letter: 'У', color: APP_THEME.accentGreen },
  { letter: 'К', color: APP_THEME.accentOrange },
  { letter: 'В', color: APP_THEME.accentViolet },
  { letter: 'О', color: APP_THEME.accentRose },
  { letter: 'Ш', color: APP_THEME.accentPink },
  { letter: 'А', color: APP_THEME.accentCyan },
];

export default function HomeScreen() {
  const router = useRouter();
  const r = useResponsive();
  const lang = useLang();
  const [delivered, setDelivered] = useState<string[] | null>(null);
  const [giftGame, setGiftGame] = useState<GameEntry | null>(null);
  const gameList = useMemo(() => getGames(lang), [lang]);
  const gameCategories = useMemo(() => getGameCategories(lang), [lang]);
  const reduceMotion = useReduceMotion();
  const themeMode = useThemeMode();
  const themeToggleRow =
    Platform.OS === 'web' ? (
      <SheetRow
        icon={<Text style={{ fontSize: 28 }}>{themeMode === 'night' ? '🌙' : '☀️'}</Text>}
        label={themeMode === 'night' ? 'Тёмная тема: включена' : 'Тёмная тема: выключена'}
        onPress={() => {
          playSfx('click');
          setThemeMode(themeMode === 'night' ? 'light' : 'night');
        }}
      />
    ) : null;
  const { schedule } = useTimers();

  // ─── Двухуровневое меню: категории → игры категории ────
  type MenuView = 'categories' | 'games';
  const [view, setView] = useState<MenuView>('categories');
  const [activeCategory, setActiveCategory] = useState<string>('');
  /** 0 = категории, 1 = игры выбранной категории. */
  const transition = useSharedValue(0);
  /** Задача 4: фейд списка при входе в игру (0→1) и fade-in при возврате (1→0). */
  const gameExit = useSharedValue(0);
  /**
   * Категория, из которой была открыта игра: BackButton на игровом экране
   * делает router.back(), а меню по фокусу восстанавливает сетку именно
   * этой категории, а не стартовый уровень.
   */
  const { cat: deepCat, postGame } = useLocalSearchParams<{ cat?: string; postGame?: string }>();
  const lastGameCategoryRef = useRef<string | null>(deepCat ?? null);
  /** Ref сетки игр - для веб-замера площади (ResizeObserver). */
  const gamesGridRef = useRef<View>(null);

  const [stars, setStars] = useState(0);
  const [unlocked, setUnlocked] = useState<{ [key: string]: boolean }>({});
  const [unlockedLoading, setUnlockedLoading] = useState(true);
  const [bestScores, setBestScores] = useState<BestScores>({});
  const [dailyGiftAvailable, setDailyGiftAvailable] = useState(false);

  const [adRewardAvailable, setAdRewardAvailable] = useState(true);
  const [adRewardRemainingMs, setAdRewardRemainingMs] = useState(0);
  const [adBusy, setAdBusy] = useState(false);
  /** Экран в фокусе: кулдаун-тик 🎬 не тикает в фоне (ушли в игру - интервал снят). */
  const [screenFocused, setScreenFocused] = useState(true);
  /** Синхронный двойник adRewardRemainingMs - читается интервалом кулдауна. */
  const adRewardRemainingRef = useRef(0);
  /** Синхронный двойник adBusy: state обновляется не сразу, двойной тап проскакивал. */
  const adBusyRef = useRef(false);
  /** То же для кнопки «Удвоить». */
  const doublingRef = useRef(false);

  const [lockModal, setLockModal] = useState<{
    visible: boolean;
    gameId: string;
    gameTitle: string;
    route: string;
  }>({ visible: false, gameId: '', gameTitle: '', route: '' });

  const [trophiesOpen, setTrophiesOpen] = useState(false);
  // Задание дня (2026-12-09): выполнено сегодня? - подпись «✓» на карточке
  const [dailyDone, setDailyDone] = useState(false);
  /** Выпадающий список кнопки ⚙️ (широкий экран): координаты якоря, null - закрыт. */
  const [gearMenu, setGearMenu] = useState<DropdownAnchor | null>(null);
  const gearRef = useRef<View>(null);
  const openGearMenu = () => {
    gearRef.current?.measureInWindow((x, y, w, h) => setGearMenu({ x, y, w, h }));
  };

  const [streakModal, setStreakModal] = useState<{
    visible: boolean;
    streak: number;
    reward: number;
    doubled: boolean;
    doubling: boolean;
  }>({ visible: false, streak: 0, reward: 0, doubled: false, doubling: false });

  const streakScale = React.useRef(new Animated.Value(0)).current;
  const starsBounce = React.useRef(new Animated.Value(1)).current;
  const prevStarsRef = useRef(0);

  // ─── Idle-«дыхание» меню (сигнал нажимаемости, hooks/useIdlePulse) ───
  // Если ребёнок не трогает экран - карточки «дышат» волной (уровни меню:
  // триггер 6 с), 🎬 в шапке дышит отдельно (триггер 8 с). Любое касание
  // содержимого (capture-фаза на SafeAreaView, ниже) гасит обе пульсации
  // и перезапускает отсчёт; reduceMotion хукам гасит всё самостоятельно.
  // 2026-12-11 (QA-3, RuStore): пульсация меню грузит CPU на Android,
  // отключаем для RuStore-сборки.
  const idlePulseEnabled = !IS_RUSTORE_BUILD && screenFocused;
  const { active: idleWave, reset: resetMenuIdle } = useIdlePulse({
    triggerMs: MENU_IDLE_TRIGGER_MS,
    // Фокус-гейт (RuStore-волна 2): под стеком игры меню не «дышит» -
    // нативные Animated-лупы тикали на невидимом экране весь сеанс.
    enabled: idlePulseEnabled,
  });
  const { active: adIdlePulse, reset: resetAdIdle } = useIdlePulse({
    triggerMs: AD_IDLE_TRIGGER_MS,
    enabled: screenFocused, // фокус-гейт, как у волны карточек
  });
  // Маскот-картинка на простое (волна 5, 2026-12-08): появляется, когда
  // ребёнок замер дольше всех триггеров; любое касание его убирает.
  const { active: mascotIdle, reset: resetMascotIdle } = useIdlePulse({
    triggerMs: MASCOT_IDLE_TRIGGER_MS,
    enabled: !r.isWeb && screenFocused, // На вебе котёнок перекрывал угол последней карточки.
  });
  const markInteraction = useCallback(() => {
    resetMenuIdle();
    resetAdIdle();
    resetMascotIdle();
  }, [resetMenuIdle, resetAdIdle, resetMascotIdle]);

  // ─── Подсказка «👇 нажми сюда»: состояние (эйфект и showMenuHint - ниже) ──
  const [menuHint, setMenuHint] = useState<{ x: number; y: number; size: number } | null>(null);
  const firstCardRef = useRef<View>(null);
  const hintPulse = React.useRef(new Animated.Value(1)).current;
  /** Размер руки - зеркалим через ref: showMenuHint не зависит от r/webScale. */
  const handSizeRef = useRef(0);

  // Смена версии алфавита (владелец, 2026-12-05): меню возвращается на
  // стартовый экран категорий. Открытая категория/шестерёнка/подсказка
  // остаются от прежнего языка; дальше все игры открываются уже с новым
  // алфавитом (тренажёр - со своим прогрессом на этом языке).
  const prevLangRef = useRef(lang);
  useEffect(() => {
    if (prevLangRef.current === lang) return;
    prevLangRef.current = lang;
    if (Platform.OS === 'web') lastGameCategoryRef.current = null;
    setView('categories');
    setActiveCategory('');
    setGearMenu(null);
    setMenuHint(null);
    setGiftGame(null);
    transition.value = 0;
    gameExit.value = 0;
  }, [lang, transition, gameExit]);

  /** Responder-обёртка: capture-фаза обязана вернуть boolean (false - не захватываем). */
  const handleInteractionCapture = useCallback(() => {
    markInteraction();
    setMenuHint((prev) => (prev ? null : prev)); // первый тап гасит подсказку 👇
    return false;
  }, [markInteraction]);

  // ─── Голос названия карточки (1.2) ───────────────────
  // Нет записи/движка - тишина + DEV-варн, TTS-подмены нет (политика
  // snake/memory); быстрый тап гасит предыдущее название сам - все фразы
  // играют в ОДНОМ канале action.
  const reportMissingVoice = useCallback((kind: 'action', key: string) => {
    if (__DEV__) console.warn(`[menu] нет mp3: ${kind}/${key}`);
  }, []);
  const speakMenuVoice = useCallback(
    (key: string) => {
      schedule(() => {
        void playActionSound(key).then((played) => {
          if (!played) reportMissingVoice('action', key);
        });
      }, MENU_VOICE_DELAY_MS);
    },
    [schedule, reportMissingVoice],
  );

  // ─── План перехода в игру (задача 4): токен + отложенный push ──
  // См. handleGamePress ниже. Отмена - из «Назад к категориям», blur-cleanup
  // и повторного тапа (инвалидация по токену).
  const pendingPushRef = useRef<{ timer: ReturnType<typeof setTimeout>; token: number } | null>(null);
  const exitTokenRef = useRef(0);
  const cancelPendingNavigation = useCallback(() => {
    exitTokenRef.current += 1;
    if (pendingPushRef.current) {
      clearTimeout(pendingPushRef.current.timer);
      pendingPushRef.current = null;
    }
    stopActionSound();
    gameExit.value = 0;
  }, [gameExit]);


  // ─── Адаптивные размеры ───────────────────────────────
  // Для веба - своя шкала, зависящая от ширины окна (ограничена до 1.4)
  const webScale = r.isWeb ? Math.min(WEB_SCALE_MAX, Math.max(WEB_SCALE_MIN, r.width / WEB_SCALE_BASE)) : 1;

  // Роль «телефон» - общий предикат isPhoneRole (responsive.ts): короткая
  // сторона ≤ 600 и ширина < 1024 (ландшафтные телефоны 568×320…932×430).
  // Управляет: нижним отступом шапки (блок A волны menu2 2026-11-16),
  // компактием правой группы кнопок шапки (блок B) и раскладками уровней
  // (categorySizing/gamesSizing ниже используют тот же предикат).
  const phoneRole = isPhoneRole(r.width, r.height, r.isTablet);
  const webPhone = r.isWeb && phoneRole;
  const phoneLandscape = phoneRole && r.width > r.height;
  // Телефон (портрет и ландшафт): кнопки шапки убраны в окно шестерни (HeaderSheet),
  // верхний правый угол свободен - карточки категорий и игр получают место.
  const headerCompact = phoneRole;
  const { enabled: musicOn, setEnabled: setMusicOn } = useMusic();
  const [headerSheetOpen, setHeaderSheetOpen] = useState(false);

  // На вебе - крупные элементы, на мобильных - как было.
  // Размеры кнопок уровня «игры» считаются не константами, а по измеренной
  // площади сетки (см. gamesSizing ниже), поэтому кнопки растягиваются.

  const buttonMargin = webPhone ? 6 : r.isWeb ? Math.round(10 * webScale) : r.isSmall ? 3 : 4;

  const buttonBorderRadius = r.isWeb ? Math.round(24 * webScale) : r.s(18);

  const buttonEmojiSize = r.isWeb ? Math.round(52 * webScale) : r.s(r.isSmall ? 22 : 28);

  const buttonTextSize = r.isWeb ? Math.round(20 * webScale) : r.s(r.isSmall ? 12 : 14);

  // Шапка
  const headerEmojiSize = webPhone ? (phoneLandscape ? 36 : 44)
    : r.isWeb ? Math.round(56 * webScale) : r.s(r.isSmall ? 28 : 36);

  const titleSize = headerCompact
    ? r.isWeb ? Math.round(20 * webScale) : r.s(15)
    : r.isWeb ? Math.round(36 * webScale) : r.s(r.isSmall ? 18 : 24);

  const subtitleSize = r.isWeb ? Math.round(15 * webScale) : r.s(r.isSmall ? 9 : 11);

  const starsBadgeTextSize = phoneRole
    ? 17
    : r.isWeb
      ? Math.round(24 * webScale)
      : r.s(r.isSmall ? 14 : 17);

  // Правая группа action-кнопок (блок B, волна menu2 2026-11-16): ⭐ · 🎬 · ⚙️ · 🎵
  // собираются в один контейнер (styles.headerActions), прижатый к правому краю
  // шапки через marginLeft: 'auto'. На телефонной роли группа компактнее -
  // иначе 4 элемента не влезали в строку шапки рядом с логотипом и названием
  // и «Музыка» переносилась на вторую строку (замер 568×320: высота шапки
  // 121 px против 80 на 844×390; таблица до/после - в отчёте волны).
  // Отступ группы от края экрана даёт сам scrollContent (paddingHorizontal
  // r.padding = 24 web / 12 native) - как у MusicButton в шапках игр,
  // дополнительный отступ не нужен.
  const starsBadgePaddingH = phoneRole
    ? SIZES.paddingSm
    : r.isWeb
      ? Math.round(26 * webScale)
      : r.s(r.isSmall ? 14 : 16);

  const starsBadgePaddingV = phoneRole
    ? SIZES.paddingXs
    : r.isWeb
      ? Math.round(13 * webScale)
      : r.s(r.isSmall ? 8 : 10);

  // Кнопки управления шапки (2026-11-10 - дифференцированы по аудитории; до
  // этого все были 36 px, приглушённые): 🎬 - детская («+5 ⭐ за видео», 52 px,
  // opacity 1; в кулдауне 0.6, чтобы не дразнить), ⚙️ - «взрослая» (родительский
  // гейт, 40 px, 0.7), 🎵 - общая (44 px - тап-минимум, 0.85). Логика кнопок
  // не менялась (handleAdReward, родительский гейт, MusicButton toggle).
  const videoControlSize = r.isWeb ? Math.round(52 * webScale) : r.s(52);

  const parentControlSize = webPhone ? 44 : r.isWeb ? Math.round(40 * webScale) : r.s(40);

  const menuMaxWidth = r.isWeb
    ? webPhone ? r.width - 2 * SIZES.paddingSm : Math.min(r.width - 60, 1300)
    : r.isTabletPortrait
      ? 600
      : r.isTablet
        ? 900
        : 640;

  // Нижний отступ шапки (блок A, волна menu2 2026-11-16): на телефонной роли
  // убран по запросу владельца. Причина: на веб-телефонах ветка webScale
  // (минимум 0.9) давала 24×0.9 ≈ 22 px даже на 568×320 - сетка уровней
  // «поджималась» вниз. Воздух между шапкой и первым рядом остаётся за счёт
  // внутреннего paddingVertical = SIZES.paddingSm у categoriesFill/gamesWrap,
  // поэтому 0 не «слипает» шапку с сеткой (замер до/после - в отчёте волны).
  // Планшет/десктоп - без изменений (там отступ нужен для «воздуха»).
  const headerMarginBottom = phoneRole
    ? 0
    : r.isWeb
      ? Math.round(24 * webScale)
      : r.s(r.isSmall ? 4 : 8);
  // Зазор шапки между блоками - SIZES.paddingSm (8): кнопки управления
  // не «кучкуются» и не разъезжаются даже на 320-х ширинах.
  const headerGapSmall = r.isWeb ? Math.round(SIZES.paddingSm * webScale) : SIZES.paddingSm;

  // gap правой группы (блок B): на телефонной роли компактный SIZES.paddingXs,
  // на планшете/десктопе - прежний зазор (см. комментарий у правой группы выше).
  const actionsGap = phoneRole ? SIZES.paddingXs : headerGapSmall;

  // Амплитуда «дыхания» по роли (Задача «пульсация на десктопе»): на больших
  // карточках проценты растут в px (см. комментарий у BREATH_MAX_DESKTOP).
  const categoryBreathMax =
    r.width >= 1024 ? BREATH_MAX_DESKTOP : r.width >= 768 ? BREATH_MAX_TABLET_CATEGORY : CATEGORY_BREATH_MAX_SCALE;
  const gameBreathMax =
    r.width >= 1024 ? BREATH_MAX_DESKTOP : r.width >= 768 ? BREATH_MAX_TABLET_GAME : GAME_BREATH_MAX_SCALE;

  // Зеркало размеров для подсказки 👇 (showMenuHint без deps на r/webScale)
  handSizeRef.current = r.isWeb ? Math.round(44 * webScale) : r.s(38);

  // ─── Первая подсказка «👇 нажми сюда» (1.3) ──────────
  // Первый заход в меню: пульсирующий 👇 над карточкой «Учимся» и голос
  // «Нажми сюда» (запись). Тихий старт уважаем: без жеста (первый запуск
  // приложения) подсказка только визуальная. Скрыть - через 5 с, первый
  // тап или уход с уровня категорий; при reduceMotion рука статичная.
  // Флаг читается ОДИН раз на монтирование (не на каждый фокус: deps
  // не должны перестраиваться при рендерах бута - замер 2026-11-10:
  // перезапуск эффекта на обновлениях снимал подсказку через cleanup).
  const hintCheckedRef = useRef(false);
  useEffect(() => {
    if (!menuHint || reduceMotion) {
      hintPulse.setValue(1);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(hintPulse, { toValue: 1.18, duration: 350, useNativeDriver: true }),
        Animated.timing(hintPulse, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
      { iterations: -1 },
    );
    anim.start();
    return () => {
      anim.stop();
      hintPulse.setValue(1);
    };
  }, [menuHint, reduceMotion, hintPulse]);

  const showMenuHint = useCallback(() => {
    void AsyncStorage.setItem(MENU_HINT_KEY, '1'); // показывается один раз
    let attempts = 0;
    const tryPlace = () => {
      const handSize = handSizeRef.current;
      const card = firstCardRef.current;
      if (!handSize || !card) {
        if (++attempts < 8) schedule(tryPlace, 150);
        return;
      }
      card.measureInWindow((x, y, w) => {
        if (!w) {
          if (++attempts < 8) schedule(tryPlace, 150);
          return;
        }
        setMenuHint({
          x: Math.max(4, Math.round(x + w / 2 - handSize / 2)),
          y: Math.max(4, Math.round(y - handSize - 6)),
          size: handSize,
        });
      });
    };
    schedule(tryPlace, 250); // даём сетке категорий устаканиться
    schedule(() => setMenuHint(null), 5200); // скрыть через 5 с
    // Голос «Нажми сюда» - только если ребёнок уже с приложением играл:
    // первый запуск остаётся молчаливым (правило «запуск - молча»)
    if (hasMenuGesture()) {
      void playActionSound('nazhmisyuda').then((played) => {
        if (!played) reportMissingVoice('action', 'nazhmisyuda');
      });
    }
  }, [schedule, reportMissingVoice]);

  useEffect(() => {
    if (hintCheckedRef.current) return;
    hintCheckedRef.current = true;
    void (async () => {
      try {
        const shown = await AsyncStorage.getItem(MENU_HINT_KEY);
        if (!shown) showMenuHint();
      } catch (e) {
        console.warn('[menu] не удалось прочитать флаг подсказки:', e);
      }
    })();
  }, [showMenuHint]);

  // Баннер внизу - только на вебе
  // Подписка «Буквоша+»: premium открыты, реклама выключена (баннер не резервирует место)
  const subscriptionActive = useSubscriptionActive();
  // РСЯ-полоса снизу на планшетах и десктопе вне Яндекс Игр (вместо AdBanner).
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsySize = adaptiveRsySize(r);
  const rsyAreaH = desktopRsy ? rsySize.height : 0;
  // Узкая полоса 320×50 для телефона (R-A-20511707-5): меню - самый
  // посещаемый экран. Полоса стоит отдельным рядом внизу, ниже сетки игр,
  // с зазором BANNER_SAFE_GAP - не рядом с кнопками. Только портрет: в
  // ландшафте телефона 90 px съедают слишком много высоты. На планшете и
  // десктопе её заменяет широкая полоса desktopRsy.
  const phoneRsy = r.isMobilePhone && r.height >= r.width && !subscriptionActive && isRsySurfaceEnabled();
  const phoneRsyH = BANNER_SAFE_GAP + 50;
  const bannerHeight = desktopRsy
    ? rsyAreaH
    : r.isWeb && !r.isMobilePhone && !subscriptionActive
      ? Math.round(100 * webScale)
      : 0;
  // RuStore (native): нижний sticky-баннер Yandex Mobile Ads - на месте
  // веб-полосы РСЯ. Высота резервируется до загрузки, готовый баннер
  // встаёт в неё - содержимое не прыгает.
  // 2026-12-10 (QA-2, «реклама не работает»): нативная сборка лочится в
  // ЛАНДШАФТ (useOrientationLock) - прежний гейт «телефон только портрет»
  // держал баннер выключенным ВСЕГДА (height < width - постоянное
  // состояние телефона). Решение теперь за IS_RUSTORE_BUILD: web без
  // изменений (там свои полосы РСЯ), AppGallery без RuStore-блока,

  // ─── Размеры уровня «категории» ───────────────────────
  // Очень узкий экран - категории в одну колонку.
  const singleColumn = !r.isWeb && r.width < 320;

  // ─── Сетка игр уровня 2: кнопки растягиваются на всю площадь ────
  // Площадь измеряется onLayout (высота уже без баннера: AdBanner - flex-сиблинг
  // вне ScrollView, ничего не накрывает), размеры кнопок подбираются так,
  // чтобы ряды заполняли её целиком, без пустот и обрезаний.
  const [gamesArea, setGamesArea] = useState({ w: 0, h: 0 });
  const onGamesAreaLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setGamesArea((prev) =>
      Math.abs(prev.w - width) > 0.5 || Math.abs(prev.h - height) > 0.5
        ? { w: width, h: height }
        : prev,
    );
  }, []);

  // ─── Площадь уровня «категории» (для раскладки на телефоне) ──────
  const [catArea, setCatArea] = useState({ w: 0, h: 0 });
  // Короткий ландшафт телефона (VK: 568×320, 667×375 с баннером): 26 px
  // «комнаты» сверху и снизу съедают почти всю высоту сетки и карточки
  // сплющиваются. В таком режиме оставляем 12 px по вертикали (котам-декору
  // этого хватает), горизонталь не трогаем.
  const shortPhoneLandscape =
    isPhoneRole(r.width, r.height, r.isTablet) &&
    r.width > r.height &&
    catArea.h > 0 &&
    catArea.h < 180;
  const categoryPadX = webPhone ? SIZES.paddingSm : CATEGORY_CAT_ROOM;
  const categoryPadY = webPhone ? SIZES.paddingSm : shortPhoneLandscape ? 12 : CATEGORY_CAT_ROOM;
  // Измеряется синхронно DOM/measure-замером (как сетка игр): onLayout у
  // categoriesFill оказался ненадёжным на вебе (не всегда доставляется -
  // 2026-11-11, разбор в отчёте), а размеры нужны к первому кадру. transform
  // перехода (scale 0.9→1) компенсируется по transition, как у gamesGrid.
  const categoriesFillRef = useRef<View>(null);
  const measureCategoriesArea = useCallback(() => {
    const node = categoriesFillRef.current as unknown as
      | (HTMLElement & {
          measure?: (cb: (x: number, y: number, width: number, height: number) => void) => void;
        })
      | null;
    if (!node) return;
    if (r.isWeb) {
      if (typeof node.getBoundingClientRect !== 'function') return;
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      // Слой категорий во время перехода анимируется 1→0.9 - DOM-rect
      // учитывает масштаб, делим на него (та же компенсация, что у игр).
      const scale = 1 - 0.1 * transition.value; // слой категорий: 1→0.9 при переходе
      // Прямой set (без prev-guard): если вернут prev, React сделает bail-out
      // и рендера не будет - memo не пересчитается (разбор 2026-11-11).
      setCatArea({ w: rect.width / scale, h: rect.height / scale });
    } else if (typeof node.measure === 'function') {
      node.measure((_x, _y, width, height) => {
        if (width <= 0 || height <= 0) return;
        setCatArea((prev) =>
          Math.abs(prev.w - width) > 0.5 || Math.abs(prev.h - height) > 0.5
            ? { w: width, h: height }
            : prev,
        );
      });
    }
  }, [r.isWeb, transition]);
  // onLayout оставлен страховкой: если DOM-замер не успел, событие обновит
  // площадь (Yoga-геометрия, без компенсации масштаба - она не нужна, т.к.
  // layout не зависит от transform).
  const onCatAreaLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setCatArea((prev) =>
      Math.abs(prev.w - width) > 0.5 || Math.abs(prev.h - height) > 0.5
        ? { w: width, h: height }
        : prev,
    );
  }, []);
  /** Спейсер для центрирования заголовка категории (компенсация BackButton слева). */
  const backBtnSize = r.s(r.isSmall ? 44 : 52);
  /**
   * Резерв места под BackButton в шапке логотипа (Вариант A, 2026-11-10):
   * кнопка рендерится absolute слева только на уровне «games», но место под неё
   * занято на ОБОИХ уровнях - иначе при «категории → игры» логотип и правые
   * кнопки шапки перестраивались (прыжок). Absolute-кнопка лейаут не сдвигает,
   * поэтому резерв - это paddingLeft шапки, одинаковый на обоих уровнях.
   */
  const backBtnReserve = backBtnSize + SIZES.paddingSm;
  /**
   * Синхронный замер площади сетки на вебе (DOM-rect). Вызывается в момент
   * смены уровня и после анимации: RO/resize-наблюдение может отстать от
   * лейаута, а размеры нужны уже на первом кадре анимации.
   * Компенсация scale: слой игр во время перехода анимируется 0.9→1,
   * getBoundingClientRect учитывает этот масштаб - делим на него.
   * На нативе onLayout работает штатно - замер не нужен.
   */
  const measureGamesArea = useCallback(() => {
    if (!r.isWeb) return;
    const node = gamesGridRef.current as unknown as HTMLElement | null;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scale = 0.9 + 0.1 * transition.value; // interpolate 0.9→1 по transition
    const width = rect.width / scale;
    const height = rect.height / scale;
    setGamesArea((prev) =>
      Math.abs(prev.w - width) > 0.5 || Math.abs(prev.h - height) > 0.5
        ? { w: width, h: height }
        : prev,
    );
  }, [r.isWeb, transition]);

  // ─── Обновление данных ────────────────────────────────
  const refreshAll = useCallback(async () => {
    setDelivered(petCollection());
    const result = await updateStreak();
    const currentStars = await getStars();
    setStars(currentStars);
    // Задание дня: галочка на карточке после выполнения (вернулись из игры -
    // фокус-эффект перечитает)
    setDailyDone(await isDailyTaskDone());

    const unlockMap: { [key: string]: boolean } = {};
    for (const game of gameList) {
      unlockMap[game.id] = await isGameUnlocked(game.id);
    }
    setUnlocked(unlockMap);
    setUnlockedLoading(false);

    // Загружаем рекорды и статус ежедневного подарка
    const [scores, giftStatus] = await Promise.all([
      getBestScores(),
      getDailyGiftStatus(),
    ]);
    setBestScores(scores);
    setDailyGiftAvailable(giftStatus.available);

    const adStatus = await getStarRewardStatus();
    setAdRewardAvailable(adStatus.available);
    setAdRewardRemainingMs(adStatus.remainingMs);

    setStreakPhase(result.isNewDay && result.reward > 0 ? 'open' : 'idle');
    if (result.isNewDay && result.reward > 0) {
      setStreakModal({
        visible: true,
        streak: result.streak,
        reward: result.reward,
        doubled: false,
        doubling: false,
      });
      streakScale.setValue(0);
      Animated.spring(streakScale, {
        toValue: 1,
        friction: 4,
        tension: 100,
        useNativeDriver: true,
      }).start();
    }
  }, [gameList, streakScale]);

  // ─── Живой отсчёт кулдауна 🎬 (2026-11-11: кулдаун 1 мин, формат «Nс») ──
  // Один setInterval на экран (других в index.tsx нет): тик раз в секунду
  // локальным вычитанием (storage - истина при входе через refreshAll).
  // Гейты: экран в фокусе (уход в игру - cleanup) и кулдаун активен.
  // remaining <= 0 - бейдж исчезает (не «⏳ 0с»), adRewardAvailable=true
  // возобновляет и idle-пульсацию 🎬 (ад-хук уже гейчен на adRewardAvailable).
  useEffect(() => {
    adRewardRemainingRef.current = adRewardRemainingMs;
  }, [adRewardRemainingMs]);

  useEffect(() => {
    if (!screenFocused || adRewardAvailable) return;
    const id = setInterval(() => {
      const next = Math.max(0, adRewardRemainingRef.current - 1000);
      adRewardRemainingRef.current = next;
      setAdRewardRemainingMs(next);
      if (next <= 0) setAdRewardAvailable(true);
    }, 1000);
    return () => clearInterval(id);
  }, [screenFocused, adRewardAvailable]);

  // Приветствие голосом убрано по запросу владельца (2026-10-27): при запуске
  // приложение должно быть тихим, первый звук - только осознанное действие
  // ребёнка. Задания на экранах по-прежнему озвучиваются (это не приветствие).

  // Догрузка чанков экранов в фоне. В веб-сборке включены async routes
  // (`app.json` → expo-router.asyncRoutes): каждый маршрут - отдельный чанк,
  // поэтому меню готово к тапу на ~2.2 МБ вместо ~3.1 МБ. Свой Suspense-
  // fallback async routes не поддерживает - без предзагрузки первый тап в игру
  // показывал бы пустой экран на время скачивания чанка. Поэтому после старта
  // (лесенкой, чтобы не спорить с первым кадром) греем маршруты из меню.
  // Лесенка перестаёт греть маршруты, как только ребёнок что-то тронул: на web
  // prefetch монтирует экраны, а их отложенные звуки не должны звучать в меню.
  useEffect(() => {
    // «Лабиринты» (2026-12-07) - маршрут-мост: prefetch монтирует экран, а его
    // mount-эффект в проде на вебе делает location.replace('/laberint/') -
    // prefetch-лесница уводила бы меню на лабиринты через ~4 с после старта
    // (поймано локальным прогоном 768×1024). Мост не греем: его «пакет» -
    // один крошечный экран.
    // «Разбуди букву» (2026-12-09) - та же ловушка: с волны «только в
    // тренажёре» её mount-эффект при заходе без параметров делает
    // router.replace('/') - prefetch уводил бы меню на главную.
    const timers = gameList
      .filter(
        (game) =>
          !game.externalUrl &&
          game.route !== '/labyrinth' &&
          game.route !== '/wake-letter',
      )
      .map((game, i) =>
        setTimeout(() => {
          if (!hasAnyGesture()) router.prefetch(game.route as Href);
        }, 600 + i * 220),
      );
    return () => timers.forEach(clearTimeout);
  }, [gameList, router]);

  useFocusEffect(
    useCallback(() => {
      // Возврат из игры: если игра была открыта с уровня «игры» - показать
      // сетку той же категории, иначе (трофеи/родители/старт) - категории.
      const fromCategory = lastGameCategoryRef.current;
      // На вебе смена screenFocused обновляет markInteraction и повторно запускает
      // эффект. Храним выбор до явного выхода из категории или смены языка.
      if (Platform.OS !== 'web') lastGameCategoryRef.current = null;
      measureGamesArea(); // окно могло сместиться, пока игра была открыта
      measureCategoriesArea();
      markInteraction(); // дыхание заново после возврата в меню
      if (fromCategory && gameCategories.some((c) => c.label === fromCategory)) {
        setActiveCategory(fromCategory);
        setView('games');
        transition.value = 1; // без анимации: игрок уже был на этом уровне
        // fade-in списка игр при возврате из игры (задача 4); reduceMotion - сразу
        if (reduceMotion) {
          gameExit.value = 0;
        } else {
          gameExit.value = 1;
          gameExit.value = withTiming(0, { duration: GAME_EXIT_FADE_MS, easing: Easing.out(Easing.cubic) });
        }
      } else {
        setView('categories');
        setActiveCategory('');
        transition.value = 0;
        gameExit.value = 0; // возврат не из игры - без анимации
      }
      refreshAll();
      // Возврат с сайта/из фона: статус подписки обновится; троттлинг 5 мин внутри
      void checkSubscription();
      setScreenFocused(true);
      // Уход с экрана (в т.ч. push по плану) во время голоса - гасим план и голос
      return () => {
        cancelPendingNavigation();
        setScreenFocused(false); // секундный тик кулдауна 🎬 в фоне не нужен
      };
    }, [
      refreshAll,
      gameCategories,
      transition,
      measureGamesArea,
      measureCategoriesArea,
      markInteraction,
      cancelPendingNavigation,
      reduceMotion,
      gameExit,
    ]),
  );

  // ─── Анимации перехода между уровнями меню ────────────
  // gameExit (задача 4): множитель поверх - при входе в игру оба уровня
  // плавно гаснут и уезжают влево (переход категорий при view='games'
  // уже прозрачен, здесь это только страховка).
  const categoriesStyle = useAnimatedStyle(() => ({
    opacity: interpolate(transition.value, [0, 1], [1, 0]) * (1 - gameExit.value),
    transform: [
      {
        translateX:
          interpolate(transition.value, [0, 1], [0, -80]) - GAME_EXIT_SHIFT_X * gameExit.value,
      },
      { scale: interpolate(transition.value, [0, 1], [1, 0.9]) },
    ],
  }));

  const gamesStyle = useAnimatedStyle(() => ({
    opacity: interpolate(transition.value, [0, 1], [0, 1]) * (1 - gameExit.value),
    transform: [
      {
        translateX:
          interpolate(transition.value, [0, 1], [80, 0]) - GAME_EXIT_SHIFT_X * gameExit.value,
      },
      { scale: interpolate(transition.value, [0, 1], [0.9, 1]) },
    ],
  }));

  // Дожимающий замер после смены уровня: первый рендер сетки игр может пройти
  // по размерам, снятым до того как лейаут (шрифты/заголовок) устаканился.
  // Мерим несколько кадров подряд - размеры кнопок сходятся точными.
  // Категории меряем здесь же (их раскладка тоже зависит от измеренной
  // площади; при старте приложения первый кадр - нулевые размеры).
  // 2026-12-10: web-гейт снят - на Android (RuStore) без дожимающих кадров
  // сетка категорий после «Назад» рендерилась по протухшим размерам и
  // карточки «съезжали» (репорт владельца). rAF есть и на нативе.
  React.useEffect(() => {
    measureGamesArea();
    measureCategoriesArea();
    let raf = 0;
    let attempts = 0;
    const step = () => {
      measureGamesArea();
      measureCategoriesArea();
      if (++attempts < 8) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [view, activeCategory, measureGamesArea, measureCategoriesArea]);

  // Дыхание 🎬 в шапке (унифицированная пульсация): после 8 с без касания,
  // цикл 3 с, 1↔1.12 - и ТОЛЬКО пока реклама доступна: пульсация дразнит
  // ребёнка наградой, поэтому в кулдауне кнопка статична (и приглушена).
  const adBreathScale = useIdleBreathScale({
    active: adIdlePulse && adRewardAvailable && !adBusy,
    cycleMs: AD_BREATH_CYCLE_MS,
    maxScale: AD_BREATH_MAX_SCALE,
    reduceMotion,
  });

  // Bounce бейджа звёзд при увеличении количества
  React.useEffect(() => {
    if (stars > prevStarsRef.current && !reduceMotion) {
      starsBounce.setValue(1.25);
      Animated.spring(starsBounce, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }).start();
    }
    prevStarsRef.current = stars;
  }, [stars, starsBounce, reduceMotion]);

  // ─── Обработчики ──────────────────────────────────────
  const handleCategoryPress = (pathCategory: CategoryDef) => {
    // Название категории голосом (запись, 2026-11-09) - сразу после click
    speakMenuVoice(CATEGORY_VOICE_KEY[pathCategory.label] ?? pathCategory.label);
    measureGamesArea(); // размеры сетки - на первый же кадр анимации
    measureCategoriesArea(); // раскладка категорий после возврата тоже живая
    if (Platform.OS === 'web') lastGameCategoryRef.current = pathCategory.label;
    setActiveCategory(pathCategory.label);
    setView('games');
    if (reduceMotion) {
      transition.value = 1;
    } else {
      transition.value = withTiming(1, { duration: 400, easing: Easing.inOut(Easing.cubic) });
      // страх на случай, если дожимающие кадры попали на серёдку анимации
      schedule(measureGamesArea, 450);
      schedule(measureCategoriesArea, 450);
    }
  };

  const handleBackToCategories = () => {
    if (Platform.OS === 'web') lastGameCategoryRef.current = null;
    // «Назад к категориям» во время запланированного перехода - отменяем его
    cancelPendingNavigation();
    measureGamesArea();
    measureCategoriesArea();
    if (reduceMotion) {
      transition.value = 0;
      setView('categories');
    } else {
      transition.value = withTiming(0, { duration: 400, easing: Easing.inOut(Easing.cubic) });
      // view переключаем после окончания анимации - pointerEvents уже
      // определяется view (см. разметку), тапы не проскакивают.
      schedule(() => setView('categories'), 420);
      schedule(measureGamesArea, 450);
      schedule(measureCategoriesArea, 450);
    }
  };

  // «Трофеи» - без перехода на второй уровень; на телефоне - модалка, иначе экран
  const handleTrophiesPress = () => {
    speakMenuVoice(CATEGORY_VOICE_KEY['Трофеи'] ?? 'trofei');
    if (phoneRole) {
      setTrophiesOpen(true);
      return;
    }
    router.push('/trophies');
  };

  /** Карточка уровня «категории»: игра без подуровня идёт через handleGamePress (гейт премиума). */
  const handleEntryPress = (entry: MenuEntry) => {
    if (entry.gameId) {
      const game = gameList.find((g) => g.id === entry.gameId);
      if (game) handleGamePress(game);
      return;
    }
    handleCategoryPress(entry);
  };

  // ─── Переход в игру: голос названия + fade-out списка (задача 4) ──
  // Тап → название игры + параллельно список уезжает (gameExit 0→1, 320 мс,
  // влево −60) → после max(голос, фейд), но не дольше 1,5 с - router.push.
  // Нет записи названия - push сразу (ждать нечего). Повторный тап во время
  // голоса начинает план заново (токен инвалидирует старый);
  // refs/отмена - cancelPendingNavigation (объявлен выше, перед фокус-эффектом).
  const handleGamePress = (game: GameEntry) => {
    // 2026-12-11 (QA-3, RuStore): игры-пустышки показывают «Скоро»
    if (isWipGame(game.id)) {
      showKidAlert('Скоро', 'Эта игра в разработке и появится в следующем обновлении.');
      return;
    }
    // Внешние мини-игры витрины (2026-12-22, web-only RU): сразу открываем
    // ссылку в новой вкладке - без голоса/фейда, чтобы браузер не срезал popup.
    if (game.externalUrl) {
      openExternalUrl(game.externalUrl);
      return;
    }
    // BackButton в игре вернёт нас сюда через router.back() - запоминаем,
    // с какого уровня открыли, чтобы восстановить сетку категории.
    lastGameCategoryRef.current = view === 'games' ? activeCategory : null;
    if (!subscriptionActive && unlocked[game.id] === false) {
      setLockModal({
        visible: true,
        gameId: game.id,
        gameTitle: game.title,
        route: game.route,
      });
      return;
    }

    // Повторный тап во время голоса (R2б): гасим предыдущий план и голос,
    // начинаем цикл заново для новой игры - «живее», чем игнорировать.
    const token = ++exitTokenRef.current;
    if (pendingPushRef.current) {
      clearTimeout(pendingPushRef.current.timer);
      pendingPushRef.current = null;
    }

    // Название игры голосом (запись, 2026-11-09). Заблокированные не доходят
    // сюда - их озвучивает сама PremiumLockModal.
    // Волна game v2 (2026-11-16): у игры без записи в GAME_VOICE_KEY голоса
    // НЕТ вообще - раньше fallback на game.id давал тишину + DEV-репорт
    // с бессмысленным ключом; теперь переход сразу.
    const voiceKey = GAME_VOICE_KEY[game.id];
    const durationMs = voiceKey ? getActionAudioDuration(voiceKey) : null;
    if (voiceKey) {
      void playActionSound(voiceKey).then((played) => {
        if (!played) reportMissingVoice('action', voiceKey);
      });
    }

    // fade-out списка (вперёд = влево); reduceMotion - мгновенно
    if (!reduceMotion) {
      gameExit.value = withTiming(1, { duration: GAME_EXIT_FADE_MS, easing: Easing.out(Easing.cubic) });
    } else {
      gameExit.value = 1;
    }

    // Ждём голос (но не дольше 1,5 с - R1) и фейд; записи нет - push сразу
    const voiceMs = durationMs === null ? 0 : Math.min(durationMs + 50, NAVIGATE_VOICE_CAP_MS);
    const waitMs = durationMs === null ? 0 : reduceMotion ? voiceMs : Math.max(voiceMs, GAME_EXIT_FADE_MS);
    const timer = schedule(() => {
      if (token !== exitTokenRef.current) return; // план отменён (тап/назад/blur)
      pendingPushRef.current = null;
      router.push(game.route as any);
    }, waitMs);
    pendingPushRef.current = { timer, token };
  };

  // Wait for the same access data as a normal menu tap. No voice on cold start.
  const openedPost = useRef<string | null>(null);
  useEffect(() => {
    if (!postGame || openedPost.current === postGame || !petAvailable() ||
        unlockedLoading || streakModal.visible || lockModal.visible) return;
    const game = gameList.find(item => item.route === '/' + postGame);
    if (!game || unlocked[game.id] === undefined || isWipGame(game.id)) return;
    openedPost.current = postGame;
    if (!subscriptionActive && !unlocked[game.id]) {
      setLockModal({visible: true, gameId: game.id, gameTitle: game.title, route: game.route});
    } else {
      router.replace(game.route as Href);
    }
  }, [gameList, postGame, router, unlockedLoading, unlocked, subscriptionActive, streakModal.visible, lockModal.visible]);

  const handleUnlockSuccess = async () => {
    const route = lockModal.route;
    // Модалка открыта с текущего уровня - тот же ref, что и в handleGamePress
    lastGameCategoryRef.current = view === 'games' ? activeCategory : null;
    // Гасим только visible: во время fade-out модалка ещё рендерит заголовок -
    // обнуление gameTitle показывало «» в момент закрытия (аудит 2026-12-07).
    // handleGamePress при каждом открытии кладёт все поля заново.
    setLockModal((prev) => ({ ...prev, visible: false }));
    await refreshAll();
    if (route) router.push(route as any);
  };

  const closeStreakModal = () => {
    setStreakPhase('idle');
    // Гасим только visible: RN Modal с animationType="fade" рендерит детей
    // ещё ~анимацию после закрытия - сброс streak/reward в нули показывал
    // «0 дней подряд! +0 ⭐» поверх затухания (артефакт аудита 2026-12-07).
    // Открытие всегда кладёт свежий объект целиком - протечек нет.
    setStreakModal((prev) => ({ ...prev, visible: false }));
  };

  const handleDoubleStreakReward = async () => {
    if (doublingRef.current || streakModal.doubled) return;

    doublingRef.current = true;
    setStreakModal((prev) => ({ ...prev, doubling: true }));

    try {
      const adResult = await showRewardedAd();

      if (!adResult.success) {
        if (adResult.error === 'closed') {
          showKidAlert('Видео не досмотрено', 'Посмотри видео до конца, чтобы удвоить награду.', undefined, ['vidioneudosmotrenoudvoitnagradu']);
        } else {
          showKidAlert('Реклама недоступна', 'Попробуй позже.', undefined, ['reklamanedostupnapoprobuypozzhe']);
        }
        return;
      }

      const newTotal = await addStars(streakModal.reward);
      setStars(newTotal);
      setStreakModal((prev) => ({ ...prev, doubled: true }));
    } finally {
      doublingRef.current = false;
      setStreakModal((prev) => ({ ...prev, doubling: false }));
    }
  };

  const handleAdReward = async () => {
    if (adBusyRef.current) return;
    adBusyRef.current = true;

    try {
      const status = await getStarRewardStatus();
      if (!status.available) {
        // Кулдаун: кнопка задизейблена, тап сюда не доходит. Ветка оставлена
        // как страховка ( гонка с интервалом) - молча синхронизируем state.
        // Модалка «⏳ Немного подожди» убрана по решению владельца (2026-11-11).
        setAdRewardAvailable(false);
        setAdRewardRemainingMs(status.remainingMs);
        return;
      }

      setAdBusy(true);
      const adResult = await showRewardedAd();

      if (!adResult.success) {
        if (adResult.error === 'closed') {
          showKidAlert('Видео не досмотрено', 'Посмотри видео до конца, чтобы получить награду.', undefined, ['vidioneudosmotrenopoluchitnagradu']);
        } else {
          showKidAlert('Реклама недоступна', 'Попробуй позже.', undefined, ['reklamanedostupnapoprobuypozzhe']);
        }
        return;
      }

      const newTotal = await addStars(STAR_REWARD_VALUE);
      try {
        await markStarRewardClaimed();
      } catch (e) {
        // Звёзды уже начислены - не откатываем, но сбой фиксируем.
        console.warn('[Ads] Не удалось отметить награду:', e);
      }

      setStars(newTotal);

      const newStatus = await getStarRewardStatus();
      setAdRewardAvailable(newStatus.available);
      setAdRewardRemainingMs(newStatus.remainingMs);

      showKidAlert(`+${STAR_REWARD_VALUE} ⭐`, `Отлично! Теперь у тебя ${newTotal} звёзд.`);
    } finally {
      adBusyRef.current = false;
      setAdBusy(false);
    }
  };

  const streakRewardTotal = streakModal.doubled ? streakModal.reward * 2 : streakModal.reward;
  const collectReward = (
    <FlowButton
      title={streakModal.doubled ? 'Забрать!' : `Забрать +${streakModal.reward} ⭐`}
      onPress={closeStreakModal}
      disabled={streakModal.doubling}
      reduceMotion={reduceMotion}
      accessibilityLabel={streakModal.doubled ? 'Забрать награду' : `Забрать ${streakModal.reward} звёзд`}
      style={webPhone ? styles.phoneCollect : styles.modalButton}
      textStyle={{ fontSize: webPhone ? 18 : r.s(17) }}
    />
  );

  // «Логопедия и игры с буквами» (2026-12-22, web-only RU): карточка категории
  // заняла место «Тренажёра», а сам «Тренажёр» переехал последним в «Учимся».
  const ruWebLogopediya = r.isWeb && lang === 'ru';
  const menuEntries: MenuEntry[] = useMemo(
    () => [
      ...gameCategories.map((pathCategory) => ({
        ...pathCategory,
        borderColor: CATEGORY_BORDER[pathCategory.label] ?? CATEGORY_FALLBACK_BORDER,
        logo: CATEGORY_LOGOS[pathCategory.label],
      })),
      // Тренажёр в обеих версиях: RU - тренировка букв, EN - хаб «Алфавит / Слова»
      // (в RU-web он уже последней игрой внутри «Учимся»).
      ...(ruWebLogopediya
        ? []
        : [
            {
              emoji: TRAINER_GAME.emoji,
              label: TRAINER_GAME.title,
              gameIds: [],
              borderColor: CATEGORY_FALLBACK_BORDER,
              logo: TRAINER_GAME.logo,
              gameId: TRAINER_GAME.id,
            },
          ]),
      // «Путь Буквоши» (2026-12-09) переехал из карточки категорий в шестерёнку
      // (шторка HeaderSheet / дропдаун HeaderDropdown) - решением владельца:
      // меню снова 4 карточки, карта кампании открывается из списка ⚙️.
    ],
    [gameCategories, ruWebLogopediya],
  );

  // ─── Раскладка категорий на телефоне («категории горизонтально») ─────
  // Роль «телефон» - общий предикат isPhoneRole (responsive.ts): короткая
  // сторона ≤ 600 и ширина < 1024 (ландшафтные телефоны 568×320…932×430
  // на вебе имеют ширину 600–932, порог по r.width < 768 их НЕ покрывал).
  // Здесь та же логика подбора, что у сетки игр (gamesSizing): перебираем
  // число колонок и выбираем раскладку, где карточки заполняют измеренную
  // площадь при горизонтальной пропорции (шире, чем выше).
  // Планшет (768–1023) и десктоп (≥ 1024) - прежняя гибкая 2×2 (flex-ряды).
  // Ни один кандидат не проходит по минимумам → null → fallback на гибкую
  // раскладку (flex 2×2 = «максимально возможные» карточки, как было).
  const categorySizing = useMemo(() => {
    // НЕ телефонная роль (планшет 768–1023 / десктоп ≥ 1024) - гибкая 2×2.
    // Внимание: инверсия! isPhoneRole === true - именно телефон, где работает
    // подбор колонок (регресс 2026-11-10: случайно инвертировали при выносе
    // предиката в responsive.ts - телефонные роли получали fallback 2×2).
    if (!isPhoneRole(r.width, r.height, r.isTablet)) {
      return null;
    }
    const count = menuEntries.length;
    const { w, h } = catArea;
    // Для четырёх разделов используем равные гибкие ряды 2×2 в обеих
    // ориентациях. В низком окне с системными панелями оставляем один ряд.
    if (webPhone && count === 4) {
      if (!phoneLandscape || !h || h >= 212) return null;
      return {
        cols: 4,
        buttonW: (w - categoryPadX * 2 - CATEGORY_GAP * 3) / 4,
        buttonH: h - categoryPadY * 2,
        labelSize: 17,
      };
    }
    if (!count || w <= 0 || h <= 0) {
      return null; // до первого замера - fallback
    }

    // categoriesFill несёт внешние паддинги уровня (горизонталь/вертикаль) -
    // вычитаем их из измеренного размера, чтобы bw/bh были размерами карточек.
    const availW = w - categoryPadX * 2;
    const availH = h - categoryPadY * 2;

    type Sizing = { cols: number; bw: number; bh: number; score: number; ok: boolean };
    const candidates: Sizing[] = [];
    for (let cols = 1; cols <= count; cols++) {
      const rows = Math.ceil(count / cols);
      const bw = (availW - (cols - 1) * CATEGORY_GAP) / cols;
      const bh = (availH - (rows - 1) * CATEGORY_GAP) / rows;
      // Детские минимумы читаемости/тап-зоны - как у игр (bw ≥ 64, bh ≥ 56)
      const ok = bw >= CATEGORY_MIN_W && bh >= CATEGORY_MIN_H;
      const aspect = bw / bh;
      // Максимизируем ограничивающее измерение при целевой пропорции (горизонтальная
      // карточка); штраф за уход от неё отсекает «квадраты» и вертикальные столбы
      candidates.push({
        cols,
        bw,
        bh,
        ok,
        score:
          Math.min(bw / CATEGORY_TARGET_ASPECT, bh) -
          Math.abs(Math.log2(aspect / CATEGORY_TARGET_ASPECT)) * 8,
      });
    }

    const passing = candidates.filter((c) => c.ok);
    let best: Sizing;
    if (passing.length === 0) {
      // Очень низкий ландшафт (VK: 667×375 с баннером и резервом). Гибкий
      // fallback 2×2 сжимал ряды до ~18–32 px и подписи наезжали друг на
      // друга. В ландшафте вместо этого - один ряд на всю высоту, даже если
      // карточка ниже детского минимума; в портрете оставляем прежний fallback.
      if (r.height >= r.width) return null;
      const cols = Math.min(
        count,
        Math.max(1, Math.floor((availW + CATEGORY_GAP) / (CATEGORY_MIN_W + CATEGORY_GAP))),
      );
      const rows = Math.ceil(count / cols);
      best = {
        cols,
        bw: (availW - (cols - 1) * CATEGORY_GAP) / cols,
        bh: (availH - (rows - 1) * CATEGORY_GAP) / rows,
        score: 0,
        ok: false,
      };
    } else {
      // Две строки - как раньше (просьба владельца 2026-12-10): карточки крупнее.
      // Скоринг с целевой пропорцией для 3 категорий выбирал ОДИН ряд узких
      // карточек. Форсируем раскладку ровно в 2 ряда, если она проходит
      // детские минимумы; иначе - прежний лучший кандидат.
      // Только портрет: в ландшафте телефона (VK, 667×375 / 932×430) 2×2
      // проходил минимум 56 px, но давал плоские полосы 320×73, а один ряд из
      // 4 карточек на всю высоту - крупные карточки. В ландшафте решает скоринг.
      const twoRows = r.height >= r.width
        ? passing.find((c) => Math.ceil(count / c.cols) === 2)
        : undefined;
      best = twoRows ?? passing.reduce((a, b) => (b.score > a.score ? b : a));
    }
    const cardW = Math.min(Math.round(best.bw), r.s(CATEGORY_PHONE_MAX_W));
    const cardH = Math.min(Math.round(best.bh), r.s(CATEGORY_PHONE_MAX_H));
    return {
      cols: best.cols,
      buttonW: cardW,
      buttonH: cardH,
      /** Подпись по ширине карточки (не по роли экрана): «Тренажер» (самое
       *  длинное слово) в одну строку. Внутренняя ширина = cardW − 30 (рамка 3×2
       *  + отступы 12×2), Nunito Bold ≈ 5.1 px на 1 px кегля, запас − /5.6.
       *  Потолок по высоте - чтобы в коротком ландшафте текст не вылезал. */
      labelSize: Math.round(
        Math.min(
          26,
          Math.max(13, Math.min(cardW * 0.16, (cardW - 30) / 5.6, cardH * 0.32)),
        ),
      ),
    };
  }, [menuEntries, catArea, r, categoryPadX, categoryPadY, webPhone, phoneLandscape]);

  // Строки уровня «категории»: телефонная роль - число колонок из categorySizing;
  // до первого замера и на планшете/десктопе - по две (2×2), на очень узком
  // экране (r.width < 320) - одна колонка на всю ширину.
  const categoryPerRow = categorySizing ? categorySizing.cols : singleColumn ? 1 : 2;
  const categoryRows = useMemo(() => {
    const rows: MenuEntry[][] = [];
    for (let i = 0; i < menuEntries.length; i += categoryPerRow) {
      rows.push(menuEntries.slice(i, i + categoryPerRow));
    }
    return rows;
  }, [menuEntries, categoryPerRow]);


  const activeCategoryDef = gameCategories.find((c) => c.label === activeCategory);
  useEffect(() => {
    // Смена языка может убрать открытую категорию (например, «Читаем» в EN)
    if (view === 'games' && !activeCategoryDef) setView('categories');
  }, [view, activeCategoryDef]);
  const activeCategoryEmoji = activeCategoryDef?.emoji ?? '';
  const gamesInOrder = (ids: string[]) => ids.flatMap(id => gameList.filter(entry => entry.id === id));
  const activeCategoryGames = useMemo(
    () => activeCategoryDef?.gameIds ?? [],
    [activeCategoryDef],
  );

  // Раскладка сетки игр по измеренной площади: подбираем число колонок так,
  // чтобы кнопки заполняли всё место (ширина × высота) без пустот и без
  // выхода за границы - тогда ничего не обрезается и баннер не накрывает.
  const gamesSizing = useMemo(() => {
    const count = activeCategoryGames.length;
    const { w, h } = gamesArea;
    // Подбор колонок - pickColumns (utils/gameGrid.ts): штраф за сироту/неровные
    // ряды и потолок 3 колонки на телефоне. Слэк, минимумы 64×56 - там же.
    const pick = pickColumns(count, w, h, {
      margin: buttonMargin,
      isMobile: isPhoneRole(r.width, r.height, r.isTablet),
    });
    if (!pick) return null;
    // Телефон: плитки не растягиваем сверх комфортного размера (гигантские карточки)
    if (phoneRole) {
      return {
        buttonW: Math.min(pick.buttonW, GAME_TILE_PHONE_MAX_W),
        buttonH: Math.min(pick.buttonH, GAME_TILE_PHONE_MAX_H),
        fits: pick.fits,
      };
    }
    return { buttonW: pick.buttonW, buttonH: pick.buttonH, fits: pick.fits };
  }, [activeCategoryGames, gamesArea, buttonMargin, phoneRole, r]);

  // На телефоне игры всегда в прокручиваемой ленте (как «Учимся»): плитки крупные,
  // стрелки показывают, куда листать.
  const gamesScrollMode = phoneRole && gamesArea.w > 0 && gamesArea.h > 0;
  const gamesScrollTile = webPhone && gamesScrollMode
    ? phoneGameTile(gamesArea, phoneLandscape, buttonMargin)
    : phoneLandscape
    ? (() => {
        // одна строка на всю высоту области: плитка крупная, ширина по пропорции
        const h = Math.min(GAME_TILE_PHONE_MAX_H, Math.max(GAME_TILE_PHONE_MIN_H, gamesArea.h - buttonMargin * 2 - 4));
        const w = Math.min(GAME_TILE_PHONE_MAX_W, Math.max(GAME_TILE_PHONE_MIN_W, Math.round(h * 1.5)));
        return { w, h };
      })()
    : (() => {
        // одна колонка на всю ширину области (с потолком - не гигантская)
        const w = Math.min(
          GAME_TILE_PHONE_COL_MAX_W,
          Math.max(GAME_TILE_PHONE_MIN_W, gamesArea.w - buttonMargin * 2 - 8),
        );
        const h = Math.min(GAME_TILE_PHONE_COL_MAX_H, Math.max(GAME_TILE_PHONE_MIN_H, Math.round(w * 0.6)));
        return { w, h };
      })();

  /** Тот же рендер кнопки игры, что был в плоском списке; размеры - из gamesSizing
      (или из ленты горизонтального скролла). index - номер в волне дыхания. */
  const renderGameButton = (gameId: string, index: number) => {
    if (!gamesScrollMode && !gamesSizing) return null;
    const game = gameList.find((g) => g.id === gameId);
    if (!game) return null;

    const isLocked = !subscriptionActive && unlocked[gameId] === false;
    const scoreKey = BEST_SCORE_KEY[gameId];
    const bestScore = scoreKey ? (bestScores[scoreKey] ?? 0) : 0;

    return (
      <GameButton
        key={gameId}
        game={game}
        isLocked={unlockedLoading ? false : isLocked}
        bestScore={bestScore}
        onPress={() => handleGamePress(game)}
        onGift={delivered && view === 'games' ? () => setGiftGame(game) : undefined}
        earned={delivered?.includes(game.route.slice(1))}
        width={gamesScrollMode || !gamesSizing ? gamesScrollTile.w : gamesSizing.buttonW}
        height={gamesScrollMode || !gamesSizing ? gamesScrollTile.h : gamesSizing.buttonH}
        margin={buttonMargin}
        borderRadius={buttonBorderRadius}
        emojiSize={buttonEmojiSize}
        textSize={buttonTextSize}
        reduceMotion={reduceMotion}
        idleActive={idleWave && view === 'games'}
        idleDelayMs={index * GAME_BREATH_STEP_MS}
        idleCycleMs={MENU_BREATH_CYCLE_MS}
        idleMaxScale={gameBreathMax}
      />
    );
  };

  /**
   * Кнопка настроек. На телефоне на главной странице (выбор категорий)
   * показываем её слева - в зарезервированном месте (paddingLeft шапки),
   * чтобы не перекрывать системные кнопки ВК справа и не сдвигать логотип.
   * На уровне «игры» слева уже «Назад», поэтому на телефоне там шестерёнка
   * скрыта. Планшет/десктоп - прежняя правая группа.
   */
  const gearOnLeft = phoneRole && view === 'categories';
  const gearButton = (
    <View ref={gearRef} collapsable={false}>
      <PressButton
        style={[
          styles.parentsButton,
          {
            width: parentControlSize,
            height: parentControlSize,
            borderRadius: parentControlSize / 2,
            opacity: webPhone ? 1 : 0.7,
          },
        ]}
        onPress={() => (headerCompact ? setHeaderSheetOpen(true) : openGearMenu())}
        reduceMotion={reduceMotion}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityLabel="Меню: трофеи и настройки для родителей"
        accessibilityState={{ expanded: headerCompact ? headerSheetOpen : gearMenu !== null }}
      >
        {UI_ICONS_AVAILABLE.settings ? (
          <Image
            source={pickPrimary(UI_ICONS.settings)}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: parentControlSize / 2,
            }}
            contentFit="cover"
            transition={200}
            priority="high"
            accessibilityIgnoresInvertColors
          />
        ) : (
          <Text style={{ fontSize: Math.round(parentControlSize * 0.5) }}>⚙️</Text>
        )}
      </PressButton>
    </View>
  );

  const rewardBody = (
    <>
      {!webPhone && <Text style={[styles.modalEmoji, { fontSize: r.s(64) }]}>🎁</Text>}
      <View style={[styles.rewardIntro, webPhone && { paddingHorizontal: 36 }]}>
        <Text style={[styles.modalTitle, { fontSize: webPhone ? (r.width < 350 ? 17 : 19) : r.s(24) }]}>С возвращением!</Text>
        <Text style={[styles.modalStreak, { fontSize: webPhone ? 15 : r.s(16) }]}>
          {streakModal.streak} {declOfDays(streakModal.streak)} подряд!
        </Text>
      </View>
      <View style={[styles.modalReward, webPhone && styles.rewardChip]}>
        {webPhone && <Text style={{ fontSize: 30 }}>🎁</Text>}
        <Text style={[styles.modalRewardText, { fontSize: webPhone ? 24 : r.s(28) },
          webPhone && { color: APP_THEME.textPrimary }]}>+{streakRewardTotal} ⭐</Text>
        {streakModal.doubled && (
          <Text style={[styles.modalDoubledBadge, { fontSize: r.s(14) }]}>×2</Text>
        )}
      </View>

      {webPhone && collectReward}
      {!streakModal.doubled && !subscriptionActive && (
        <TouchableOpacity
          style={[styles.modalDoubleButton, webPhone && styles.phoneDouble, streakModal.doubling && { opacity: 0.7 }]}
          onPress={handleDoubleStreakReward}
          disabled={streakModal.doubling}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Посмотреть видео и удвоить награду"
        >
          {streakModal.doubling ? (
            <ActivityIndicator color={webPhone ? APP_THEME.accentBlueDark : APP_THEME.white} />
          ) : (
            <>
              {UI_ICONS_AVAILABLE.ad ? (
                <Image
                  source={pickPrimary(UI_ICONS.ad)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: SIZES.radiusSm,
                    marginRight: 8,
                  }}
                  contentFit="cover"
                  transition={200}
                  priority="high"
                />
              ) : (
                <Text style={styles.modalDoubleEmoji}>🎬</Text>
              )}
              <Text style={[styles.modalDoubleText, webPhone && styles.phoneDoubleText]}>
                {webPhone ? 'Удвоить за видео' : `Посмотреть - получить +${streakModal.reward * 2} ⭐`}
              </Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {!webPhone && collectReward}
    </>
  );

  return (
    <ScreenBackground preset="menu" paused={!screenFocused} decorActive={screenFocused}>
      {/* Зимний снег (волна 5, 2026-12-08): декабрь-январь, слоем под всем меню.
          2026-12-10 (аудит QA-2): гейт фокусом - 16 бесконечных Animated.loop
          не должны тикать в замороженном меню под стеком игры; на анмаунте
          каждый Flakeling сам зовёт loop.stop(). Прочие декоры загейчены
          так же (paused/decorActive у ScreenBackground). */}
      {screenFocused && isSnowSeason(new Date().getMonth()) && <MenuSnow reduceMotion={reduceMotion} />}
      {/* Подсказка «👇 нажми сюда» - над первой категорией (показывается один раз,
          только на уровне категорий) */}
      {menuHint && view === 'categories' && (
        <View
          pointerEvents="none"
          accessible
          accessibilityLabel="Нажми сюда"
          style={{
            position: 'absolute',
            left: menuHint.x,
            top: menuHint.y,
            zIndex: 60,
          }}
        >
          <Animated.Text
            style={[
              styles.hintHand,
              {
                fontSize: menuHint.size,
                transform: [{ scale: reduceMotion ? 1 : hintPulse }],
              },
            ]}
          >
            👇
          </Animated.Text>
        </View>
      )}
      <SafeAreaView
        style={styles.safeArea}
        // Любое касание содержимого сбрасывает idle-«дыхание» и его отсчёт
        // (capture - до того, как Responder'ы скролла и кнопок заберут жест)
        onStartShouldSetResponderCapture={handleInteractionCapture}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            webPhone ? {
              paddingHorizontal: SIZES.paddingSm,
              paddingTop: 6,
              paddingBottom: phoneRsy ? 0 : 6,
            } : {
              paddingHorizontal: r.padding,
              paddingVertical: r.padding / 2,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.header,
              {
                marginBottom: headerMarginBottom,
                // Портрет-телефон: логотип и шестерёнка - в одну строку, без переноса
                flexWrap: headerCompact ? 'nowrap' : 'wrap',
              },
              // Резерв под BackButton: на телефонах/планшетах (< 1024) шапка
              // всегда несёт слева место под absolute-кнопку «Назад», которая
              // рендерится только на уровне «games» (ниже). Один и тот же
              // paddingLeft на обоих уровнях = шапка не прыгает при переходе
              // «категории → игры» и обратно (замер прыжка - в отчёте волны).
              // Десктопу (≥ 1024) место не нужно: там «Назад» - в gamesHeader.
              r.width < 1024 && { paddingLeft: backBtnReserve },
              webPhone && phoneLandscape && { paddingRight: backBtnReserve },
            ]}
          >
            {/* Телефон, главная (категории): шестерёнка слева в резерве под
                BackButton. Absolute - логотип не сдвигается. */}
            {gearOnLeft && (
              <View pointerEvents="box-none" style={styles.gearLeft}>
                {gearButton}
              </View>
            )}

            {/* Левая часть шапки: логотип + название. flexShrink 0 - блок не
                сжимается правой группой; при нехватке ширины переносится
                flexWrap'ом целиком (не обрезается). */}
            <View style={[styles.headerLeft, headerCompact && { flex: 1, flexShrink: 1, minWidth: 0 },
              webPhone && phoneLandscape && { justifyContent: 'center' }]}>
              {/* Логотип приложения (PNG-исходник - рисуется на градиенте).
                  Тап - на сайт Буквоша */}
              <TouchableOpacity
                onPress={HIDE_SITE_LINKS ? undefined : openBukvoshaSite}
                disabled={HIDE_SITE_LINKS}
                activeOpacity={0.7}
                accessibilityRole={HIDE_SITE_LINKS ? 'image' : 'link'}
                accessibilityLabel={HIDE_SITE_LINKS ? 'Буквоша' : 'Сайт Буквоша'}
                style={{ marginRight: headerGapSmall }}
              >
                <Image
                  source={MENU_LOGO}
                  style={{
                    width: headerEmojiSize * 1.6,
                    height: headerEmojiSize * 1.6,
                    // Логотип - прозрачный PNG: подложка не нужна (иначе бежевый квадрат за котом)
                    backgroundColor: 'transparent',
                  }}
                  contentFit="contain"
                  transition={200}
                  priority="high"
                  accessibilityIgnoresInvertColors
                />
              </TouchableOpacity>
              <View style={[{ marginRight: headerGapSmall, flexShrink: 1 }, r.isWeb && styles.brandPanel]}>
                {/* «Буквоша» - по букве своим цветом; контейнер читается
                    VoiceOver'ом целиком (accessibilityLabel «Буквоша»), а не по буквам */}
                <View
                  accessible
                  accessibilityRole="text"
                  accessibilityLabel="Буквоша"
                  style={{ flexDirection: 'row' }}
                >
                  {TITLE_LETTERS.map(({ letter, color }, i) => r.isWeb ? (
                    <Reanimated.Text
                      key={letter}
                      style={[
                        SKY_HEADING,
                        { fontSize: titleSize, color },
                        screenFocused && !reduceMotion && {
                          ...LOGO_WAVE,
                          animationDelay: 1100 + i * 95,
                        },
                      ]}
                    >
                      {letter}
                    </Reanimated.Text>
                  ) : (
                    <Text
                      key={letter}
                      style={[
                        styles.title,
                        textShadowStyle(0, 1, 3, APP_THEME.overlayDeep),
                        { fontSize: titleSize, color },
                      ]}
                    >
                      {letter}
                    </Text>
                  ))}
                </View>
                <Text
                  style={[styles.subtitle, SKY_HEADING, r.isWeb && themeMode === 'night' && { color: APP_THEME.sloganWarm },
                    { fontSize: subtitleSize }, r.isWeb && headerCompact && { fontSize: 12, textAlign: 'center' }]}
                  numberOfLines={r.isWeb && headerCompact ? 2 : 1}
                  ellipsizeMode="tail"
                >
                  От буквы к слову - играя!
                </Text>
              </View>
            </View>

            {/* Правая группа action-кнопок (блок B, menu2): прижата к правому
                краю шапки, единый gap (actionsGap). Порядок прежний:
                [⭐ счётчик] [🎬 видео] [⚙️ родители] [🎵 музыка] - «Музыка»
                крайней справа, как во всех шапках игр. */}
            <View
              style={[styles.headerActions, { gap: actionsGap }]}
            >
              {/* Переключатель языка РУ ↔ EN (главный экран и категории) */}
              {!headerCompact && <LanguageSwitch current={lang} />}

              {/* Бейдж звёзд - с bounce-анимацией при изменении.
                  Прозрачный фон: это информация, а не кнопка (1.4);
                  minHeight 44 - строка группы по детской высоте тапа */}
              <Animated.View
                style={[
                  styles.starsBadge,
                  headerCompact && { display: 'none' },
                  {
                    paddingHorizontal: starsBadgePaddingH,
                    paddingVertical: starsBadgePaddingV,
                    minHeight: 44,
                    transform: [{ scale: starsBounce }],
                  },
                ]}
              >
                <Text style={[styles.starsText, SKY_LETTER, r.isWeb && themeMode === 'night' && { color: APP_THEME.goldTextDark }, { fontSize: starsBadgeTextSize }]}>⭐ {stars}</Text>
              </Animated.View>

              {/* Глобус - переход на сайт Буквоша (только главный экран) */}
              <TouchableOpacity
                onPress={openBukvoshaSite}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={[
                  { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
                  (headerCompact || HIDE_SITE_LINKS) && { display: 'none' },
                ]}
                accessibilityRole="link"
                accessibilityLabel="Сайт Буквоша"
              >
                <Text style={{ fontSize: starsBadgeTextSize }}>🌐</Text>
              </TouchableOpacity>

              {/* Кнопка +5 ⭐ за видео - детская, заметная: 52 px, opacity 1
                  (в кулдауне - приглушение 0.6, размер тот же). Пружинка
                  нажатия - PressButton (damping 14 / stiffness 320, как в
                  играх); reduceMotion - мгновенно */}
              {!subscriptionActive && !headerCompact && (
              <Animated.View
                style={{
                  opacity: adRewardAvailable ? 1 : 0.6,
                  transform: [{ scale: adBreathScale }],
                }}
              >
                <PressButton
                  style={[
                    styles.adButton,
                    {
                      width: adRewardAvailable
                        ? videoControlSize
                        : Math.round(videoControlSize * 1.6),
                      height: videoControlSize,
                      borderRadius: videoControlSize / 2,
                      backgroundColor: adRewardAvailable
                        ? APP_THEME.accentPurple
                        : APP_THEME.surfaceMuted,
                    },
                  ]}
                  onPress={handleAdReward}
                  // В кулдауне кнопка просто не нажимается (2026-11-11):
                  // никаких модалок «подожди» - тап по disabled глушится RNW/RN.
                  disabled={adBusy || !adRewardAvailable}
                  reduceMotion={reduceMotion}
                  accessibilityState={{ disabled: adBusy || !adRewardAvailable }}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityLabel={
                    adRewardAvailable
                      ? 'Посмотреть видео, получить 5 звёзд'
                      : `Кнопка видео недоступна, следующая награда через ${formatShortTimer(adRewardRemainingMs)}`
                  }
                >
                  {adBusy ? (
                    <ActivityIndicator color={APP_THEME.white} size="small" />
                  ) : adRewardAvailable ? (
                    UI_ICONS_AVAILABLE.ad ? (
                      <Image
                        source={pickPrimary(UI_ICONS.ad)}
                        style={{
                          width: '100%',
                          height: '100%',
                          borderRadius: videoControlSize / 2,
                        }}
                        contentFit="cover"
                        transition={200}
                        priority="high"
                        accessibilityIgnoresInvertColors
                      />
                    ) : (
                      <Text style={{ fontSize: Math.round(videoControlSize * 0.5) }}>🎬</Text>
                    )
                  ) : (
                    <Text
                      style={{
                        fontSize: Math.round(videoControlSize * 0.4),
                        fontWeight: 'bold',
                        color: APP_THEME.textMuted,
                      }}
                    >
                      ⏳ {formatShortTimer(adRewardRemainingMs)}
                    </Text>
                  )}
                </PressButton>
              </Animated.View>
              )}

              {/* Задание дня (2026-12-09): маленькая иконка в шапке на
                  широких экранах. Тап - игра дня с буквой дня (daily=1);
                  выполнено сегодня - ✅ вместо 📅. На телефонах задание
                  живёт в меню шестерёнки (шторка/список) - шапка не растёт. */}
              {!phoneRole && (
                <TouchableOpacity
                  onPress={() => {
                    playSfx('click');
                    // Href-типизация expo-router не выводит union четырёх
                    // статических маршрутов - сужаем руками (маршрут
                    // собирает только dailyTaskRoute(), буква валидируется
                    // и игрой, и markDailyTaskDone)
                    router.push(dailyTaskRoute() as Href);
                  }}
                  activeOpacity={0.7}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' }}
                  accessibilityRole="button"
                  accessibilityLabel={dailyDone ? 'Задание дня выполнено' : 'Задание дня'}
                >
                  <Text style={{ fontSize: starsBadgeTextSize }}>{dailyDone ? '✅' : '📅'}</Text>
                </TouchableOpacity>
              )}

              {/* Кнопка настроек - родительская («взрослая»): 40 px, приглушённая;
                  пружинка нажатия - PressButton (общая с 🎬). Широкий экран - выпадающий
                  список (трофеи, родители); телефон в портрете - шторка HeaderSheet.
                  На телефоне/категориях кнопка уже слева (gearOnLeft); на телефоне/играх скрыта. */}
              {!phoneRole && gearButton}

              {/* Музыка всего приложения - та же кнопка с тем же дефолтным размером,
                  что в шапках игр (волна «Меню» B: раньше в меню был свой размер
                  44 → 40 px на 844/1024 против 48 в играх); opacity 0.85 - меню.
                  Пружинку нажатия не добавляем: MusicButton - общий компонент
                  всех экранов, в играх он тоже без неё (паттерн прошлых волн). */}
              {!headerCompact && (
                <View style={{ opacity: 0.85 }}>
                  <MusicButton hideOnPhone />
                </View>
              )}
            </View>

            {/* Уровень «игры» на телефоне/планшете: «Назад» - слева от логотипа
                (решение владельца 2026-11-10). Absolute, layout шапки не сдвигает:
                на том же уровне строки логотипа (первая строка flexWrap-шапки),
                прижата к левому краю; left: 0 внутри scrollContent - это уже
                отступ r.padding (native 12 / web 24) от края вьюпорта, не 0.
                Десктопу (≥ 1024) остаётся центрированная кнопка в gamesHeader.
                Тап-зона 44+ у самого BackButton (hitSlop 12). */}
            {view === 'games' && r.width < 1024 && (
              <View
                pointerEvents="box-none"
                style={{ position: 'absolute', left: 0, zIndex: 50 }}
              >
                <BackButton
                  noBack
                  label="Назад к категориям"
                  onPress={handleBackToCategories}
                />
              </View>
            )}
          </View>

          {/* ─── Двухуровневое меню: категории → игры ──────── */}
          <View style={[styles.body, { maxWidth: menuMaxWidth, alignSelf: 'center', flex: 1 }]}>
            {/* Уровень 1: категории - flex-ряды заполняют всё пространство */}
            <Reanimated.View
              style={[
                StyleSheet.absoluteFill,
                categoriesStyle,
                // pointerEvents в style: props-вариант с RN 0.81 deprecated и сыпет
                // предупреждение в консоль на каждом рендере
                { pointerEvents: view === 'categories' ? 'auto' : 'none' },
              ]}
            >
              <View
                ref={categoriesFillRef}
                collapsable={false}
                style={[
                  styles.categoriesFill,
                  { paddingHorizontal: categoryPadX, paddingVertical: categoryPadY },
                  categorySizing && { justifyContent: 'center' },
                ]}
                onLayout={onCatAreaLayout}
              >
                {categoryRows.map((row, rowIndex) => (
                  <View
                    key={row[0].label}
                    style={[
                      styles.categoryRow,
                      categorySizing && {
                        flex: undefined,
                        height: categorySizing.buttonH,
                        justifyContent: 'center',
                      },
                      // Одиночная карточка в неполном ряду гибкой раскладки:
                      // flex:1 растягивает её во всю ширину - «пустой баннер».
                      // Сужаем до половины ряда и центрируем (проверено
                      // живьём 2026-12-09 на карточке «Задание дня»).
                      !categorySizing && !singleColumn && categoryPerRow === 2 && row.length === 1 && {
                        justifyContent: 'center',
                      },
                    ]}
                  >
                    {row.map((entry, entryIndex) => {
                      const isFirstCard = rowIndex === 0 && entryIndex === 0;
                      // Одиночная карточка в неполном ряду гибкой раскладки:
                      // фиксируем ОБА размера - CategoryButton переходит в
                      // fixed-режим только с шириной И высотой (иначе
                      // возвращается к flex:1 = вся ширина ряда).
                      const singleFlexCard =
                        !categorySizing && !singleColumn && categoryPerRow === 2 && row.length === 1;
                      const singleFlexRows = Math.ceil(menuEntries.length / categoryPerRow);
                      const singleFlexW = Math.max(
                        140,
                        Math.floor(catArea.w / 2) - CATEGORY_GAP,
                      );
                      const singleFlexH = Math.max(
                        120,
                        Math.floor(
                          (catArea.h - (singleFlexRows - 1) * CATEGORY_GAP) / singleFlexRows,
                        ),
                      );
                      const button = (
                        <CategoryButton
                          key={entry.label}
                          category={entry}
                          giftCount={delivered && entry.gameIds.length
                            ? gamesInOrder(entry.gameIds).filter(game => delivered.includes(game.route.slice(1))).length
                            : undefined}
                          onPress={() => handleEntryPress(entry)}
                          isLocked={
                            entry.gameId
                              ? !unlockedLoading && !subscriptionActive && unlocked[entry.gameId] === false
                              : false
                          }
                          // 2026-12-11 (QA-3, RuStore): игры-пустышки показывают замок
                          isWip={!!entry.gameId && isWipGame(entry.gameId)}
                          // Телефонная роль: карточки фиксированного размера из
                          // categorySizing (горизонтальная раскладка «как игры»);
                          // планшет/десктоп (и до первого замера) - undefined:
                          // CategoryButton растягивается flex'ом, как раньше.
                          width={singleFlexCard ? singleFlexW : categorySizing?.buttonW}
                          height={singleFlexCard ? singleFlexH : categorySizing?.buttonH}
                          labelSize={
                            webPhone && !categorySizing
                              ? entry.label.length > 16
                                ? (phoneLandscape ? 16 : r.width < 360 ? 13 : 14)
                                : (phoneLandscape ? 20 : 18)
                              : categorySizing
                              ? Math.round(
                                  categorySizing.labelSize *
                                    (entry.label.length > 16 ? 0.68 : 1),
                                )
                              : entry.label.length > 16
                                ? r.isWeb
                                  ? Math.round(18 * webScale)
                                  : r.s(r.isSmall ? 13 : 16)
                                : undefined
                          }
                          isWeb={r.isWeb}
                          phoneCard={webPhone}
                          isSmall={r.isSmall}
                          isTablet={r.isTablet}
                          webScale={webScale}
                          rsScale={r.scale}
                          reduceMotion={reduceMotion}
                          idleActive={idleWave && view === 'categories'}
                          idleDelayMs={
                            (rowIndex * categoryPerRow + entryIndex) *
                            CATEGORY_BREATH_STEP_MS
                          }
                          idleCycleMs={MENU_BREATH_CYCLE_MS}
                          idleMaxScale={categoryBreathMax}
                          attachedCat={webPhone ? undefined : MENU_CATS[rowIndex * categoryPerRow + entryIndex]}
                        />
                      );
                      // Обёртка первой карточки - для позиционирования подсказки 👇.
                      // flex: 1 обязателен в гибкой раскладке: в ряду categoryRow все
                      // карточки делят ширину поровну (CategoryButton растягивается
                      // своим flex: 1 внутри), а обёртка без flex сжималась по
                      // контенту - «Учимся» была полоской ~30 px на всех экранах
                      // (регрессия 1.3, коммит 7c06e7f). В фикс-раскладке обёртка
                      // тоже держит размер карточки.
                      // Обёртка одинаковая у всех карточек (раньше фикс-размер был
                      // только у первой - остальные съезжали, см. раскладку 2×2)
                      return (
                        <View
                          key={`cat-${entry.label}`}
                          ref={isFirstCard ? firstCardRef : undefined}
                          collapsable={false}
                          style={[
                            { flex: 1 },
                            categorySizing && {
                              flex: undefined,
                              width: categorySizing.buttonW,
                              height: categorySizing.buttonH,
                            },
                          ]}
                        >
                          {button}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </Reanimated.View>

            {/* Уровень 2: игры выбранной категории */}
            <Reanimated.View
              style={[
                StyleSheet.absoluteFill,
                gamesStyle,
                { pointerEvents: view === 'games' ? 'auto' : 'none' },
              ]}
            >
              <View style={[styles.gamesWrap, webPhone && { paddingHorizontal: 0, paddingVertical: 0 }]}
                accessibilityLabel={`${activeCategory}, игры`}>
                {/* Десктоп (≥ 1024): шапка с «Назад» и заголовком категории - как была.
                    Телефон/планшет (< 1024): шапки нет (решение владельца 2026-11-10) -
                    «Назад» уехало к строке логотипа (см. absolute BackButton в шапке),
                    заголовок категории убран; освободившаяся высота уходит сетке игр. */}
                {r.width >= 1024 && (
                  <View style={styles.gamesHeader}>
                    {/* Та же кнопка назад, что на игровых экранах (router.back() не зовётся - переход уровня меню) */}
                    <BackButton
                      noBack
                      label="Назад к категориям"
                      onPress={handleBackToCategories}
                    />
                    <ColoredWord
                      text={`${activeCategoryEmoji} ${activeCategory}`}
                      style={[
                        styles.gamesTitle,
                        { fontSize: r.s(r.isSmall ? 20 : r.isTablet ? 26 : 24) },
                      ]}
                      withShadow
                    />
                    {/* Спейсер: заголовок центрируется относительно всей шапки, а не остатка */}
                    <View style={{ width: backBtnSize }} />
                  </View>
                )}
                {/* Площадь измеряется без баннера (AdBanner - сиблинг вне Scroll),
                    кнопки растягиваются ровно на неё → ничего не обрезается */}
                <View ref={gamesGridRef} style={styles.gamesGrid} onLayout={onGamesAreaLayout}>
                  {gamesScrollMode ? (
                    phoneLandscape ? (
                      /* Телефон в ландшафте: одна строка плиток с горизонтальной прокруткой
                         (крупные плитки, не сжимаем до нечитаемых) */
                      <MenuScroller
                        key={`x-${activeCategory}`}
                        axis="x"
                        pageByScreen={webPhone}
                        reduceMotion={reduceMotion}
                        style={{ width: '100%', height: gamesArea.h }}
                        contentContainerStyle={[styles.gamesScrollRow, webPhone && { paddingHorizontal: 0 }]}
                      >
                        {activeCategoryGames.map(renderGameButton)}
                      </MenuScroller>
                    ) : (
                      /* Телефон в портрете: одна колонка плиток с вертикальной прокруткой */
                      <MenuScroller
                        key={`y-${activeCategory}`}
                        axis="y"
                        pageByScreen={webPhone}
                        reduceMotion={reduceMotion}
                        style={{ width: '100%', height: gamesArea.h }}
                        contentContainerStyle={[styles.gamesScrollGrid, webPhone && { paddingVertical: 0 }]}
                      >
                        {activeCategoryGames.map(renderGameButton)}
                      </MenuScroller>
                    )
                  ) : (
                    gamesSizing && (
                      <View style={styles.buttonsRow}>
                        {activeCategoryGames.map(renderGameButton)}
                      </View>
                    )
                  )}
                </View>
              </View>
            </Reanimated.View>
          </View>
        </ScrollView>

        {/* ─── Баннер внизу (только на вебе) ───────────── */}
        {headerCompact && (
          <HeaderSheet
            visible={headerSheetOpen}
            reduceMotion={reduceMotion}
            title="Настройки"
            onClose={() => setHeaderSheetOpen(false)}
            footer={
              <Text style={{ fontSize: 20, fontWeight: 'bold', color: APP_THEME.textPrimary }}>
                ⭐ Звёзды: {stars}
              </Text>
            }
          >
            <SheetRow
              icon={
                musicOn ? (
                  UI_ICONS_AVAILABLE.musicOn ? (
                    <Image source={UI_ICONS.musicOn} style={{ width: 44, height: 44 }} contentFit="contain" accessibilityIgnoresInvertColors />
                  ) : (
                    <Text style={{ fontSize: 28 }}>🎵</Text>
                  )
                ) : UI_ICONS_AVAILABLE.musicOff ? (
                  <Image source={UI_ICONS.musicOff} style={{ width: 44, height: 44 }} contentFit="contain" accessibilityIgnoresInvertColors />
                ) : (
                  <Text style={{ fontSize: 28 }}>🔇</Text>
                )
              }
              label={musicOn ? 'Музыка: включена' : 'Музыка: выключена'}
              onPress={() => {
                playSfx('click');
                setMusicOn(!musicOn);
              }}
            />
            {themeToggleRow}
            <SheetRow
              icon={<Text style={{ fontSize: 28 }}>🔤</Text>}
              label="Версия алфавита"
              right={<LanguageSwitch current={lang} />}
              onPress={() => setLang(lang === 'ru' ? 'en' : 'ru')}
            />
            {!subscriptionActive && (
              <SheetRow
                icon={
                  UI_ICONS_AVAILABLE.ad ? (
                    <Image
                      source={pickPrimary(UI_ICONS.ad)}
                      style={{ width: 44, height: 44, borderRadius: 22 }}
                      contentFit="cover"
                      accessibilityIgnoresInvertColors
                    />
                  ) : (
                    <Text style={{ fontSize: 28 }}>🎬</Text>
                  )
                }
                label={adRewardAvailable ? 'Видео: +5 ⭐' : `Видео через ${formatShortTimer(adRewardRemainingMs)}`}
                disabled={adBusy || !adRewardAvailable}
                onPress={() => {
                  setHeaderSheetOpen(false);
                  handleAdReward();
                }}
              />
            )}
            {!HIDE_SITE_LINKS && (
              <SheetRow
                icon={
                  <Image
                    source={MENU_LOGO}
                    style={{ width: 44, height: 44 }}
                    contentFit="contain"
                    accessibilityIgnoresInvertColors
                  />
                }
                label="Сайт Буквоша"
                onPress={openBukvoshaSite}
              />
            )}
            <SheetRow
              icon={<Text style={{ fontSize: 28 }}>{dailyDone ? '✅' : '📅'}</Text>}
              label={dailyDone ? 'Задание дня ✓' : 'Задание дня'}
              onPress={() => {
                setHeaderSheetOpen(false);
                router.push(dailyTaskRoute() as never);
              }}
            />
            {lang === 'ru' && petAvailable() && (
              <SheetRow icon={<Text style={{ fontSize: 28 }}>📬</Text>}
                label="Почта котёнка" onPress={petRoom} />
            )}
            {/* Путь Буквоши: карта кампании «33 буквы - 33 остановки» (RU),
                переехала сюда из карточки категорий (решение владельца) */}
            {lang === 'ru' && (
              <SheetRow
                icon={<Text style={{ fontSize: 28 }}>🗺️</Text>}
                label="Путь Буквоши"
                onPress={() => {
                  setHeaderSheetOpen(false);
                  // Типы маршрутов генерируются экспортом; до первой сборки
                  // после добавления '/journey' в .expo/types их ещё нет.
                  router.push('/journey' as Href);
                }}
              />
            )}
            <SheetRow
              icon={<Text style={{ fontSize: 28 }}>🏆</Text>}
              label="Трофеи"
              onPress={() => {
                setHeaderSheetOpen(false);
                schedule(handleTrophiesPress, 350); // после закрытия шторки
              }}
            />
            <SheetRow
              icon={
                UI_ICONS_AVAILABLE.settings ? (
                  <Image
                    source={pickPrimary(UI_ICONS.settings)}
                    style={{ width: 44, height: 44, borderRadius: 22 }}
                    contentFit="cover"
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <Text style={{ fontSize: 28 }}>⚙️</Text>
                )
              }
              label="Для родителей"
              onPress={() => {
                setHeaderSheetOpen(false);
                router.push('/parents');
              }}
            />
          </HeaderSheet>
        )}
        {/* Широкий экран: выпадающий список кнопки ⚙️ - те же строки, что в шторке */}
        <HeaderDropdown
          visible={gearMenu !== null}
          anchor={gearMenu}
          onClose={() => setGearMenu(null)}
        >
          {themeToggleRow}
          <SheetRow
            icon={<Text style={{ fontSize: 28 }}>{dailyDone ? '✅' : '📅'}</Text>}
            label={dailyDone ? 'Задание дня ✓' : 'Задание дня'}
            onPress={() => {
              setGearMenu(null);
              router.push(dailyTaskRoute() as never);
            }}
          />
          {lang === 'ru' && petAvailable() && (
              <SheetRow icon={<Text style={{ fontSize: 28 }}>📬</Text>}
                label="Почта котёнка" onPress={petRoom} />
            )}
            {/* Путь Буквоши: карта кампании «33 буквы - 33 остановки» (RU),
              переехала сюда из карточки категорий (решение владельца) */}
          {lang === 'ru' && (
            <SheetRow
              icon={<Text style={{ fontSize: 28 }}>🗺️</Text>}
              label="Путь Буквоши"
              onPress={() => {
                setGearMenu(null);
                // Типы маршрутов генерируются экспортом; до первой сборки
                // после добавления '/journey' в .expo/types их ещё нет.
                router.push('/journey' as Href);
              }}
            />
          )}
          <SheetRow
            icon={<Text style={{ fontSize: 28 }}>🏆</Text>}
            label={dailyGiftAvailable ? 'Трофеи 🎁' : 'Трофеи'}
            onPress={() => {
              setGearMenu(null);
              schedule(handleTrophiesPress, 350); // после закрытия списка
            }}
          />
          <SheetRow
            icon={
              UI_ICONS_AVAILABLE.settings ? (
                <Image
                  source={pickPrimary(UI_ICONS.settings)}
                  style={{ width: 44, height: 44, borderRadius: 22 }}
                  contentFit="cover"
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <Text style={{ fontSize: 28 }}>⚙️</Text>
              )
            }
            label="Для родителей"
            onPress={() => {
              setGearMenu(null);
              router.push('/parents');
            }}
          />
        </HeaderDropdown>
        {phoneRsy && (
          <View style={[styles.rsyArea, { height: phoneRsyH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={320} height={50} blockId={RSY_PHONE_ID} />
          </View>
        )}
        {desktopRsy && (
          <View style={[styles.rsyArea, { height: rsyAreaH }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}
        {r.isWeb && !r.isMobilePhone && !desktopRsy && <AdBanner height={bannerHeight} />}

        {/* Маскот-картинка на простое (волна 5, 2026-12-08): монтируется
            ТОЛЬКО когда ребёнок замер ≥9 с (mascotIdle) - над активным
            содержимым не висит, любое касание (markInteraction) убирает
            мгновенно. Позы - картинки владельца (assets/images/mascot/),
            «приходит посмотреть, что случилось»: кольца-привет + быстрая
            проходка поз → медленное дыхание. Молча. Над РСЯ-полосой/баннером. */}
        {!r.isWeb && mascotIdle && (
          <MenuMascot
            key="menu-mascot"
            visible
            size={r.isMobilePhone ? r.s(64) : r.s(96)}
            right={r.s(12)}
            bottom={(phoneRsy ? phoneRsyH : bannerHeight) + r.s(12)}
            reduceMotion={reduceMotion}
          />
        )}

        {/* Трофеи на телефоне - модалкой (как шестерёнка в портрете - HeaderSheet) */}
        <Modal
          visible={trophiesOpen}
          animationType={r.isWeb && reduceMotion ? 'none' : 'fade'}
          onRequestClose={() => setTrophiesOpen(false)}
          statusBarTranslucent
        >
          <TrophiesScreen embedded onClose={() => setTrophiesOpen(false)} />
        </Modal>

        <PremiumLockModal
          visible={lockModal.visible}
          gameId={lockModal.gameId}
          gameTitle={lockModal.gameTitle}
          currentStars={stars}
          onClose={() => setLockModal((prev) => ({ ...prev, visible: false }))}
          onUnlocked={handleUnlockSuccess}
          onStarsChanged={setStars}
        />

        <Modal
          visible={streakModal.visible}
          transparent
          animationType={r.isWeb && reduceMotion ? 'none' : 'fade'}
          onRequestClose={streakModal.doubling ? undefined : closeStreakModal}
        >
          <View style={styles.modalOverlay}>
            <Animated.View style={[
              styles.modalCard,
              webPhone && styles.phoneReward,
              !(r.isWeb && reduceMotion) && { transform: [{ scale: streakScale }] },
            ]}>
              {webPhone && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Закрыть награду"
                  disabled={streakModal.doubling}
                  onPress={closeStreakModal}
                  style={styles.rewardClose}
                >
                  <Text style={{ fontSize: 21, color: APP_THEME.textPrimary }}>✕</Text>
                </TouchableOpacity>
              )}
              {webPhone ? (
                <ScrollView style={styles.rewardScroll} contentContainerStyle={styles.rewardContent}>
                  {rewardBody}
                </ScrollView>
              ) : rewardBody}
            </Animated.View>
          </View>
        </Modal>
      </SafeAreaView>
      {giftGame && delivered && view === 'games' && (
        <GiftPreview
          game={giftGame}
          games={gamesInOrder(activeCategoryGames)}
          delivered={delivered}
          reduceMotion={reduceMotion}
          loading={unlockedLoading}
          locked={!subscriptionActive && unlocked[giftGame.id] === false}
          onChange={setGiftGame}
          onClose={() => setGiftGame(null)}
          onPlay={() => { setGiftGame(null); handleGamePress(giftGame); }}
        />
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  rsyArea: { alignItems: 'center', justifyContent: 'center' },

  safeArea: { ...SCREEN_STYLES.safeArea },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    // Левая часть (логотип + название) + правая группа (marginLeft: 'auto').
    // Было justifyContent: 'center' - action-кнопки «плыли» по центру
    // (замер 844×390: правый край «Музыки» в 109 px от края шапки,
    // на 1024×768 - в 229 px; блок B волны menu2 2026-11-16).
    justifyContent: 'flex-start',
    // Страховка z-order (2026-11-10): любое содержимое уровней меню всегда
    // ПОД шапкой (RNW View - position: relative по умолчанию, zIndex работает).
    // Модалки (RN Modal) живут вне этой плоскости и не затрагиваются.
    zIndex: 100,
  },
  gearLeft: {
    // Левый угол шапки на телефоне (главная/категории): absolute, без сдвига логотипа.
    // left: 0 попадает в paddingLeft шапки (резерв BackButton, 52–60 px).
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    zIndex: 101,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    // 2026-11-25: на телефоне в портрете строка из 4–5 кнопок (в EN - ещё
    // и RU/EN-переключатель) бывает шире контейнера: без переноса крайняя
    // справа «Музыка» уходила за отступ scrollContent и обрезалась экраном.
    // flexWrap переносит кнопку ЦЕЛИКОМ на вторую строку, flex-end держит
    // её у правого края; вертикальный зазор даёт инлайн-гэп (actionsGap).
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    // Прижим группы к правому краю шапки (блок B): авто-отступ съедает
    // весь свободный остаток строки. gap задаётся инлайн (actionsGap -
    // телефонный компакт против планшетного).
    marginLeft: 'auto',
  },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  brandPanel: {
    backgroundColor: APP_THEME.glassSolid,
    borderRadius: SIZES.radiusLg,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingXs,
    alignItems: 'center',
  },
  hintHand: {
    lineHeight: 44,
    letterSpacing: -2,
  },
  subtitle: {
    // Слоган - тёплый шоколадный (решение владельца; 4.71:1 на верхней
    // точке градиента, было 3.38:1 у серого textSecondary)
    color: APP_THEME.sloganWarm,
    marginTop: 1,
  },
  starsBadge: {
    // Прозрачный: счётчик - информация, а не кнопка (1.4).
    // minHeight 44 задаётся инлайн (строка группы по детской высоте тапа).
    justifyContent: 'center',
    alignItems: 'center',
  },
  starsText: {
    fontWeight: 'bold',
    color: APP_THEME.starDark,
  },

  adButton: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },

  parentsButton: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },

  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'stretch',
    flexWrap: 'wrap',
    alignSelf: 'center',
  },

  // Лента горизонтального скролла (мобильный запасной расклад): плитки в ряд,
  // вертикально по центру, с отступами от краёв
  gamesScrollRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingSm,
  },
  gamesScrollGrid: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
  },

  // ─── Двухуровневое меню ─────────────────────────────────
  body: {
    flex: 1,
    width: '100%',
    // Клиппинг слоёв уровней (2026-11-10): категории/игры - absoluteFill-слои,
    // при переходе сдвигаются (±80) и без overflow вылетали за пределы тела -
    // в т.ч. визуально «за шапку» (плитка появления поверх шапки уровня/заголовка).
    // «Дыхание» не обрезается: рост карточки на пике ±2–4 px против
    // вертикальных/горизонтальных отступов категории ≥ 12–16 px от краёв тела.
    overflow: 'hidden',
  },
  // Уровень 1: категории растягиваются по всему пространству (2×2 flex-рядов)
  categoriesFill: {
    flex: 1,
    paddingHorizontal: CATEGORY_CAT_ROOM,
    paddingVertical: CATEGORY_CAT_ROOM,
    gap: CATEGORY_GAP,
  },
  categoryRow: {
    flex: 1,
    flexDirection: 'row',
    gap: CATEGORY_GAP,
  },
  // Уровень 2: шапка категории + сетка игр, заполняющая остаток высоты
  gamesWrap: {
    flex: 1,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    gap: CATEGORY_GAP,
  },
  gamesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  gamesTitle: {
    flex: 1,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  gamesGrid: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    paddingHorizontal: 24,
    paddingVertical: 22,
    backgroundColor: APP_THEME.surface,
    borderRadius: 28,
    alignItems: 'center',
    width: '90%',
    maxWidth: 440,
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowXl,
  },
  modalEmoji: { fontSize: 64, marginBottom: 6 },
  phoneReward: {
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingMd,
    maxHeight: '94%',
    maxWidth: 380,
  },
  rewardScroll: { width: '100%', flexGrow: 0 },
  rewardContent: { alignItems: 'center' },
  rewardIntro: { alignItems: 'center' },
  rewardClose: {
    position: 'absolute', top: SIZES.paddingSm, left: SIZES.paddingSm, zIndex: 1,
    width: 44, height: 44, borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surfaceLight, alignItems: 'center', justifyContent: 'center',
  },
  rewardChip: {
    borderRadius: SIZES.radiusRound, gap: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs, paddingHorizontal: SIZES.paddingMd, marginBottom: SIZES.paddingSm,
  },
  phoneCollect: { width: '96%', marginVertical: SIZES.paddingSm },
  phoneDouble: {
    width: '96%', marginBottom: SIZES.paddingXs, minHeight: 46,
    paddingVertical: SIZES.paddingXs, borderRadius: SIZES.radiusRound, borderWidth: 2,
    borderColor: APP_THEME.accentBlueDark, backgroundColor: APP_THEME.surface,
  },
  phoneDoubleText: { color: APP_THEME.accentBlueDark, fontSize: 16 },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginBottom: 4,
  },
  modalStreak: {
    fontSize: 16,
    color: APP_THEME.textSecondary,
    marginBottom: 12,
  },
  modalReward: {
    backgroundColor: APP_THEME.surfaceLight,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: SIZES.radiusLg,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalRewardText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: APP_THEME.starDark,
  },
  modalDoubledBadge: {
    fontSize: 14,
    fontWeight: 'bold',
    // Контраст (2026-12-04): тёмный на зелёном бейдже (правило 5)
    color: APP_THEME.textDark,
    backgroundColor: APP_THEME.accentGreen,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 10,
    overflow: 'hidden',
  },

  modalDoubleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentPurple,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: SIZES.radiusLg,
    marginBottom: 10,
    width: '100%',
    ...SIZES.shadowMd,
  },
  modalDoubleEmoji: {
    fontSize: 22,
    marginRight: 8,
  },
  modalDoubleText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: APP_THEME.white,
    flexShrink: 1,
  },

  modalButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
});
