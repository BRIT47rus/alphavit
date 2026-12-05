import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Svg, {
  Circle,
  Defs,
  G,
  Image as SvgImage,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import Confetti from '../components/maze/Confetti';
import WinBurst from '../components/maze/WinBurst';
import CatAura from '../components/maze/CatAura';
import RainbowWalls from '../components/maze/RainbowWalls';
import CollectBurst from '../components/maze/CollectBurst';
import WordSlots from '../components/maze/WordSlots';
import { useRequireUnlock } from '../utils/accessGate';
import { LEVELS, levelBySlug, nextLevel, type LevelInfo } from '../data/levels';
import { WORD_ART } from '../data/wordImages';
import { GAME_ART } from '../data/gameArt';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import {
  buildLevel,
  CAT_JUMP_DISTANCE,
  CAT_JUMP_MS,
  chaseStep,
  decorCells,
  DOG_ALERT_MS,
  DOG_BEAM_HALF_ANGLE,
  DOG_BEAM_RANGE,
  DOG_BODY_RADIUS,
  DOG_CATCH_DISTANCE,
  DOG_CHASE_SENSE,
  DOG_CHASE_SPEED_MULT,
  DOG_DISTRACT_MS,
  DOG_FOLLOW_TAU_MS,
  DOG_LOSE_MS,
  DOG_PATROL_SPEED,
  followPointer,
  followTarget,
  hitsWalls,
  inVisionCone,
  interiorWallsPath,
  isOpen,
  isVowel,
  neighbor,
  normalizeAngle,
  pickBoneTarget,
  pickPatrolTarget,
  wallSegments,
  type Cell,
  type Dir,
  type MazeLevel,
  type Point,
} from '../utils/mazeEngine';
import { useTimers } from '../hooks/useTimers';
import { playSfx } from '../utils/sounds';
import { stopAllSounds } from '../utils/audioEngine';
import { playLetterVoice, playWordVoice, playPraiseVoice, stopVoicePlayback } from '../utils/voice';
import { markCompleted, bumpBonusFishTotal, bumpBonusShieldTotal, grantAward, loadCompleted, loadBonusFishTotal, loadBonusShieldTotal, type Difficulty, type MazeThemeId, type AwardId } from '../utils/storage';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME, FONT_FAMILY_SYSTEM } from '../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

// ─────────────────────────────────────────────────────────
// «Лабиринты» - игровое поле.
//
// Механика (по печатным листам bukwosha.ru/pechat/labirinty/):
// котёнок идёт из левого верхнего угла к звезде в правом нижнем; буквы
// слова стоят на верной дорожке и собираются ПО ПОРЯДКУ (как читаются на
// листе): текущая буква подсвечена золотом с пульсом - и на поле, и в
// слоте шапки. Гласные - тёплые фишки, согласные - холодные.
//
// УПРАВЛЕНИЕ - котёнок «на поводке» у указателя: на вебе мышь ведёт его
// без нажатия, палец - пока ведёт (PanResponder). Движение свободное,
// не по клеткам: небольшое отставание и плавное скольжение вдоль стен,
// сквозь стены кот не проходит. Стрелки/WASD остаются бонусом клавиатуры.
//
// Оформление: стены - диагональный градиент «переливания»; рамка поля
// скруглена (единый радиус с карточкой - без «разнобоя углов»); на фоне
// поля - полупрозрачная картинка слова из азбуки (ватермарка) и
// деревья-декор в клетках вне дорожки.
//
// Пёсик-эмодзи (с буквы Е) выбегает при первой собранной букве. Два
// режима: патруль - медленно ходит и светит лучом, погоня включается,
// если кот 2 с был в луче; потерял кота на 4 с - снова патруль. Движение
// пёсика непрерывное, как у котёнка, маршрут - BFS по клеткам. Поимка -
// мягкий рестарт: кот на старт, буквы остаются.
//
// Рендер: лист/ватермарка/стены/деревья/буквы - статичный SVG (viewBox
// в клетках - масштаб следует за полем); котёнок/звезда/пёсик/подсветка
// - Animated-слои поверх. Оверлеи задания/поимки - СОСЕДИ свайп-слоя:
// PanResponder не должен отбирать тапы у больших кнопок.
// ─────────────────────────────────────────────────────────

type Phase = 'ready' | 'playing' | 'won' | 'caught';

/** Всплывающая собранная буква: поднимается и тает над клеткой. */
type FloatLetter = { char: string; x: number; y: number; key: number };

const cellKey = (c: Cell) => `${c.x},${c.y}`;

/** Вибрация - на вебе тихий no-op (catch обязателен). */
function haptic(kind: 'light' | 'success' | 'warning'): void {
  const run = () => {
    if (kind === 'light') return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (kind === 'success') return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  };
  run().catch(() => {});
}

/** Самая дальняя (по манхэттену) клетка от точки - запасной спавн пёсика. */
function farthestCell(maze: MazeLevel, from: Cell): Cell {
  let best: Cell = maze.finish;
  let bestDist = -1;
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < maze.size; x++) {
      const d = Math.abs(x - from.x) + Math.abs(y - from.y);
      if (d > bestDist) {
        bestDist = d;
        best = { x, y };
      }
    }
  }
  return best;
}

