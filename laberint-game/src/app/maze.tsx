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
  Defs,
  G,
  Image as SvgImage,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import Confetti from '../components/maze/Confetti';
import WordSlots from '../components/maze/WordSlots';
import { useRequireUnlock } from '../utils/accessGate';
import { CAT_STEP_MS, LEVELS, levelBySlug, nextLevel, type LevelInfo } from '../data/levels';
import { WORD_ART } from '../data/wordImages';
import { GAME_ART } from '../data/gameArt';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import {
  buildLevel,
  chaseStep,
  decorCells,
  interiorWallsPath,
  isOpen,
  isVowel,
  neighbor,
  steerDir,
  type Cell,
  type Dir,
  type MazeLevel,
} from '../utils/mazeEngine';
import { useTimers } from '../hooks/useTimers';
import { playSfx } from '../utils/sounds';
import { stopAllSounds } from '../utils/audioEngine';
import { markCompleted } from '../utils/storage';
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
// УПРАВЛЕНИЕ - «ведение котёнка»: зажми палец (или ЛКМ) и веди - кот
// шагает к указателю, отпустил - остановился. Мёртвая зона на клетке
// указателя не даёт дёргаться на месте. Стрелки/WASD остаются как
// бонус клавиатуры.
//
// Оформление: стены - диагональный градиент «переливания»; рамка поля
// скруглена (единый радиус с карточкой - без «разнобоя углов»); на фоне
// поля - полупрозрачная картинка слова из азбуки (ватермарка) и
// деревья-декор в клетках вне дорожки.
//
// Пёсик «по типу Пакмена»: с буквы Е выбегает при первой собранной
// букве и гонится BFS-шагами, всегда медленнее котёнка. Поимка - мягкий
// рестарт: кот на старт, буквы остаются.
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
  const params = useLocalSearchParams<{ slug?: string }>();
  const level: LevelInfo = useMemo(
    () => levelBySlug(params.slug) ?? LEVELS[0]!,
    [params.slug],
  );
  const maze: MazeLevel = useMemo(() => buildLevel(level.letter, level.word), [level]);
  const interior = useMemo(() => interiorWallsPath(maze.size, maze.vw, maze.hw), [maze]);
  const decor = useMemo(() => decorCells(maze, level.letter, level.word), [maze, level]);
  const art = WORD_ART[level.slug] ?? {};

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
  const collectedCountRef = useRef(0);
  const collected = useMemo(
    () => level.word.split('').map((_, i) => i < collectedCount),
    [collectedCount, level],
  );
  /** Индекс текущей буквы для золотой подсветки; -1 - всё собрано. */
  const currentIdx = collectedCount < level.word.length ? collectedCount : -1;

  /** Ходовики: позиции/направления в ref - интервалы не зависят от рендера. */
  const catRef = useRef<Cell>({ ...maze.start });
  const dogRef = useRef<Cell>({ ...maze.finish });
  const bufferRef = useRef<Dir | null>(null);
  const currentRef = useRef<Dir | null>(null);
  /** Указатель «ведения»: координаты в пикселях поля, null - не зажат. */
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const stepsRef = useRef(0);
  const lastBonkRef = useRef(0);
  const lastStarHintRef = useRef(0);
  /** Пёсик уже выбегал с последнего (ре)старта/поимки - ждёт следующую букву. */
  const dogSpawnedRef = useRef(false);

  const [dogActive, setDogActive] = useState(false);
  const dogActiveRef = useRef(false);
  const setDogActiveBoth = useCallback((on: boolean) => {
    dogActiveRef.current = on;
    setDogActive(on);
  }, []);

  const catAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const dogAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const [floatLetter, setFloatLetter] = useState<FloatLetter | null>(null);
  const hintOpacity = useRef(new Animated.Value(0)).current;
  const [hintVisible, setHintVisible] = useState(false);

  // ─── Геометрия поля ─────────────────────────────────────
  const isTouch = useMemo(() => {
    if (Platform.OS !== 'web') return true;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(pointer: coarse)').matches;
  }, []);

  const topBarH = r.s(r.isSmall ? 40 : 48);
  const keyboardHintH = r.isWeb && !isTouch ? 22 : 0;
  const padH = SIZES.paddingLg;
  const widthAvail = r.width - padH * 2;
  const heightAvail = r.height - topBarH - keyboardHintH - SIZES.paddingMd * 2 - SIZES.paddingSm;
  const boardSide = Math.max(200, Math.min(700, Math.floor(Math.min(widthAvail, heightAvail))));
  const cell = boardSide / maze.size;

  /** Позиция клетки в пикселях (слой котёнка/пёсика поверх SVG). */
  const cellPx = useCallback((c: Cell) => ({ x: c.x * cell, y: c.y * cell }), [cell]);

  // ─── Сброс раунда (старт, «ещё раз», новая буква) ────────
  const resetRound = useCallback(
    (toPhase: Phase) => {
      clearAll();
      collectedCountRef.current = 0;
      setCollectedCount(0);
      catRef.current = { ...maze.start };
      catAnim.setValue(cellPx(maze.start));
      dogRef.current = { ...maze.finish };
      dogAnim.setValue(cellPx(maze.finish));
      bufferRef.current = null;
      currentRef.current = null;
      pointerRef.current = null;
      stepsRef.current = 0;
      dogSpawnedRef.current = false;
      setDogActiveBoth(false);
      setFloatLetter(null);
      setHintVisible(false);
      hintOpacity.setValue(0);
      setPhaseBoth(toPhase);
    },
    [catAnim, cellPx, clearAll, dogAnim, hintOpacity, maze, setDogActiveBoth, setPhaseBoth],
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
      haptic('light');
      if (!reduceMotion) {
        setFloatLetter({ char: level.word[idx]!.toUpperCase(), x: c.x, y: c.y, key: Date.now() });
        schedule(() => setFloatLetter(null), 800);
      }
      // Пёсик выбегает на первой собранной букве (после поимки - снова
      // на первой следующей). Не выпрыгивать на котёнка: если он на клетке
      // звезды - пёсик ждёт в дальнем углу.
      if (level.hasDog && !dogSpawnedRef.current) {
        dogSpawnedRef.current = true;
        const spawn =
          cellKey(catRef.current) === cellKey(maze.finish)
            ? farthestCell(maze, catRef.current)
            : maze.finish;
        dogRef.current = { ...spawn };
        dogAnim.setValue(cellPx(spawn));
        setDogActiveBoth(true);
        playSfx('magic');
      }
    },
    [cellPx, dogAnim, letterAt, level, maze, reduceMotion, schedule, setDogActiveBoth],
  );

  // ─── Победа / поимка ────────────────────────────────────
  const winRound = useCallback(() => {
    setPhaseBoth('won');
    playSfx('win');
    haptic('success');
    void markCompleted(level.slug);
  }, [level.slug, setPhaseBoth]);

  const caught = useCallback(() => {
    setPhaseBoth('caught');
    playSfx('wrong');
    haptic('warning');
    // Пёсик уходит со сцены; снова выбежит после следующей буквы.
    dogSpawnedRef.current = false;
    setDogActiveBoth(false);
  }, [setDogActiveBoth, setPhaseBoth]);

  // ─── Подсказка «собери все буквы» ───────────────────────
  const showStarHint = useCallback(() => {
    const now = Date.now();
    if (now - lastStarHintRef.current < 1200) return;
    lastStarHintRef.current = now;
    playSfx('wrong');
    setHintVisible(true);
    Animated.timing(hintOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    schedule(() => {
      Animated.timing(hintOpacity, { toValue: 0, duration: 260, useNativeDriver: true }).start(() =>
        setHintVisible(false),
      );
    }, 1600);
  }, [hintOpacity, schedule]);

  // ─── Направление к указателю «ведения» ───────────────────
  /**
   * Направление к указателю через движок: он проверяет стены и при упоре
   * скользит вдоль них - кот не может пройти сквозь стену (регресс
   * 2026-12-04). null - указатель на клетке кота или угол.
   */
  const dirToPointer = useCallback(
    (from: Cell): Dir | null => {
      const p = pointerRef.current;
      if (!p) return null;
      return steerDir(maze, from, p.x, p.y, cell);
    },
    [cell, maze],
  );

  // ─── Шаг котёнка (интервал CAT_STEP_MS) ──────────────────
  const stepCat = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const from = catRef.current;

    // Ведение пальцем/мышью имеет приоритет; без него - буфер классики
    // Pac-Man (свежий свайп/стрелка применяется первым, иначе прежний путь).
    let dir: Dir | null = null;
    if (pointerRef.current) {
      dir = dirToPointer(from);
    } else {
      const buffered = bufferRef.current;
      if (buffered && isOpen(maze, from, buffered)) {
        dir = buffered;
      } else if (currentRef.current && isOpen(maze, from, currentRef.current)) {
        dir = currentRef.current;
      }
      if (!dir && buffered) {
        // Кот стоит: свежий буфер упёрся в стену здесь и не откроется сам -
        // снимаем его со стуком (не чаще раза в 350 мс).
        bufferRef.current = null;
        const now = Date.now();
        if (now - lastBonkRef.current > 350) {
          lastBonkRef.current = now;
          playSfx('bonk');
        }
        return;
      }
      if (dir && buffered === dir) bufferRef.current = null;
    }
    if (!dir) return; // указатель на клетке кота - ждём
    currentRef.current = dir;

    const to = neighbor(from, dir);
    catRef.current = to;
    Animated.timing(catAnim, {
      toValue: cellPx(to),
      duration: Math.max(60, CAT_STEP_MS - 30),
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();

    // Фоновые «шорхи» шагов - каждый 3-й, как в змейке.
    stepsRef.current += 1;
    if (stepsRef.current % 3 === 0) playSfx('step');

    collectAt(to);

    // Звезда: собрано всё - победа; нет - мягкая подсказка.
    if (to.x === maze.finish.x && to.y === maze.finish.y) {
      if (collectedCountRef.current >= level.word.length) {
        winRound();
        return;
      }
      showStarHint();
    }

    // Пёсик на клетке котёнка.
    if (dogActiveRef.current && cellKey(dogRef.current) === cellKey(to)) {
      caught();
    }
  }, [
    catAnim,
    caught,
    cellPx,
    collectAt,
    dirToPointer,
    level.word.length,
    maze,
    showStarHint,
    winRound,
  ]);

  // ─── Шаг пёсика (интервал уровня) ────────────────────────
  const stepDog = useCallback(() => {
    if (phaseRef.current !== 'playing' || !dogActiveRef.current) return;
    const next = chaseStep(maze, dogRef.current, catRef.current);
    if (!next || (next.x === dogRef.current.x && next.y === dogRef.current.y)) return;
    dogRef.current = next;
    Animated.timing(dogAnim, {
      toValue: cellPx(next),
      duration: Math.max(60, level.dogStepMs - 30),
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
    if (cellKey(next) === cellKey(catRef.current)) {
      caught();
    }
  }, [caught, cellPx, dogAnim, level.dogStepMs, maze]);

  // Игровые интервалы: только в фазе playing.
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(stepCat, CAT_STEP_MS);
    return () => clearInterval(id);
  }, [phase, stepCat]);

  useEffect(() => {
    if (phase !== 'playing' || !dogActive) return;
    const id = setInterval(stepDog, level.dogStepMs);
    return () => clearInterval(id);
  }, [phase, dogActive, level.dogStepMs, stepDog]);

  // ─── Ввод ───────────────────────────────────────────────
  const bufferDir = useCallback((dir: Dir) => {
    bufferRef.current = dir;
  }, []);

  // «Ведение котёнка»: палец/ЛКМ зажат - кот шагает к указателю на
  // каждом тике (указатель статичен, кот подвижен - направление
  // пересчитывается от новой клетки). Отпустили - стоп.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const ne = evt.nativeEvent;
          pointerRef.current = { x: ne.locationX ?? 0, y: ne.locationY ?? 0 };
        },
        onPanResponderMove: (evt) => {
          const ne = evt.nativeEvent;
          pointerRef.current = { x: ne.locationX ?? 0, y: ne.locationY ?? 0 };
        },
        onPanResponderRelease: () => {
          pointerRef.current = null;
          bufferRef.current = null;
          currentRef.current = null; // отпустили - кот останавливается
        },
        onPanResponderTerminate: () => {
          pointerRef.current = null;
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  // Клавиатура (web): стрелки и WASD/ЦФЫВ - бонус к ведению.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (pointerRef.current) return; // ведём мышью - клавиши не спорят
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
      bufferDir(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bufferDir]);

  // Уход с экрана - стоп коротким эффектам (интервалы чистятся выше).
  useEffect(() => stopAllSounds, []);

  // ─── Рендер ─────────────────────────────────────────────
  if (!unlocked) return null;

  const lettersLeft = level.word.length - collectedCount;
  const letterChipSize = r.s(r.isSmall ? 38 : 44);
  const next = nextLevel(level.slug);
  const currentCell = currentIdx >= 0 ? maze.letterCells[currentIdx] : null;
  const wallStops = APP_THEME.mazeWallStops;
  // Радиус «листа» в клетках = радиус карточки в пикселях (углы совпадают).
  const sheetRx = SIZES.radiusLg / cell;
  const wm = maze.size * 0.12;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        {/* Шапка: назад + буква + слоты слова + музыка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: SIZES.paddingSm }]}>
          <BackButton size={r.s(r.isSmall ? 40 : 46)} />
          <View
            style={[
              styles.letterChip,
              {
                width: letterChipSize,
                height: letterChipSize,
                backgroundColor: LETTER_TINT[level.letter] ?? APP_THEME.surfaceLight,
                borderColor: APP_THEME.accentGold,
              },
            ]}
            accessibilityLabel={`Буква ${level.letter}`}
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
          </View>
          <View style={styles.slotsWrap}>
            <WordSlots
              word={level.word}
              collected={collected}
              currentIdx={currentIdx}
              slotSize={r.s(r.isSmall ? 24 : 30)}
            />
          </View>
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
              {...pan.panHandlers}
              style={[styles.boardBox, { width: '100%', height: '100%' }, SIZES.shadowLg]}
              accessibilityLabel={`Лабиринт: собери буквы слова ${level.word} по порядку и дойди до звезды. Зажми палец или мышь и веди котёнка.`}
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
                  x={0.02}
                  y={0.02}
                  width={maze.size - 0.04}
                  height={maze.size - 0.04}
                  rx={sheetRx}
                  fill={APP_THEME.mazePaper}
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
                    rx={0.5}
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
                  rx={0.5}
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

              {/* Всплывающая собранная буква */}
              {floatLetter && <FloatChar item={floatLetter} cell={cell} />}

              {/* Звезда-финиш */}
              <StarCell pos={maze.finish} px={cell} reduceMotion={reduceMotion} />

              {/* Пёсик */}
              {dogActive && <DogView anim={dogAnim} cell={cell} reduceMotion={reduceMotion} />}

              {/* Золотая подсветка текущей буквы */}
              {currentCell && (
                <GoldGlow cell={currentCell} px={cell} reduceMotion={reduceMotion} />
              )}

              {/* Котёнок: фирменный маскот Буквоша (не системный эмодзи) */}
              <Animated.View
                style={{
                  position: 'absolute',
                  width: cell,
                  height: cell,
                  transform: catAnim.getTranslateTransform(),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Image
                  source={GAME_ART.cat}
                  style={{ width: cell * 0.92, height: cell * 0.92 }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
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
                  <Text style={styles.overlayTitle}>Собери буквы и дойди до звезды!</Text>
                  <View style={styles.readySlots}>
                    <WordSlots
                      word={level.word}
                      collected={collected}
                      currentIdx={currentIdx}
                      slotSize={r.s(r.isSmall ? 22 : 28)}
                    />
                  </View>
                  <Text style={styles.readyDog}>🖐️ Зажми палец и веди котёнка к золотой букве</Text>
                  {level.hasDog && (
                    <Text style={styles.readyDog}>🐶 Пёсик будет догонять - убегай от него!</Text>
                  )}
                  <BigButton
                    label="▶ Погнали!"
                    a11y="Погнали, начать игру"
                    onPress={() => {
                      playSfx('click');
                      setPhaseBoth('playing');
                    }}
                  />
                </View>
              </View>
            )}

            {/* Поимка: мягкий рестарт без слёз */}
            {phase === 'caught' && (
              <View style={[styles.overlayBox, { borderRadius: SIZES.radiusLg }]}>
                <View style={[CARD_STYLES.base, styles.overlayCard, { padding: SIZES.paddingXl }]}>
                  <Image
                    source={GAME_ART.dog}
                    style={styles.caughtDogImg}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                  <Text style={styles.overlayTitle}>Ой! Пёсик догнал</Text>
                  <Text style={styles.caughtText}>Буквы остались с тобой - беги дальше!</Text>
                  <BigButton
                    label="Продолжить"
                    a11y="Продолжить игру"
                    onPress={() => {
                      playSfx('click');
                      catRef.current = { ...maze.start };
                      catAnim.setValue(cellPx(maze.start));
                      setPhaseBoth('playing');
                    }}
                  />
                </View>
              </View>
            )}
          </View>
        </View>

        {!isTouch && (
          <Text style={styles.keyboardHint}>
            Зажми ЛКМ и веди котёнка (или стрелки ← ↑ ↓ →)
          </Text>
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
            <View style={[CARD_STYLES.base, styles.winCard, { padding: SIZES.paddingXl }]}>
              <Text style={styles.winEmoji}>🎉</Text>
              <Text style={styles.winTitle}>Молодец!</Text>
              <Text style={styles.winWord}>{level.word.toUpperCase()}</Text>
              <Text style={styles.winStars}>⭐ Уровень {level.number} пройден!</Text>
              <BigButton
                label={`▶ Дальше: ${next.letter}`}
                a11y={`Следующая буква ${next.letter}, слово ${next.word}`}
                onPress={() => {
                  playSfx('click');
                  router.replace({ pathname: '/maze', params: { slug: next.slug } });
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
          toValue: 1.18,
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

/** Пёсик: появляется с «выпрыгом», гонится за котёнком. */
function DogView({
  anim,
  cell,
  reduceMotion,
}: {
  anim: Animated.ValueXY;
  cell: number;
  reduceMotion: boolean;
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
      <Image
        source={GAME_ART.dog}
        style={{ width: cell * 0.98, height: cell * 0.98 }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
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
    marginBottom: SIZES.paddingMd,
  },
  caughtDogImg: {
    width: 68,
    height: 68,
  },
  caughtText: {
    color: APP_THEME.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: SIZES.paddingSm,
    marginBottom: SIZES.paddingMd,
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
  winWord: {
    ...TEXT_STYLES.title,
    fontSize: 30,
    color: APP_THEME.accentBlueDark,
    marginTop: SIZES.paddingXs,
  },
  winStars: {
    color: APP_THEME.goldTextDark,
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: SIZES.paddingSm,
    marginBottom: SIZES.paddingLg,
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
});
