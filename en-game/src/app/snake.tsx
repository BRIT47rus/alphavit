/**
 * Змейка - «Собери слово» 🐍
 *
 * Упрощённая змейка для детей 2–7 лет: без смерти, без стен (wrap-around),
 * медленный ход. Змейка собирает буквы загаданного слова ПО ОЧЕРЕДИ:
 * первая буква уже «в животе», на холсте появляется следующая.
 * Съел все - карточка с картинкой слова, озвучка и +2 ⭐, потом новое слово.
 *
 * Платформы: iOS / Android / Web (Яндекс Игры).
 * Управление: УДЕРЖАНИЕ касания по холсту (палец/ЛКМ) - змейка рулится
 * к точке касания непрерывно, пока держишь; на вебе также зажатая ПКМ.
 * Направление - по вектору «голова → точка», 8 секторов (диагонали есть),
 * поэтому за счёт непрерывного руления змейка идёт в любую из 360°.
 * Разворот на 180° мгновенно - запрещён.
 */
import { Speech } from '../utils/speech';
import { hasUserGesture } from '../utils/firstGesture';
import ScreenBackground from '../components/ScreenBackground';
import Confetti from '../components/study/Confetti'; // 2.5: общий конфетти из «Алфавита»
import { MENU_DECOR } from '../utils/menuDecor';
import { pickVariant } from '../utils/pickVariant';
import { SNAKE_STYLES as styles } from '../components/snake/snakeStyles';
import LightningCube from '../components/snake/LightningCube';
import EventPanelPlaceholder from '../components/snake/EventPanelPlaceholder';
import SnakeWinCard from '../components/snake/SnakeWinCard';
import SnakeBonusModal from '../components/snake/SnakeBonusModal';
import SnakeTopBar from '../components/snake/SnakeTopBar';
// Этап 5: дочерние компоненты холста разнесены в src/components/snake/*
// (содержимое 1:1, имена/пропсы не менялись)
import { SnakeSegment, TrailDot } from '../components/snake/SnakeSegment';
import BackgroundFx from '../components/snake/BackgroundFx';
import { CatSprite, EventCubeSprite, FriendSnakeSprite, ObstacleSprite } from '../components/snake/BoardSprites';
import {
  BombSprite,
  DogSprite,
  SpriteOutro,
  StarBonus,
} from '../components/snake/BonusSprites';
import LetterEatBurst from '../components/snake/LetterEatBurst';
import DiscoBackdrop from '../components/common/DiscoBackdrop';
import EventCard from '../components/snake/EventCard';
import { cellOfPx, distancePx, segmentBlocked, stepAway, stepToward } from '../utils/snakeChase';
import { burstLifetimeMs } from '../utils/snakeBurstEmoji';
import { PortalSprite } from '../components/snake/PortalSprite';
import { HeartFly, TargetLetter } from '../components/snake/TargetLetter';
import { EatSpark, SplashEffect } from '../components/snake/SparkFx';
import { EdgeLetterArrow, GuidelineDots, HintArrow } from '../components/snake/Hints';
import Joystick from '../components/snake/Joystick';
import { BoardToast, StreakToast } from '../components/snake/Toasts';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
// expo-image: облака/силуэт/подсказка/летящая звезда без «дыр»
import { Image } from 'expo-image';
import {
  View,
  Text,
  Platform,
  StyleSheet,
  SafeAreaView,
  PanResponder,
} from 'react-native';
import type { GestureResponderEvent, ViewStyle } from 'react-native';import Animated, {
  type SharedValue,
  useSharedValue,
  useAnimatedStyle,
  useFrameCallback,
  runOnJS,
  withTiming,
  withSequence,
  withSpring,
  withDelay,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import type { FrameInfo } from 'react-native-reanimated';
import { useResponsive } from '../utils/responsive';
import { computeSnakeLayout } from '../utils/snakeLayout';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { LETTER_COLORS } from '../utils/studyColors';
import { playSfx, refreshSoundSettings, playWordSound, stopWordSound, playLetterSound, stopLetterSound, playActionSound, stopActionSound, playRuWordSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { playVoiceSequence } from '../utils/voiceSequence';
import { getActionAudioDuration } from '../utils/actionAudio';
import { getWordDuration } from '../utils/letterAudio';
import * as Haptics from 'expo-haptics';
import { playLoop, type LoopHandle } from '../utils/audioEngine';
import { onPlatformPause } from '../utils/yandex';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';
import { addStars, incrementBestScore } from '../utils/storage';
import {
  pickSnakeWeather,
  SNAKE_WEATHER_ICON,
  type SnakeWeather,
  type SnakeWeatherKey,
} from '../data/snakeWeather';
import SnakeWeatherLayer from '../components/snake/WeatherLayer';
// Этап 4: слова, категории, альбом/бейджи/ежедневная награда и настройки
// родительской зоны живут в отдельных модулях
import type { GameWord } from '../data/snakeWords';
import type { SnakeCategory } from '../data/snakeCategories';
import {
  SNAKE_LEVEL_KEY as LEVEL_KEY,
  SNAKE_SKIN_KEY as SKIN_KEY,
  DEFAULT_SNAKE_PARENT,
  SNAKE_SPEED_FACTOR,
  SNAKE_DAILY_STARS,
  awardSnakeBadges,
  claimSnakeDailyReward,
  loadSnakeCategory,
  loadSnakeParentSettings,
  markWordCollected,
  type SnakeParentSettings,
} from '../utils/snakeStorage';
// Этап 5: чистые типы и функции механики змейки - в utils/snakeEngine.ts,
// константы механик - в data/snakeMechanics.ts (имена не менялись)
import {
  cellCenter,
  createInitialSnake,
  createWall,
  near,
  nextPraise,
  normalizeAngle,
  pickRandomWord,
  randomFreeCell,
  randomFreeCellNear,
  vectorToAngle,
  wrapDelta,
} from '../utils/snakeEngine';
import type {
  EventCube,
  EventCubeKind,
  GameState,
  Obstacle,
  ObstacleType,
  PixelPoint,
  Point,
  Skin,
  Trail,
  Wall,
  WordLevel,
} from '../utils/snakeEngine';
import {
  BONUS_CHANCE,
  BONUS_SPAWN_DELAY_MS,
  CAT_ALARM_DIST,
  CAT_COMPETITION_ENABLED,
  CAT_FREEZE_MS,
  CAT_SPAWN_DELAY_MS,
  LEVEL_1_STEP_FACTOR,
  discoAllowed,
  CAT_WARN_DIST,
  CUBE_CHANCE,
  CUBE_GROW_LEN,
  CUBE_GROW_MS,
  CUBE_LIFETIME_MS,
  CUBE_SFX,
  CUBE_SPAWN_DELAY_MS,
  CUBE_SPEED_BOOST,
  CUBE_SPEED_BOOST_MS,
  CUBE_TAPS_BY_KIND,
  CUBE_VIEW,
  EMPTY_MECHANICS,
  GAME_TOAST_MS,
  HEART_MS,
  LEVEL_MAX_LEN,
  LETTER_HIDE_MS,
  MAGIC_SPAWN_DELAY_MS,
  MAGNET_CHANCE,
  MAGNET_LETTERS,
  MAGNET_RADIUS,
  MAGNET_SPAWN_DELAY_MS,
  MECHANICS_BY_LEVEL,
  MOVING_CHANCE,
  MOVING_STEP_MS,
  MUSIC_FILE,
  OBSTACLE_EMOJI,
  PORTAL_CHANCE,
  PORTAL_SPAWN_DELAY_MS,
  RAINBOW_LEN,
  SLOW_FACTOR,
  SPEED_MIN_MS,
  SPEED_STEP_MS,
  SPARK_CHARS,
  SPARK_MS,
  SPLASH_CHARS,
  SPLASH_MS,
  STICKY_MS,
  STREAK_HERO,
  STREAK_LEGEND,
  STREAK_STARS_LEGEND,
  STREAK_TOAST_AT,
  STREAK_TOAST_MS,
  friendStep,
  CATCH_CELLS,
  CAT_SPEED_CPS,
  CHASER_TICK_MS,
  DOG_SPEED_CPS,
  FRIEND_DELIVER_CELLS,
  FRIEND_PICK_CELLS,
  FRIEND_SPEED_CPS,
  rollFriendCard,
  spawnBomb,
  DOG_ESCAPE_TICKS,
  FRIEND_TIMEOUT_TICKS,
  FRIEND_TRAIL_LEN,
  TRAIL_MAX,
  TRAIL_MS,
  WALL_CHANCE,
  WALL_LIFETIME_MS,
  WALL_SPAWN_DELAY_MS,
  WEATHER_CHANCE_BY_LEVEL,
  WEATHER_LOOP_VOLUME,
  WEATHER_SOUND_FILES,
  WEATHER_VOICE_KEY,
  WEATHERS_BY_LEVEL,
  WORDS_BONUS_STARS,
  WORDS_FOR_BONUS,
} from '../data/snakeMechanics';

// ─────────────────────────────────────────────────────────
// ТИПЫ/СЛОВА/СКИНЫ (4.1/4.3)
// ⚠️ WORDS не расширяется - уровни только фильтруют по длине.
// Пути картинок сверены с LETTER_VARIANTS в alphabet.ts.
// Чистые типы и функции - в utils/snakeEngine.ts, константы механик -
// в data/snakeMechanics.ts (импорты выше).
// ─────────────────────────────────────────────────────────


/**
 * Этап 2 (2.6): панельные события (winter/lightning/disco/colorChange/
 * magnet/starRain) УДАЛЕНЫ - победа над «событийным шумом». Магнит остаётся
 * отдельным предметом на поле (magnetPos), молния - кубик-кнопка в панели.
 */

/** Загрузка/сохранение уровня и скина - try/catch безопасно (не критично для игры) */
async function loadSnakeLevel(): Promise<WordLevel> {
  try {
    const v = await AsyncStorage.getItem(LEVEL_KEY);
    const n = v ? parseInt(v, 10) : 1;
    return n === 2 || n === 3 ? (n as WordLevel) : 1;
  } catch {
    return 1;
  }
}
async function saveSnakeLevel(level: WordLevel): Promise<void> {
  try {
    await AsyncStorage.setItem(LEVEL_KEY, String(level));
  } catch {}
}
/** Скин только читается: переключается в родительской зоне (4.3) */
async function loadSnakeSkin(): Promise<Skin> {
  try {
    const v = await AsyncStorage.getItem(SKIN_KEY);
    if (v === 'rainbow' || v === 'fire' || v === 'ice' || v === 'classic') return v;
  } catch {}
  return 'classic';
}

// ─────────────────────────────────────────────────────────
// КОНСТАНТЫ
// ─────────────────────────────────────────────────────────

/**
 * Длина змейки: голова + круги с уже собранными буквами + один пустой
 * зелёный круг - куда «упадёт» следующая съеденная буква.
 * Последняя буква слова закрывает последний круг (пустой хвост не нужен).
 */
const snakeLength = (collected: number, wordLen: number): number =>
  1 + collected + (collected < wordLen ? 1 : 0);

/** Волна v4 (B): подруга для отрисовки - хвост в пикселях и несомая буква */
type FriendState = {
  trail: PixelPoint[];
  carrying: string | null;
};

/** Fade-out спрайтов при поимке/доставке/таймауте (v3, блоки D/E) */
const SPRITE_OUTRO_MS = 300;

/** Через сколько показать стрелку-подсказку, если ребёнок не двигается */
const HINT_DELAY_MS = 10000;
/** Первый раунд - ёжика больше нет, компенсируем короткой стрелкой (P2-4) */
const HINT_DELAY_ONBOARDING_MS = 4000;
/** Пауза перед спавном следующей буквы (чтобы вспышка съедания прошла) */
const EAT_SPAWN_DELAY_MS = 400;
/** Когда показать карточку победы */
const CARD_DELAY_MS = 500;
/** 2.5: фанфары (второй звук) после победного звука */
const STAR_FANFARE_MS = 200;
/**
 * Пауза между похвалой и словом на карточке победы: слово играет записью
 * (words/), а запись не встаёт в очередь TTS - похвала короткая, 800 мс
 * хватает, чтобы она договорила (было одной фразой «Молодец! кот!»).
 */
const SNAKE_PRAISE_TO_WORD_MS = 800;
/** Запас длительности TTS-слова, если записи слова нет в WORD_DURATIONS_MS. */
const SNAKE_WORD_TAIL_MS = 1000;
/** Пауза между EN-словом и его русским переводом (2026-11-24, как в
 * game/missing-letter: слово → перевод, 150 мс на «вдох»). */
const TRANSLATION_GAP_MS = 150;
/** Этап 3: мягкий старт - первый раунд разгоняется 600 мс → штатный за 2 с */
const SOFT_START_MS = 2000;
const SOFT_START_DELAY_MS = 600;
/**
 * 3.5: «ребёнок отвлёкся» - без ввода 3 с шаг вдвое медленнее, 6 с - движение
 * встаёт совсем (любой ввод возвращает игру). При reduceMotion не замедляем.
 */
const IDLE_SLOW_MS = 3000;
const IDLE_PAUSE_MS = 6000;
/**
 * Пауза между тактильными «щелчками» при рулении, мс.
 * Звук руления убран (2026-10-27), вибрация осталась - но impactAsync
 * вызывается на каждый pointermove, и без паузы вместо «щелчка» получается
 * непрерывный гул. 200 мс = максимум ~5 откликов в секунду на быстром свайпе.
 */
const TURN_HAPTIC_MS = 200;
/** (7.2: механика буквы-сюрприза 🎁 удалена - цель всегда настоящая буква;
 *  🎁 остаётся только в карточке победы как награда) */
/** 5.1: гладим змейку (ёжик-помощник убран 2026-11-03 - он дублировал HintArrow) */
const PET_BLINK_MS = 300; // глаза закрыты при гладьбе
/** Авто-переход к новому слову удалён 2026-11-24 (решение владельца):
 * к следующему слову ведёт кнопка «Далее» на карточке победы. */

// 2.1: бейдж погоды в шапке удалён (погода теперь интро-эмодзи на холсте).

// ─────────────────────────────────────────────────────────
// ГЛАВНЫЙ КОМПОНЕНТ
// ─────────────────────────────────────────────────────────

/** Web: запрет выделения элементов при зажатой ЛКМ/двойных кликах
 *  (на нативе не применяется - Platform вернёт undefined) */
const NO_SELECT = Platform.select({ web: { userSelect: 'none' } }) as unknown as ViewStyle;

/** Волна v4 (C): цвета дискотеки - токены theme.ts (правило палитры) */
const DISCO_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentYellow,
];

export default function SnakeScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();

  /**
   * 2026-11-03 (D2): единая точка «записи нет» - как в memory. TTS в змейке
   * больше НЕТ: голос только mp3 (bukvi/ + words/ + actions/). Если файла нет
   * или звук выключен, событие проходит молча, а в DEV видно, чего не хватает.
   * Ложное срабатывание возможно при выключенной озвучке (play*Sound вернёт
   * false) - это DEV-диагностика, не пользовательский лог.
   */
  const reportMissingVoice = useCallback(
    (kind: 'letter' | 'word' | 'syllable' | 'action' | 'weather' | 'ru', key: string) => {
      if (__DEV__) console.warn(`[snake] нет mp3: ${kind}/${key}`);
    },
    [],
  );

  // ─── Размеры сетки и холста ────────────────────────────
  const GRID = r.isSmall ? 10 : r.isTablet ? 14 : 12; // клеток
  // 4.2/4.3: категория слов и настройки родительской зоны (читаются на фокусе)
  const [category, setCategory] = useState<SnakeCategory>('all');
  const categoryRef = useRef<SnakeCategory>('all');
  const [parentCfg, setParentCfg] = useState<SnakeParentSettings>(DEFAULT_SNAKE_PARENT);
  const parentCfgRef = useRef<SnakeParentSettings>(DEFAULT_SNAKE_PARENT);
  // 4.3: темп = базовый по устройству × множитель скорости из родительской зоны
  const speedMs = Math.round((r.isSmall ? 450 : 380) * SNAKE_SPEED_FACTOR[parentCfg.speed]);
  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  // Панели управления
  const panelPad = r.s(12);
  const panelJoystick = r.s(r.isSmall ? 110 : 128);
  const panelW = panelJoystick + panelPad * 2;
  // 2.6: левая панель событий - фиксированные размеры.
  // На мобильных уменьшаем ровно в 2 раза; шрифт/иконки placeholder
  // не опускаются ниже читаемого минимума (см. EventPanelPlaceholder).
  const EVENTS_PANEL_BASE_W = r.s(160);
  const EVENTS_PANEL_BASE_H = r.s(240);
  const EVENTS_PANEL_W = r.isSmall
    ? Math.round(EVENTS_PANEL_BASE_W * 0.5)
    : EVENTS_PANEL_BASE_W;
  const EVENTS_PANEL_H = r.isSmall
    ? Math.round(EVENTS_PANEL_BASE_H * 0.5)
    : EVENTS_PANEL_BASE_H;

  // Портрет телефона (2026-11-17): панель событий слева и джойстик справа - нижняя
  // полоса под полем; поле по центру над ней и до максимума доступного.
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const joystickSize = r.s(r.isSmall ? 110 : 140);
  const controlStripH = portraitPhone ? Math.max(EVENTS_PANEL_H, joystickSize) + r.s(6) : 0;

  // Раскладка поля: видная площадь ТОЧНО равна игровой матрице
  // (cellSize × GRID, без «мёртвых зон» - волна v2, блок B).
  const layout = computeSnakeLayout({
    windowWidth: r.width,
    windowHeight: r.height,
    padding: r.padding,
    topBarH,
    bottomGap: r.s(6) + controlStripH,
    eventPanelW: portraitPhone ? 0 : EVENTS_PANEL_W,
    rightPanelW: portraitPhone ? 0 : panelW,
    panelGap: portraitPhone ? 0 : r.s(8),
    minBoardWidth: GRID * 6,
    grid: GRID,
    minCellSize: r.isSmall ? 28 : 32,
  });
  // Волна v3 (блок 0): матрица ПРЯМОУГОЛЬНАЯ (cols × rows) и заполняет
  // контейнер целиком; клетка квадратная, не мельче формулы v1/v2.
  const cellSize = layout.cellSize;
  const COLS = layout.cols;
  const ROWS = layout.rows;
  const boardW = layout.boardW;
  const boardH = layout.boardH;
  // Стабильный объект границ сетки (useCallback-зависимости не «прыгают»)
  const grid = useMemo(() => ({ cols: COLS, rows: ROWS }), [COLS, ROWS]);
  const hasSideRoom = portraitPhone ? false : layout.hasSideRoom;
  // Квадратный «размер поля» для слоёв, которым нужна одна величина
  // (погода/фон/подсказка): максимум стороны.
  const boardSize = Math.max(boardW, boardH);

  // ─── Состояние игры ────────────────────────────────────
  // Правка B: змейка в ПИКСЕЛЬНЫХ координатах (0..boardW/boardH), движение под
  // любым углом 360°. Сетка остаётся только для объектов (буква, лужи, стены…)
  // 1.2: initialSnake больше НЕ стейт (устаревал при повороте/resize -
  // cellSize менялся). Змейка пересоздаётся в applyRound на каждый раунд;
  // в первом рендере достаточно «свежей» змейки для текущего холста.
  const [snake, setSnake] = useState<PixelPoint[]>(() =>
    createInitialSnake({ w: boardW, h: boardH }, cellSize),
  );
  const [targetWord, setTargetWord] = useState<GameWord>(() =>
    pickRandomWord(undefined, 99, 'all'),
  );
  const [collectedCount, setCollectedCount] = useState(1); // первая буква уже в животе
  const [letterPos, setLetterPos] = useState<Point | null>(null);
  const [gameState, setGameState] = useState<GameState>('playing');
  const [showCard, setShowCard] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [spark, setSpark] = useState<{ id: number; pos: PixelPoint } | null>(null);
  const [focused, setFocused] = useState(false);
  const [trails, setTrails] = useState<Trail[]>([]); // 2.1: след за змейкой
  const [confettiTrigger, setConfettiTrigger] = useState(0); // 2.5: конфетти при победе
  const [obstacles, setObstacles] = useState<Obstacle[]>([]); // 1.1: лужицы
  const [cat, setCat] = useState<Point | null>(null); // 1.5: кот-погоня
  // 3.3: расстояние кот→голова в клетках (манхэттен) - для красной обводки
  const [catDist, setCatDist] = useState<number | null>(null);
  const [splash, setSplash] = useState<{ id: number; pos: PixelPoint; type: ObstacleType } | null>(
    null,
  ); // 1.3: брызги лужицы
  const [bonusModal, setBonusModal] = useState<'words' | 'level' | null>(null); // 1.5/3.1: модалка наград
  const [portals, setPortals] = useState<[Point, Point] | null>(null); // 2.1: пара порталов
  const [letterHidePuff, setLetterHidePuff] = useState<{ id: number; pos: PixelPoint } | null>(
    null,
  ); // 2.3: «пуф» на месте спрятавшейся буквы
  const [bonusPos, setBonusPos] = useState<Point | null>(null); // 2.5: бонусная ⭐
  // Волна v2 (E): бомба 💣 - максимум одна на поле (ref - для тика без стейта)
  const [bombPos, setBombPos] = useState<Point | null>(null);
  const bombRef = useRef<Point | null>(null);
  // Волна v4 (A/B): помощники - карточки в панели событий; на холсте они
  // двигаются в пикселях под 360°. Ref-позиции - для логики, SharedValue -
  // для плавной отрисовки (tween в chaseTick, см. CHASER_TICK_MS).
  const [dogCardOn, setDogCardOn] = useState(false); // карточка 🐕 (когда есть кот)
  const [dogOn, setDogOn] = useState(false); // собака в погоне за котом
  const dogPxRef = useRef<PixelPoint | null>(null);
  const dogTicksRef = useRef(0);
  const [weatherCard, setWeatherCard] = useState<SnakeWeather | null>(null); // карточка погоды
  const [friendCardOn, setFriendCardOn] = useState(false); // карточка 🐍
  const friendCardRef = useRef(false);
  const [friend, setFriend] = useState<FriendState | null>(null); // подруга на холсте
  const friendPxRef = useRef<PixelPoint | null>(null);
  const friendCarryRef = useRef<string | null>(null);
  const friendTrailRef = useRef<PixelPoint[]>([]);
  const friendTicksRef = useRef(0);
  const catPxRef = useRef<PixelPoint | null>(null);
  const catX = useSharedValue(0);
  const catY = useSharedValue(0);
  const dogX = useSharedValue(0);
  const dogY = useSharedValue(0);
  const friendX = useSharedValue(0);
  const friendY = useSharedValue(0);
  // Общий fade-out (поимка кота / доставка буквы / таймаут) - 300 мс
  const [spriteOutro, setSpriteOutro] = useState<{
    id: number;
    pos: Point;
    emojis: string[];
  } | null>(null);
  const outroIdRef = useRef(0);
  // Волна v2 (F): эмодзи-взрывы - максимум 2 одновременно (slice оставляет
  // новейший + текущий), каждый снимается по burstLifetimeMs
  const [bursts, setBursts] = useState<{ id: number; origin: PixelPoint; letter: string }[]>([]);
  // Волна v4 (C): дискотека-фон под полем при съедании буквы (один слой за раз)
  const [disco, setDisco] = useState<{ id: number } | null>(null);
  const discoLastRef = useRef(0);
  const burstIdRef = useRef(0);
  // Волна v3 (B): взрывы рендерятся на root - нужны координаты холста в окне
  const rootRef = useRef<View | null>(null);
  const boardRef = useRef<View | null>(null);
  const [wordLevel, setWordLevel] = useState<WordLevel>(1); // 3.1: уровень слов
  const [skin, setSkin] = useState<Skin>('classic'); // 3.2: скин змейки
  // Погода (этап погод): замена ночей/сезонов - один стейт + зеркала/фейды
  const [weather, setWeather] = useState<SnakeWeather | null>(null);
  const [crossfadeColor, setCrossfadeColor] = useState<string>(APP_THEME.surface);
  const [introEmoji, setIntroEmoji] = useState<string | null>(null);
  const [magnetPos, setMagnetPos] = useState<Point | null>(null); // Этап 3: магнит 🧲
  // 2.1: серия 🔥 больше НЕ постоянный индикатор в шапке - всплывающий тост
  // на порогах 3/5/10 (стек слов-серии живёт в streakRef)
  const [streakToast, setStreakToast] = useState<number | null>(null);
  // 4.4/4.5: общий тост наград (ежедневная ⭐ и «новый бейдж») - стек не нужен
  const [gameToast, setGameToast] = useState<{ id: number; text: string } | null>(null);
  const toastIdRef = useRef(0);
  const [lightningCubeVisible, setLightningCubeVisible] = useState(false); // правка C: кубик-молния
  const [walls, setWalls] = useState<Wall[]>([]); // Этап 3: стены на поле
  const [flashVisible, setFlashVisible] = useState(false); // вспышка молнии
  const [petBlink, setPetBlink] = useState(false); // 5.1: глаза закрыты (гладим)
  const [hearts, setHearts] = useState<{ id: number; pos: PixelPoint }[]>([]); // 5.1: сердечки
  const [eventCubes, setEventCubes] = useState<EventCube[]>([]); // Этап 3: кубики
  const [gulpEpoch, setGulpEpoch] = useState(0); // 2026-11-12: «глоток» головы при еде
  // Волна v2 (C): декор белого холста - облачко из MENU_DECOR, выбирается
  // раз при монтировании (паттерн BackgroundDecor), слой статичный
  const [boardDecor] = useState<number>(() => pickVariant(MENU_DECOR.cloud));

  // Этап 3 (зеркала для логики - правило AGENTS): кубики, буст скорости
  // и счётчик букв под «двойные звёзды»
  const eventCubesRef = useRef<EventCube[]>([]);
  const speedBoostRef = useRef(1); // множитель тика (кубик «скорость», 0.7 на 5 с)
  const speedBoostTokenRef = useRef(0); // повторные бусты не сокращают друг друга
  const growLeftRef = useRef(0); // кубик «шарик»: пока >0 - змейка длиннее на 2 круга
  const growTokenRef = useRef(0); // повторные шарики не сокращают друг друга
  const savedSkinRef = useRef<Skin>('classic'); // скин владельца (из AsyncStorage)
  const magnetRef = useRef<Point | null>(null); // Этап 3: позиция магнита для логики
  const magnetStickyRef = useRef(0); // сколько ещё букв спавнятся близко к голове
  const streakRef = useRef(0); // Этап 3: серия 🔥 (буквы без луж/паутины/кота)
  // 2.1: тост серии живёт 1,5 с - id-токен, чтобы быстрые серии не «моргали»
  // старым числом после нескольких съеданий подряд
  const streakToastTokenRef = useRef(0);
  const wallsRef = useRef<Wall[]>([]); // Этап 3: стены для логики тика/спавнов
  const sessionCountRef = useRef(0); // Этап 6: зеркало sessionCount (гейт погоды)
  // Правка B: «Найди букву Y» озвучивается только при самом первом входе -
  // все последующие applyRound (новые раунды/перемешать) говорят только слово
  // Правка B: «Найди букву Y» озвучивается только при самом первом входе -
  // все последующие applyRound (новые раунды/перемешать) говорят только слово
  const isFirstRoundRef = useRef(true);
  // 3.1: онбординг - ПЕРВЫЙ раунд сессии всегда «пустой» (без кота/луж/
  // кубиков/погоды, темп 600 мс); снимается после первого собранного слова
  const isOnboardingRef = useRef(true);
  useEffect(() => {
    eventCubesRef.current = eventCubes;
  }, [eventCubes]);

  // 1.4: с каждой съеденной буквой шаг быстрее на SPEED_STEP_MS (не ниже 380)
  const currentSpeed = Math.max(SPEED_MIN_MS, speedMs - (collectedCount - 1) * SPEED_STEP_MS);

  // Правка B: направление змейки - УГОЛ (радианы) и его зеркала:
  // ref - для tickFn/обработчиков, shared value - для глаз головы (worklet),
  // никакого углового state: глаза анимируются на UI-потоке без ре-рендеров
  const angleRef = useRef(0);
  const headAngleShared = useSharedValue(0);

  // Этап 3: мягкий старт - на первом раунде темп доезжает от 600 мс до
  // штатного за 2 с (линейно); ref хранит момент старта разгона (или null)
  const slowStartAtRef = useRef<number | null>(null);

  // ─── Refs для таймера и обработчиков (правило AGENTS: ──
  // состояние, нужное обработчикам, живёт в ref - иначе замыкания врум)
  const snakeRef = useRef<PixelPoint[]>(snake);
  const letterPosRef = useRef<Point | null>(null);
  const collectedRef = useRef(1);
  const wordRef = useRef(targetWord);
  const roundTokenRef = useRef(0); // отмена «запланированных» действий старого раунда
  const sparkIdRef = useRef(0);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirHandlerRef = useRef<(a: number | null) => void>(() => {});
  const rmbHoldingRef = useRef(false); // зажата ли правая кнопка мыши (web)
  const trailIdRef = useRef(0); // id кружков следа
  const praiseIdxRef = useRef(-1); // индекс прошлой похвалы (3.4: без повтора подряд)
  const obRef = useRef<Obstacle[]>([]); // зеркало obstacles для логики (правило AGENTS)
  const catRef = useRef<Point | null>(null); // позиция кота для логики
  const slowNextRef = useRef(false); // 1.1: следующий шаг замедлен (голова в луже)
  const musicLoopRef = useRef<LoopHandle | null>(null); // 3.1: фоновая музыка
  const stepCounterRef = useRef(0); // 3.2: счётчик шагов (для «шорк», когда появится файл)
  const splashIdRef = useRef(0); // 1.3: id всплесков
  const portalsRef = useRef<[Point, Point] | null>(null); // 2.1: зеркал портал для логики
  const letterSpawnAtRef = useRef(0); // 2.3: когда спавнилась буква (тика прятки)
  const puffIdRef = useRef(0); // 2.3: id «пуфов»
  const bonusRef = useRef<Point | null>(null); // 2.5: зеркало бонусной звезды
  const wordLevelRef = useRef<WordLevel>(1); // 3.1: зеркало уровня (startRound читает ref)
  const skinRef = useRef<Skin>('classic'); // 3.2: зеркало скина
  const heartIdRef = useRef(0); // 5.1: id сердечек
  const grantTimeRef = useRef(0); // 5.1: начало жеста (короткий тап = гладьба)
  // 2.4/3.5: когда был последний ввод (джойстик/холст/ПКМ) -
  // голос-подсказка «Ищи букву X» каждые 5 с бездействия и idle-пауза
  const lastInputAtRef = useRef(Date.now());
  // P1-2: «Ищи букву!» - один раз за эпизод бездействия. Сброс - на любом
  // вводе (resetHint) и в новом раунде (applyRound); тикер idle-эффекта
  // продолжает считать «прошло ≥5 с», но играет фразу один раз.
  const idleVoicePlayedRef = useRef(false);
  // 2026-10-27: пауза между тактильными откликами руления (см. TURN_HAPTIC_MS)
  const lastTurnHapticAtRef = useRef(0);
  // 3.3: «Кот близко!» озвучивается один раз за раунд (обнуляется в applyRound)
  const catWarnedRef = useRef(false);
  // Задание раунда - склейка записей (actions/ + bukvi/ + words/). Handle живёт
  // в ref: его таймеры вне useTimers, поэтому cleanup следит за ним отдельно.
  const taskVoiceRef = useRef<ReturnType<typeof playVoiceSequence> | null>(null);

  /**
   * Озвучка задания раунда - одна точка для mount-эффекта и applyRound
   * (без дублирования склейки). Отменяет предыдущую последовательность и
   * все голосовые каналы перед новой. Первый раунд - с «Найди букву X»:
   * action + слово + первая целевая буква отдельным шагом letter.
   */
  const speakRoundTask = useCallback((w: GameWord, isFirst: boolean) => {
    taskVoiceRef.current?.cancel();
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    taskVoiceRef.current = playVoiceSequence(
      isFirst
        ? [
            { kind: 'action', key: 'soberislovo' },
            { kind: 'word', word: w.word },
            { kind: 'letter', letter: w.word[1] },
          ]
        : [
            { kind: 'action', key: 'soberislovo' },
            { kind: 'word', word: w.word },
          ],
    );
  }, []);

  // ─── Анти-джиттер: движение змейки через shared values ─
  // Тик (frameCallback) кладёт сюда целевые клетки всех сегментов -
  // useAnimatedReaction в каждом сегменте стартует tween БЕЗ ожидания
  // React-рендера (старт ±1 кадр вместо гуляющих 20–80 мс - это и
  // убирает рывки).
  // Правка B: змейка в пикселях - цели для useAnimatedReaction приходят
  // напрямую (без умножения на cellSize)
  const segmentTargets = useSharedValue<PixelPoint[]>(
    createInitialSnake({ w: boardW, h: boardH }, cellSize),
  );

  // Правка B: снапшот змейки в КЛЕТКАХ - для спавнов предметов
  // (буква/лужи/кубики и т.п. живут на сетке)
  const snakeCells = (): Point[] =>
    snakeRef.current.map((p) => ({
      x: Math.floor(p.x / cellSize),
      y: Math.floor(p.y / cellSize),
    }));
  // Длительность tween текущего шага - РОВНО задержка шага (без 1.1x:
  // старт теперь синхронный, наложение не нужно)
  const tweenDuration = useSharedValue(speedMs);
  // Тик-движок: аккумулятор кадровых дельт (шаг - когда набран интервал)
  const tickAccum = useSharedValue(0);
  /** Пауза платформы (game_api_pause): отдельный флаг, чтобы не путать с фокусом. */
  const platformPausedRef = useRef(false);
  const tickEnabled = useSharedValue(false); // тик крутится всегда, шагает только в игре
  const tickDurationSV = useSharedValue(speedMs); // длительность ТЕКУЩЕГО шага

  // ─── Погодный движок (копия подхода bubbles) ──────────
  const weatherRef = useRef<SnakeWeather | null>(null);
  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);
  const bgFade = useSharedValue(0); // crossfade фона при смене погоды
  const weatherFade = useSharedValue(0); // проявление частиц
  const weatherIntro = useSharedValue(0); // интро-эмодзи 0→пружинка→0
  const weatherSeqRef = useRef(0); // гонки быстрых смен погоды

  // Этап 4: фон погод - луп через audioEngine. Пять из шести погод записаны
  // (для fog файла нет - функция тихо ничего не делает).
  const weatherLoopsRef = useRef<Partial<Record<SnakeWeatherKey, LoopHandle>>>({});
  const weatherSoundKeyRef = useRef<SnakeWeatherKey | null>(null);
  const stopWeatherSound = useCallback(() => {
    weatherSoundKeyRef.current = null;
    Object.values(weatherLoopsRef.current).forEach((h) => h?.stop());
    weatherLoopsRef.current = {};
  }, []);
  const startWeatherSound = useCallback(
    (key: SnakeWeatherKey) => {
      const file = WEATHER_SOUND_FILES[key];
      stopWeatherSound();
      weatherSoundKeyRef.current = key;
      if (!file) return; // файла нет - тихо, без крэша (TODO у константы)

      void playLoop(file, WEATHER_LOOP_VOLUME[key]).then((handle) => {
        if (!handle) return;
        // погода успела смениться / ушли с экрана - не оставляем играть
        if (weatherSoundKeyRef.current !== key) {
          handle.stop();
          return;
        }
        weatherLoopsRef.current[key] = handle;
      });
    },
    [stopWeatherSound],
  );

  /**
   * Плавная смена погоды: частицы гаснут → фон перетекает крест-накрест →
   * новая погода и её интро-эмодзи проявляются. Шаги - через `schedule()`
   * (отменяются при уходе и при новой смене через weatherSeqRef).
   */
  const animateWeather = useCallback(
    (w: SnakeWeather | null) => {
      const seq = ++weatherSeqRef.current;
      const fadeOutMs = w ? 500 : 600;
      if (w) {
        // Голос называет погоду - дети не читают интро-эмодзи.
        // 2026-11-03 (D3/D4): mp3 из actions/ вместо TTS: записи уже есть
        // (dojd/sneg/solnechno/tuman/osen/noch), карта - WEATHER_VOICE_KEY.
        Speech.stop();
        void playActionSound(WEATHER_VOICE_KEY[w.key]).then((played) => {
          if (!played) reportMissingVoice('weather', WEATHER_VOICE_KEY[w.key]);
        });
      }
      weatherFade.value = withTiming(0, { duration: fadeOutMs });
      schedule(() => {
        if (seq !== weatherSeqRef.current) return;
        setCrossfadeColor(w ? w.boardBg ?? APP_THEME.surface : APP_THEME.surface);
        bgFade.value = withTiming(1, { duration: 400 });
        schedule(() => {
          if (seq !== weatherSeqRef.current) return;
          setWeather(w);
          bgFade.value = withTiming(0, { duration: 550 });
          if (w) {
            weatherFade.value = withTiming(1, { duration: 700 });
            startWeatherSound(w.key); // файл пока null - тихо (этап 4)
            setIntroEmoji(w.emoji);
            weatherIntro.value = 0;
            weatherIntro.value = withSequence(
              withSpring(1, { damping: 12, stiffness: 140, mass: 0.8 }),
              withDelay(700, withTiming(0, { duration: 400 })),
            );
            schedule(() => {
              if (seq === weatherSeqRef.current) setIntroEmoji(null);
            }, 1900);
          } else {
            stopWeatherSound(); // погода гаснет - фон замолкает
          }
        }, 400);
      }, fadeOutMs);
    },
    [schedule, bgFade, weatherFade, weatherIntro, startWeatherSound, stopWeatherSound,
     reportMissingVoice],
  );

  const resetWeather = useCallback(() => {
    weatherSeqRef.current += 1;
    setWeather(null);
    setIntroEmoji(null);
    stopWeatherSound(); // уход с экрана - фон тоже молчит
    cancelAnimation(bgFade);
    cancelAnimation(weatherFade);
    cancelAnimation(weatherIntro);
    bgFade.value = 0;
    weatherFade.value = 0;
    weatherIntro.value = 0;
  }, [bgFade, weatherFade, weatherIntro, stopWeatherSound]);

  // Плавное появление змейки при старте раунда: 2.1 - ТОЛЬКО opacity,
  // scale убран (двойная трансформация + движение = рывки первых 300 мс)
  const snakeEnter = useSharedValue(0);
  const snakeEnterStyle = useAnimatedStyle(() => ({
    opacity: snakeEnter.value,
  }));

  // Появление карточки победы: scale 0 → 1.1 → 1
  const cardScale = useSharedValue(0);
  // 4.2: карточка вылетает снизу (translateY от центра вниз) с бентом
  const cardY = useSharedValue(0);
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }, { translateY: cardY.value }],
  }));

  // (Танец змейки при победе убран: при завершении слова змейка просто
  // останавливается - handleWordComplete переводит стейт в 'transitioning',
  // tickEnabled=false и тик замирает на последней позиции. Конфетти и
  // карточка остались как были.)

  // Волна v2 (2026-11-16): полёт звезды в чип ⭐ убран вместе с чипом -
  // звёзды/рекорд/счётчик слов из шапки удалены, storage-записи остались.

  // Волна v2 (D): панель событий теперь постоянно видима (flex-зона в ряду
  // поля) - fade-анимация появления/скрытия удалена вместе с hasEventRoom.

  /** 4.4/4.5: показать тост наград с авто-скрытием (новый id - перезапуск) */
  const showGameToast = useCallback(
    (text: string) => {
      toastIdRef.current += 1;
      const id = toastIdRef.current;
      setGameToast({ id, text });
      schedule(() => {
        if (toastIdRef.current === id) setGameToast(null);
      }, GAME_TOAST_MS + 350);
    },
    [schedule],
  );

  // ─── Подсказка-стрелка: показать, если не двигался 10 с ─
  const clearHintTimer = useCallback(() => {
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  }, []);

  const startHintTimer = useCallback(() => {
    clearHintTimer();
    setHintVisible(false);
    // P2-4: первый раунд сессии (онбординг) - стрелка через 4 с, дальше 10 с
    const delay = isOnboardingRef.current ? HINT_DELAY_ONBOARDING_MS : HINT_DELAY_MS;
    hintTimerRef.current = schedule(() => setHintVisible(true), delay);
  }, [schedule, clearHintTimer]);

  /** Любой ввод управления = «ребёнок активен» - откладываем подсказку-стрелку
   *  (HintArrow через 10 с бездействия). Ёжик убран 2026-11-03: он дублировал
   *  ту же подсказку и держал лишний таймер. */
  const resetHint = useCallback(() => {
    idleVoicePlayedRef.current = false; // P1-2: новый эпизод бездействия
    startHintTimer();
  }, [startHintTimer]);

  // ─── Волна v3 (D/E): клетки событий - общий хвост для всех taken-списков
  // (буква/бонус/стена/магнит/портал не должны лечь на собаку/подругу/кота)
  const v3EventCells = useCallback((): Point[] => {
    const out: Point[] = [];
    if (catRef.current) out.push(catRef.current);
    if (dogPxRef.current) out.push(cellOfPx(dogPxRef.current, cellSize));
    if (friendPxRef.current) out.push(cellOfPx(friendPxRef.current, cellSize));
    return out;
  }, [cellSize]);

  // ─── Спавн целевой буквы ───────────────────────────────
  const spawnLetter = useCallback(
    (letterIndex: number, snakeSnapshot: Point[]) => {
      // Случайная клетка, свободная от змейки, лужиц, магнита и событий v3
      // (собака/подруга/кот - буква не должна лечь на событие)
      const taken = [
        ...snakeSnapshot,
        ...obRef.current,
        ...(magnetRef.current ? [magnetRef.current] : []),
        ...wallsRef.current.flatMap((w) => w.cells), // Этап 3: не в стене
        ...v3EventCells(),
      ];
      // Этап 3: магнитный след - пока есть заряды, буква появляется
      // в 2 клетках от головы (не надо искать по всему холсту)
      let pos: Point;
      if (magnetStickyRef.current > 0) {
        magnetStickyRef.current -= 1;
        pos = randomFreeCellNear(snakeSnapshot[0], MAGNET_RADIUS, taken, grid);
      } else {
        pos = randomFreeCell(taken, grid);
      }
      letterPosRef.current = pos;
      setLetterPos(pos);
      letterSpawnAtRef.current = Date.now(); // 2.3: отсчёт «пряток» буквы
      startHintTimer(); // на новую букву - новый отсчёт подсказки

      // Волна v2 (E): с шансом BOMB_SPAWN_CHANCE рядом ложится бомба 💣 -
      // не на змейку/букву/лужи/стены/порталы/бонусы/кубики; максимум одна.
      if (bombRef.current === null) {
        const bombTaken = [
          ...taken,
          pos,
          ...(portalsRef.current ?? []),
          ...(bonusRef.current ? [bonusRef.current] : []),
          ...v3EventCells(),
          ...eventCubesRef.current.map((c) => ({ x: c.x, y: c.y })),
        ];
        const bombCell = spawnBomb(bombTaken, grid);
        if (bombCell) {
          bombRef.current = bombCell;
          setBombPos(bombCell);
        }
      }

      // Волна v4 (A): с шансом FRIEND_SPAWN_CHANCE в панели появляется карточка
      // 🐍 (тап - подруга выбегает из головы); не более одной и не при подруге
      if (!friendCardRef.current && friendPxRef.current === null && rollFriendCard()) {
        friendCardRef.current = true;
        setFriendCardOn(true);
      }
    },
    [grid, startHintTimer],
  );

  // ─── Этап 3: серия 🔥 - препятствия/застревания/кот её рвут ─
  // 2.1: постоянный индикатор убран - breakStreak трогает только ref
  const breakStreak = useCallback(() => {
    streakRef.current = 0;
  }, []);

  // ─── Кот поймал голову (1.5): змея замерла на секунду ──
  const freezeFromCat = useCallback(() => {
    breakStreak(); // серия не переживает встречу с котом
    playSfx('wrong'); // хаптика Warning внутри playSfx - не дублируем Haptics
    Speech.stop();
    void playActionSound('myaudogony').then((played) => {
      if (!played) reportMissingVoice('action', 'myaudogony');
    });
    setGameState('cat-caught'); // таймеры движения и кота встают (стейт-гейт)
    const token = roundTokenRef.current;
    schedule(() => {
      if (roundTokenRef.current !== token) return;
      setGameState('playing'); // отошли - можно играть
      resetHint(); // новое окно подсказки-стрелки
    }, CAT_FREEZE_MS);
  }, [schedule, resetHint, breakStreak, reportMissingVoice]);

  // ─── Этап 3: паутина 🕸️ прилипила - замерли на 1 с ────
  const freezeSticky = useCallback(() => {
    playSfx('wrong'); // хаптика Warning внутри
    Speech.stop();
    void playActionSound('oyzastryal').then((played) => {
      if (!played) reportMissingVoice('action', 'oyzastryal');
    });
    setGameState('cat-caught'); // общий стейт-гейт движения (все таймеры встают)
    const token = roundTokenRef.current;
    schedule(() => {
      if (roundTokenRef.current !== token) return;
      setGameState('playing');
      resetHint();
    }, STICKY_MS);
  }, [schedule, resetHint, reportMissingVoice]);

  // ─── 5.1 Погладить змейку: короткий тап по голове ──────
  const handlePet = useCallback(() => {
    playSfx('pet'); // хаптика Light внутри
    // Озвучка «Шшш!» убрана - гладьба звучит звуком pet (шерсть/мур)
    // Глаза моргают
    setPetBlink(true);
    schedule(() => setPetBlink(false), PET_BLINK_MS);

    // Ребаланс звёзд (2026-11-13): награда «каждое 5-е поглаживание +1 ⭐»
    // убрана - гладьба остаётся чисто эмоциональным действием (сердечки/морг).

    // Сердечки ×2 из головы (второе со смещением, чтобы не липли)
    if (!reduceMotion) {
      heartIdRef.current += 1;
      const h1 = heartIdRef.current;
      const head = snakeRef.current[0]; // правка B: голова в пикселях
      setHearts((arr) => [
        ...arr,
        { id: h1, pos: head },
        { id: h1 + 0.5, pos: head },
      ]);
      schedule(
        () => setHearts((arr) => arr.filter((h) => h.id !== h1 && h.id !== h1 + 0.5)),
        HEART_MS + 60,
      );
      heartIdRef.current += 1; // следующая гладьба - другое id
    }
  }, [schedule, reduceMotion]);

  // Свежая ссылка на handlePet для PanResponder (memo deps - только cellSize)
  const handlePetRef = useRef<() => void>(() => {});
  useEffect(() => {
    handlePetRef.current = handlePet;
  }, [handlePet]);

  // ─── Слово собрано ─────────────────────────────────────
  const handleWordComplete = useCallback(
    (w: GameWord) => {
      // 3.1: первое слово собрано - онбординг закончен, со следующего раунда
      // включаются механики уровня (кот/лужи/кубики/погода)
      isOnboardingRef.current = false;
      setGameState('transitioning');
      setHintVisible(false);
      clearHintTimer();
      playSfx('win'); // звук + вибрация Success (playSfx сам дёргает хаптику)

      // 2.5: «фанфары» - второй звук чуть позже победного
      const token = roundTokenRef.current;
      schedule(() => {
        if (roundTokenRef.current !== token) return;
        playSfx('star');
      }, STAR_FANFARE_MS);

      // 2.5: конфетти (общий компонент из study; при reduceMotion - сам ничего не рисует)
      setConfettiTrigger((c) => c + 1);

      const praise = nextPraise(praiseIdxRef.current); // 3.4: фраза без повтора
      praiseIdxRef.current = praise.index;

      // Карточка победы
      schedule(
        () => {
          if (roundTokenRef.current !== token) return; // раунд уже сменили
          setShowCard(true);
          Speech.stop();
          stopActionSound();
          // 3.4: похвала + слово. 2026-11-03 (D2): TTS-фолбэков больше нет -
          // только mp3. Похвала - actions/, слово - words/. Задержка перед
          // словом - из длительности файла похвалы (ffprobe), иначе 800 мс.
          // Раньше это была одна фраза «Молодец! кот!»; теперь две части подряд.
          const praiseDurationMs = getActionAudioDuration(praise.praise.key);
          void playActionSound(praise.praise.key).then((played) => {
            if (!played) reportMissingVoice('action', praise.praise.key);
          });
          const wordStartMs =
            praiseDurationMs !== null ? praiseDurationMs + 200 : SNAKE_PRAISE_TO_WORD_MS;
          schedule(() => {
            if (roundTokenRef.current !== token) return;
            void playWordSound(w.word).then((played) => {
              if (roundTokenRef.current !== token) return;
              if (!played) reportMissingVoice('word', w.word);
            });
          }, wordStartMs);

          // Русский перевод после EN-слова (задача владельца 2026-11-24):
          // запись азбуки (RU_TRANSLATION_AUDIO) или TTS ru-RU. Старт - после
          // конца слова + 150 мс; канал словесный - наложения нет.
          const wordDurMs = getWordDuration(w.word) ?? SNAKE_WORD_TAIL_MS;
          schedule(() => {
            if (roundTokenRef.current !== token) return;
            void playRuWordSound(w.word).then((played) => {
              if (roundTokenRef.current !== token) return;
              if (!played) reportMissingVoice('ru', w.word);
            });
          }, wordStartMs + wordDurMs + TRANSLATION_GAP_MS);

          // Награда: +1 ⭐ (ребаланс 2026-11-13, было +2) и счётчик слов (он же рекорд).
          // Волна v2: UI-счётчиков в шапке больше нет - только storage.
          (async () => {
            const total = await addStars(1);
            const nextBest = await incrementBestScore('snakeWords', 1);
            // 4.1/4.5: слово → в альбом; новые бейджи - тостом
            const album = await markWordCollected(w.word);
            const freshBadges = await awardSnakeBadges({
              bestWords: nextBest,
              albumSize: album.length,
              stars: total,
            });
            if (freshBadges.length > 0) {
              showGameToast(`${freshBadges.map((b) => b.emoji).join(' ')} НОВЫЙ БЕЙДЖ!`);
            }
            // 1.5: через ref-зеркало - замыкание по стейту теряло быстрые
            // победы подряд (гонка двух завершений слов)
            const newSessionCount = sessionCountRef.current + 1;
            sessionCountRef.current = newSessionCount; // Этап 6: зеркало для гейта погоды
            // 1.5 + 3.1: каждые 10 слов - либо повышение уровня (пока не максимум),
            // либо бонусная модалка «Собрал 10 слов!»
            if (newSessionCount % WORDS_FOR_BONUS === 0) {
              if (wordLevelRef.current < 3) {
                const nextLevel = (wordLevelRef.current + 1) as WordLevel;
                wordLevelRef.current = nextLevel;
                setWordLevel(nextLevel);
                void saveSnakeLevel(nextLevel);
                await addStars(3);
                setBonusModal('level');
                // 2026-11-10: записи владельца uroven2/uroven3 («Уровень два/три!»)
                // подключены; нет записи - тишина + DEV-репорт (политика змейки)
                void playActionSound(`uroven${nextLevel}`).then((played) => {
                  if (!played) reportMissingVoice('action', `uroven${nextLevel}`);
                });
              } else {
                await addStars(WORDS_BONUS_STARS);
                setBonusModal('words');
                void playActionSound('tysobral10slov').then((played) => {
                  if (!played) reportMissingVoice('action', 'tysobral10slov');
                });
              }
            }
          })();
        },
        CARD_DELAY_MS,
      );

      // Авто-переход к новому слову УБРАН (задача владельца 2026-11-24):
      // карточка ждёт нажатия «Далее» (SnakeWinCard, onNext → startRound).
    },
    [schedule, clearHintTimer, showGameToast, reportMissingVoice],
  );
  // startRound объявлен ниже - держим ссылку в ref, чтобы не получить
  // циклическое замыкание useCallback
  const startRoundRef = useRef<() => void>(() => {});

  // ─── Волна v3 (B): эмодзи-взрыв в точке поедания ──────
  // Рендер на УРОВНЕ ЭКРАНА (root, поверх холста - фикс обрезки из v2 §4):
  // origin приходит в координатах холста, переводится в координаты корня
  // через measureInWindow. Максимум 2 одновременно: slice(-1) оставляет
  // новейший из старых.
  const triggerBurst = useCallback(
    (boardOrigin: PixelPoint, letter: string) => {
      burstIdRef.current += 1;
      const id = burstIdRef.current;
      // Волна v4 (C): дискотека-фон на каждую съеденную букву (не на бомбу)
      const now = Date.now();
      if (letter !== '💣' && discoAllowed(discoLastRef.current, now)) {
        discoLastRef.current = now;
        setDisco({ id });
      }
      const board = boardRef.current;
      const root = rootRef.current;
      if (!board || !root) return;
      board.measureInWindow((bx, by) => {
        root.measureInWindow((rx, ry) => {
          const origin: PixelPoint = { x: boardOrigin.x + bx - rx, y: boardOrigin.y + by - ry };
          setBursts((arr) => [...arr.slice(-1), { id, origin, letter }]);
          schedule(
            () => setBursts((arr) => arr.filter((b) => b.id !== id)),
            burstLifetimeMs(letter, reduceMotion),
          );
        });
      });
    },
    [reduceMotion, schedule],
  );

  // ─── Волна v3 (D/E): fade-out спрайтов (поимка/доставка/таймаут) ──
  const showOutro = useCallback(
    (pos: Point, emojis: string[]) => {
      outroIdRef.current += 1;
      const id = outroIdRef.current;
      setSpriteOutro({ id, pos, emojis });
      schedule(
        () => setSpriteOutro((s) => (s && s.id === id ? null : s)),
        SPRITE_OUTRO_MS,
      );
    },
    [schedule],
  );

  // ─── Съедание буквы ────────────────────────────────────
  const handleEat = useCallback(
    (pos: Point) => {
      const w = wordRef.current;
      const next = collectedRef.current + 1;
      collectedRef.current = next;
      setCollectedCount(next);

      playSfx('chomp'); // звук + вибрация Light (TODO 4.4 закрыт 2026-10-30)
      setGulpEpoch((e) => e + 1); // 2026-11-12: анимация «глотка» головы

      // Этап 3: серия 🔥 - буква подряд без препятствий/кота; награды на 5 и 10.
      // 2.1: на порогах 3/5/10 показываем всплывающий тост 🔥 (1,5 с)
      streakRef.current += 1;
      const newStreak = streakRef.current;
      if (STREAK_TOAST_AT.includes(newStreak)) {
        streakToastTokenRef.current += 1;
        const toastToken = streakToastTokenRef.current;
        setStreakToast(newStreak);
        // +350 мс - ждём и растворение тоста (fade-out 350 мс внутри)
        schedule(() => {
          if (streakToastTokenRef.current === toastToken) setStreakToast(null);
        }, STREAK_TOAST_MS + 350);
      }
      if (newStreak === STREAK_HERO) {
        // Ребаланс звёзд (2026-11-13): звезда за серию ×5 убрана - остаётся
        // похвала голосом; звезда только за серию ×10 (+2 ⭐).
        void playActionSound('otlichnoseria').then((played) => {
          if (!played) reportMissingVoice('action', 'otlichnoseria');
        });
      } else if (newStreak === STREAK_LEGEND) {
        playSfx('win');
        void playActionSound('neveroyatno').then((played) => {
          if (!played) reportMissingVoice('action', 'neveroyatno');
        });
        (async () => {
          await addStars(STREAK_STARS_LEGEND);
        })();
        setConfettiTrigger((c) => c + 1); // конфетти + «танец» змейки
        streakRef.current = 0; // серия начата заново - следующая на новом витке
        setStreakToast(null);
      }

      // Вспышка ✨ в точке съедания (без искр при reduceMotion);
      // правка B: pos теперь в ПИКСЕЛЯХ (центр клетки буквы)
      if (!reduceMotion) {
        sparkIdRef.current += 1;
        const id = sparkIdRef.current;
        setSpark({ id, pos: cellCenter(pos, cellSize) });
        schedule(() => setSpark((s) => (s && s.id === id ? null : s)), SPARK_MS);
      }

      // Волна v2 (F): эмодзи-взрыв по съеденной букве
      triggerBurst(cellCenter(pos, cellSize), w.word[next - 1]);

      const token = roundTokenRef.current;

      if (next >= w.word.length) {
        // Слово собрано - озвучим его целиком на карточке
        handleWordComplete(w);
      } else {
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        // Буква играется файлом из bukvi/ (имя буквы, решение владельца).
        // Нет записи - молчим и пишем в DEV (TTS убран 2026-11-03, D2).
        // stopLetterSound() перед этим обрывает предыдущую запись канала
        void playLetterSound(w.word[next - 1]).then((played) => {
          if (!played) reportMissingVoice('letter', w.word[next - 1]);
        });
        // Следующая буква появляется чуть позже (пусть вспышка проиграет)
        schedule(
          () => {
            if (roundTokenRef.current !== token) return;
            spawnLetter(next, snakeCells());
          },
          EAT_SPAWN_DELAY_MS,
        );
      }
    },
    [reduceMotion, schedule, handleWordComplete, spawnLetter, cellSize, reportMissingVoice, triggerBurst],
  );

  // ─── Волна v2 (E): съели бомбу 💣 ──────────────────────
  // Правило выпадения: выпадает ПОСЛЕДНЯЯ СОБРАННАЯ буква - collectedCount
  // уменьшается на 1, тик сам укоротит змейку (targetLen пересчитывается),
  // а буква снова ложится на поле в свободной клетке как текущая цель.
  // Глади: змейка не «умирает» - при collectedCount ≤ 1 (первая буква в
  // животе) выпадения нет, только взрыв и звук.
  const handleBombEat = useCallback(() => {
    const w = wordRef.current;
    if (collectedRef.current <= 1) return;

    const prev = collectedRef.current - 1;
    collectedRef.current = prev;
    setCollectedCount(prev);

    // Выпавшая буква - новая цель: озвучим её, чтобы ребёнок знал, что искать
    Speech.stop();
    void playLetterSound(w.word[prev]).then((played) => {
      if (!played) reportMissingVoice('letter', w.word[prev]);
    });

    // Пусть взрыв проиграет - буква появляется чуть позже
    const token = roundTokenRef.current;
    schedule(() => {
      if (roundTokenRef.current !== token) return;
      spawnLetter(prev, snakeCells());
    }, EAT_SPAWN_DELAY_MS);
  }, [schedule, spawnLetter, reportMissingVoice]);

  // ─── Применение нового раунда (после fade-out старой змейки, 2.7) ──
  const applyRound = useCallback(
    (w: GameWord) => {
      wordRef.current = w;
      setTargetWord(w);
      collectedRef.current = 1; // первая буква уже «в животе»
      setCollectedCount(1);
      idleVoicePlayedRef.current = false; // P1-2: новый раунд - новый эпизод
      // Правка B: новая змейка в ПИКСЕЛЯХ (центр холста), угол → 0 (вправо).
      // 1.2: змейка пересоздаётся НА КАЖДЫЙ раунд под актуальные boardSize/
      // cellSize - поворот/resize больше не оставляет устаревшие координаты.
      const freshSnake = createInitialSnake({ w: boardW, h: boardH }, cellSize);
      snakeRef.current = freshSnake;
      setSnake(freshSnake);
      // Анти-джиттер: сброс UI-движка - сегменты поедут/телепортируются
      // в стартовые позиции (проверка «прыжка» решит), аккумулятор с нуля
      segmentTargets.value = freshSnake;
      // 3.1: онбординг - медленный темп 600 мс; дальше - штатная скорость
      const roundSpeed = isOnboardingRef.current
        ? 600
        : wordLevelRef.current === 1
          ? Math.round(speedMs * LEVEL_1_STEP_FACTOR)
          : speedMs;
      tweenDuration.value = roundSpeed;
      tickDurationSV.value = roundSpeed;
      tickAccum.value = 0;
      angleRef.current = 0;
      headAngleShared.value = 0;
      letterPosRef.current = null;
      setLetterPos(null);
      // Волна v2 (E): бомба не переживает смену раунда
      bombRef.current = null;
      setBombPos(null);
      setGameState('playing');
      setShowCard(false);
      setBonusModal(null); // модалки наград не переживают смену раунда (1.5/3.1)
      setSpark(null);
      setBursts([]); // Волна v2 (F): взрывы не переживают смену раунда
      setTrails([]); // 2.1: старый след не переживает смену раунда
      setHearts([]); // 5.1: старые сердечки - тоже
      catWarnedRef.current = false; // 3.3: «Кот близко!» - раз за раунд

      // 3.2: механики раунда - по уровню слов (или пустой онбординг, 3.1)
      const baseMech = isOnboardingRef.current
        ? EMPTY_MECHANICS
        : MECHANICS_BY_LEVEL[wordLevelRef.current];
      // 4.3: тумблеры родительской зоны гасят механики поверх уровня
      const cfg = parentCfgRef.current;
      const mech = {
        ...baseMech,
        cat: baseMech.cat && cfg.cat,
        cubes: baseMech.cubes && cfg.cubes,
        weather: baseMech.weather && cfg.weather,
      };

      // 1.1/3.2: лужицы - количество и шанс паутины из таблицы уровня;
      // не на змейке и не друг на друге
      const types = (Object.keys(OBSTACLE_EMOJI) as ObstacleType[]).filter(
        (t) => t !== 'sticky',
      );
      const list: Obstacle[] = [];
      for (let i = 0; i < mech.obstacles; i++) {
        const cell = randomFreeCell(
          [...freshSnake, ...list.map((o) => ({ x: o.x, y: o.y }))],
          grid,
        );
        const sticky = Math.random() < mech.stickyChance;
        list.push({
          id: i + 1,
          x: cell.x,
          y: cell.y,
          type: sticky
            ? 'sticky'
            : types[Math.floor(Math.random() * types.length)]!,
          // 2.2: 20 % лужиц «живые» - двигаются (паутина стоит намертво)
          moving: !sticky && Math.random() < MOVING_CHANCE,
        });
      }
      obRef.current = list;
      setObstacles(list);
      slowNextRef.current = false; // замедление прошлого раунда не переживает сброс

      // Этап 3: магнит 🧲 - на 4+ буквенных словах шанс 20 %; съели -
      // 3 буквы спавнятся рядом с головой (3.2: только с включённой механикой)
      setMagnetPos(null);
      magnetRef.current = null;
      magnetStickyRef.current = 0;

      // Озвучить задание - ДО планирования кота (P2-6): задержка спавна читает
      // СВЕЖИЙ totalMs текущей склейки, а не handle прошлого раунда.
      // Этап 4: тихое «шипение» змейки при старте раунда - файл появился
      // (исключение из «руления молча»: это событие старта, не руление).
      playSfx('hiss');
      // Задание - файлами: «Собери слово» (actions/) + слово (words/),
      // на первом раунде ещё и первая целевая буква (bukvi/). Файлы в bukvi/
      // - НАЗВАНИЯ букв («эм», «ка») - выбор владельца (методика letter name).
      // speakRoundTask гасит предыдущую склейку и каналы перед новой.
      speakRoundTask(w, isFirstRoundRef.current);
      isFirstRoundRef.current = false;

      // 1.5 + 3.2: кот - только если уровень разрешает
      setCat(null);
      catRef.current = null;
      setCatDist(null);
      // Волна v4 (A/B): помощники и их карточки не переживают смену раунда
      catPxRef.current = null;
      dogPxRef.current = null;
      setDogOn(false);
      setDogCardOn(false);
      dogTicksRef.current = 0;
      friendPxRef.current = null;
      friendCarryRef.current = null;
      friendTrailRef.current = [];
      friendCardRef.current = false;
      setFriendCardOn(false);
      setFriend(null);
      friendTicksRef.current = 0;
      setWeatherCard(null);
      setSpriteOutro(null);
      const token = roundTokenRef.current;
      if (mech.cat && (w.word.length >= 4 || Math.random() < 0.5)) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const c = randomFreeCell(
            [...freshSnake, ...obRef.current.map((o) => ({ x: o.x, y: o.y }))],
            grid,
          );
          catRef.current = c;
          setCat(c);
          // Волна v4 (A/B): кот выходит в пикселях (центр клетки, без рывка);
          // карточка 🐕 появляется в панели - тап выпускает собаку
          const catCenter = cellCenter(c, cellSize);
          catPxRef.current = catCenter;
          catX.value = catCenter.x;
          catY.value = catCenter.y;
          setDogCardOn(true);
          // 3.3: стартовая дистанция до головы - обводка «опасно» с первого кадра
          const hp = freshSnake[0];
          const hx = Math.floor(hp.x / cellSize);
          const hy = Math.floor(hp.y / cellSize);
          setCatDist(Math.abs(c.x - hx) + Math.abs(c.y - hy));
          Speech.stop();
          void playActionSound('myau').then((played) => {
            if (!played) reportMissingVoice('action', 'myau');
          });
          // Мяу не наезжает на букву задания: ждём конца склейки + 200 мс
          // (P2-6 аудита). CAT_SPAWN_DELAY_MS остаётся минимумом.
        }, Math.max(CAT_SPAWN_DELAY_MS, (taskVoiceRef.current?.totalMs ?? 0) + 200));
      }

      // Этап 3: спавн магнита - после кота, чтобы не занимать его клетку
      // (3.1: в онбординге магнита нет)
      if (!isOnboardingRef.current && w.word.length >= 4 && Math.random() < MAGNET_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const c = randomFreeCell(
            [
              ...snakeCells(),
              ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
              ...(letterPosRef.current ? [letterPosRef.current] : []),
              ...(portalsRef.current ?? []),
              ...(bonusRef.current ? [bonusRef.current] : []),
              ...v3EventCells(),
              ...(eventCubesRef.current.length
                ? eventCubesRef.current.map((c2) => ({ x: c2.x, y: c2.y }))
                : []),
            ],
            grid,
          );
          magnetRef.current = c;
          setMagnetPos(c);
        }, MAGNET_SPAWN_DELAY_MS);
      }

      // Этап 3: стены - шанс 40 % на раунд; спавн через 4 с (когда уже встали
      // лужицы/кот/магнит - стены их не занимают), живут 15 с, исчезают сами.
      // 3.2: только если уровень разрешает стены
      if (mech.walls && Math.random() < WALL_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return; // раунд сменился
          // Что нельзя занимать стеной (включая окрестности головы радиус 2 -
          // улучшение 4: не рожать стену вплотную к змейке)
          const headPx = snakeRef.current[0];
          // Правка B: голова в пикселях → клетка для зоны-радиуса
          const head = {
            x: Math.floor(headPx.x / cellSize),
            y: Math.floor(headPx.y / cellSize),
          };
          const taken: Point[] = [
            ...snakeCells(),
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
            ...(portalsRef.current ?? []),
            ...(bonusRef.current ? [bonusRef.current] : []),
            ...v3EventCells(),
            ...(magnetRef.current ? [magnetRef.current] : []),
            ...eventCubesRef.current.map((c) => ({ x: c.x, y: c.y })),
          ];
          for (let dx = -2; dx <= 2; dx++) {
            for (let dy = -2; dy <= 2; dy++) {
              taken.push({
                x: (head.x + dx + COLS) % COLS,
                y: (head.y + dy + ROWS) % ROWS,
              });
            }
          }
          const wall = createWall(grid, taken);
          if (wall) {
            wallsRef.current = [...wallsRef.current, wall];
            setWalls(wallsRef.current);
            playSfx('click'); // лёгкий сигнал появления (хаптика Light внутри)
            // Стена живёт 15 с - потом растворяется сама
            schedule(() => {
              if (roundTokenRef.current !== token) return;
              wallsRef.current = wallsRef.current.filter((w) => w.id !== wall.id);
              setWalls(wallsRef.current);
            }, WALL_LIFETIME_MS);
          }
        }, WALL_SPAWN_DELAY_MS);
      }

      // Погода живёт ОДИН раунд (как сезон раньше): при новом раунде -
      // плавное гашение частиц и возврат фона (animateWeather(null) молчит)
      animateWeather(null);

      // 2.3: «пуф» пряток и 2.5 бонусная звезда прошлого раунда не живут
      setLetterHidePuff(null);
      setBonusPos(null);
      bonusRef.current = null;

      // Этап 2: кубик/бонусы не переживают смену раунда; скин из
      // «перекраски» также откатывается к выбранному владельцем
      setEventCubes([]);
      eventCubesRef.current = [];
      speedBoostRef.current = 1;
      growLeftRef.current = 0;
      skinRef.current = savedSkinRef.current;
      setSkin(savedSkinRef.current);
      setFlashVisible(false);
      // Правка C: кубик-молния не переживает раунд (2.6: панельные события
      // и звёздный дождь удалены - их стейтов больше нет)
      setLightningCubeVisible(false);
      streakRef.current = 0; // серия 🔥 не переживает смену раунда
      setStreakToast(null);

      // Этап 3: стены прошлого раунда не живут
      setWalls([]);
      wallsRef.current = [];

      // 2.1: пара порталов 🌪️ - на 4+ буквенных словах с шансом 30 %
      // (3.2: только с включённым уровнем порталов)
      setPortals(null);
      portalsRef.current = null;
      if (mech.portals && w.word.length >= 4 && Math.random() < PORTAL_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...freshSnake,
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...v3EventCells(),
            ...(magnetRef.current ? [magnetRef.current] : []),
          ];
          const a = randomFreeCell(taken, grid);
          const b = randomFreeCell([...taken, a], grid);
          const pr: [Point, Point] = [a, b];
          portalsRef.current = pr;
          setPortals(pr);
        }, PORTAL_SPAWN_DELAY_MS);
      }

      // 2.5: бонусная звезда ⭐ - шанс 30 %; появляется чуть позже раунда
      // (3.1: в онбординге бонусной звезды нет)
      if (!isOnboardingRef.current && Math.random() < BONUS_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...snakeCells(),
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(portalsRef.current ?? []),
            ...(magnetRef.current ? [magnetRef.current] : []),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
          ];
          const c = randomFreeCell(taken, grid);
          bonusRef.current = c;
          setBonusPos(c);
        }, BONUS_SPAWN_DELAY_MS);
      }

      // 3.3: магический 🌈 - триггер смены погоды. Этап 6: на ПЕРВОМ раунде
      // (ещё ни одного собранного слова) погоды нет - ребёнок сперва
      // осваивает игру; шанс на раунд - по уровню слов (20/35/50 %)
      // Волна v4 (A): погода - карточка в панели с иконкой выбранной погоды
      // (вместо 🌈 на поле); погода выбирается сразу, тап её включает
      if (
        mech.weather &&
        sessionCountRef.current > 0 &&
        Math.random() < WEATHER_CHANCE_BY_LEVEL[wordLevelRef.current]
      ) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          setWeatherCard(
            pickSnakeWeather(weatherRef.current?.key ?? null, WEATHERS_BY_LEVEL[wordLevelRef.current]),
          );
        }, MAGIC_SPAWN_DELAY_MS);
      }

      // Этап 2: событийный кубик - шанс 40 % на раунд, появляется через 3 с,
      // живёт 8 с или до порога тапов своего вида (3.2: только по уровню)
      if (mech.cubes && Math.random() < CUBE_CHANCE) {
        schedule(() => {
          if (roundTokenRef.current !== token) return;
          const taken = [
            ...snakeCells(),
            ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
            ...(letterPosRef.current ? [letterPosRef.current] : []),
            ...(portalsRef.current ?? []),
            ...(magnetRef.current ? [magnetRef.current] : []),
            ...(bonusRef.current ? [bonusRef.current] : []),
            ...v3EventCells(),
          ];
          const pos = randomFreeCell(taken, grid);
          // Точки прогресса свисают из-под клетки - не рождаем кубик
          // в самом нижнем ряду, чтобы они не обрезались рамкой холста
          if (pos.y > ROWS - 2) pos.y = ROWS - 2;
          const kinds = Object.keys(CUBE_VIEW) as EventCubeKind[];
          const kind = kinds[Math.floor(Math.random() * kinds.length)]!;
          const cube: EventCube = {
            id: Date.now(),
            x: pos.x,
            y: pos.y,
            taps: 0,
            tapsNeeded: CUBE_TAPS_BY_KIND[kind],
            kind,
          };
          setEventCubes([cube]);
          eventCubesRef.current = [cube];

          // Никто не дотапал - кубик сам исчезает (фильтр по id безопасен
          // в любом случае: applyRound перед этим уже чистит оба хранилища)
          schedule(() => {
            if (roundTokenRef.current !== token) return;
            setEventCubes((prev) => prev.filter((c) => c.id !== cube.id));
            eventCubesRef.current = eventCubesRef.current.filter(
              (c) => c.id !== cube.id,
            );
          }, CUBE_LIFETIME_MS);
        }, CUBE_SPAWN_DELAY_MS);
      }

      // Плавное появление новой змейки (при reduceMotion - сразу видна)
      if (reduceMotion) {
        snakeEnter.value = 1;
      } else {
        snakeEnter.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
      }

      // Разместить первую целевую букву (индекс 1 - вторая буква слова);
      // 1.2: снапшот из СВЕЖЕЙ змейки (не из замыкания-стейта)
      spawnLetter(
        1,
        freshSnake.map((p) => ({
          x: Math.floor(p.x / cellSize),
          y: Math.floor(p.y / cellSize),
        })),
      );
    },
    [reduceMotion, snakeEnter, spawnLetter, schedule, speakRoundTask, grid, boardW, boardH,
     segmentTargets, tweenDuration, tickDurationSV, tickAccum, speedMs, animateWeather, cellSize,
     reportMissingVoice],
  );

  // ─── Новый раунд (2.7): старая змейка растворяется, потом новая плавно выезжает.
  // При reduceMotion - мгновенно, без фаз.
  const startRound = useCallback(
    (word?: GameWord) => {
      const w =
        word ??
        pickRandomWord(
          wordRef.current,
          LEVEL_MAX_LEN[wordLevelRef.current],
          categoryRef.current,
        ); // 3.1 + 4.2
      roundTokenRef.current += 1; // отменяем отложенные действия прошлого раунда
      const token = roundTokenRef.current;

      if (reduceMotion) {
        applyRound(w);
        return;
      }

      // Фаза 1: растворить старую змейку (opacity 1 → 0, scale 1 → 0.8)
      snakeEnter.value = withTiming(0, { duration: 250, easing: Easing.in(Easing.quad) });
      // Фаза 2: на её место - сброс состояния и появление новой
      schedule(
        () => {
          if (roundTokenRef.current !== token) return; // раунд уже сменён как минимум один раз
          applyRound(w);
        },
        260,
      );
    },
    [reduceMotion, snakeEnter, applyRound, schedule],
  );

  // Прокидываем startRound в ref для handleWordComplete (см. выше)
  useEffect(() => {
    startRoundRef.current = () => startRound();
  }, [startRound]);

  // ─── Правка B: управление УГЛОМ (360°) ─────────────────
  // Каналы (джойстик/удержание холста/ПКМ) передают угол: atan2(dy, dx).
  // Разворот на 180° (перекрытие >135°) запрещён - согласовано с прежними
  // правилами «не развернись резко».
  const handleAngleChange = useCallback(
    (newAngle: number) => {
      if (gameState !== 'playing' || showCard) return;
      lastInputAtRef.current = Date.now(); // 2.4/3.5: ребёнок активен
      // 3.5: если тик стоял на idle-паузе - любой ввод возвращает движение
      if (!tickEnabled.value) {
        tickEnabled.value = focused && !bonusModal && !platformPausedRef.current;
        if (tickEnabled.value) tickAccum.value = 0;
      }
      resetHint(); // ребёнок активен - откладываем подсказку
      const diff = Math.abs(normalizeAngle(newAngle - angleRef.current));
      if (diff > Math.PI * (160 / 180)) return; // резкий разворот запрещён (>160°)
      angleRef.current = newAngle;
      headAngleShared.value = newAngle; // глаза головы следят на worklet-е
      // Звук руления убран по запросу владельца (2026-10-27): «click» на каждый
      // значимый поворот при активном свайпе сливался в треск. Вибрация осталась,
      // но с паузой TURN_HAPTIC_MS - иначе impactAsync шёл на каждый pointermove
      // и давал непрерывный гул вместо тактильного «щелчка».
      if (diff >= (3 * Math.PI) / 180) {
        const now = Date.now();
        if (now - lastTurnHapticAtRef.current > TURN_HAPTIC_MS) {
          lastTurnHapticAtRef.current = now;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      }
    },
    [gameState, showCard, resetHint, focused, bonusModal, tickEnabled, tickAccum],
  );

  // Каналы управления (свайп/тап/ПКМ) зовут единый обработчик угла
  useEffect(() => {
    dirHandlerRef.current = (a: number | null) => {
      if (a !== null) handleAngleChange(a);
    };
  }, [handleAngleChange]);

  // ─── Этап 3: событийные кубики 🎁 ──────────────────────
  // В какую клетку (если вообще в кубик) пришёл тап по холсту
  const hitCube = useCallback(
    (x: number, y: number): EventCube | null =>
      eventCubesRef.current.find((c) => {
        const cx = c.x * cellSize + cellSize / 2;
        const cy = c.y * cellSize + cellSize / 2;
        return Math.hypot(x - cx, y - cy) < cellSize * 0.7;
      }) ?? null,
    [cellSize],
  );

  // Тап по кубику: 1–4 тапа зажигают точки, 5-й - награда по типу
  const handleCubeTap = (cubeId: number) => {
    const cube = eventCubesRef.current.find((c) => c.id === cubeId);
    if (!cube) return;
    playSfx('click'); // хаптика Light внутри

    const nextTaps = cube.taps + 1;
    if (nextTaps < cube.tapsNeeded) {
      // Промежуточный тап - загорается очередная точка
      const updated = eventCubesRef.current.map((c) =>
        c.id === cubeId ? { ...c, taps: nextTaps } : c,
      );
      eventCubesRef.current = updated; // ref синхронно - для следующих тапов
      setEventCubes(updated);
      return;
    }

    // Сработал: взрыв ✨, свой звук вида (этап 4: grow/star, skin/click,
    // остальные - win; хаптика Success внутри playSfx - не дублируем Haptics)
    playSfx(CUBE_SFX[cube.kind]);
    if (!reduceMotion) {
      sparkIdRef.current += 1;
      const sId = sparkIdRef.current;
      // Правка B: искра в пикселях (центр клетки кубика)
      setSpark({ id: sId, pos: cellCenter({ x: cube.x, y: cube.y }, cellSize) });
      schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
    }

    if (cube.kind === 'stars') {
      (async () => {
        await addStars(3);
      })();
      Speech.stop();
      void playActionSound('trizvezdy').then((played) => {
        if (!played) reportMissingVoice('action', 'trizvezdy');
      });
    } else if (cube.kind === 'speed') {
      // Ускорение на 5 с - множителем в tickFn: тик постоянно перезаписывает
      // tickDurationSV, прямой её сдвиг тут же отменился бы следующим тиком
      speedBoostTokenRef.current += 1;
      const boostToken = speedBoostTokenRef.current;
      speedBoostRef.current = CUBE_SPEED_BOOST;
      schedule(() => {
        if (speedBoostTokenRef.current === boostToken) {
          speedBoostRef.current = 1;
        }
      }, CUBE_SPEED_BOOST_MS);
      Speech.stop();
      void playActionSound('byastree').then((played) => {
        if (!played) reportMissingVoice('action', 'byastree');
      });
    } else if (cube.kind === 'grow') {
      // «Шарик»: змейка временно длиннее на 2 круга (токен - повторный
      // шарик не сокращает ссылку первого)
      growTokenRef.current += 1;
      const growToken = growTokenRef.current;
      growLeftRef.current = CUBE_GROW_LEN;
      schedule(() => {
        if (growTokenRef.current === growToken) growLeftRef.current = 0;
      }, CUBE_GROW_MS);
      Speech.stop();
      void playActionSound('rastu').then((played) => {
        if (!played) reportMissingVoice('action', 'rastu');
      });
    }

    // Удалить сработавший кубик (РОВНО один раз, в конце)
    const rest = eventCubesRef.current.filter((c) => c.id !== cubeId);
    eventCubesRef.current = rest;
    setEventCubes(rest);
  };

  // Рефы для PanResponder (memo deps - только cellSize; правило AGENTS):
  // hitCube/handleCubeTap - свежие ссылки, кубик-флаг - «жест начался с кубика»
  const hitCubeRef = useRef(hitCube);
  const handleCubeTapRef = useRef<(id: number) => void>(() => {});
  const cubeTapFlagRef = useRef(false);
  useEffect(() => {
    hitCubeRef.current = hitCube;
  }, [hitCube]);
  useEffect(() => {
    handleCubeTapRef.current = handleCubeTap;
  });

  // Касания на холсте - «УДЕРЖАНИЕ»: направление задаётся в момент
  // нажатия и обновляется НА ЛЕТУ, пока палец/кнопка не отпущены.
  // Тап (нажал-отпустил) тоже работает: на grant направление идёт к точке
  // касания. ПКМ (web) сюда не попадает - её обрабатывает DOM-обработчик
  // ниже. Пока держишь - змейка непрерывно «рулится» к точке касания:
  // по мере её движения вектор цели перестраивается, и змейка может
  // плавно вести курс во все стороны (360°, дискретно по 8 секторам).
  const panResponder = useMemo(() => {
    // Правка B: «рулёжный» шаг - вектор «голова → точка касания» в ПИКСЕЛЯХ
    // → непрерывный угол (atan2). Натив даёт locationX/Y, web - offsetX/Y.
    const steer = (evt: GestureResponderEvent) => {
      const ne = evt.nativeEvent as unknown as {
        locationX?: number;
        locationY?: number;
        offsetX?: number;
        offsetY?: number;
      };
      const lx = Number.isFinite(ne.locationX) ? ne.locationX! : ne.offsetX;
      const ly = Number.isFinite(ne.locationY) ? ne.locationY! : ne.offsetY;
      if (!Number.isFinite(lx) || !Number.isFinite(ly)) return;
      // Координаты касания - сразу в системе поля (контейнер = матрица)
      const gridX = lx!;
      const gridY = ly!;
      const head = snakeRef.current[0];
      const dx = gridX - head.x;
      const dy = gridY - head.y;
      // Слишком близко к голове - направление неясно, пропускаем
      // (иначе змейка дёргается, когда палец стоит рядом с ней)
      const angle = vectorToAngle(dx, dy, cellSize * 0.5);
      if (angle !== null) dirHandlerRef.current(angle);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: (evt) => {
        // 5.1: штемпель начала жеста - короткий тап (<100 мс) = гладьба
        grantTimeRef.current = Date.now();
        const ne = evt.nativeEvent as unknown as {
          button?: number;
          locationX?: number;
          locationY?: number;
          offsetX?: number;
          offsetY?: number;
        };
        const lx = Number.isFinite(ne.locationX) ? ne.locationX! : ne.offsetX;
        const ly = Number.isFinite(ne.locationY) ? ne.locationY! : ne.offsetY;
        // Этап 3: тап по событийному кубику - захватываем жест (растёт
        // счётчик точек), но НЕ ведём змейку (grant/move пропустят) и не
        // считаем его гладьбой (флаг сбросится в Release)
        if (ne.button !== 2 && Number.isFinite(lx) && Number.isFinite(ly)) {
          const cube = hitCubeRef.current(lx!, ly!);
          if (cube) {
            cubeTapFlagRef.current = true;
            handleCubeTapRef.current(cube.id);
            return true;
          }
        }
        return ne.button !== 2; // не захватываем ПКМ
      },
      onMoveShouldSetPanResponder: (evt) =>
        !rmbHoldingRef.current, // движение при удержании - наш жест
      // Нажали - сразу ведём к точке касания (и «тап», и «удержание»);
      // жест, начавшийся с кубика, рулёжкой не является
      onPanResponderGrant: (evt) => {
        if (cubeTapFlagRef.current) return;
        steer(evt);
      },
      // Держим и ведём - рулим непрерывно, пока палец не отпущен
      onPanResponderMove: (evt) => {
        if (cubeTapFlagRef.current) return;
        steer(evt);
      },
      // 5.1: отпустили - если жест был коротким и попал в голову, гладим;
      // жест, начавшийся с кубика, - только тапы, без гладьбы и рулёжки
      onPanResponderRelease: (evt) => {
        if (cubeTapFlagRef.current) {
          cubeTapFlagRef.current = false;
          return;
        }
        if (rmbHoldingRef.current) return; // ПКМ - не гладим
        if (Date.now() - grantTimeRef.current > 120) return; // это руление
        const ne = evt.nativeEvent as unknown as {
          locationX?: number;
          locationY?: number;
          offsetX?: number;
          offsetY?: number;
        };
        const lx = Number.isFinite(ne.locationX) ? ne.locationX! : ne.offsetX;
        const ly = Number.isFinite(ne.locationY) ? ne.locationY! : ne.offsetY;
        if (!Number.isFinite(lx) || !Number.isFinite(ly)) return;
        const gridX = lx!;
        const gridY = ly!;
        const head = snakeRef.current[0];
        const dx = gridX - head.x;
        const dy = gridY - head.y;
        // Палец на голове (радиус 0.55·cell) - гладим
        if (Math.hypot(dx, dy) < cellSize * 0.55) handlePetRef.current();
      },
    });
  }, [cellSize]);

  // ─── Управление мышью (web): зажатая ПКМ → курсор ведёт змейку ──
  // Слушаем DOM напрямую (только на web): mousedown ПКМ на холсте -
  // «зажали», движения мыши меняют направление к курсору, mouseup/blur -
  // отпустили. Контекстное меню браузера на холсте блокируем - ПКМ тут
  // является элементом управления, а не меню.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    // 1.4: холст ищем по стабильному id (см. рендер board) - селектор по
    // aria-label ломался при любой правке текста подсказки
    const board = document.getElementById('snake-board');
    if (!board) return;

    // Правка B: направление «от головы змейки к курсору» - непрерывный угол
    // (atan2 в пикселях); никакого квантования в 8 секторов
    const toAngle = (clientX: number, clientY: number): number | null => {
      const rect = board.getBoundingClientRect();
      const head = snakeRef.current[0];
      const dx = clientX - (rect.left + head.x);
      const dy = clientY - (rect.top + head.y);
      // Мышь точнее пальца - порог чуть меньше, чем у тапа (0.4 против 0.5)
      return vectorToAngle(dx, dy, cellSize * 0.4);
    };

    let lastAngle: number | null = null; // не спамим кликами на каждый mousemove

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 2) return; // только правая кнопка мыши
      e.preventDefault();
      rmbHoldingRef.current = true;
      lastAngle = null;
      const a = toAngle(e.clientX, e.clientY);
      if (a !== null) {
        lastAngle = a;
        dirHandlerRef.current(a);
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!rmbHoldingRef.current) return;
      const a = toAngle(e.clientX, e.clientY);
      if (a !== null && (lastAngle === null || Math.abs(normalizeAngle(a - lastAngle)) >= (3 * Math.PI) / 180)) {
        lastAngle = a;
        dirHandlerRef.current(a);
      }
    };
    const stop = () => {
      rmbHoldingRef.current = false;
      lastAngle = null;
    };
    const onContextMenu = (e: Event) => e.preventDefault(); // ПКМ = управление

    board.addEventListener('mousedown', onMouseDown);
    board.addEventListener('mousemove', onMouseMove);
    board.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('mouseup', stop);
    window.addEventListener('blur', stop); // потеря фокуса - не оставляем «зажатой»

    return () => {
      board.removeEventListener('mousedown', onMouseDown);
      board.removeEventListener('mousemove', onMouseMove);
      board.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('blur', stop);
      stop();
    };
  }, [cellSize]);

  // ─── Логика шага змейки + frameCallback-движок тика ────
  // setTimeout-цикл УБРАН (анти-джиттер): таймер гулял на ±10–30 мс,
  // из-за этого tween стартовал в разное время после каждого setState.
  // Теперь кадровые дельты копятся в useFrameCallback (точность ±1 кадр),
  // а логика шага живёт в tickFn и пробрасывается в worklet через runOnJS.

  // Врата тика: frameCallback крутится всегда, но шагает только в игре.
  // Включение = новый забег - аккумулятор с нуля (без «хвоста» паузы).
  useEffect(() => {
    tickEnabled.value =
      focused && gameState === 'playing' && !showCard && !bonusModal && !platformPausedRef.current;
    if (tickEnabled.value) tickAccum.value = 0;
  }, [focused, gameState, showCard, bonusModal, tickEnabled, tickAccum]);

  // Пауза площадки: тик замирает, но раунд, скорость и позиция сохраняются.
  useEffect(
    () =>
      onPlatformPause((paused) => {
        platformPausedRef.current = paused;
        tickEnabled.value =
          !paused && focused && gameState === 'playing' && !showCard && !bonusModal;
        if (tickEnabled.value) tickAccum.value = 0;
      }),
    [focused, gameState, showCard, bonusModal, tickEnabled, tickAccum],
  );

  // Логика одного шага (без setTimeout - следующий тик наберёт frameCallback).
  // Свежая версия попадает в worklet автоматически: замыкание пересоздаётся
  // при смене любой из этих зависимостей.
  const tickFn = useCallback(() => {
      // 3.2: счётчик шагов - каждый 3-й шаг играет «шорк» одним из трёх
      // вариантов (файлы появились 2026-10-30; без вибрации - см. sounds.ts).
      stepCounterRef.current += 1;
      if (stepCounterRef.current % 3 === 0) playSfx('step');

      // ── Правка B: движение в ПИКСЕЛЯХ под непрерывным углом ──
      // Один тик = один шаг cellSize (визуальная скорость как раньше:
      // клетка за 450/380 мс). Wrap-around в пикселях: выход за край -
      // появляемся с другой стороны. Смерти НЕТ (ни стены, ни хвост).
      const head = snakeRef.current[0];
      const step = cellSize;
      let newHead: PixelPoint = {
        x: head.x + Math.cos(angleRef.current) * step,
        y: head.y + Math.sin(angleRef.current) * step,
      };
      newHead.x = ((newHead.x % boardW) + boardW) % boardW;
      newHead.y = ((newHead.y % boardH) + boardH) % boardH;

      // Этап 3: стена - головой в клетку стены не заезжаем; отскок по нормали
      // (3.4, см. ниже): сегменты не растут, tween не трогаем - следующий тик
      // пойдёт отражённым углом
      const hitWall = wallsRef.current.find((w) =>
        w.cells.some((c) => near(newHead, cellCenter(c, cellSize), cellSize * 0.7)),
      );
      if (hitWall) {
        // 3.4: отскок по НОРМАЛИ стены (зеркальное отражение угла
        // 2·φнормали − угол) вместо «разворота на 180°»: змейка уходит
        // вдоль стены, а не бьётся в неё туда-обратно.
        let bestCell = hitWall.cells[0]!;
        let bestDist = Number.POSITIVE_INFINITY;
        for (const c of hitWall.cells) {
          const cc = cellCenter(c, cellSize);
          const d = Math.hypot(cc.x - head.x, cc.y - head.y);
          if (d < bestDist) {
            bestDist = d;
            bestCell = c;
          }
        }
        const center = cellCenter(bestCell, cellSize);
        const incoming = angleRef.current;
        let nx = head.x - center.x;
        let ny = head.y - center.y;
        let len = Math.hypot(nx, ny);
        if (len < 1e-3) {
          // голова ровно в центре клетки стены - нормаль против хода
          nx = -Math.cos(incoming);
          ny = -Math.sin(incoming);
          len = 1;
        }
        const normalAngle = Math.atan2(ny / len, nx / len);
        let bounced = normalizeAngle(2 * normalAngle - incoming);
        // Скользящий удар (почти вдоль стены, отражение почти не меняет
        // угол) - уводим на 90°, иначе змейка «залипнет» у стены.
        if (Math.abs(normalizeAngle(bounced - incoming)) < 0.25) {
          bounced = normalizeAngle(incoming + Math.PI / 2);
        }
        angleRef.current = bounced;
        headAngleShared.value = bounced; // глаза разворачиваются
        playSfx('bonk'); // 3.4: «бонк» + тяжёлая хаптика (не 'wrong')
        return; // этот шаг отменён; следующий - через интервал тика
      }

      // 3. Съел ли букву? (ЕЩЁ не съели: сначала портал & бонуса)

      // 2.1 Портал: голова рядом с одной из пары - вылет из другой
      // (телепорт «перепрыгнет» через anim в SnakeSegment)
      const pr = portalsRef.current;
      if (pr) {
        const [a, b] = pr;
        const ac = cellCenter(a, cellSize);
        const bc = cellCenter(b, cellSize);
        let out: Point | null = null;
        if (near(newHead, ac, cellSize * 0.7)) out = b;
        else if (near(newHead, bc, cellSize * 0.7)) out = a;
        if (out) {
          newHead = cellCenter(out, cellSize);
          playSfx('star');
          // искры в клетке выхода
          if (!reduceMotion) {
            sparkIdRef.current += 1;
            const sId = sparkIdRef.current;
            setSpark({ id: sId, pos: newHead });
            schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
          }
        }
      }

      // 2.5 Бонусная звезда: коснулся головой - +1 ⭐
      const bonus = bonusRef.current;
      if (bonus && near(newHead, cellCenter(bonus, cellSize), cellSize * 0.7)) {
        bonusRef.current = null;
        setBonusPos(null);
        playSfx('star');
        (async () => {
          await addStars(1);
        })();
        if (!reduceMotion) {
          sparkIdRef.current += 1;
          const sId = sparkIdRef.current;
          setSpark({ id: sId, pos: newHead });
          schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
        }
      }

      const lp = letterPosRef.current;
      const ate = !!lp && near(newHead, cellCenter(lp, cellSize), cellSize * 1.0);

      // ── Правка B: rope-follow - сегменты тянутся к предыдущему ──
      // Дельта считается через край (wrapDelta), чтобы хвост переезжал
      // wrap так же бесшовно, как раньше. При съедании хвост дублируется
      // (rope сам растянет копию на следующий шаг).
      const prevSnake = snakeRef.current;
      const newSnake: PixelPoint[] = [...prevSnake];
      newSnake[0] = newHead;
      for (let i = 1; i < newSnake.length; i++) {
        const prev = newSnake[i - 1];
        const cur = newSnake[i];
        const dx = wrapDelta(prev.x - cur.x, boardW);
        const dy = wrapDelta(prev.y - cur.y, boardH);
        const dist = Math.hypot(dx, dy);
        if (dist > cellSize) {
          const move = dist - cellSize;
          const nx = cur.x + (dx / dist) * move;
          const ny = cur.y + (dy / dist) * move;
          newSnake[i] = {
            x: ((nx % boardW) + boardW) % boardW,
            y: ((ny % boardH) + boardH) % boardH,
          };
        }
      }

      // Длина: baseLen + пустые круги роста; не длиннее prev+1 (рост по кругу)
      const collectedNow = collectedRef.current + (ate ? 1 : 0);
      const baseLen = snakeLength(collectedNow, wordRef.current.word.length);
      const targetLen = baseLen + (growLeftRef.current > 0 ? CUBE_GROW_LEN : 0);
      const cap = Math.min(targetLen, prevSnake.length + 1);
      while (newSnake.length < cap) {
        const tail = newSnake[newSnake.length - 1];
        newSnake.push({ x: tail.x, y: tail.y });
      }
      while (newSnake.length > targetLen) newSnake.pop();

      // 1.1/1.2 + Этап 3 + погоды: реальная задержка ЭТОГО шага (лужа -
      // дольше, буст кубика - короче, погода ≤1.25× дольше: снег/туман
      // «вяжут»). Она же - длительность tween (БЕЗ 1.1x) и интервал тика.
      let base = slowNextRef.current
        ? Math.round(currentSpeed * SLOW_FACTOR)
        : currentSpeed;

      // Этап 3: мягкий старт первого раунда - линейный разгон от 600 мс до
      // штатного темпа за 2 с; по завершении ref обнуляется и не мешает
      if (slowStartAtRef.current !== null) {
        const t = (Date.now() - slowStartAtRef.current) / SOFT_START_MS;
        if (t >= 1) {
          slowStartAtRef.current = null; // разгон закончен - живём штатно
        } else {
          base = Math.round(SOFT_START_DELAY_MS + (base - SOFT_START_DELAY_MS) * t);
        }
      }

      // 3.5: ребёнок отвлёкся (нет ввода) - шаг вдвое медленнее, затем полная
      // остановка. Любой ввод (handleAngleChange) снимает паузу. При
      // reduceMotion не замедляем - меньше движения комфортнее.
      if (!reduceMotion) {
        const idleFor = Date.now() - lastInputAtRef.current;
        if (idleFor > IDLE_PAUSE_MS) {
          tickEnabled.value = false;
          tickAccum.value = 0;
          return;
        }
        if (idleFor > IDLE_SLOW_MS) base = Math.round(base * 2);
      }

      // Волна v4 (E): первый уровень слов - шаг чуть длиннее (LEVEL_1_STEP_FACTOR)
      if (wordLevelRef.current === 1) base = Math.round(base * LEVEL_1_STEP_FACTOR);

      const weatherFactor = weatherRef.current
        ? 1 / weatherRef.current.speedMultiplier
        : 1; // 0.8 → шаг на 25 % дольше
      const nextDelay = Math.round(base * weatherFactor * speedBoostRef.current);
      slowNextRef.current = false; // флаг использован - расходуем

      snakeRef.current = newSnake;
      setSnake(newSnake);

      // ГЛАВНОЕ (анти-джиттер): позиции уходят в UI-поток напрямую -
      // сегменты стартуют tween через useAnimatedReaction, не дожидаясь
      // рендера. Порядок важен: tweenDuration ДО segmentTargets, чтобы
      // реакция прочитала уже новую длительность шага.
      tweenDuration.value = nextDelay;
      tickDurationSV.value = nextDelay;
      segmentTargets.value = newSnake;

      // 2.1 След: хвост ушёл с места → растворяющийся кружок на прежней
      // точке (при съедании хвост стоит - след не нужен)
      if (!reduceMotion && newSnake.length === prevSnake.length) {
        trailIdRef.current += 1;
        const tId = trailIdRef.current;
        const tail = prevSnake[prevSnake.length - 1];
        setTrails((arr) =>
          [
            ...arr,
            {
              id: tId,
              pos: tail,
              // 4.3: радужный след - цвет по кругу из токенов
              color: APP_THEME.rainbowColors[tId % RAINBOW_LEN]!,
            },
          ].slice(-TRAIL_MAX),
        );
        // Родитель сам убирает кружок, когда тот растворился
        schedule(() => setTrails((arr) => arr.filter((t) => t.id !== tId)), TRAIL_MS + 60);
      }

      // 1.1 Лужа: коснулся центр клетки - следующий шаг выезда замедляем.
      // Этап 3: паутина 🕸️ не замедляет - прилипает на 1 с. Любое
      // препятствие рвёт серию 🔥.
      const ob = obRef.current.find((o) =>
        near(newHead, cellCenter(o, cellSize), cellSize * 0.6),
      );
      if (ob) {
        breakStreak();
        playSfx(ob.type === 'sticky' ? 'wrong' : 'star');
        if (!reduceMotion) {
          splashIdRef.current += 1;
          const sId = splashIdRef.current;
          setSplash({ id: sId, pos: newHead, type: ob.type });
          schedule(() => setSplash((s) => (s && s.id === sId ? null : s)), SPLASH_MS);
        }
        if (ob.type === 'sticky') {
          freezeSticky(); // «Ой! Застрял!» - змейка стоит 1 с
        } else {
          slowNextRef.current = true;
        }
      }

      // 1.5: коснулся кота - замерли
      const catPx = catPxRef.current;
      if (catPx && near(newHead, catPx, cellSize * 0.7)) {
        freezeFromCat();
      }

      // Этап 3: голова наехала на магнит 🧲 - 3 буквы будут спавниться
      // близко к голове (текущая - сразу телепортируется поближе)
      const magnet = magnetRef.current;
      if (magnet && near(newHead, cellCenter(magnet, cellSize), cellSize * 0.7)) {
        magnetRef.current = null;
        setMagnetPos(null);
        magnetStickyRef.current = MAGNET_LETTERS;
        playSfx('star');
        Speech.stop();
        void playActionSound('magnit').then((played) => {
          if (!played) reportMissingVoice('action', 'magnit');
        });
        if (!reduceMotion) {
          sparkIdRef.current += 1;
          const sId = sparkIdRef.current;
          setSpark({ id: sId, pos: cellCenter(magnet, cellSize) });
          schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
        }
        if (letterPosRef.current) {
          spawnLetter(collectedRef.current, snakeCells()); // 1-й из 3 зарядов
        }
      }

      // Волна v2 (E): голова наехала на бомбу 💣 - взрыв, серия рвётся,
      // последняя собранная буква выпадает и снова ложится на поле
      const bomb = bombRef.current;
      if (bomb && near(newHead, cellCenter(bomb, cellSize), cellSize * 0.7)) {
        bombRef.current = null;
        setBombPos(null);
        breakStreak(); // бомба - как препятствие: серия 🔥 не выживает
        playSfx('explosion');
        // Волна v2 (F): взрыв 💣 (глиф придёт фолбэком - «💣» не в алфавите)
        triggerBurst(cellCenter(bomb, cellSize), '💣');
        if (!reduceMotion) {
          sparkIdRef.current += 1;
          const sId = sparkIdRef.current;
          setSpark({ id: sId, pos: cellCenter(bomb, cellSize) });
          schedule(() => setSpark((s) => (s && s.id === sId ? null : s)), SPARK_MS);
        }
        handleBombEat();
      }

      if (ate && lp) {
        letterPosRef.current = null;
        setLetterPos(null);
        handleEat(lp);
      }

      // Следующий шаг наберётся аккумулятором кадров в useFrameCallback -
      // длительность шага уже записана выше (tickDurationSV)
    },
    [currentSpeed, grid, handleEat, handleBombEat, triggerBurst, reduceMotion, schedule,
     freezeFromCat, segmentTargets, tweenDuration, tickDurationSV, tickAccum, animateWeather,
     breakStreak, freezeSticky, spawnLetter, boardW, boardH, cellSize, headAngleShared,
     tickEnabled, reportMissingVoice],
  );

  // Движок тика: на каждый кадр копим дельту (первый кадр - 16 мс, фон -
  // не глубже 50 мс, чтобы не «догонять» скачком), набрали длительность -
  // шаг. runOnJS вызывает СВЕЖУЮ tickFn из замыкания - логика всегда
  // соответствует текущему состоянию игры.
  const frameTick = useCallback((frameInfo: FrameInfo) => {
    'worklet';
    if (!tickEnabled.value) return;
    const dt = Math.min(frameInfo.timeSincePreviousFrame ?? 16, 50);
    tickAccum.value += dt;
    if (tickAccum.value >= tickDurationSV.value) {
      tickAccum.value -= tickDurationSV.value;
      runOnJS(tickFn)();
    }
  }, [tickEnabled, tickAccum, tickDurationSV, tickFn]);
  useFrameCallback(frameTick, true);

  // ─── Подвижные лужицы (2.2): шаг раз в 2 с, краб-ходом ──
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard || reduceMotion) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const stepObstacles = () => {
      const list = obRef.current;
      if (list.some((o) => o.moving)) {
        // Что нельзя занимать: змейка, буква, порталы, кот, бонус-звезда,
        // магнит, другие лужицы
        const occupied = new Set<string>([
          ...snakeCells().map((c) => `${c.x},${c.y}`),
          ...(letterPosRef.current
            ? [`${letterPosRef.current.x},${letterPosRef.current.y}`]
            : []),
          ...(portalsRef.current ?? []).map((p) => `${p.x},${p.y}`),
          ...(catRef.current ? [`${catRef.current.x},${catRef.current.y}`] : []),
          ...(bonusRef.current ? [`${bonusRef.current.x},${bonusRef.current.y}`] : []),
          ...(magnetRef.current
            ? [`${magnetRef.current.x},${magnetRef.current.y}`]
            : []),
          // Помощники (кот/собака/подруга) не занимаются бродячими лужами
          ...v3EventCells().map((c) => `${c.x},${c.y}`),
          // Этап 3: клетки стен не занимаются бродячими лужами
          ...wallsRef.current.flatMap((w) =>
            w.cells.map((c) => `${c.x},${c.y}`),
          ),
          ...list.map((o) => `${o.x},${o.y}`),
        ]);
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const;
        let changed = false;
        const nextList = list.map((o) => {
          if (!o.moving) return o;
          const d = dirs[Math.floor(Math.random() * dirs.length)]!;
          const nx = o.x + d[0];
          const ny = o.y + d[1];
          // Край холста или занято - лужица стоит на месте
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return o;
          if (occupied.has(`${nx},${ny}`)) return o;
          occupied.delete(`${o.x},${o.y}`);
          occupied.add(`${nx},${ny}`);
          changed = true;
          return { ...o, x: nx, y: ny };
        });
        if (changed) {
          obRef.current = nextList;
          setObstacles(nextList);
        }
      }
      timer = setTimeout(stepObstacles, MOVING_STEP_MS);
    };
    timer = setTimeout(stepObstacles, MOVING_STEP_MS);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [focused, gameState, showCard, reduceMotion]);

  // ─── Буква прячется (2.3): не съели за 8 с - телепорт с «пуфом» ──
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const checkHide = () => {
      const lp = letterPosRef.current;
      if (lp && Date.now() - letterSpawnAtRef.current >= LETTER_HIDE_MS) {
        // «Пуф» 💨 на старом месте, звук, озвучка - и буква в новом доме
        playSfx('click');
        Speech.stop();
        void playActionSound('ishibukvu').then((played) => {
          if (!played) reportMissingVoice('action', 'ishibukvu');
        });
        if (!reduceMotion) {
          puffIdRef.current += 1;
          const pId = puffIdRef.current;
          // Правка B: «пуф» в пикселях (центр клетки буквы)
          setLetterHidePuff({ id: pId, pos: cellCenter(lp, cellSize) });
          schedule(() => setLetterHidePuff((p) => (p && p.id === pId ? null : p)), SPARK_MS);
        }
        spawnLetter(collectedRef.current, snakeCells());
      }
      timer = setTimeout(checkHide, 1000);
    };
    timer = setTimeout(checkHide, 2000);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [focused, gameState, showCard, reduceMotion, spawnLetter, schedule, cellSize,
      reportMissingVoice]);

  // ─── 2.4: голос-подсказка каждые 5 сек бездействия («Ищи букву!») ──
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard || bonusModal) return;
    const id = setInterval(() => {
      const idleMs = Date.now() - lastInputAtRef.current;
      if (idleMs < 5000) return;
      if (!letterPosRef.current) return;
      // Следующая буква должна существовать (слово ещё не собрано)
      if (!wordRef.current.word[collectedRef.current]) return;
      // 2026-11-03 (D3-2): TTS «Ищи букву X» заменён записью ishibukvu.mp3
      // («Ищи букву!»). Файла с ПОДСТАНОВКОЙ буквы нет, а выдумывать ключ
      // (ishibukvu<X>) нельзя - буква и так видна на поле: TargetLetter
      // пульсирует и светится ореолом. Если записи нет - тишина + DEV-варн.
      // P1-2: фраза играет один раз за эпизод бездействия; повторный
      // эпизод - снова одна подсказка (сброс - resetHint/applyRound).
      if (idleVoicePlayedRef.current) return;
      idleVoicePlayedRef.current = true;
      Speech.stop(); // mp3 не встаёт в очередь TTS - гасим фразу перед файлом
      void playActionSound('ishibukvu').then((played) => {
        if (!played) reportMissingVoice('action', 'ishibukvu');
      });
    }, 5000);
    return () => clearInterval(id);
  }, [focused, gameState, showCard, bonusModal, reportMissingVoice]);

  // ─── Этап 2 (2.6): зеркала панельных событий удалены вместе с событиями ──
  useEffect(() => {
    wallsRef.current = walls;
  }, [walls]);

  // Правка B: при смене раскладки (cellSize меняется - поворот/resize)
  // переносим змейку в новые пиксельные координаты (те же клетки)
  const cellSizeRef = useRef(cellSize);
  useEffect(() => {
    const prev = cellSizeRef.current;
    if (prev === cellSize) return;
    cellSizeRef.current = cellSize;
    const remapped = snakeRef.current.map((p) => ({
      x: Math.floor(p.x / prev) * cellSize + cellSize / 2,
      y: Math.floor(p.y / prev) * cellSize + cellSize / 2,
    }));
    snakeRef.current = remapped;
    setSnake(remapped);
    segmentTargets.value = remapped;
  }, [cellSize, segmentTargets]);

  // ─── Правка C: спавн кубика-молнии ⚡ (ускорение ×2) ────
  // Раз в 12–18 с, живёт 6 с; независим от hasSideRoom
  // (кубик рендерится и в зелёной панели, и во floating-колонке узких экранов)
  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard) return;
    if (lightningCubeVisible) return;

    const token = roundTokenRef.current;
    const spawnTimer = schedule(
      () => {
        if (roundTokenRef.current !== token) return;
        setLightningCubeVisible(true);
        // Кубик живёт 6 с - если не тапнули, исчезает сам
        schedule(() => setLightningCubeVisible(false), 6000);
      },
      12000 + Math.random() * 6000,
    );
    return () => {
      if (spawnTimer) clearTimeout(spawnTimer);
    };
  }, [focused, gameState, showCard, lightningCubeVisible, schedule]);

  // 2.6: эффект дискотеки удалён вместе с панельным событием.

  // ─── Волна v4 (A): тап по карточке в панели событий ─────────
  // Карточки появляются в левой панели; тап - событие выходит на холст.
  const activateDog = () => {
    if (!catPxRef.current || dogPxRef.current) return;
    setDogCardOn(false);
    const taken = [
      ...snakeCells(),
      ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
      ...v3EventCells(),
    ];
    const p = cellCenter(randomFreeCell(taken, grid), cellSize);
    dogPxRef.current = p;
    dogX.value = p.x;
    dogY.value = p.y;
    dogTicksRef.current = 0;
    setDogOn(true);
    playSfx('star');
  };

  const activateFriend = () => {
    if (!friendCardRef.current || friendPxRef.current) return;
    friendCardRef.current = false;
    setFriendCardOn(false);
    const head = snakeRef.current[0];
    friendPxRef.current = { ...head };
    friendX.value = head.x;
    friendY.value = head.y;
    friendCarryRef.current = null;
    friendTrailRef.current = [];
    friendTicksRef.current = 0;
    setFriend({ carrying: null, trail: [] });
    playSfx('star');
  };

  const activateWeather = () => {
    const w = weatherCard;
    if (!w) return;
    setWeatherCard(null);
    animateWeather(w);
    playSfx('star');
  };

  // ─── Волна v4 (B): помощники - кот, собака, подруга в пикселях под 360° ──
  // Мозг решает направление раз в CHASER_TICK_MS и отдаёт позицию tween'у -
  // движение плавное. Логика живёт в refs (тик не зависит от замыканий); интервал
  // работает, только пока есть помощник и игра идёт (стейт-гейт: «замерли»,
  // пауза, карточка награды). reduceMotion - позиция ставится без tween.
  const catOn = cat !== null;
  const friendOn = friend !== null;
  const chaseTickRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!focused || gameState !== 'playing' || showCard) return;
    if (!catOn && !dogOn && !friendOn) return;
    const id = setInterval(() => chaseTickRef.current(), CHASER_TICK_MS);
    return () => clearInterval(id);
  }, [focused, gameState, showCard, catOn, dogOn, friendOn]);

  useEffect(() => {
    chaseTickRef.current = () => {
      const board = { w: boardW, h: boardH };
      const stepPx = (cps: number) => (cps * cellSize * CHASER_TICK_MS) / 1000;
      const place = (xv: SharedValue<number>, yv: SharedValue<number>, p: PixelPoint) => {
        if (reduceMotion) {
          xv.value = p.x;
          yv.value = p.y;
          return;
        }
        xv.value = withTiming(p.x, { duration: CHASER_TICK_MS, easing: Easing.linear });
        yv.value = withTiming(p.y, { duration: CHASER_TICK_MS, easing: Easing.linear });
      };
      const head = snakeRef.current[0];

      // ── кот: гонится за головой; когда рядом собака - убегает от неё
      const cat0 = catPxRef.current;
      if (cat0) {
        const dogP = dogPxRef.current;
        const cat1 = dogP
          ? stepAway(cat0, dogP, stepPx(CAT_SPEED_CPS), board)
          : stepToward(cat0, head, stepPx(CAT_SPEED_CPS), board);
        catPxRef.current = cat1;
        place(catX, catY, cat1);
        const cc = cellOfPx(cat1, cellSize);
        if (!catRef.current || catRef.current.x !== cc.x || catRef.current.y !== cc.y) {
          catRef.current = cc;
          setCat(cc);
        }
        const hc = cellOfPx(head, cellSize);
        const dist = Math.abs(hc.x - cc.x) + Math.abs(hc.y - cc.y);
        setCatDist(dist);
        if (dist <= CAT_WARN_DIST && !catWarnedRef.current) {
          catWarnedRef.current = true;
          Speech.stop();
          void playActionSound('kotblizko').then((played) => {
            if (!played) reportMissingVoice('action', 'kotblizko');
          });
        }
        // Кот догнал голову (собака не гонится) - змейка замирает
        if (!dogP && distancePx(cat1, head, board) < cellSize * 0.7) {
          freezeFromCat();
          return;
        }
      }

      // ── собака: гонится за котом; поимка - оба исчезают; 15 с без поимки - тихо
      const dog0 = dogPxRef.current;
      if (dog0) {
        dogTicksRef.current += 1;
        const target = catPxRef.current;
        if (!target) {
          dogPxRef.current = null;
          setDogOn(false);
        } else {
          const dog1 = stepToward(dog0, target, stepPx(DOG_SPEED_CPS), board);
          dogPxRef.current = dog1;
          place(dogX, dogY, dog1);
          const caught = distancePx(dog1, target, board) < cellSize * CATCH_CELLS;
          const escaped = !caught && dogTicksRef.current >= DOG_ESCAPE_TICKS;
          if (caught || escaped) {
            dogPxRef.current = null;
            setDogOn(false);
            catPxRef.current = null;
            catRef.current = null;
            setCat(null);
            setCatDist(null);
          }
          if (caught) {
            playSfx('chomp');
            showOutro(cellOfPx(target, cellSize), ['🐕', '🐈']);
          }
        }
      }

      // ── подруга: к букве (в обход препятствий), затем несёт её к голове игрока
      const fr0 = friendPxRef.current;
      if (fr0) {
        friendTicksRef.current += 1;
        if (friendTicksRef.current >= FRIEND_TIMEOUT_TICKS) {
          friendPxRef.current = null;
          friendCarryRef.current = null;
          friendTrailRef.current = [];
          setFriend(null);
          showOutro(cellOfPx(fr0, cellSize), ['🐍']);
        } else {
          let target: PixelPoint | null = null;
          if (friendCarryRef.current === null) {
            const lp = letterPosRef.current;
            if (lp) {
              const lpx = cellCenter(lp, cellSize);
              if (distancePx(fr0, lpx, board) < cellSize * FRIEND_PICK_CELLS) {
                // буква «прилипла» к подруге - дальше везёт её игроку
                friendCarryRef.current = wordRef.current.word[collectedRef.current] ?? '';
                letterPosRef.current = null;
                setLetterPos(null);
                target = head;
              } else {
                target = lpx;
              }
            }
          } else {
            target = head;
          }

          if (friendCarryRef.current !== null && distancePx(fr0, head, board) < cellSize * FRIEND_DELIVER_CELLS) {
            // доставка = поедание: звук, вспышка, серия, следующая буква
            const deliveredAt = cellOfPx(fr0, cellSize);
            friendPxRef.current = null;
            friendCarryRef.current = null;
            friendTrailRef.current = [];
            setFriend(null);
            handleEat(deliveredAt);
            showOutro(deliveredAt, ['🐍']);
          } else {
            let next: PixelPoint = fr0;
            if (target) {
              const blockers = [
                ...snakeCells(),
                ...obRef.current.map((o) => ({ x: o.x, y: o.y })),
                ...wallsRef.current.flatMap((w) => w.cells),
              ];
              const blocked = new Set(blockers.map((c) => `${c.x},${c.y}`));
              // прямой путь свободен - идём по прямой под любым углом; иначе - BFS-шаг
              const aim = segmentBlocked(fr0, target, cellSize, blocked)
                ? cellCenter(
                    friendStep(cellOfPx(fr0, cellSize), cellOfPx(target, cellSize), blockers, grid),
                    cellSize,
                  )
                : target;
              next = stepToward(fr0, aim, stepPx(FRIEND_SPEED_CPS), board);
            }
            if (next.x !== fr0.x || next.y !== fr0.y) {
              friendTrailRef.current = [fr0, ...friendTrailRef.current].slice(0, FRIEND_TRAIL_LEN);
            }
            friendPxRef.current = next;
            place(friendX, friendY, next);
            setFriend({ carrying: friendCarryRef.current, trail: friendTrailRef.current });
          }
        }
      }
    };
  });



  // ─── Монтирование: первая буква + плавное появление ────
  useEffect(() => {
    if (reduceMotion) {
      snakeEnter.value = 1;
    } else {
      snakeEnter.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
    }
    spawnLetter(1, snakeCells());
    // «Первый тап ещё не был» (prefetch-монтирование, догрев чанков меню на web:
    // экран смонтирован без жеста) - старт молча. При настоящем входе экран
    // монтируется заново и играет как раньше.
    if (!hasUserGesture()) return;
    // Этап 4: «шипение» в начале игры - пока fallback 'click' (см. applyRound)
    playSfx('click');
    // Этап 3: мягкий старт - первый раунд ползёт медленнее (600 мс) и
    // за 2 с разгоняется до штатного (450/380); при reduceMotion - сразу штатно
    if (!reduceMotion) slowStartAtRef.current = Date.now();
    // Задание раунда файлами - та же склейка, что и в applyRound:
    // «Собери слово» + слово + «Найди букву X» первого раунда
    speakRoundTask(wordRef.current, isFirstRoundRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- эффект монтирования
  }, []);

  // ─── Анимация карточки победы ──────────────────────────
  useEffect(() => {
    if (showCard) {
      if (reduceMotion) {
        cardScale.value = 1; // без анимации при «Уменьшить движение»
        cardY.value = 0;
      } else {
        // 4.2: вылет снизу с bounce
        cardY.value = r.height * 0.35;
        cardY.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) });
        cardScale.value = withSequence(
          withTiming(1.1, { duration: 220, easing: Easing.out(Easing.quad) }),
          withSpring(1, { damping: 8, stiffness: 180 }),
        );
      }
    } else {
      cardScale.value = 0;
      cardY.value = 0;
    }
  }, [showCard, reduceMotion, cardScale, cardY, r.height]);

  // ─── Фон-музыка (3.1): graceful fallback, пока нет mp3 ─
  const musicTokenRef = useRef(0);
  const startMusic = useCallback(() => {
    if (!MUSIC_FILE) return; // файла нет - тихо, без крэша (TODO выше)
    const token = ++musicTokenRef.current;
    void playLoop(MUSIC_FILE, 0.18).then((handle) => {
      if (!handle) return;
      if (musicTokenRef.current !== token) {
        handle.stop(); // ушли с экрана, пока декодировалось
        return;
      }
      musicLoopRef.current?.stop();
      musicLoopRef.current = handle;
    });
  }, []);
  const stopMusic = useCallback(() => {
    musicTokenRef.current++;
    musicLoopRef.current?.stop();
    musicLoopRef.current = null;
  }, []);

  // ─── Фокус экрана: пауза вне фокуса, звук, данные ─────
  useFocusEffect(
    useCallback(() => {
      preloadForRoute('snake');
      setFocused(true);
      refreshSoundSettings();
      startMusic(); // 3.1: фоновая мелодия (пока нет файла - тихо)
      // 3.1/3.2: подтягиваем уровень слов и скин из AsyncStorage
      void loadSnakeLevel().then((lv) => {
        wordLevelRef.current = lv;
        setWordLevel(lv);
      });
      void loadSnakeSkin().then((sk) => {
        skinRef.current = sk;
        setSkin(sk);
        savedSkinRef.current = sk; // эталон скина - кубик-«перекраска» его откатывает
      });
      // 4.2/4.3: категория слов и настройки родительской зоны - на каждый вход
      void loadSnakeCategory().then((c) => {
        categoryRef.current = c;
        setCategory(c);
      });
      void loadSnakeParentSettings().then((p) => {
        parentCfgRef.current = p;
        setParentCfg(p);
      });
      (async () => {
        // 4.4: ежедневная награда - один раз в день, +5 ⭐ с тостом
        const claimed = await claimSnakeDailyReward();
        if (claimed) {
          await addStars(SNAKE_DAILY_STARS);
          showGameToast(`🎁 +${SNAKE_DAILY_STARS} ⭐`);
          schedule(() => {
            Speech.stop();
            void playActionSound('podarokzasegodnya5zvezd').then((played) => {
              if (!played) reportMissingVoice('action', 'podarokzasegodnya5zvezd');
            });
          }, 900);
        }
      })();
      return () => {
        setFocused(false);
        // Голос задания (playVoiceSequence) держит свои таймеры вне useTimers -
        // гасим последовательность первыми (его cancel глушит каналы и TTS сам)
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        stopMusic(); // 3.1: вышли с экрана - музыка стоп
        resetWeather(); // и частицы погоды тоже гаснут (не крутится в фоне)
      };
    }, [startMusic, stopMusic, resetWeather, showGameToast, schedule, reportMissingVoice]),
  );

  // «Перемешать» - новое слово, если ребёнок застрял
  // 1.6: пока открыта модалка награды (10 слов / уровень), панели жмём мимо
  const handleShuffle = useCallback(() => {
    if (bonusModal) return;
    playSfx('click');
    startRound();
  }, [startRound, bonusModal]);

  // 6.1 «Пропустить слово» - смена слова БЕЗ наград (если застрял)
  // 1.6: игнорируем, пока открыта модалка награды
  const handleSkip = useCallback(() => {
    if (bonusModal) return;
    playSfx('click');
    Speech.stop();
    void playActionSound('propuskaem slovo').then((played) => {
      if (!played) reportMissingVoice('action', 'propuskaem slovo');
    });
    startRound();
  }, [startRound, bonusModal, reportMissingVoice]);

  // Кнопка «Далее» на карточке победы - единственный путь к следующему
  // слову (авто-переход убран, задача владельца 2026-11-24). Модалка наград
  // важнее: тап «мимо» её не закрывает (1.6).
  const handleNextWord = useCallback(() => {
    if (bonusModal) return;
    playSfx('click');
    startRound();
  }, [startRound, bonusModal]);

  // ─── Этап 2 (2.6): панельные события удалены (applyEventEffect/ -
  // resetEventEffect/handleEventCubeTap больше не нужны). Магнит 🧲 остаётся
  // отдельным предметом на поле (см. tickFn), молния - кубик-кнопка ниже.

  // ─── Правка C: тап по кубику-молнии ⚡ - ускорение ×2 на 5 с ──
  const handleLightningTap = () => {
    if (!lightningCubeVisible) return;
    playSfx('win'); // хаптика Success внутри playSfx - Haptics не дублируем
    setLightningCubeVisible(false); // кубик израсходован

    Speech.stop();
    void playActionSound('molniyabistree').then((played) => {
      if (!played) reportMissingVoice('action', 'molniyabistree');
    });

    if (!reduceMotion) {
      // короткая белая вспышка - блик удара (200 мс)
      setFlashVisible(true);
      schedule(() => setFlashVisible(false), 200);
    }

    // Ускорение ×2: множитель тика 0.5 (nextDelay = base × 0.5).
    // Через общий speedBoostTokenRef: не затрёт и не будет затёрт
    // бустом speed-кубика, действующим в этот момент
    speedBoostTokenRef.current += 1;
    const boostToken = speedBoostTokenRef.current;
    speedBoostRef.current = 0.5; // ×2 к скорости; не ниже 0.4 по ТЗ
    schedule(() => {
      if (speedBoostTokenRef.current !== boostToken) return;
      speedBoostRef.current = 1;
    }, 5000);
  };

  // ─── Раскладка холста ──────────────────────────────────
  // Змейка крупнее клетки: голова ~+25–30%, сегменты с буквой крупнее,
  // пустой хвост чуть меньше (но всё ещё заметнее старого).
  const segBase = cellSize * 1.05;
  const headDiameter = Math.max(6, segBase * 1.1);
  const letterDiameter = Math.max(6, segBase * 1.0);
  const tailDiameter = Math.max(6, segBase * 0.9);
  // Уже собранные буквы - они же отображены в кругах змейки
  const lettersInSnake = targetWord.word.slice(0, collectedCount);
  // Ночью (погода) целевая буква - светящаяся жёлтая, как в старом ночном режиме
  const letterColor = weather?.key === 'night'
    ? APP_THEME.glowYellow
    : letterPos
      ? LETTER_COLORS[targetWord.word[collectedCount]] ?? APP_THEME.accentYellow
      : APP_THEME.accentYellow;
  const currentTargetChar = targetWord.word[collectedCount] ?? '';

  // 2.2: подпись «Живот:» удалена - теперь эмодзи + буквы + счётчик N/M

  // Погоды: фон холста - от активной погоды (старые night/сезоны ушли)
  const boardBg = weather ? weather.boardBg : null;

  // ─── 3.2 Цвет сегмента змейки: скин ──
  const rainbowLen = APP_THEME.rainbowColors.length;
  const colorForSegment = (i: number, hasLetter: boolean, ch: string | undefined): string => {
    const rainbow = APP_THEME.rainbowColors[i % rainbowLen]!;
    if (skin === 'rainbow') return rainbow; // каждый круг - свой цвет
    if (i === 0) {
      if (skin === 'fire') return APP_THEME.fireHead;
      if (skin === 'ice') return APP_THEME.iceHead;
      return APP_THEME.accentGreen; // скин «Классика»
    }
    if (hasLetter) return LETTER_COLORS[ch ?? ''] ?? APP_THEME.accentEmerald; // цвет буквы - всегда
    if (skin === 'fire') {
      return i % 2 === 0 ? APP_THEME.fireBody : APP_THEME.fireBodyAlt;
    }
    if (skin === 'ice') {
      return i % 2 === 0 ? APP_THEME.iceBody : APP_THEME.iceBodyAlt;
    }
    return APP_THEME.accentEmerald; // пустой «следующий» круг
  };

  const statFontSize = r.s(r.isSmall ? 12 : 14);

  // Этап: игровые кнопки («Перемешать»/«Пропустить») - компонент GameButtons
  // рендерится либо в зелёной панели, либо во floating-колонке справа.

  // Волна v4 (A): карточки левой панели - молния, собака, подруга, погода.
  // Сетка 1 колонка до двух карточек, 2 колонки - от трёх; размер - по панели.
  const showDogCard = dogCardOn && catOn && !dogOn;
  const showFriendCard = friendCardOn && !friend;
  const showWeatherCard = weatherCard !== null;
  const panelCount =
    (lightningCubeVisible ? 1 : 0) + (showDogCard ? 1 : 0) + (showFriendCard ? 1 : 0) + (showWeatherCard ? 1 : 0);
  const eventPanelPad = r.isSmall ? r.s(6) : r.s(12);
  const panelGap = r.s(6);
  const panelCols = panelCount > 2 ? 2 : 1;
  const panelRows = Math.max(1, Math.ceil(panelCount / panelCols));
  const panelCardSize = Math.max(
    1,
    Math.floor(
      Math.min(
        (EVENTS_PANEL_W - eventPanelPad * 2 - panelGap * (panelCols - 1)) / panelCols,
        (EVENTS_PANEL_H - eventPanelPad * 2 - panelGap * (panelRows - 1)) / panelRows,
      ),
    ),
  );

  // Левая панель событий - постоянно видима: кубик-молния ⚡ либо компактный
  // плейсхолдер «Пока тихо» (дыры в раскладке нет). В ряду поля - вне портрета,
  // на портрете - в нижней полосе слева.
  const eventPanelNode = (
    <View
      pointerEvents="box-none"
      style={[
        styles.eventPanel,
        {
          width: EVENTS_PANEL_W,
          height: EVENTS_PANEL_H,
          borderRadius: r.s(r.isSmall ? 12 : 20),
          padding: r.isSmall ? r.s(6) : r.s(12),
        },
      ]}
    >
      {panelCount > 0 ? (
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignContent: 'center',
            justifyContent: 'center',
            gap: panelGap,
          }}
        >
          {lightningCubeVisible && (
            <LightningCube
              size={panelCardSize}
              diamond={panelCardSize * 0.62}
              radius={panelCardSize * 0.14}
              emojiSize={panelCardSize * 0.42}
              reduceMotion={reduceMotion}
              onPress={handleLightningTap}
            />
          )}
          {showDogCard && (
            <EventCard
              emoji="🐕"
              bg={APP_THEME.accentOrange}
              size={panelCardSize}
              reduceMotion={reduceMotion}
              label="Собака. Нажми, и она побежит за котом"
              onPress={activateDog}
            />
          )}
          {showFriendCard && (
            <EventCard
              emoji="🐍"
              bg={APP_THEME.accentGreen}
              size={panelCardSize}
              reduceMotion={reduceMotion}
              label="Змейка-помощница. Нажми, и она принесёт букву"
              onPress={activateFriend}
            />
          )}
          {weatherCard && showWeatherCard && (
            <EventCard
              emoji={SNAKE_WEATHER_ICON[weatherCard.key]}
              bg={APP_THEME.accentPurple}
              size={panelCardSize}
              reduceMotion={reduceMotion}
              label={`Погода: ${weatherCard.introLabel}. Нажми, и погода сменится`}
              onPress={activateWeather}
            />
          )}
        </View>
      ) : (
        <EventPanelPlaceholder />
      )}
    </View>
  );

  // Джойстик (управление змейкой): собственный PanResponder, центр - точка касания,
  // поэтому его положение на экране на расчёт угла не влияет.
  const joystickNode = (
    <Joystick
      size={joystickSize}
      onChange={(dir) => {
        if (dir !== null) handleAngleChange(dir);
      }}
      disabled={!focused || gameState !== 'playing' || showCard}
      reduceMotion={reduceMotion}
      themeColor={APP_THEME.accentBlue}
    />
  );

  return (
    <ScreenBackground preset="snake">
      {/* Web: userSelect none - при зажатой ЛКМ элементы не выделяются */}
      <SafeAreaView ref={rootRef} style={[styles.safeArea, NO_SELECT]}>
        {/* ─── Шапка: назад + «живот» + кнопки раунда/музыка ─── */}
        <SnakeTopBar
          targetWord={targetWord}
          collectedCount={collectedCount}
          statFontSize={statFontSize}
          onShuffle={handleShuffle}
          onSkip={handleSkip}
          buttonsDisabled={!!bonusModal}
        />

        {/* ─── Ряд: панель событий | холст | панель управления (волна v2, D) ── */}
        <View style={[styles.boardArea, { gap: r.s(8) }]}>
          {!portraitPhone && eventPanelNode}

          {/* ─── Холст: видимая площадь = матрица cols × rows (волна v3, блок 0) ── */}
          <View
            ref={boardRef}
            style={[
              styles.board,
              { width: boardW, height: boardH },
              boardBg && { backgroundColor: boardBg }, // фон погоды
            ]}
            // 1.4: стабильный DOM-id на вебе - ПКМ-управление ищет холст
            // по id, а не по хрупкому aria-label-селектору
            id={Platform.OS === 'web' ? 'snake-board' : undefined}
            {...panResponder.panHandlers}
            accessibilityRole="none"
            accessibilityLabel={`Холст игры. Змейка собирает слово ${targetWord.word}. Нужная буква - ${currentTargetChar}. Уже в змейке: ${lettersInSnake}. Категория слов: ${category}`}
          >
            {/* Волна v4 (C): дискотека - ПЕРВЫМ ребёнком холста (под полем,
                буквами и змейкой); pointerEvents none - ввод не блокирует */}
            {disco && (
              <DiscoBackdrop
                key={disco.id}
                colors={DISCO_COLORS}
                bounds={{ width: boardW, height: boardH }}
                reduceMotion={reduceMotion}
                onDone={() => setDisco((d) => (d && d.id === disco.id ? null : d))}
              />
            )}

            {/* Волна v2 (C): белый холст + полупрозрачный декор вместо сетки/градиента.
                Статичный слой (без анимации - совместимо с «Уменьшить движение»). */}
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Image
                source={boardDecor}
                contentFit="contain"
                transition={0}
                priority="low"
                style={[
                  StyleSheet.absoluteFill,
                  { opacity: 0.1, transform: [{ scale: 0.7 }] },
                ]}
              />
            </View>

            {/* 2.6: силуэт картинки слова на фоне - лёгкая фон-подсказка */}
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Image
                source={targetWord.image}
                contentFit="contain"
                // Силуэт на 8 % виден всегда - «дыры» здесь не видно, fade лишний
                transition={0}
                priority="low"
                style={{
                  position: 'absolute',
                  width: boardSize * 0.6,
                  height: boardSize * 0.6,
                  left: boardSize * 0.2,
                  top: boardSize * 0.2,
                  opacity: reduceMotion ? 0.05 : 0.08,
                }}
              />
            </View>

            {/* Этап 3 (DEV-отладка): текущий угол в градусах - только в dev,
                помогает понять, куда рулит ребёнок; в релизе не рисуется */}
            {__DEV__ && (
              <Text
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 4,
                  top: 4,
                  fontSize: 10,
                  fontWeight: 'bold',
                  color: APP_THEME.textSoft,
                  opacity: 0.8,
                }}
              >
                ∠ {((Math.round(normalizeAngle(angleRef.current) * 180 / Math.PI) + 360) % 360)}°
              </Text>
            )}

            {/* 2.1: всплывающий тост серии 🔥 (пороги 3/5/10) */}
            {streakToast !== null && (
              <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 8, zIndex: 90 }}>
                <StreakToast streak={streakToast} reduceMotion={reduceMotion} />
              </View>
            )}

            {/* 4.4/4.5: тост ежедневной награды и новых бейджей - рендерится
                на уровне корня (выше карточки победы), см. ниже */}

            {/* 4.1 Фоновые элементы (облака на коротких словах + бабочка) */}
            <BackgroundFx
              boardSize={boardSize}
              smallWord={targetWord.word.length <= 4}
              reduceMotion={reduceMotion}
            />

            {/* Этап 3: стены - обводка ячеек (под змейкой, над фоном) */}
            {walls.map((w) => (
              <View
                key={`wall-${w.id}`}
                pointerEvents="none"
                style={StyleSheet.absoluteFill}
              >
                {w.cells.map((c, i) => (
                  <View
                    key={i}
                    style={{
                      position: 'absolute',
                      left: c.x * cellSize,
                      top: c.y * cellSize,
                      width: cellSize,
                      height: cellSize,
                      borderWidth: 3,
                      borderColor: APP_THEME.textDark,
                      borderRadius: cellSize * 0.15,
                      backgroundColor: APP_THEME.hairline, // rgba(0,0,0,0.08) - токен как в ТЗ
                    }}
                  />
                ))}
              </View>
            ))}

            {/* Змейка (появляется плавно при старте раунда); при победе
                просто останавливается - танец полотна убран */}
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, snakeEnterStyle]}
            >
            {/* 2.1 След (под змейкой) */}
            {trails.map((t) => (
              <TrailDot key={t.id} pos={t.pos} cell={cellSize} color={t.color} />
            ))}
            {snake.map((seg, i) => {
                // Круги тела держат буквы по порядку: индекс i → буква слова[i-1].
                // Если буква ещё не съедена - круг пустой (зелёный): это и есть
                // «следующий круг», куда она упадёт.
                const ch = i > 0 && i - 1 < collectedCount ? targetWord.word[i - 1] : undefined;
                const hasLetter = ch !== undefined;
                return (
                  <SnakeSegment
                    key={`seg-${i}`}
                    index={i}
                    // Анти-джиттер: позиция живёт ТОЛЬКО в shared values -
                    // тик обновляет targetsShared прямо в UI-потоке, сегменты
                    // едут через useAnimatedReaction (без перерендеров);
                    // правка B: цели в пикселях, глаза - по общему углу
                    targetsShared={segmentTargets}
                    durationShared={tweenDuration}
                    headAngle={headAngleShared}
                    cell={cellSize}
                    initX={seg.x}
                    initY={seg.y}
                    diameter={
                      i === 0 ? headDiameter : hasLetter ? letterDiameter : tailDiameter
                    }
                    color={colorForSegment(i, hasLetter, ch)} // 3.2 скин
                    letter={ch}
                    isHead={i === 0}
                    blink={petBlink} // 5.1: глаза закрыты, пока гладят
                    gulpEpoch={i === 0 ? gulpEpoch : undefined}
                    reduceMotion={reduceMotion}
                  />
                );
              })}
            </Animated.View>

            {/* Целевая буква (1.3: всегда настоящая буква) + 2.4: постоянная
                пунктирная линия от головы к букве (opacity 0.25) */}
            {letterPos && (
              <GuidelineDots
                from={snake[0]}
                to={cellCenter(letterPos, cellSize)}
                cell={cellSize}
              />
            )}
            {letterPos && (
              <TargetLetter
                pos={letterPos}
                letter={currentTargetChar}
                cell={cellSize}
                color={letterColor}
                reduceMotion={reduceMotion}
              />
            )}

            {/* Этап 3: стрелки у края - буква в крайнем столбце: wrap змейка
                выйдет с противоположного края, стрелка держит ориентир */}
            {letterPos && (letterPos.x === 0 || letterPos.x === COLS - 1) && (
              <EdgeLetterArrow
                side={letterPos.x === 0 ? 'left' : 'right'}
                top={letterPos.y * cellSize + cellSize * 0.28}
                cell={cellSize}
                reduceMotion={reduceMotion}
              />
            )}

            {/* 1.1 Лужицы-замедлители (2.2: часть - подвижные) */}
            {obstacles.map((o) => (
              <ObstacleSprite key={o.id} o={o} cell={cellSize} reduceMotion={reduceMotion} />
            ))}

            {/* 2.1 Пара порталов: векторный «тоннель» (вход - по часовой,
                выход - против). Позиции/телепорт в tickFn не менялись */}
            {portals?.map((p, i) => (
              <PortalSprite
                key={`portal-${i}`}
                pos={p}
                cell={cellSize}
                reduceMotion={reduceMotion}
                reverse={i === 1}
              />
            ))}

            {/* 2.5 Бонусная звезда ⭐ (1.3: 🎁-сюрприз убран - цель всегда
                настоящая буква; «подарком» остаётся бонусная звезда на поле
                и эмодзи-награда в карточке победы) */}
            {bonusPos && (
              <StarBonus pos={bonusPos} cell={cellSize} reduceMotion={reduceMotion} />
            )}

            {/* Волна v2 (E): бомба 💣 - съел: взрыв и буква выпадает из змейки */}
            {bombPos && (
              <BombSprite pos={bombPos} cell={cellSize} reduceMotion={reduceMotion} />
            )}

            {/* Этап 3: магнит 🧲 - съели: 3 буквы появляются у головы */}
            {magnetPos && (
              <View
                pointerEvents="none"
                accessibilityLabel="Магнит"
                style={{
                  position: 'absolute',
                  left: magnetPos.x * cellSize,
                  top: magnetPos.y * cellSize,
                  width: cellSize,
                  height: cellSize,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: cellSize * 0.85,
                    height: cellSize * 0.85,
                    borderRadius: cellSize * 0.2,
                    backgroundColor: APP_THEME.accentPurple,
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...SIZES.shadowSm,
                  }}
                >
                  <Text style={{ fontSize: cellSize * 0.55 }}>🧲</Text>
                </View>
              </View>
            )}

            {/* Этап 2 (2.6): событийные кубики на холсте - 3 вида ⭐/⚡/🎈.
                2.5: молния ⚡ - синий ромб, остальные - квадраты-«подарки»
                со своими цветами; прогресс тапов - КРУГОВОЙ ring вокруг
                кубика (вместо точечного). Тапы ловит PanResponder холста */}
            {eventCubes.map((c) => (
              <EventCubeSprite key={c.id} cube={c} cell={cellSize} reduceMotion={reduceMotion} />
            ))}

            {/* 1.5 Кот-погоня: идёт к голове, покачивается; догнал - замерли */}
            {cat && (
              <CatSprite
                x={catX}
                y={catY}
                cell={cellSize}
                reduceMotion={reduceMotion}
                alarm={catDist !== null && catDist <= CAT_ALARM_DIST}
              />
            )}

            {/* Волна v4 (A/B): собака в погоне за котом - карточка в панели */}
            {dogOn && <DogSprite x={dogX} y={dogY} cell={cellSize} reduceMotion={reduceMotion} />}

            {/* Волна v4 (A/B): подруга с хвостом; несёт букву над головой */}
            {friend && (
              <FriendSnakeSprite
                x={friendX}
                y={friendY}
                trail={friend.trail}
                carrying={friend.carrying}
                cell={cellSize}
                reduceMotion={reduceMotion}
              />
            )}

            {/* Общий fade-out (поимка/доставка/таймаут) - поверх спрайтов */}
            {spriteOutro && (
              <SpriteOutro
                key={spriteOutro.id}
                pos={spriteOutro.pos}
                cell={cellSize}
                emojis={spriteOutro.emojis}
                reduceMotion={reduceMotion}
              />
            )}

            {/* 2.3 «Пуф» на месте спрятавшейся буквы */}
            {letterHidePuff && (
              <View
                key={letterHidePuff.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  // Правка B: pos в пикселях - центрируем клетку эффекта
                  left: letterHidePuff.pos.x - cellSize / 2,
                  top: letterHidePuff.pos.y - cellSize / 2,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <EatSpark cell={cellSize} chars={['💨', '💨']} />
              </View>
            )}

            {/* Вспышка ✨ при съедании (правка B: пиксели) */}
            {spark && (
              <View
                key={spark.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: spark.pos.x - cellSize / 2,
                  top: spark.pos.y - cellSize / 2,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <EatSpark cell={cellSize} chars={SPARK_CHARS} />
              </View>
            )}

            {/* 5.1 Сердечки от гладьбы (позиция = голова, пиксели) */}
            {hearts.map((h, i) => (
              <HeartFly
                key={`${h.id}-${i}`}
                pos={h.pos}
                cell={cellSize}
                offset={i === 0 ? 0 : -cellSize * 0.5}
              />
            ))}

            {/* 1.3 Брызги наезда на лужицу (правка B: пиксели) */}
            {splash && (
              <View
                key={splash.id}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: splash.pos.x - cellSize / 2,
                  top: splash.pos.y - cellSize / 2,
                  width: cellSize,
                  height: cellSize,
                }}
              >
                <SplashEffect cell={cellSize} chars={SPLASH_CHARS[splash.type]} />
              </View>
            )}

            {/* Подсказка-стрелка (через 10 с бездействия) - правка B:
                from = голова в пикселях, to = центр клетки буквы */}
            {hintVisible && letterPos && (
              <HintArrow
                from={snakeRef.current[0]}
                to={cellCenter(letterPos, cellSize)}
                cell={cellSize}
                boardSize={boardSize}
                reduceMotion={reduceMotion}
              />
            )}

            {/* 4.2: маленькая картинка слова в правом нижнем углу - что собираем */}
            <View pointerEvents="none">
              <Image
                source={targetWord.image}
                contentFit="cover"
                placeholder={APP_THEME.surfaceMuted}
                // Меняется каждый раунд - подложка сразу, без «дыры» и без вспышки фады
                transition={0}
                priority="low"
                style={{
                  position: 'absolute',
                  right: 8,
                  bottom: 8,
                  width: boardSize * 0.15,
                  height: boardSize * 0.15,
                  opacity: 0.85,
                  borderRadius: SIZES.radiusSm,
                  borderWidth: 2,
                  borderColor: APP_THEME.hairline,
                }}
              />
            </View>

            {/* Погода: частицы + интро-эмодзи - общий слой bubbles (волна v3, C).
                Под кубиками (их zIndex 60), поверх игровых элементов.
                pointerEvents="none" внутри слоя - касания работают как раньше. */}
            {weather && (
              <SnakeWeatherLayer
                weather={weather}
                boardW={boardW}
                boardH={boardH}
                fade={weatherFade}
                introAnim={weatherIntro}
                introEmoji={introEmoji}
                reduceMotion={reduceMotion}
              />
            )}

            {/* Перекрёстная заливка при смене погоды: белый/погодный цвет
                вспыхивает на 400 мс, пока фон холста меняется */}
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: crossfadeColor, opacity: bgFade },
              ]}
            />

            {/* 2.6: оверлеи зимы/дискотеки удалены вместе с событиями */}
            {flashVisible && (
              // Молния (кубик-кнопка) - белая вспышка 300 мс
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: APP_THEME.surface, opacity: 0.9 },
                ]}
              />
            )}
          </View>

          {/* Зелёный блок управления - панель справа от холста (широкие экраны):
              только джойстик. Кнопки «Заново»/«Пропустить» - в шапке. */}
          {hasSideRoom && (
            <View
              style={[
                styles.controlPanel,
                {
                  width: panelW,
                  padding: panelPad,
                  borderRadius: r.s(20),
                },
              ]}
            >
              <View style={[styles.controlPanelBody, { gap: r.s(12) }]}>
                <Joystick
                  size={panelJoystick}
                  onChange={(dir) => {
                    if (dir !== null) handleAngleChange(dir);
                  }}
                  disabled={!focused || gameState !== 'playing' || showCard}
                  reduceMotion={reduceMotion}
                  themeColor={APP_THEME.accentBlue}
                />
              </View>
            </View>
          )}
        </View>

        {/* Джойстик в углу - только на узких экранах (на широких он в панели);
            right сдвинут на ширину кнопочной колонки, чтобы соседствовать */}
        {!hasSideRoom && !portraitPhone && (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              right: r.padding + r.s(56),
              bottom: r.padding + r.s(20),
              alignItems: 'flex-end',
              zIndex: 50,
            }}
          >
            {joystickNode}
          </View>
        )}

        {/* Портрет телефона: нижняя полоса - панель событий слева, джойстик справа */}
        {portraitPhone && (
          <View
            style={[
              styles.controlStrip,
              { height: controlStripH, paddingBottom: r.s(6), paddingHorizontal: r.padding },
            ]}
          >
            {eventPanelNode}
            {joystickNode}
          </View>
        )}

        {/* 5.2 Ёжик-помощник удалён 2026-11-03 (дублировал HintArrow) */}

        {/* 2.5: конфетти при победе (общий компонент, сам проверяет reduceMotion) */}
        {confettiTrigger > 0 && (
          <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        )}

        {/* 3.7: звезда, летящая из карточки победы в чип ⭐ - удалена (волна v2:
            чип ⭐ убран из шапки; звёзды продолжают писаться в AsyncStorage) */}

        {/* 4.4/4.5: тост ежедневной награды / нового бейджа - выше карточки */}
        {gameToast && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              alignItems: 'center',
              zIndex: 300,
            }}
          >
            <BoardToast
              key={gameToast.id}
              text={gameToast.text}
              reduceMotion={reduceMotion}
            />
          </View>
        )}

        {/* ─── Карточка победы ───────────────────────────── */}
        {showCard && (
          <SnakeWinCard
            targetWord={targetWord}
            weather={weather}
            reduceMotion={reduceMotion}
            cardStyle={cardStyle}
            onNext={handleNextWord}
          />
        )}

        {/* Волна v3 (B): эмодзи-взрывы поедания - на УРОВНЕ ЭКРАНА, поверх
            всего (фикс обрезки overflow:hidden из v2 §4); максимум 2
            одновременно; pointerEvents none - тапы не блокируются */}
        {bursts.map((b) => (
          <LetterEatBurst
            key={b.id}
            origin={b.origin}
            letter={b.letter}
            boardSize={boardSize}
            cell={cellSize}
            reduceMotion={reduceMotion}
          />
        ))}

        {/* 1.5/3.1 Модалка наград - поверх карточки, тап = закрыть:
            «Уровень N!» (повышение) или «10 слов!» (максимум) */}
        {bonusModal && (
          <SnakeBonusModal
            kind={bonusModal}
            wordLevel={wordLevel}
            wordsBonusStars={WORDS_BONUS_STARS}
            cardStyle={cardStyle}
            reduceMotion={reduceMotion}
            onClose={() => {
              playSfx('click');
              setBonusModal(null);
            }}
          />
        )}
      </SafeAreaView>
    </ScreenBackground>
  );
}