export default function MazeScreen() {
  const unlocked = useRequireUnlock();
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  // ─── Уровень ────────────────────────────────────────────
  const params = useLocalSearchParams<{ slug?: string; difficulty?: string; dog?: string; voice?: string; hints?: string; theme?: string }>();
  const difficulty: Difficulty = params.difficulty === 'easy' ? 'easy' : 'medium';
  const isEasy = difficulty === 'easy';
  const dogEnabled = params.dog !== '0';
  const voiceEnabled = params.voice !== '0';
  const hintsEnabled = params.hints !== '0';
  const mazeTheme: MazeThemeId = params.theme === 'space' || params.theme === 'forest' ? params.theme : 'candy';
  const level: LevelInfo = useMemo(
    () => levelBySlug(params.slug) ?? LEVELS[0]!,
    [params.slug],
  );
  const dogOn = level.hasDog && dogEnabled;
  const themePalette = useMemo(() => {
    if (mazeTheme === 'space') {
      return {
        bg: ['#1B1F5C', '#4B2A86', '#1E6FA3'] as const,
        paper: '#EEF3FF',
        border: '#8EA7FF',
      };
    }
    if (mazeTheme === 'forest') {
      return {
        bg: ['#DFF6E6', '#BFE8C9', '#F7F1C8'] as const,
        paper: '#FFFDF3',
        border: '#A7D1A2',
      };
    }
    return {
      bg: ['#FFF3D6', '#FFE2F0', '#DDF3FF'] as const,
      paper: '#FFFFFF',
      border: APP_THEME.accentGold,
    };
  }, [mazeTheme]);
  const maze: MazeLevel = useMemo(
    () => buildLevel(level.letter, level.word, { difficulty }),
    [level, difficulty],
  );
  const dogAlertMs = isEasy ? 1800 : DOG_ALERT_MS;
  const dogLoseMs = isEasy ? 2600 : DOG_LOSE_MS;
  const dogChaseSense = isEasy ? 5.0 : DOG_CHASE_SENSE;
  const dogCatchDist = isEasy ? 0.48 : DOG_CATCH_DISTANCE;
  const dogChaseMult = isEasy ? 1.45 : DOG_CHASE_SPEED_MULT;
  const dogPatrolSpeed = isEasy ? 1.0 : DOG_PATROL_SPEED;
  const interior = useMemo(() => interiorWallsPath(maze.size, maze.vw, maze.hw), [maze]);
  const decor = useMemo(() => decorCells(maze, level.letter, level.word), [maze, level]);
  const art = WORD_ART[level.slug] ?? {};
  const bonuses = useMemo(() => {
    const occupied = new Set<string>([
      cellKey(maze.start),
      cellKey(maze.finish),
      ...maze.letterCells.map(cellKey),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    const free: Cell[] = [];
    for (let y = 1; y < maze.size - 1; y++) {
      for (let x = 1; x < maze.size - 1; x++) {
        const k = cellKey({ x, y });
        if (!occupied.has(k)) free.push({ x, y });
      }
    }
    // deterministic pick
    const pick = (seed: number) => free.length ? free[seed % free.length]! : null;
    const a = pick((level.number * 7) % Math.max(1, free.length));
    const b = pick((level.number * 13 + 3) % Math.max(1, free.length));
    const out: { kind: 'fish' | 'shield'; cell: Cell }[] = [];
    if (a) out.push({ kind: 'fish', cell: a });
    if (b && (b.x !== a?.x || b.y !== a?.y)) out.push({ kind: 'shield', cell: b });
    return out;
  }, [decor, level.number, maze]);

  /** Клетка → индекс буквы слова (для сбора). */
  const letterAt = useMemo(() => {
    const map = new Map<string, number>();
    maze.letterCells.forEach((c, i) => map.set(cellKey(c), i));
    return map;
  }, [maze]);

  // ─── Состояние раунда ───────────────────────────────────
  const [phase, setPhase] = useState<Phase>('ready');
  const phaseRef = useRef<Phase>('ready');
  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  /** Собрано букв ПО ПОРЯДКУ (0..word.length). Текущая = индекс count. */
  const [collectedCount, setCollectedCount] = useState(0);
  const [lives, setLives] = useState(3);
  const livesRef = useRef(3);
  const collectedCountRef = useRef(0);
  const collected = useMemo(
    () => level.word.split('').map((_, i) => i < collectedCount),
    [collectedCount, level],
  );
  /** Индекс текущей буквы для золотой подсветки; -1 - всё собрано. */
  const currentIdx = collectedCount < level.word.length ? collectedCount : -1;

  /** Ходовики: позиции в ref - цикл кадров не зависит от рендера. */
  const catRef = useRef<Cell>({ ...maze.start });
  /** Центр котёнка в координатах клеток (свободное движение). */
  const catPosRef = useRef<Point>({ x: maze.start.x + 0.5, y: maze.start.y + 0.5 });
  /** Центр пёсика в координатах клеток (тоже свободное движение). */
  const dogRef = useRef<Cell>({ ...maze.finish });
  const dogPosRef = useRef<Point>({ x: maze.finish.x + 0.5, y: maze.finish.y + 0.5 });
  /** Куда смотрит пёсик (радианы, непрерывный угол для луча). */
  const dogAngleRef = useRef(0);
  /** Текущая цель патруля (клетка) и таймеры режимов. */
  const dogPatrolTargetRef = useRef<Cell | null>(null);
  const dogSuspicionRef = useRef(0);
  const dogLostRef = useRef(0);
  /** Звук «заметил» проигрывается один раз за вспышку подозрения. */
  const dogHintRef = useRef(false);
  /** Пауза «устал» после потери кота - маленькая награда игроку. */
  const dogRestRef = useRef(0);
  /** Брошенная кость: позиция, таймер «ест» и флаг использования. */
  const [bonePos, setBonePos] = useState<Point | null>(null);
  const bonePosRef = useRef<Point | null>(null);
  const boneEatLeftRef = useRef(0);
  const [boneUsed, setBoneUsed] = useState(false);
  const boneUsedRef = useRef(false);
  /** Прыжок кота: доступен 1 раз за раунд. */
  const [jumpUsed, setJumpUsed] = useState(false);
  const jumpUsedRef = useRef(false);
  const jumpRef = useRef<{ dx: number; dy: number; left: number; duration: number } | null>(null);
  /** Указатель «ведения»: координаты в пикселях поля, null - цели нет. */
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const lastStepAtRef = useRef(0);
  const lastBonkRef = useRef(0);
  const lastStarHintRef = useRef(0);
  /** Пёсик уже выбегал с последнего (ре)старта/поимки - ждёт следующую букву. */
  const dogSpawnedRef = useRef(false);
  /** DOM-узел поля на вебе - чтобы вести кота за курсором без нажатия. */
  const boardRef = useRef<View | null>(null);

  const [dogActive, setDogActive] = useState(false);
  const dogActiveRef = useRef(false);
  const setDogActiveBoth = useCallback((on: boolean) => {
    dogActiveRef.current = on;
    setDogActive(on);
  }, []);

  /** Патруль (луч) или погоня; ref - для кадров без ожидания рендера. */
  const [dogMode, setDogMode] = useState<'patrol' | 'chase'>('patrol');
  const dogModeRef = useRef<'patrol' | 'chase'>('patrol');
  const setDogModeBoth = useCallback((mode: 'patrol' | 'chase') => {
    dogModeRef.current = mode;
    setDogMode(mode);
  }, []);

  const catAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const catFacing = useRef(new Animated.Value(1)).current;
  const catWinScale = useRef(new Animated.Value(1)).current;
  const dogAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  /** Луч пёсика: квадрат вокруг него, поворот вокруг центра. */
  const dogBeamAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const dogBeamRot = useRef(new Animated.Value(0)).current;
  const dogBeamOpacity = useRef(new Animated.Value(0.7)).current;
  const dogHintOpacity = useRef(new Animated.Value(0)).current;

  const [floatLetter, setFloatLetter] = useState<FloatLetter | null>(null);
  const [collectBurst, setCollectBurst] = useState<{ x: number; y: number; key: number; color: string } | null>(null);
  const hintOpacity = useRef(new Animated.Value(0)).current;
  const targetPulse = useRef(new Animated.Value(0)).current;
  const [hintVisible, setHintVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const guideOpacity = useRef(new Animated.Value(0)).current;
  const [hintPath, setHintPath] = useState<Cell[] | null>(null);
  const [trail, setTrail] = useState<Point[]>([]);
  const trailRef = useRef<Point[]>([]);
  const lastTrailRef = useRef(0);
  const [bonusTaken, setBonusTaken] = useState<Record<string, boolean>>({});
  const bonusTakenRef = useRef<Record<string, boolean>>({});
  const [shieldOn, setShieldOn] = useState(false);
  const shieldRef = useRef(false);
  const speedBoostUntilRef = useRef(0);
  const [speedBoostOn, setSpeedBoostOn] = useState(false);
  const speedBoostOnRef = useRef(false);
  const [rewardToast, setRewardToast] = useState<{ icon: string; title: string; sub: string } | null>(null);
  const rewardAnim = useRef(new Animated.Value(0)).current;

  // ─── Геометрия поля ─────────────────────────────────────
  const isTouch = useMemo(() => {
    if (Platform.OS !== 'web') return true;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(pointer: coarse)').matches;
  }, []);

  const topBarH = r.s(r.isSmall ? 40 : 48);
  const keyboardHintH = r.isWeb && !isTouch ? 22 : 0;
  const padH = difficulty === 'easy' ? SIZES.paddingSm : SIZES.paddingLg;
  const widthAvail = r.width - padH * 2;
  const heightAvail = r.height - topBarH - keyboardHintH - SIZES.paddingMd * 2 - SIZES.paddingSm;
  const boardSide = Math.max(200, Math.min(700, Math.floor(Math.min(widthAvail, heightAvail))));
  const cell = boardSide / maze.size;
  /** Стены отрезками: столкновения свободного движения котёнка. */
  const segments = useMemo(() => wallSegments(maze), [maze]);

  /** Смещение (левый верх) фишки по её центру в координатах клеток. */
  const centerPx = useCallback(
    (pos: Point) => ({ x: (pos.x - 0.5) * cell, y: (pos.y - 0.5) * cell }),
    [cell],
  );
  /** Левый верх квадрата луча: центр пёсика минус дальность. */
  const beamPx = useCallback(
    (pos: Point) => ({
      x: (pos.x - DOG_BEAM_RANGE) * cell,
      y: (pos.y - DOG_BEAM_RANGE) * cell,
    }),
    [cell],
  );

  // ─── Сброс раунда (старт, «ещё раз», новая буква) ────────
  const resetRound = useCallback(
    (toPhase: Phase) => {
      clearAll();
      collectedCountRef.current = 0;
      setCollectedCount(0);
      catRef.current = { ...maze.start };
      const startPos: Point = { x: maze.start.x + 0.5, y: maze.start.y + 0.5 };
      catPosRef.current = startPos;
      catAnim.setValue(centerPx(startPos));
      catWinScale.setValue(1);
      dogRef.current = { ...maze.finish };
      const dogStart: Point = { x: maze.finish.x + 0.5, y: maze.finish.y + 0.5 };
      dogPosRef.current = dogStart;
      dogAnim.setValue(centerPx(dogStart));
      dogAngleRef.current = 0;
      dogPatrolTargetRef.current = null;
      dogSuspicionRef.current = 0;
      dogLostRef.current = 0;
      dogHintRef.current = false;
      dogRestRef.current = 0;
      dogBeamAnim.setValue(beamPx(dogStart));
      dogBeamRot.setValue(0);
      dogBeamOpacity.setValue(0.7);
      dogHintOpacity.setValue(0);
      bonePosRef.current = null;
      setBonePos(null);
      boneEatLeftRef.current = 0;
      boneUsedRef.current = false;
      setBoneUsed(false);
      jumpUsedRef.current = false;
      setJumpUsed(false);
      jumpRef.current = null;
      pointerRef.current = null;
      lastStepAtRef.current = 0;
      dogSpawnedRef.current = false;
      setDogActiveBoth(false);
      setDogModeBoth('patrol');
      setFloatLetter(null);
      setCollectBurst(null);
      setHintVisible(false);
      hintOpacity.setValue(0);
      setShowGuide(false);
      trailRef.current = [];
      setTrail([]);
      lastTrailRef.current = 0;
      bonusTakenRef.current = {};
      setBonusTaken({});
      shieldRef.current = false;
      setShieldOn(false);
      speedBoostUntilRef.current = 0;
      speedBoostOnRef.current = false;
      setSpeedBoostOn(false);
      setPhaseBoth(toPhase);
    },
    [
      beamPx,
      catAnim,
      centerPx,
      clearAll,
      dogAnim,
      dogBeamAnim,
      dogBeamOpacity,
      dogBeamRot,
      hintOpacity,
      maze,
      setDogActiveBoth,
      setDogModeBoth,
      setPhaseBoth,
    ],
  );

  // Новая буква (в т.ч. «Дальше» после победы - тот же экран с новым slug):
  // раунд сбрасывается СИНХРОННО в рендере (render-phase update - идиома
  // корневого _layout: React доуточняет состояние до коммита), чтобы
  // первый кадр нового уровня уже был чистым - без мелькания старого.
  // Первый монтаж сброса не требует: начальный стейт и есть свежий раунд.
  const [prevSlug, setPrevSlug] = useState(level.slug);
  if (prevSlug !== level.slug) {
    setPrevSlug(level.slug);
    resetRound('ready');
  }

  // ─── Сбор буквы (по порядку) ─────────────────────────────
  const collectAt = useCallback(
    (c: Cell) => {
      const idx = letterAt.get(cellKey(c));
      if (idx === undefined || idx !== collectedCountRef.current) return; // не текущая - инертна
      collectedCountRef.current += 1;
      const count = collectedCountRef.current;
      setCollectedCount(count);
      playSfx('chomp');
      if (voiceEnabled) playLetterVoice(level.word[idx]!.toUpperCase());
      haptic('light');
      if (!reduceMotion) {
        const ch = level.word[idx]!.toUpperCase();
        setFloatLetter({ char: ch, x: c.x, y: c.y, key: Date.now() });
        schedule(() => setFloatLetter(null), 800);
        setCollectBurst({ x: c.x, y: c.y, key: Date.now() + 1, color: APP_THEME.accentGold });
        schedule(() => setCollectBurst(null), 750);
      }
      // Пёсик выбегает на первой собранной букве (после поимки - снова
      // на первой следующей). Не выпрыгивать на котёнка: если он на клетке
      // звезды - пёсик ждёт в дальнем углу.
      if (dogOn && !dogSpawnedRef.current) {
        dogSpawnedRef.current = true;
        const spawn =
          cellKey(catRef.current) === cellKey(maze.finish)
            ? farthestCell(maze, catRef.current)
            : maze.finish;
        dogRef.current = { ...spawn };
        const spawnPos: Point = { x: spawn.x + 0.5, y: spawn.y + 0.5 };
        dogPosRef.current = spawnPos;
        dogAnim.setValue(centerPx(spawnPos));
        dogAngleRef.current = 0;
        dogPatrolTargetRef.current = null;
        dogSuspicionRef.current = 0;
        dogLostRef.current = 0;
        dogHintRef.current = false;
        dogRestRef.current = 0;
        dogBeamAnim.setValue(beamPx(spawnPos));
        dogBeamRot.setValue(0);
        dogBeamOpacity.setValue(0.7);
        setDogActiveBoth(true);
        setDogModeBoth('patrol');
        playSfx('magic');
      }
    },
    [
      beamPx,
      centerPx,
      dogAnim,
      dogBeamAnim,
      dogBeamOpacity,
      dogBeamRot,
      letterAt,
      level,
      maze,
      reduceMotion,
      schedule,
      setDogActiveBoth,
      setDogModeBoth,
    ],
  );

  // ─── Победа / поимка ────────────────────────────────────
  
  const awardMeta: Record<AwardId, { icon: string; title: string; sub: string }> = {
    words_1: { icon: '🌟', title: 'Первая награда!', sub: 'Первое слово собрано' },
    words_5: { icon: '🥉', title: 'Бронзовая награда!', sub: '5 слов в альбоме' },
    words_15: { icon: '🥈', title: 'Серебряная награда!', sub: '15 слов в альбоме' },
    words_30: { icon: '🥇', title: 'Золотая награда!', sub: 'Все слова собраны!' },
    fish_10: { icon: '🐟', title: 'Рыбный мастер!', sub: 'Собрано 10 рыбок' },
    shield_10: { icon: '🫧', title: 'Щит-защитник!', sub: 'Собрано 10 щитов' },
  };

  const showReward = useCallback((id: AwardId) => {
    const meta = awardMeta[id];
    setRewardToast(meta);
    rewardAnim.setValue(0);
    Animated.sequence([
      Animated.spring(rewardAnim, { toValue: 1, speed: 16, bounciness: 8, useNativeDriver: true }),
      Animated.delay(1700),
      Animated.timing(rewardAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => setRewardToast(null));
  }, [rewardAnim]);

  const checkAwards = useCallback(async () => {
    const completed = await loadCompleted();
    const fish = await loadBonusFishTotal();
    const shield = await loadBonusShieldTotal();
    const checks: Array<[AwardId, boolean]> = [
      ['words_1', completed.length >= 1],
      ['words_5', completed.length >= 5],
      ['words_15', completed.length >= 15],
      ['words_30', completed.length >= 30],
      ['fish_10', fish >= 10],
      ['shield_10', shield >= 10],
    ];
    for (const [id, ok] of checks) {
      if (!ok) continue;
      const granted = await grantAward(id);
      if (granted) {
        showReward(id);
        break;
      }
    }
  }, [showReward]);

const winRound = useCallback(() => {
    setPhaseBoth('won');
    pointerRef.current = null; // финиш: кот больше не тянется к старой точке
    playSfx('win');
    haptic('success');
    void (async () => { await markCompleted(level.slug); await checkAwards(); })();
    catWinScale.setValue(1);
    Animated.sequence([
      Animated.spring(catWinScale, { toValue: 1.35, speed: 20, bounciness: 10, useNativeDriver: true }),
      Animated.spring(catWinScale, { toValue: 1, speed: 18, bounciness: 8, useNativeDriver: true }),
    ]).start();
    schedule(() => { if (voiceEnabled) playPraiseVoice(); }, 350);
    schedule(() => { if (voiceEnabled) playWordVoice(level.slug); }, 1600);
  }, [catWinScale, checkAwards, level.slug, schedule, setPhaseBoth, voiceEnabled]);

  const caught = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    if (shieldRef.current) {
      shieldRef.current = false;
      setShieldOn(false);
      playSfx('magic');
      haptic('light');
      dogSuspicionRef.current = 0;
      dogLostRef.current = 0;
      dogHintRef.current = false;
      dogRestRef.current = 1500;
      setDogModeBoth('patrol');
      return;
    }
    setPhaseBoth('caught');
    pointerRef.current = null;
    playSfx('wrong');
    haptic('warning');
    // Пёсик уходит со сцены; снова выбежит после следующей буквы.
    dogSpawnedRef.current = false;
    dogSuspicionRef.current = 0;
    dogLostRef.current = 0;
    dogHintRef.current = false;
    dogRestRef.current = 0;
    bonePosRef.current = null;
    setBonePos(null);
    boneEatLeftRef.current = 0;
    setDogActiveBoth(false);
    setDogModeBoth('patrol');

    const nextLives = Math.max(0, livesRef.current - 1);
    livesRef.current = nextLives;
    setLives(nextLives);

    // Короткая пауза — и раунд начинается заново.
    schedule(() => {
      if (livesRef.current <= 0) {
        livesRef.current = 3;
        setLives(3);
      }
      resetRound('playing');
    }, 1100);
  }, [resetRound, schedule, setDogActiveBoth, setDogModeBoth, setPhaseBoth]);

  // ─── Подсказка «собери все буквы» ───────────────────────
  const showStarHint = useCallback(() => {
    const now = Date.now();
    if (now - lastStarHintRef.current < 1200) return;
    lastStarHintRef.current = now;
    playSfx('wrong');
    if (!hintsEnabled) return;
    setHintVisible(true);
    Animated.timing(hintOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    schedule(() => {
      Animated.timing(hintOpacity, { toValue: 0, duration: 260, useNativeDriver: true }).start(() =>
        setHintVisible(false),
      );
    }, 1600);
  }, [hintOpacity, hintsEnabled, schedule]);

  const throwBone = useCallback(() => {
    if (boneUsedRef.current || phaseRef.current !== 'playing' || !dogOn) return;
    if (!dogActiveRef.current) {
      // Кость можно приготовить заранее - просто положим у выхода.
      const pos = { x: maze.finish.x + 0.5, y: maze.finish.y + 0.5 };
      bonePosRef.current = pos;
      setBonePos(pos);
      boneEatLeftRef.current = DOG_DISTRACT_MS;
      boneUsedRef.current = true;
      setBoneUsed(true);
      playSfx('click');
      return;
    }
    const target = pickBoneTarget(maze, dogRef.current, catRef.current);
    const pos = { x: target.x + 0.5, y: target.y + 0.5 };
    bonePosRef.current = pos;
    setBonePos(pos);
    boneEatLeftRef.current = DOG_DISTRACT_MS;
    boneUsedRef.current = true;
    setBoneUsed(true);
    dogSuspicionRef.current = 0;
    dogLostRef.current = 0;
    dogHintRef.current = false;
    setDogModeBoth('patrol');
    playSfx('click');
  }, [dogOn, maze, setDogModeBoth]);

  const doJump = useCallback(() => {
    if (jumpUsedRef.current || phaseRef.current !== 'playing') return;
    const from = catPosRef.current;
    const ptr = pointerRef.current;
    let dx = 0;
    let dy = 0;
    if (ptr) {
      dx = ptr.x / cell - from.x;
      dy = ptr.y / cell - from.y;
    }
    if (Math.hypot(dx, dy) < 0.05) {
      dx = maze.finish.x + 0.5 - from.x;
      dy = maze.finish.y + 0.5 - from.y;
    }
    const len = Math.hypot(dx, dy) || 1;
    jumpUsedRef.current = true;
    setJumpUsed(true);
    jumpRef.current = {
      dx: (dx / len) * CAT_JUMP_DISTANCE,
      dy: (dy / len) * CAT_JUMP_DISTANCE,
      left: CAT_JUMP_MS,
      duration: CAT_JUMP_MS,
    };
    playSfx('star');
  }, [cell, maze]);

  const showHintPath = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const from = catRef.current;
    const target = currentIdx >= 0 ? maze.letterCells[currentIdx] : maze.finish;
    if (!target) return;
    const pts: Cell[] = [from];
    let cur = from;
    for (let i = 0; i < 260; i++) {
      if (cur.x === target.x && cur.y === target.y) break;
      const next = chaseStep(maze, cur, target);
      if (!next || (next.x === cur.x && next.y === cur.y)) break;
      pts.push(next);
      cur = next;
    }
    setHintPath(pts);
    schedule(() => setHintPath(null), 2200);
    playSfx('click');
  }, [currentIdx, maze, schedule]);

  // ─── Свободное движение котёнка (кадры, не клетки) ───────
  /**
   * Кадр ведения: цель - указатель (пиксели поля → координаты клеток),
   * шаг сглаженный и с учётом стен (followPointer). Затем - то, что
   * зависит от клетки под котом: сбор буквы, звезда, пёсик.
   */
  const advanceCat = useCallback(
    (dtMs: number) => {
      if (phaseRef.current !== 'playing') return;
      const from = catPosRef.current;

      // Прыжок: короткий рывок через препятствие, 1 раз за раунд.
      const jump = jumpRef.current;
      if (jump) {
        const dt = Math.min(dtMs, Math.max(0, jump.left));
        const k = jump.duration > 0 ? dt / jump.duration : 1;
        const nx = Math.max(0.35, Math.min(maze.size - 0.35, from.x + jump.dx * k));
        const ny = Math.max(0.35, Math.min(maze.size - 0.35, from.y + jump.dy * k));
        let landed: Point = { x: nx, y: ny };
        if (hitsWalls(segments, landed.x, landed.y, 0.24)) {
          const cx = Math.max(0, Math.min(maze.size - 1, Math.floor(landed.x))) + 0.5;
          const cy = Math.max(0, Math.min(maze.size - 1, Math.floor(landed.y))) + 0.5;
          landed = hitsWalls(segments, cx, cy, 0.24) ? from : { x: cx, y: cy };
        }
        const jumpDx = landed.x - from.x;
        if (Math.abs(jumpDx) > 0.01) catFacing.setValue(jumpDx < 0 ? -1 : 1);
        catPosRef.current = landed;
        catAnim.setValue(centerPx(landed));
        jump.left -= dtMs;
        if (jump.left <= 0) jumpRef.current = null;
        {
          const now = Date.now();
          if (now - lastTrailRef.current > 90) {
            lastTrailRef.current = now;
            const nextTrail = [...trailRef.current, { x: landed.x, y: landed.y }].slice(-28);
            trailRef.current = nextTrail;
            setTrail(nextTrail);
          }
        }
      } else {
        const target: Point | null = pointerRef.current
          ? {
              x: Math.max(0, Math.min(maze.size, pointerRef.current.x / cell)),
              y: Math.max(0, Math.min(maze.size, pointerRef.current.y / cell)),
            }
          : null;
        const boostedNow = Date.now() < speedBoostUntilRef.current;
        if (boostedNow !== speedBoostOnRef.current) {
          speedBoostOnRef.current = boostedNow;
          setSpeedBoostOn(boostedNow);
        }
        const to = followPointer(segments, from, target, boostedNow ? dtMs * 1.7 : dtMs);
        const moved = Math.hypot(to.x - from.x, to.y - from.y);
        if (moved > 0.0001) {
          const moveDx = to.x - from.x;
          if (Math.abs(moveDx) > 0.01) catFacing.setValue(moveDx < 0 ? -1 : 1);
          catPosRef.current = to;
          catAnim.setValue(centerPx(to));
          // Фоновые «шорхи» шагов - по времени, а не по клеткам: движение
          // непрерывное, частота звука не зависит от скорости.
          const now = Date.now();
          if (now - lastStepAtRef.current > 170) {
            lastStepAtRef.current = now;
            playSfx('step');
          }
          if (now - lastTrailRef.current > 90) {
            lastTrailRef.current = now;
            const prev = trailRef.current[trailRef.current.length - 1];
            if (!prev || Math.hypot(prev.x - to.x, prev.y - to.y) > 0.18) {
              const nextTrail = [...trailRef.current, { x: to.x, y: to.y }].slice(-28);
              trailRef.current = nextTrail;
              setTrail(nextTrail);
            }
          }
        } else if (target && Math.hypot(target.x - from.x, target.y - from.y) > 0.45) {
          // Цель далеко, а кот не сдвинулся - упёрся в угол: редкий «тук».
          const now = Date.now();
          if (now - lastBonkRef.current > 900) {
            lastBonkRef.current = now;
            playSfx('bonk');
          }
        }
      }

      // Клетка под центром кота: буквы/звезда обновляются при её смене.
      const c: Cell = {
        x: Math.max(0, Math.min(maze.size - 1, Math.floor(catPosRef.current.x))),
        y: Math.max(0, Math.min(maze.size - 1, Math.floor(catPosRef.current.y))),
      };
      const prev = catRef.current;
      if (c.x !== prev.x || c.y !== prev.y) {
        catRef.current = c;
        collectAt(c);
        const bKey = `${c.x},${c.y}`;
        const bonus = bonuses.find((b) => !bonusTakenRef.current[bKey] && b.cell.x === c.x && b.cell.y === c.y);
        if (bonus) {
          bonusTakenRef.current = { ...bonusTakenRef.current, [bKey]: true };
          setBonusTaken({ ...bonusTakenRef.current });
          playSfx('star');
          if (!reduceMotion) {
            setCollectBurst({ x: c.x, y: c.y, key: Date.now() + 7, color: bonus.kind === 'fish' ? APP_THEME.accentBlue : APP_THEME.accentGreen });
            schedule(() => setCollectBurst(null), 750);
          }
          if (bonus.kind === 'fish') {
            speedBoostUntilRef.current = Date.now() + 2200;
            speedBoostOnRef.current = true;
            setSpeedBoostOn(true);
            void bumpBonusFishTotal().then(() => checkAwards());
          } else {
            shieldRef.current = true;
            setShieldOn(true);
            void bumpBonusShieldTotal().then(() => checkAwards());
          }
        }
        if (c.x === maze.finish.x && c.y === maze.finish.y) {
          if (collectedCountRef.current >= level.word.length) {
            winRound();
            return; // победа важнее случайной близости пёсика
          }
          showStarHint();
        }
      }

    },
    [
      bonuses,
      catAnim,
      centerPx,
      cell,
      collectAt,
      isEasy,
      level.word.length,
      maze,
      segments,
      showStarHint,
      winRound,
    ],
  );

  // ─── Пёсик: плавное движение и два режима ─────────────────
  /**
   * Патруль: медленно идёт по случайным клеткам, впереди светит луч.
   * Кот 2 с в луче - погоня. Погоня: BFS-маршрут к коту, но движение
   * непрерывное, как у котёнка; кот ушёл дальше 6 клеток на 4 с - снова
   * патруль. Поимка возможна только в погоне.
   */
  const advanceDog = useCallback(
    (dtMs: number) => {
      if (phaseRef.current !== 'playing' || !dogActiveRef.current) return;
      const dog = dogPosRef.current;
      const cat = catPosRef.current;
      const chasing = dogModeRef.current === 'chase';
      const bone = bonePosRef.current;

      // Брошенная кость: пёсик бежит к ней и отвлекается.
      if (bone) {
        const toBone = Math.hypot(bone.x - dog.x, bone.y - dog.y);
        if (toBone < 0.35) {
          boneEatLeftRef.current -= dtMs;
          dogBeamAnim.setValue(beamPx(dogPosRef.current));
          dogBeamOpacity.setValue(0.35);
          dogHintOpacity.setValue(0);
          if (boneEatLeftRef.current <= 0) {
            bonePosRef.current = null;
            setBonePos(null);
            setDogModeBoth('patrol');
            dogSuspicionRef.current = 0;
            dogLostRef.current = 0;
            dogPatrolTargetRef.current = null;
          }
          return;
        }
        const next = chaseStep(maze, dogRef.current, { x: Math.floor(bone.x), y: Math.floor(bone.y) });
        const waypoint = next ? { x: next.x + 0.5, y: next.y + 0.5 } : bone;
        const to = followTarget(segments, dog, waypoint, dtMs, DOG_PATROL_SPEED * 1.1, DOG_FOLLOW_TAU_MS, DOG_BODY_RADIUS, 0.35);
        const moved = Math.hypot(to.x - dog.x, to.y - dog.y);
        if (moved > 0.0001) {
          dogPosRef.current = to;
          dogAnim.setValue(centerPx(to));
          const desired = Math.atan2(to.y - dog.y, to.x - dog.x);
          const turn = 1 - Math.exp(-dtMs / 110);
          dogAngleRef.current = dogAngleRef.current + normalizeAngle(desired - dogAngleRef.current) * turn;
          dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
        }
        dogBeamAnim.setValue(beamPx(dogPosRef.current));
        const cellNow: Cell = {
          x: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.x))),
          y: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.y))),
        };
        if (cellNow.x !== dogRef.current.x || cellNow.y !== dogRef.current.y) dogRef.current = cellNow;
        return;
      }

      // Короткая передышка после погони - ребёнку проще уйти.
      if (!chasing && dogRestRef.current > 0) {
        dogRestRef.current = Math.max(0, dogRestRef.current - dtMs);
        dogBeamAnim.setValue(beamPx(dogPosRef.current));
        dogBeamOpacity.setValue(0.45);
        dogHintOpacity.setValue(0);
        return;
      }

      // Потеряли кота в погоне? Считаем по расстоянию: далеко и долго.
      if (chasing) {
        const dist = Math.hypot(cat.x - dog.x, cat.y - dog.y);
        if (dist <= dogChaseSense) dogLostRef.current = 0;
        else dogLostRef.current += dtMs;
        if (dogLostRef.current >= dogLoseMs) {
          setDogModeBoth('patrol');
          dogSuspicionRef.current = 0;
          dogLostRef.current = 0;
          dogHintRef.current = false;
          dogPatrolTargetRef.current = null;
          dogRestRef.current = 1500; // передохнёт - награда за уход
          dogHintOpacity.setValue(0);
          return;
        }
      }

      const dogCell = dogRef.current;

      if (chasing) {
        const next = chaseStep(maze, dogCell, catRef.current);
        const waypoint: Point = next ? { x: next.x + 0.5, y: next.y + 0.5 } : cat;
        const speed = (1000 / level.dogStepMs) * dogChaseMult;
        const to = followTarget(
          segments,
          dog,
          waypoint,
          dtMs,
          speed,
          DOG_FOLLOW_TAU_MS,
          DOG_BODY_RADIUS,
          0.35,
        );
        const moved = Math.hypot(to.x - dog.x, to.y - dog.y);
        if (moved > 0.0001) {
          dogPosRef.current = to;
          dogAnim.setValue(centerPx(to));
          const desired = Math.atan2(to.y - dog.y, to.x - dog.x);
          const turn = 1 - Math.exp(-dtMs / 110);
          dogAngleRef.current = dogAngleRef.current + normalizeAngle(desired - dogAngleRef.current) * turn;
          dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
        }
        dogBeamAnim.setValue(beamPx(dogPosRef.current));

        const cellNow: Cell = {
          x: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.x))),
          y: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.y))),
        };
        if (cellNow.x !== dogCell.x || cellNow.y !== dogCell.y) dogRef.current = cellNow;

        dogHintOpacity.setValue(0);
        const d = Math.hypot(catPosRef.current.x - dogPosRef.current.x, catPosRef.current.y - dogPosRef.current.y);
        if (d < dogCatchDist) caught();
      } else {
        // Патруль: луч видит кота -> пёс останавливается, смотрит на кота и "сомневается".
        // Если кот убежал из луча до 1.5с — пёс продолжает патруль.
        // Если кот пробыл в луче 1.5с — начинается погоня.
        const sees = inVisionCone(
          segments,
          dogPosRef.current,
          dogAngleRef.current,
          catPosRef.current,
        );

        if (sees) {
          dogSuspicionRef.current += dtMs;
          const toCat = Math.atan2(
            catPosRef.current.y - dogPosRef.current.y,
            catPosRef.current.x - dogPosRef.current.x,
          );
          const turn = 1 - Math.exp(-dtMs / 140);
          dogAngleRef.current += normalizeAngle(toCat - dogAngleRef.current) * turn;
          dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
          dogBeamAnim.setValue(beamPx(dogPosRef.current));

          const alert = Math.min(1, dogSuspicionRef.current / dogAlertMs);
          dogBeamOpacity.setValue(0.55 + 0.45 * alert);
          dogHintOpacity.setValue(alert > 0.05 ? 1 : 0);
          if (alert >= 0.35 && !dogHintRef.current) {
            dogHintRef.current = true;
            playSfx('magic');
          }
          if (dogSuspicionRef.current >= dogAlertMs) {
            setDogModeBoth('chase');
            dogSuspicionRef.current = 0;
            dogLostRef.current = 0;
            dogHintRef.current = false;
            dogHintOpacity.setValue(0);
            playSfx('bonk');
          }
          // стоит на месте, пока проверяет
        } else {
          // Кот не в луче — подозрение сбрасывается, пёс продолжает патруль.
          dogSuspicionRef.current = 0;
          dogHintRef.current = false;
          dogHintOpacity.setValue(0);
          dogBeamOpacity.setValue(0.55);

          if (!dogPatrolTargetRef.current) {
            dogPatrolTargetRef.current = pickPatrolTarget(maze, dogCell, catRef.current);
          }
          let target = dogPatrolTargetRef.current;
          let next = chaseStep(maze, dogCell, target);
          if (!next) {
            const center: Point = { x: target.x + 0.5, y: target.y + 0.5 };
            if (Math.hypot(center.x - dog.x, center.y - dog.y) < 0.18) {
              dogPatrolTargetRef.current = pickPatrolTarget(maze, dogCell, catRef.current);
              target = dogPatrolTargetRef.current;
              next = chaseStep(maze, dogCell, target);
            }
          }
          const waypoint: Point = next
            ? { x: next.x + 0.5, y: next.y + 0.5 }
            : { x: target.x + 0.5, y: target.y + 0.5 };

          const to = followTarget(
            segments,
            dog,
            waypoint,
            dtMs,
            dogPatrolSpeed,
            DOG_FOLLOW_TAU_MS,
            DOG_BODY_RADIUS,
            0.35,
          );
          const moved = Math.hypot(to.x - dog.x, to.y - dog.y);
          if (moved > 0.0001) {
            dogPosRef.current = to;
            dogAnim.setValue(centerPx(to));
            const desired = Math.atan2(to.y - dog.y, to.x - dog.x);
            const turn = 1 - Math.exp(-dtMs / 110);
            dogAngleRef.current = dogAngleRef.current + normalizeAngle(desired - dogAngleRef.current) * turn;
            dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
          }
          dogBeamAnim.setValue(beamPx(dogPosRef.current));

          const cellNow: Cell = {
            x: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.x))),
            y: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.y))),
          };
          if (cellNow.x !== dogCell.x || cellNow.y !== dogCell.y) dogRef.current = cellNow;
        }
      }    },
    [
      beamPx,
      caught,
      centerPx,
      dogAnim,
      dogBeamAnim,
      dogBeamOpacity,
      dogBeamRot,
      dogAlertMs,
      dogCatchDist,
      dogChaseMult,
      dogChaseSense,
      dogLoseMs,
      dogPatrolSpeed,
      level.dogStepMs,
      maze,
      segments,
      setDogModeBoth,
    ],
  );

  // Цикл кадров только в фазе playing: rAF вместо интервала - движение
  // котёнка и пёсика непрерывное и не зависит от частоты кадров.
  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // В фоновой вкладке rAF замирает: большой dt не должен телепортировать
      // таймеры луча (2 с) и потери (4 с) одним кадром.
      const dt = Math.min(64, now - last);
      last = now;
      advanceCat(dt);
      advanceDog(dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advanceCat, advanceDog, phase]);

  // ─── Ввод ───────────────────────────────────────────────
  // «Ведение котёнка»: палец/ЛКМ зажат - указатель обновляется каждым
  // движением, кот непрерывно тянется к нему (см. advanceCat). После
  // отпускания цель остаётся последней точкой: кот догоняет её и встаёт,
  // а не обрывается на полпути из-за задержки. Точка отпускания тоже
  // обновляет цель: последний touchmove перед touchend браузер может
  // не доставить, и без этого кот замирал бы на пару пикселей раньше.
  const pan = useMemo(() => {
    const setTarget = (evt: { nativeEvent: { locationX?: number; locationY?: number } }) => {
      const ne = evt.nativeEvent;
      // На terminate/release координат может не быть - оставляем прежнюю
      // цель, а не прыгаем в (0,0).
      if (!Number.isFinite(ne.locationX) || !Number.isFinite(ne.locationY)) return;
      pointerRef.current = { x: ne.locationX!, y: ne.locationY! };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: setTarget,
      onPanResponderMove: setTarget,
      onPanResponderRelease: setTarget,
      onPanResponderTerminate: setTarget,
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  // Веб с мышью: кот идёт за курсором без нажатия (главный сценарий
  // десктопа). Координаты - от прямоугольника поля, поэтому работают
  // и при скролле, и внутри iframe.
  // Движение за мышью (web desktop): кот следует только при зажатой ЛКМ.
  // На телефоне/планшете работает палец через PanResponder.
  useEffect(() => {
    if (isTouch || !r.isWeb || typeof window === 'undefined') return;
    const isBoardEvent = (e: PointerEvent) => {
      const board = boardRef.current as unknown as HTMLElement | null;
      const target = e.target as Node | null;
      // Если есть DOM contains — используем его, чтобы клики по кнопкам UI не двигали кота.
      if (board?.contains && target) return board.contains(target);
      // Fallback: принимаем только события внутри прямоугольника поля.
      return !!getPos(e);
    };
    const getPos = (e: PointerEvent) => {
      const rect = boardRef.current?.getBoundingClientRect?.();
      if (!rect) return null;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null;
      return { x, y };
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (!isBoardEvent(e)) return; // не двигаем кота при клике по кнопкам UI
      const pos = getPos(e);
      if (pos) pointerRef.current = pos;
    };
    const onMove = (e: PointerEvent) => {
      if ((e.buttons & 1) !== 1) {
        pointerRef.current = null;
        return;
      }
      if (!isBoardEvent(e)) return; // зажатая ЛКМ над кнопкой не уводит кота
      const pos = getPos(e);
      pointerRef.current = pos; // null если вне поля — кот останавливается
    };
    const onUp = () => {
      pointerRef.current = null;
    };
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('blur', onUp);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onUp);
    };
  }, [isTouch, r.isWeb]);

  // Клавиатура (web): стрелки и WASD/ЦФЫВ - бонус к ведению. Каждое
  // нажатие ставит цель в центр соседней открытой клетки.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const map: Record<string, Dir> = {
        arrowup: 'up',
        arrowdown: 'down',
        arrowleft: 'left',
        arrowright: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
        ц: 'up',
        ы: 'down',
        ф: 'left',
        в: 'right',
      };
      const dir = map[e.key.toLowerCase()];
      if (!dir) return;
      e.preventDefault();
      const c = catRef.current;
      if (!isOpen(maze, c, dir)) return;
      const to = neighbor(c, dir);
      pointerRef.current = { x: (to.x + 0.5) * cell, y: (to.y + 0.5) * cell };
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cell, maze]);

  // Уход с экрана - стоп коротким эффектам (интервалы чистятся выше).
  useEffect(() => {
    return () => {
      stopAllSounds();
      stopVoicePlayback();
    };
  }, []);

  // ─── Рендер ─────────────────────────────────────────────
  if (!unlocked) return null;

  const lettersLeft = level.word.length - collectedCount;
  const letterChipSize = r.s(r.isSmall ? 38 : 44);
  const next = nextLevel(level.slug);
  const currentCell = currentIdx >= 0 ? maze.letterCells[currentIdx] : null;
  const wallStops = mazeTheme === 'space'
    ? (['#7C6CFF', '#5B8CFF', '#9B7BFF'] as const)
    : mazeTheme === 'forest'
      ? (['#7FAE74', '#5F8F5B', '#9BC48E'] as const)
      : APP_THEME.mazeWallStops;
  // Радиус «листа» в клетках = радиус карточки в пикселях (углы совпадают).
  const sheetRx = SIZES.radiusLg / cell;
  // Радиус внешней стены чуть меньше, чтобы углы были концентричны листу.
  const wallRx = Math.max(0.2, sheetRx - 0.045);
  const wm = maze.size * 0.12;

  return (
    <GradientBackground colors={themePalette.bg}>
      <SafeAreaView style={styles.safe}>
        {/* Шапка: назад + буква + слоты слова + музыка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: SIZES.paddingSm }]}>
          <BackButton size={r.s(r.isSmall ? 40 : 46)} />
          <Pressable
            onPress={() => { playSfx('click'); if (voiceEnabled) playLetterVoice(level.letter); }}
            accessibilityRole="button"
            accessibilityLabel={`Буква ${level.letter}. Нажми, чтобы услышать`}
            style={[
              styles.letterChip,
              {
                width: letterChipSize,
                height: letterChipSize,
                backgroundColor: LETTER_TINT[level.letter] ?? APP_THEME.surfaceLight,
                borderColor: APP_THEME.accentGold,
              },
            ]}
          >
            <Text
              style={[
                styles.letterChipText,
                {
                  fontSize: letterChipSize * 0.55,
                  color: LETTER_INK[level.letter] ?? APP_THEME.sloganWarm,
                },
              ]}
            >
              {level.letter}
            </Text>
          </Pressable>
          <View style={styles.livesRow} accessibilityLabel={`Жизни: ${lives} из 3`}>
            {[0,1,2].map((i) => (
              <Text key={i} style={styles.lifeHeart}>{i < lives ? '❤️' : '🤍'}</Text>
            ))}
            {shieldOn && <Text style={styles.bonusBadge}>🫧</Text>}
            {speedBoostOn && <Text style={styles.bonusBadge}>🐟</Text>}
          </View>
          <Pressable
            onPress={() => { playSfx('click'); if (voiceEnabled) playWordVoice(level.slug); }}
            accessibilityRole="button"
            accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать`}
            style={styles.slotsWrap}
          >
            <WordSlots
              word={level.word}
              collected={collected}
              currentIdx={currentIdx}
              slotSize={r.s(r.isSmall ? 24 : 30)}
            />
          </Pressable>
          <MusicButton size={r.s(r.isSmall ? 40 : 44)} />
        </View>

        {/* Подсказка «сначала собери все буквы» */}
        {hintVisible && (
          <Animated.View style={[styles.hintChip, { opacity: hintOpacity }]}>
            <Text style={styles.hintText}>
              Сначала собери все буквы!{lettersLeft > 0 ? ` Осталось: ${lettersLeft}` : ''}
            </Text>
          </Animated.View>
        )}

        {/* Поле */}
        <View style={styles.boardRow}>
          <View style={{ width: boardSide, height: boardSide }}>
            {/* Слой «ведения»: сам лабиринт. Оверлеи - соседи, не дети:
                PanResponder не должен отбирать тапы у больших кнопок. */}
            <View
              ref={boardRef}
              {...pan.panHandlers}
              style={[styles.boardBox, { width: '100%', height: '100%', backgroundColor: themePalette.paper, borderColor: themePalette.border }, SIZES.shadowLg]}
              accessibilityLabel={`Лабиринт: собери буквы слова ${level.word} по порядку и дойди до звезды. Веди котёнка пальцем или мышкой.`}
            >
              <Svg width={boardSide} height={boardSide} viewBox={`0 0 ${maze.size} ${maze.size}`}>
                <Defs>
                  {/* «Переливание» стен: диагональный градиент по акцентам */}
                  <LinearGradient id="mazeWalls" x1="0" y1="0" x2="1" y2="1">
                    {wallStops.map((c, i) => (
                      <Stop key={i} offset={i / (wallStops.length - 1)} stopColor={c} />
                    ))}
                  </LinearGradient>
                </Defs>

                {/* «Лист» лабиринта: тёплая бумага + радиус карточки - углы единые */}
                <Rect
                  x={0}
                  y={0}
                  width={maze.size}
                  height={maze.size}
                  rx={sheetRx}
                  fill={themePalette.paper}
                />

                {/* Ватермарка слова из азбуки (или эмодзи-фолбэк) */}
                {art.image !== undefined ? (
                  <SvgImage
                    href={art.image}
                    x={wm}
                    y={wm}
                    width={maze.size - wm * 2}
                    height={maze.size - wm * 2}
                    opacity={APP_THEME.mazeWatermarkOpacity}
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  art.emoji !== undefined && (
                    <SvgText
                      x={maze.size / 2}
                      y={maze.size / 2 + maze.size * 0.16}
                      fontSize={maze.size * 0.42}
                      textAnchor="middle"
                      opacity={APP_THEME.mazeWatermarkOpacity}
                    >
                      {art.emoji}
                    </SvgText>
                  )
                )}

                {/* Деревья-декор в клетках вне дорожки */}
                {decor.map((d) => (
                  <SvgText
                    key={`${d.cell.x},${d.cell.y}`}
                    x={d.cell.x + 0.5}
                    y={d.cell.y + 0.63}
                    fontSize={0.4}
                    textAnchor="middle"
                    opacity={APP_THEME.mazeTreeOpacity}
                  >
                    {d.emoji}
                  </SvgText>
                ))}

                {/* Стены-«изгородь»: тёмный контур-тень со смещением даёт
                    объём, поверх - градиент переливания. Скруглённая рамка
                    + внутренние сегменты. */}
                <G transform="translate(0.035, 0.05)" opacity={1}>
                  <Rect
                    x={0.065}
                    y={0.065}
                    width={maze.size - 0.13}
                    height={maze.size - 0.13}
                    rx={wallRx}
                    fill="none"
                    stroke={APP_THEME.mazeWallShadow}
                    strokeWidth={0.15}
                  />
                  <Path
                    d={interior}
                    stroke={APP_THEME.mazeWallShadow}
                    strokeWidth={0.15}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </G>
                <Rect
                  x={0.065}
                  y={0.065}
                  width={maze.size - 0.13}
                  height={maze.size - 0.13}
                  rx={wallRx}
                  fill="none"
                  stroke="url(#mazeWalls)"
                  strokeWidth={0.13}
                />
                <Path
                  d={interior}
                  stroke="url(#mazeWalls)"
                  strokeWidth={0.13}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                {/* Светлая «макушка» изгороди: тонкая линия сверху градиента -
                    трава подсвечена солнцем, стены не плоские. */}
                <G transform="translate(-0.012, -0.02)">
                  <Path
                    d={interior}
                    stroke={APP_THEME.mazeWallHighlight}
                    strokeWidth={0.035}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    opacity={0.7}
                  />
                </G>

                {/* Мягкое радужное переливание стен */}
                <RainbowWalls interior={interior} size={maze.size} rx={wallRx} />

                {/* Лёгкий след котёнка */}
                {trail.map((p, i) => (
                  <Circle
                    key={`tr-${i}-${Math.round(p.x * 10)}-${Math.round(p.y * 10)}`}
                    cx={p.x}
                    cy={p.y}
                    r={0.08 + (i / Math.max(1, trail.length)) * (isEasy ? 0.06 : 0.04)}
                    fill={APP_THEME.accentGold}
                    opacity={(isEasy ? 0.10 : 0.07) + (i / Math.max(1, trail.length)) * (isEasy ? 0.24 : 0.14)}
                  />
                ))}

                {/* Подсказка пути к следующей букве/звезде */}
                {hintPath?.map((p, i) => (
                  i % 2 === 0 ? (
                    <Rect
                      key={`hp-${i}`}
                      x={p.x + 0.35}
                      y={p.y + 0.35}
                      width={0.3}
                      height={0.3}
                      rx={0.08}
                      fill={APP_THEME.accentGold}
                      opacity={0.55}
                    />
                  ) : null
                ))}

                {/* Буквы на дорожке: гласные тёплые, согласные холодные,
                    текущая - золотая. Шрифт - системный, как в шапке. */}
                {maze.letterCells.map((c, i) => {
                  if (collected[i]) return null;
                  const ch = level.word[i]!.toUpperCase();
                  const current = i === currentIdx;
                  const warm = isVowel(ch);
                  return (
                    <G key={i}>
                      <Rect
                        x={c.x + 0.16}
                        y={c.y + 0.16}
                        width={0.68}
                        height={0.68}
                        rx={0.16}
                        fill={current ? APP_THEME.mazeCurrentBg : warm ? APP_THEME.mazeVowelBg : APP_THEME.mazeConsonantBg}
                        stroke={current ? APP_THEME.mazeCurrentBorder : warm ? APP_THEME.mazeVowelBorder : APP_THEME.mazeConsonantBorder}
                        strokeWidth={0.04}
                      />
                      <SvgText
                        x={c.x + 0.5}
                        y={c.y + 0.68}
                        fontSize={0.5}
                        fontWeight="bold"
                        fontFamily={FONT_FAMILY_SYSTEM}
                        textAnchor="middle"
                        fill={current ? APP_THEME.mazeCurrentText : warm ? APP_THEME.mazeVowelText : APP_THEME.mazeConsonantText}
                      >
                        {ch}
                      </SvgText>
                    </G>
                  );
                })}
              </Svg>

              {/* Луч пёсика в патруле: смотрит туда, куда он идёт. */}
              {dogActive && dogMode === 'patrol' && (
                <DogBeam
                  anim={dogBeamAnim}
                  rotate={dogBeamRot}
                  opacity={dogBeamOpacity}
                  cell={cell}
                />
              )}

              {/* Стены поверх луча: фонарик не просвечивает сквозь стены */}
              {dogActive && dogMode === 'patrol' && (
                <Svg
                  pointerEvents="none"
                  width={boardSide}
                  height={boardSide}
                  viewBox={`0 0 ${maze.size} ${maze.size}`}
                  style={{ position: 'absolute', left: 0, top: 0 }}
                >
                  <Path
                    d={interior}
                    stroke={APP_THEME.mazeWallShadow}
                    strokeWidth={0.15}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <Rect
                    x={0.065}
                    y={0.065}
                    width={maze.size - 0.13}
                    height={maze.size - 0.13}
                    rx={0.5}
                    fill="none"
                    stroke={APP_THEME.mazeWallShadow}
                    strokeWidth={0.13}
                  />
                </Svg>
              )}

              {/* Всплывающая собранная буква */}
              {floatLetter && <FloatChar item={floatLetter} cell={cell} />}
              {collectBurst && (
                <CollectBurst key={collectBurst.key} x={collectBurst.x} y={collectBurst.y} cell={cell} color={collectBurst.color} />
              )}

              {/* Звезда-финиш */}
              <StarCell pos={maze.finish} px={cell} reduceMotion={reduceMotion} />

              {/* Бонусы */}
              {bonuses.map((b) => {
                const key = cellKey(b.cell);
                if (bonusTaken[key]) return null;
                return <BonusPickup key={`${b.kind}-${key}`} x={b.cell.x} y={b.cell.y} cell={cell} kind={b.kind} reduceMotion={reduceMotion} />;
              })}

              {/* Кость-отвлекалка для пёсика */}
              {bonePos && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: (bonePos.x - 0.5) * cell,
                    top: (bonePos.y - 0.5) * cell,
                    width: cell,
                    height: cell,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: cell * 0.52 }}>🦴</Text>
                </View>
              )}

              {/* Пёсик */}
              {dogActive && (
                <DogView
                  anim={dogAnim}
                  cell={cell}
                  reduceMotion={reduceMotion}
                  chase={dogMode === 'chase'}
                  hintOpacity={dogHintOpacity}
                />
              )}

              {/* Золотая подсветка текущей буквы */}
              {currentCell && (
                <GoldGlow cell={currentCell} px={cell} reduceMotion={reduceMotion} />
              )}

              {/* Котёнок: фирменный маскот Буквоша (не системный эмодзи).
                  pointerEvents none - касание всегда считается от поля, а не
                  от фишки: locationX остаётся координатой лабиринта. */}
                            {/* Пульс цели (следующая буква / звезда) */}
              {(() => {
                const tc = currentIdx >= 0 ? maze.letterCells[currentIdx] : maze.finish;
                if (!tc) return null;
                const size = cell * 0.92;
                return (
                  <Animated.View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: tc.x * cell + cell * 0.04,
                      top: tc.y * cell + cell * 0.04,
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      borderWidth: 3,
                      borderColor: APP_THEME.accentGold,
                      opacity: targetPulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.55] }),
                      transform: [{ scale: targetPulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) }],
                    }}
                  />
                );
              })()}

              <CatAura anim={catAnim} cell={cell} />

              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: cell,
                  height: cell,
                  transform: [
                    { translateX: catAnim.x },
                    { translateY: catAnim.y },
                    { scaleX: catFacing },
                  ],
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Animated.View style={{ transform: [{ scale: catWinScale }] }}>
                  <Image
                    source={GAME_ART.cat}
                    style={{ width: cell * (difficulty === 'easy' ? 0.96 : 0.92), height: cell * (difficulty === 'easy' ? 0.96 : 0.92) }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Animated.View>
              </Animated.View>
            </View>

            {/* Золотая рамка доски - поверх поля, не влияет на раскладку */}
            <View pointerEvents="none" style={styles.boardFrame} />

            {/* Задание перед стартом */}
            {phase === 'ready' && (
              <View style={[styles.overlayBox, { borderRadius: SIZES.radiusLg }]}>
                <View style={[CARD_STYLES.base, styles.overlayCard, { padding: SIZES.paddingXl }]}>
                  <View style={styles.readyCats}>
                    <Image
                      source={GAME_ART.cat}
                      style={styles.readyCatImg}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                    />
                    <Text style={styles.readyArrow}>→ ⭐</Text>
                  </View>
                  <Pressable
                    onPress={() => { playSfx('click'); if (voiceEnabled) playWordVoice(level.slug); }}
                    accessibilityRole="button"
                    accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать`}
                    style={styles.readyWordRow}
                  >
                    {art.image ? (
                      <Image
                        source={art.image}
                        style={styles.readyWordImage}
                        resizeMode="contain"
                        accessibilityIgnoresInvertColors
                      />
                    ) : (
                      <Text style={styles.readyWordEmoji}>{art.emoji ?? '✨'}</Text>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.overlayTitle}>Собери слово «{level.word}»</Text>
                      <Text style={styles.readyHint}>Нажми, чтобы услышать слово</Text>
                    </View>
                  </Pressable>
                  <View style={styles.readySlots}>
                    <WordSlots
                      word={level.word}
                      collected={collected}
                      currentIdx={currentIdx}
                      slotSize={r.s(r.isSmall ? 22 : 28)}
                    />
                  </View>
                  {dogOn && (
                    <Text style={styles.readyDog}>
                      🐕 Пёсик патрулирует в углу — на прицеливание у тебя 2 секунды!
                    </Text>
                  )}
                  <Text style={styles.readyBonus}>
                    🐟 рыбка = ускорение   🫧 пузырь = защита от пёсика
                  </Text>
                  <Text style={styles.readyGoal}>
                    🎯 Цель: собери слово «{level.word}»{bonuses.length ? ' и возьми бонус!' : ''}
                  </Text>
                  <BigButton
                    label="▶ Погнали!"
                    a11y="Погнали, начать игру"
                    onPress={() => {
                      playSfx('click');
                      setPhaseBoth('playing');
                      if (hintsEnabled) {
                        setShowGuide(true);
                        guideOpacity.setValue(1);
                        Animated.timing(guideOpacity, { toValue: 0, duration: 3500, delay: 2200, useNativeDriver: true }).start(() => setShowGuide(false));
                      }
                    }}
                  />
                </View>
              </View>
            )}

            {/* Поимка: минус жизнь и перезапуск раунда */}
            {phase === 'caught' && (
              <View style={[styles.overlayBox, { borderRadius: SIZES.radiusLg }]}>
                <View style={[CARD_STYLES.base, styles.overlayCard, { padding: SIZES.paddingXl }]}>
                  <Text style={styles.caughtDogEmoji} accessibilityLabel="Пёсик">
                    🐶
                  </Text>
                  <Text style={styles.overlayTitle}>
                    {lives <= 0 ? 'Ой! Жизни закончились' : 'Ой! Пёсик догнал'}
                  </Text>
                  <Text style={styles.caughtText}>
                    {lives <= 0
                      ? 'Начинаем раунд заново…'
                      : 'Минус сердечко! Осталось: ' + '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, 3 - lives))}
                  </Text>
                  <Text style={styles.restartHint}>Раунд перезапускается…</Text>
                </View>
              </View>
            )}

          </View>
        </View>

        {showGuide && phase === 'playing' && (
          <Animated.View style={[styles.guideChip, { opacity: guideOpacity }]}>
            <Text style={styles.guideText}>👆 Веди котика пальцем или мышкой к золотой букве</Text>
          </Animated.View>
        )}

        {phase === 'playing' && (
          <View style={styles.actionsRow}>
            <Pressable
              onPress={showHintPath}
              accessibilityRole="button"
              accessibilityLabel="Показать подсказку пути"
              style={({ pressed }) => [
                styles.actionBtn,
                styles.actionBtnHint,
                { transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <Text style={styles.actionBtnText}>💡 Путь</Text>
            </Pressable>
            {dogOn && (
              <Pressable
                onPress={throwBone}
                disabled={boneUsed}
                accessibilityRole="button"
                accessibilityLabel="Бросить кость пёсику"
                style={({ pressed }) => [
                  styles.actionBtn,
                  styles.actionBtnBone,
                  boneUsed && styles.actionBtnUsed,
                  { transform: [{ scale: pressed && !boneUsed ? 0.96 : 1 }] },
                ]}
              >
                <Text style={styles.actionBtnText}>🦴 {boneUsed ? 'Брошена' : 'Кость'}</Text>
              </Pressable>
            )}
            <Pressable
              onPress={doJump}
              disabled={jumpUsed}
              accessibilityRole="button"
              accessibilityLabel="Прыгнуть через стенку"
              style={({ pressed }) => [
                styles.actionBtn,
                styles.actionBtnJump,
                jumpUsed && styles.actionBtnUsed,
                { transform: [{ scale: pressed && !jumpUsed ? 0.96 : 1 }] },
              ]}
            >
              <Text style={styles.actionBtnText}>🐾 {jumpUsed ? 'Прыгнул' : 'Прыжок'}</Text>
            </Pressable>
          </View>
        )}

        {/* Победа */}
        <Modal
          visible={phase === 'won'}
          transparent
          animationType="fade"
          onRequestClose={() => {
            /* Кнопки обязательны: выбор «дальше/заново/буквы» не делегируем системному «назад» */
          }}
        >
          <View style={styles.modalRoot}>
            <Confetti />
            <WinBurst />
            <View style={[CARD_STYLES.base, styles.winCard, { padding: SIZES.paddingXl }]}>
              <Text style={styles.winEmoji}>🎉</Text>
              <Text style={styles.winTitle}>{["Ура! Котик молодец!","Супер! Так держать!","Отлично! Ты умница!","Браво! Слово собрано!"][level.number % 4]}</Text>
              <Pressable
                onPress={() => { playSfx('click'); if (voiceEnabled) playWordVoice(level.slug); }}
                accessibilityRole="button"
                accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать ещё раз`}
                style={styles.winWordCard}
              >
                {art.image ? (
                  <Image
                    source={art.image}
                    style={styles.winWordImage}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <Text style={styles.winWordEmoji}>{art.emoji ?? '🌟'}</Text>
                )}
                <View style={styles.winWordTexts}>
                  <Text style={styles.winWord}>{level.word.toUpperCase()}</Text>
                  <Text style={styles.winWordHint}>нажми, чтобы услышать слово</Text>
                </View>
              </Pressable>
              <Text style={styles.winStars}>⭐ Уровень {level.number} пройден!</Text>
              {bonuses.length > 0 && <Text style={styles.winGoal}>{bonuses.filter(b => bonusTaken[cellKey(b.cell)]).length === bonuses.length ? '🎯 Цель выполнена: бонусы собраны!' : `🎯 Бонусы: ${bonuses.filter(b => bonusTaken[cellKey(b.cell)]).length}/${bonuses.length}`}</Text>}
              <BigButton
                label={`▶ Дальше: ${next.letter}`}
                a11y={`Следующий уровень ${next.letter}, слово ${next.word}`}
                onPress={() => {
                  playSfx('click');
                  router.replace({ pathname: '/maze', params: { slug: next.slug, difficulty, dog: dogEnabled ? '1' : '0', voice: voiceEnabled ? '1' : '0', hints: hintsEnabled ? '1' : '0', theme: mazeTheme } });
                }}
              />
              <View style={styles.winSecondaryRow}>
                <SecondaryButton
                  label="🔁 Ещё раз"
                  a11y="Пройти уровень ещё раз"
                  onPress={() => {
                    playSfx('click');
                    resetRound('playing');
                  }}
                />
                <SecondaryButton
                  label="🔤 Все буквы"
                  a11y="Вернуться к выбору буквы"
                  onPress={() => {
                    playSfx('click');
                    if (router.canGoBack()) router.back();
                    else router.replace('/menu');
                  }}
                />
              </View>
            </View>
          </View>
        </Modal>
              {rewardToast && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rewardToast,
              {
                opacity: rewardAnim,
                transform: [
                  { translateY: rewardAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) },
                  { scale: rewardAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
                ],
              },
            ]}
          >
            <Text style={styles.rewardToastIcon}>{rewardToast.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.rewardToastTitle}>{rewardToast.title}</Text>
              <Text style={styles.rewardToastSub}>{rewardToast.sub}</Text>
            </View>
          </Animated.View>
        )}
</SafeAreaView>
    </GradientBackground>
  );
}

// ─── Кнопки оверлеев ──────────────────────────────────────

function BigButton({
  label,
  a11y,
  onPress,
  tone = 'green',
}: {
  label: string;
  a11y: string;
  onPress: () => void;
  tone?: 'green' | 'violet';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        styles.bigButton,
        tone === 'violet' ? { backgroundColor: APP_THEME.accentViolet } : null,
        { transform: [{ scale: pressed ? 0.95 : 1 }], opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <Text style={styles.bigButtonText}>{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({
  label,
  a11y,
  onPress,
}: {
  label: string;
  a11y: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        styles.winSecondary,
        { transform: [{ scale: pressed ? 0.95 : 1 }], opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <Text style={styles.winSecondaryText}>{label}</Text>
    </Pressable>
  );
}

// ─── Вспомогательные компоненты поля ──────────────────────

/** Всплывающая буква над клеткой собранной буквы. */
function FloatChar({ item, cell }: { item: FloatLetter; cell: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- одноразовая анимация по key
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: item.x * cell,
        top: item.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [
          { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.9] }) },
        ],
      }}
    >
      <Text style={{ fontSize: cell * 0.6, fontWeight: 'bold', color: APP_THEME.accentBlueDark }}>
        {item.char}
      </Text>
    </Animated.View>
  );
}

/** Золотая пульс-подсветка текущей буквы (клетка за фишкой). */
function GoldGlow({ cell: c, px, reduceMotion }: { cell: Cell; px: number; reduceMotion: boolean }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.12,
          duration: 480,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 480,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  const pad = px * 0.08;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: c.x * px - pad,
        top: c.y * px - pad,
        width: px + pad * 2,
        height: px + pad * 2,
        borderRadius: (px + pad * 2) * 0.32,
        borderWidth: 3,
        borderColor: APP_THEME.mazeCurrentBorder,
        transform: [{ scale: pulse }],
        ...SIZES.glowStar,
      }}
    />
  );
}

/** Звезда-финиш: мягко пульсирует (кроме «Уменьшить движение»). */
function BonusPickup({ x, y, cell, kind, reduceMotion }: { x: number; y: number; cell: number; kind: 'fish' | 'shield'; reduceMotion: boolean }) {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) { bob.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, reduceMotion]);
  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.08] });
  const scale = bob.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x * cell,
        top: y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ translateY }, { scale }],
      }}
    >
      <Text style={{ fontSize: cell * 0.46 }}>{kind === 'fish' ? '🐟' : '🫧'}</Text>
    </Animated.View>
  );
}

function StarCell({ pos, px, reduceMotion }: { pos: Cell; px: number; reduceMotion: boolean }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.24,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: pos.x * px,
        top: pos.y * px,
        width: px,
        height: px,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pulse }],
        ...SIZES.glowStar,
      }}
    >
      <Text style={{ fontSize: px * 0.6 }}>⭐</Text>
    </Animated.View>
  );
}

/** Луч-«взгляд» пёсика: конус с мягким затуханием, вращается вокруг него. */
function DogBeam({
  anim,
  rotate,
  opacity,
  cell,
}: {
  anim: Animated.ValueXY;
  rotate: Animated.Value;
  opacity: Animated.Value;
  cell: number;
}) {
  const side = DOG_BEAM_RANGE * 2 * cell;
  const center = side / 2;
  const radius = DOG_BEAM_RANGE * cell;
  const half = DOG_BEAM_HALF_ANGLE;
  const endX = center + radius * Math.cos(half);
  const endY = radius * Math.sin(half);
  const cone = `M ${center} ${center} L ${endX} ${center - endY} A ${radius} ${radius} 0 0 1 ${endX} ${center + endY} Z`;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: side,
        height: side,
        opacity,
        transform: [
          ...anim.getTranslateTransform(),
          {
            rotate: rotate.interpolate({
              inputRange: [-100000, 100000],
              outputRange: ['-100000deg', '100000deg'],
            }),
          },
        ],
      }}
    >
      <Svg width={side} height={side}>
        <Defs>
          <RadialGradient
            id="mazeDogBeam"
            gradientUnits="userSpaceOnUse"
            cx={center}
            cy={center}
            r={radius}
          >
            <Stop offset="0" stopColor={APP_THEME.mazeCurrentBg} stopOpacity={0.62} />
            <Stop offset="0.72" stopColor={APP_THEME.mazeVowelBg} stopOpacity={0.2} />
            <Stop offset="1" stopColor={APP_THEME.mazeVowelBg} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Path
          d={cone}
          fill="url(#mazeDogBeam)"
          stroke={APP_THEME.mazeVowelBorder}
          strokeWidth={Math.max(1, cell * 0.02)}
          strokeOpacity={0.28}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}

/** Пёсик-эмодзи: появляется с «выпрыгом», бежит плавно. */
function DogView({
  anim,
  cell,
  reduceMotion,
  chase,
  hintOpacity,
}: {
  anim: Animated.ValueXY;
  cell: number;
  reduceMotion: boolean;
  chase: boolean;
  hintOpacity: Animated.Value;
}) {
  const pop = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.spring(pop, { toValue: 1.25, speed: 30, bounciness: 14, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, speed: 26, bounciness: 8, useNativeDriver: true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- одноразовый «выпрыг» при появлении
  }, []);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: cell,
        height: cell,
        transform: [...anim.getTranslateTransform(), { scale: pop }],
        alignItems: 'center',
        justifyContent: 'center',
        ...SIZES.glowDog,
      }}
    >
      <Text style={{ fontSize: cell * 0.72, lineHeight: cell, textAlign: 'center' }}>🐶</Text>
      {chase ? (
        <Text
          style={{
            position: 'absolute',
            top: -cell * 0.18,
            right: 0,
            fontSize: cell * 0.34,
            fontWeight: 'bold',
            color: APP_THEME.accentRed,
          }}
        >
          !
        </Text>
      ) : (
        <Animated.Text
          style={{
            position: 'absolute',
            top: -cell * 0.18,
            right: 0,
            fontSize: cell * 0.32,
            fontWeight: 'bold',
            color: APP_THEME.mazeVowelText,
            opacity: hintOpacity,
          }}
        >
          ?
        </Animated.Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  livesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 4,
    marginRight: 4,
  },
  lifeHeart: {
    fontSize: 18,
  },
  bonusBadge: {
    fontSize: 16,
    marginLeft: 2,
  },
  letterChip: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  letterChipText: {
    ...TEXT_STYLES.title,
    color: APP_THEME.sloganWarm,
  },
  slotsWrap: {
    flex: 1,
    alignItems: 'center',
  },
  hintChip: {
    alignSelf: 'center',
    backgroundColor: APP_THEME.accentOrange,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingXs,
    marginBottom: SIZES.paddingXs,
    ...SIZES.shadowMd,
  },
  hintText: {
    color: APP_THEME.surface,
    fontWeight: 'bold',
    fontSize: 13,
  },
  guideChip: {
    alignSelf: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    marginBottom: SIZES.paddingXs,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowMd,
  },
  guideText: {
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 13,
    textAlign: 'center',
  },
  boardRow: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingSm,
  },
  boardBox: {
    position: 'relative',
    borderRadius: SIZES.radiusLg,
    overflow: 'hidden',
  },
  boardFrame: {
    position: 'absolute',
    left: -3,
    top: -3,
    right: -3,
    bottom: -3,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusLg + 3,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    paddingBottom: SIZES.paddingXs,
  },
  actionBtn: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusRound,
    paddingVertical: SIZES.paddingXs,
    paddingHorizontal: SIZES.paddingMd,
    minHeight: 40,
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  actionBtnBone: {
    borderColor: APP_THEME.accentOrange,
  },
  actionBtnJump: {
    borderColor: APP_THEME.accentBlue,
  },
  actionBtnHint: {
    borderColor: APP_THEME.accentGreen,
  },
  actionBtnUsed: {
    opacity: 0.45,
    borderColor: APP_THEME.textMuted,
  },
  actionBtnText: {
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 13,
  },
  actionBtnTextUsed: {
    color: APP_THEME.textMuted,
  },
  keyboardHint: {
    textAlign: 'center',
    color: APP_THEME.textSecondary,
    fontSize: 11,
    paddingBottom: SIZES.paddingSm,
  },
  overlayBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.overlaySoft,
    padding: SIZES.paddingMd,
  },
  overlayCard: {
    alignItems: 'center',
    maxWidth: 340,
    width: '100%',
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  readyCats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  readyCatImg: {
    width: 46,
    height: 46,
  },
  readyArrow: {
    fontSize: 26,
    color: APP_THEME.textPrimary,
  },
  readyWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    marginTop: SIZES.paddingSm,
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.paddingSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  readyWordImage: {
    width: 64,
    height: 64,
  },
  readyWordEmoji: {
    fontSize: 48,
    width: 64,
    textAlign: 'center',
  },
  readyHint: {
    color: APP_THEME.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  overlayTitle: {
    ...TEXT_STYLES.title,
    fontSize: 17,
    textAlign: 'center',
    marginTop: SIZES.paddingSm,
  },
  readySlots: {
    marginTop: SIZES.paddingMd,
    marginBottom: SIZES.paddingMd,
  },
  readyDog: {
    color: APP_THEME.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: SIZES.paddingSm,
  },
  readyBonus: {
    color: APP_THEME.accentBlueDark,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: SIZES.paddingMd,
    fontWeight: '700',
  },
  readyGoal: {
    color: APP_THEME.goldTextDark,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: SIZES.paddingMd,
    fontWeight: '700',
  },
  caughtDogEmoji: {
    fontSize: 64,
    lineHeight: 72,
    textAlign: 'center',
  },
  caughtText: {
    color: APP_THEME.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: SIZES.paddingSm,
    marginBottom: SIZES.paddingMd,
  },
  restartHint: {
    color: APP_THEME.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  bigButton: {
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: SIZES.radiusXl,
    paddingVertical: SIZES.paddingMd,
    paddingHorizontal: SIZES.paddingXl,
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  bigButtonText: {
    color: APP_THEME.surface,
    fontWeight: 'bold',
    fontSize: 18,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  winCard: {
    alignItems: 'center',
    maxWidth: 380,
    width: '100%',
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  winEmoji: {
    fontSize: 44,
  },
  winTitle: {
    ...TEXT_STYLES.title,
    fontSize: 24,
    marginTop: SIZES.paddingXs,
  },
  winWordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    alignSelf: 'stretch',
    marginTop: SIZES.paddingMd,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingMd,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
  },
  winWordImage: {
    width: 72,
    height: 72,
  },
  winWordEmoji: {
    fontSize: 52,
    width: 72,
    textAlign: 'center',
  },
  winWordTexts: {
    flex: 1,
  },
  winWord: {
    ...TEXT_STYLES.title,
    fontSize: 30,
    color: APP_THEME.accentBlueDark,
  },
  winWordHint: {
    color: APP_THEME.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  winStars: {
    color: APP_THEME.goldTextDark,
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: SIZES.paddingSm,
    marginBottom: SIZES.paddingLg,
  },
  winGoal: {
    color: APP_THEME.accentGreen,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  winSecondaryRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingSm,
    alignSelf: 'stretch',
  },
  winSecondary: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    paddingVertical: SIZES.paddingMd,
    paddingHorizontal: SIZES.paddingLg,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    flex: 1,
    alignItems: 'center',
  },
  winSecondaryText: {
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  rewardToast: {
    position: 'absolute',
    top: 18,
    left: 16,
    right: 16,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    ...SIZES.shadowLg,
  },
  rewardToastIcon: { fontSize: 34 },
  rewardToastTitle: { color: APP_THEME.textPrimary, fontWeight: 'bold', fontSize: 16 },
  rewardToastSub: { color: APP_THEME.textSecondary, fontSize: 12, marginTop: 2 },
});

