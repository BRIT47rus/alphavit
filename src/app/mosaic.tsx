import * as Haptics from 'expo-haptics';
import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import Confetti from '../components/study/Confetti';
import GradientBackground from '../components/GradientBackground';
import MusicButton from '../components/MusicButton';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { ClipPath, Defs, Image as SvgImage, Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTimers } from '../hooks/useTimers';
import { getActionAudioDuration } from '../utils/actionAudio';
import { hasUserGesture } from '../utils/firstGesture';
import { preloadForRoute } from '../utils/mediaPreloader';
import { generatePiecePath, tabDepthFor } from '../utils/mosaicPath';
import { useReduceMotion } from '../utils/motion';
import { useResponsive } from '../utils/responsive';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import {
  playActionSound,
  playSfx,
  playWordSound,
  refreshSoundSettings,
  stopActionSound,
  stopLetterSound,
  stopWordSound,
} from '../utils/sounds';
import { Speech } from '../utils/speech';
import {
  addStars,
  getSettings,
  getStars,
  incrementBestScore,
  type Settings,
} from '../utils/storage';
import { DEEP_LETTER_COLORS } from '../utils/studyColors';
import { APP_THEME } from '../utils/theme';

/**
 * «Мозаика» — мини-игра: собери картинку из кусочков.
 *
 * Холст N×N с едва заметной подложкой картинки и пунктирными ячейками;
 * внизу лоток с перемешанными кусочками. Ребёнок перетаскивает кусочек
 * пальцем (Gesture.Pan + Reanimated shared values): правильная ячейка на
 * захвате НЕ подсвечивается — золотой пульс «кусочек + ячейка» только по
 * явному нажатию 💡; после дропа кусочек «примагничивается» (snap).
 * Никакого проигрыша и таймера: все куски на месте → победа, конфетти, +2 ⭐.
 *
 * Как устроен drag (этап 2):
 * — у кусочка в лотке Gesture.Pan; общий на экран набор shared values
 *   (dragTX/dragTY/dragScale + dragLock) — одновременен только один drag,
 *   блокировка — worklet-guard по dragLock;
 * — на захвате кусочек в лотке гаснет (opacity 0), а в корне экрана
 *   появляется «летящий» кусочек в оверлее: left/top = позиция куска
 *   (measureInWindow при захвате) минус позиция корня, далее translate —
 *   за пальцем;
 * — координаты ячеек считаем геометрически от прямоугольника холста
 *   (measureInWindow холста при захвате), центр летящего куска сравнивается
 *   с центром ближайшей ячейки, порог cellSize * 0.8 (широкий — для детей).
 */
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Modal,
  AccessibilityInfo,
} from 'react-native';
// expo-image: подложка-призрак и карточка победы без «дыр»; SvgImage (пазловые
// кусочки с clipPath) ниже — из react-native-svg, его НЕ заменяем (пазловая форма)
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  withDelay,
  cancelAnimation,
  Easing,
  runOnJS,
  type SharedValue,
} from 'react-native-reanimated';
import {
  levelAfterWins,
  loadMosaicProgress,
  recordMosaicWin,
  type MosaicProgress,
} from '../utils/mosaicProgress';
import {
  MOSAIC_IMAGES,
  makePieces,
  computeMosaicLayout,
  type MosaicImage,
  type MosaicLevel,
  type Piece,
} from '../data/mosaicData';

const SNAP_MS = 250; // полёт кусочка к ячейке при попадании
const SNAP_MS_REDUCED = 150; // …и при «Уменьшить движение»
const RETURN_SETTLE_MS = 500; // возврат с withSpring — время на полный отдых пружины
const SNAP_THRESHOLD = 0.8; // радиус притяжения = cellSize * 0.8
const HINT_MS = 4000; // подсказка 💡 горит 4 с
const HINT_COOLDOWN_MS = 3000; // кулдаун кнопки 💡 после нажатия
const IDLE_HINT_MS = 12000; // простой без касаний → приглашение «нажми 💡»
const WRONG_HINT_WINDOW_MS = 6000; // промах «помнит» себя 6 с для 💡
/** Измеряемый элемент (host-инстанс RN View умеет measureInWindow) */
type Measurable = {
  measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void;
};

/** Обрезок картинки: Image размером n×size, сдвинутый на (-col·size, -row·size) */
function PieceFace({
  source,
  n,
  row,
  col,
  size,
  uid,
  hint = false,
  outline = false,
}: {
  source: number;
  n: number;
  row: number;
  col: number;
  /** Сторона тела кусочка (без выступов) */
  size: number;
  /** Уникальный префикс id для clipPath (cell-3, tray-3, fly-…) */
  uid: string;
  /** Подсказка 💡 — золотой контур */
  hint?: boolean;
  /** Тонкий контур (лоток и летящий кусочек — чтобы форма читалась на фоне) */
  outline?: boolean;
}) {
  // Пазловая форма: тело size×size, выступы выходят за него на tab с каждой стороны
  const tab = tabDepthFor(size);
  const box = size + tab * 2;
  const path = useMemo(() => generatePiecePath(row, col, n, size), [row, col, n, size]);
  const clipId = `mosaic-clip-${uid}`;
  return (
    <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}>
      <Defs>
        <ClipPath id={clipId}>
          <Path d={path} transform={`translate(${tab}, ${tab})`} />
        </ClipPath>
      </Defs>
      {/* Картинка в координатах всего пазла: под выступом лежат пиксели соседней
          ячейки, поэтому при сборке швы не видны */}
      <SvgImage
        href={source}
        x={tab - col * size}
        y={tab - row * size}
        width={size * n}
        height={size * n}
        preserveAspectRatio="none"
        clipPath={`url(#${clipId})`}
      />
      {(hint || outline) && (
        <Path
          d={path}
          transform={`translate(${tab}, ${tab})`}
          fill="none"
          stroke={hint ? APP_THEME.accentGold : APP_THEME.mosaicCellBorder}
          strokeWidth={hint ? 3 : 2}
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}

/** Пустая ячейка холста: пунктирный пазловый контур (или заливка/вспышка) */
function CellShape({
  n,
  row,
  col,
  size,
  fill,
  stroke,
  strokeWidth = 2,
  dashed = false,
}: {
  n: number;
  row: number;
  col: number;
  size: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
}) {
  const tab = tabDepthFor(size);
  const box = size + tab * 2;
  const path = useMemo(() => generatePiecePath(row, col, n, size), [row, col, n, size]);
  const dash = Math.max(4, Math.round(size * 0.07));
  const dashGap = Math.max(3, Math.round(size * 0.05));
  return (
    <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}>
      <Path
        d={path}
        transform={`translate(${tab}, ${tab})`}
        fill={fill ?? 'none'}
        stroke={stroke ?? 'none'}
        strokeWidth={stroke ? strokeWidth : 0}
        strokeDasharray={dashed ? `${dash},${dashGap}` : undefined}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ─── Ячейка холста ─────────────────────────────────────────
type BoardCellProps = {
  piece: Piece;
  source: number;
  n: number;
  x: number;
  y: number;
  size: number;
  placed: boolean;
  /** Тащат кусочек, которому сюда — золотой пульс */
  hinted: boolean;
  reduceMotion: boolean;
};

const BoardCell = React.memo(function BoardCell({
  piece,
  source,
  n,
  x,
  y,
  size,
  placed,
  hinted,
  reduceMotion,
}: BoardCellProps) {
  const fill = useSharedValue(1); // появление вставленного кусочка 0.6 → 1
  const flash = useSharedValue(0); // белая вспышка при snap
  const pulse = useSharedValue(1); // золотой пульс подсказки

  // Кусочек встал: пружинка + вспышка (паттерн WordSlot из build-word)
  useEffect(() => {
    if (!placed) {
      fill.value = 1;
      return;
    }
    if (reduceMotion) {
      fill.value = 1;
      flash.value = 0;
      return;
    }
    fill.value = 0;
    fill.value = withSpring(1, { damping: 9, stiffness: 220 });
    flash.value = withSequence(withTiming(0.7, { duration: 90 }), withTiming(0, { duration: 260 }));
  }, [placed, reduceMotion, fill, flash]);

  // Пульс правильной ячейки, пока её кусочек тащат (reduceMotion — без пульса,
  // золотой контур остаётся статичным: CellShape со stroke = accentGold)
  useEffect(() => {
    if (!hinted || reduceMotion) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 200, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 200, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
    return () => {
      cancelAnimation(pulse);
    };
  }, [hinted, reduceMotion, pulse]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.6 + 0.4 * fill.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  // Контейнер ячейки больше самой ячейки на пазловые выступы с двух сторон
  const tab = tabDepthFor(size);
  const box = size + tab * 2;

  return (
    <Reanimated.View
      style={[styles.cellBox, { left: x - tab, top: y - tab, width: box, height: box }, pulseStyle]}
      // accessible обязателен: лейбл сам по себе не делает View элементом
      // VoiceOver/TalkBack (isAccessibilityElement остаётся false)
      accessible
      accessibilityRole="image"
      accessibilityLabel={placed ? 'Кусочек на месте' : 'Пустая ячейка'}
    >
      {!placed && (
        <CellShape
          n={n}
          row={piece.row}
          col={piece.col}
          size={size}
          fill={hinted ? APP_THEME.mosaicHintGlow : APP_THEME.mosaicCellFill}
          stroke={hinted ? APP_THEME.accentGold : APP_THEME.mosaicCellBorder}
          dashed={!hinted}
        />
      )}
      {placed && (
        <Reanimated.View style={[StyleSheet.absoluteFill, fillStyle]}>
          <PieceFace
            source={source}
            n={n}
            row={piece.row}
            col={piece.col}
            size={size}
            uid={`cell-${piece.id}`}
          />
        </Reanimated.View>
      )}
      {placed && !reduceMotion && (
        <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, flashStyle]}>
          <CellShape
            n={n}
            row={piece.row}
            col={piece.col}
            size={size}
            fill={APP_THEME.flashWhite}
          />
        </Reanimated.View>
      )}
    </Reanimated.View>
  );
});

// ─── Кусочек в лотке (Gesture.Pan) ─────────────────────────
type TrayPieceProps = {
  piece: Piece;
  source: number;
  n: number;
  size: number;
  /** Скрыть, пока этот кусочек тащат в оверлее */
  hidden: boolean;
  /** Подсказка 💡: золотой пульс кусочка */
  hinted: boolean;
  /** «Уменьшить движение» — пульс выключен, остаётся статичный золотой контур */
  reduceMotion: boolean;
  /** Жест включён (выключается на экране победы) */
  enabled: boolean;
  /** Карточка победы открыта — кусочек прочитается как заблокированный (a11y) */
  winVisible: boolean;
  dragLock: SharedValue<number>;
  dragTX: SharedValue<number>;
  dragTY: SharedValue<number>;
  dragScale: SharedValue<number>;
  /** Регистрация хоста кусочка — экран по нему меряет стартовую позицию */
  registerView: (id: number, el: Measurable | null) => void;
  onBegin: (id: number) => void;
  onDrop: (id: number, tx: number, ty: number) => void;
  onFinalize: (id: number) => void;
};

const TrayPieceView = React.memo(function TrayPieceView({
  piece,
  source,
  n,
  size,
  hidden,
  hinted,
  reduceMotion,
  enabled,
  winVisible,
  dragLock,
  dragTX,
  dragTY,
  dragScale,
  registerView,
  onBegin,
  onDrop,
  onFinalize,
}: TrayPieceProps) {
  const hostRef = useRef<Measurable | null>(null);
  const id = piece.id;
  const tab = tabDepthFor(size);

  // Подсказка 💡 — мягкий золотой пульс кусочка (без него — статичный контур)
  const hintPulse = useSharedValue(1);
  useEffect(() => {
    if (!hinted || reduceMotion) {
      cancelAnimation(hintPulse);
      hintPulse.value = 1;
      return;
    }
    hintPulse.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 280, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 280, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
    return () => {
      cancelAnimation(hintPulse);
    };
  }, [hinted, reduceMotion, hintPulse]);

  const hintStyle = useAnimatedStyle(() => ({ transform: [{ scale: hintPulse.value }] }));

  const setRef = useCallback(
    (el: any) => {
      hostRef.current = el;
      registerView(id, el);
    },
    [id, registerView],
  );

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(enabled)
        .maxPointers(1)
        .shouldCancelWhenOutside(false)
        .onStart(() => {
          'worklet';
          // одновременен только один drag
          if (dragLock.value >= 0) return;
          dragLock.value = id;
          dragTX.value = 0;
          dragTY.value = 0;
          dragScale.value = 1.15;
          runOnJS(onBegin)(id);
        })
        .onUpdate((e) => {
          'worklet';
          if (dragLock.value !== id) return;
          dragTX.value = e.translationX;
          dragTY.value = e.translationY;
        })
        .onEnd((e) => {
          'worklet';
          if (dragLock.value !== id) return;
          runOnJS(onDrop)(id, e.translationX, e.translationY);
        })
        .onFinalize(() => {
          'worklet';
          if (dragLock.value !== id) return;
          // сюда доходим только при отмене жеста: после onDrop lock держится
          // до конца анимации, а JS-guard в onDragFinalize различает случаи
          runOnJS(onFinalize)(id);
        }),
    [enabled, id, dragLock, dragTX, dragTY, dragScale, onBegin, onDrop, onFinalize],
  );

  return (
    <GestureDetector gesture={gesture}>
      <View
        ref={setRef}
        pointerEvents={hidden ? 'none' : 'auto'}
        style={[styles.trayPiece, { width: size, height: size, opacity: hidden ? 0 : 1 }]}
        accessibilityRole="image"
        accessibilityLabel="Кусочек картинки — перетащи на холст"
        accessibilityState={{ disabled: winVisible }}
      >
        {/* Бокс с выступами центрирован по хосту: масштаб пульса идёт от центра
            кусочка, а measureInWindow продолжает мерить ровно size×size */}
        <Reanimated.View
          style={[
            styles.trayPieceBox,
            hintStyle,
            { left: -tab, top: -tab, width: size + tab * 2, height: size + tab * 2 },
          ]}
        >
          <PieceFace
            source={source}
            n={n}
            row={piece.row}
            col={piece.col}
            size={size}
            uid={`tray-${id}`}
            hint={hinted}
            outline
          />
        </Reanimated.View>
      </View>
    </GestureDetector>
  );
});

// ─── Чип счётчика «эмодзи + число» (как в build-word) ─────
type ScoreChipProps = {
  emoji: string;
  value: number;
  /** Необязательный хвост «/N» внутри чипа (например «из 9»): без нового state */
  suffix?: number;
  minWidth: number;
  valueSize: number;
  label: string;
};

function ScoreChip({ emoji, value, suffix, minWidth, valueSize, label }: ScoreChipProps) {
  const shown = suffix !== undefined ? `${value}/${suffix}` : `${value}`;
  return (
    <View
      style={[styles.chip, { minWidth }]}
      accessibilityLabel={`${label}: ${value}${suffix !== undefined ? ` из ${suffix}` : ''}`}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipValue, { fontSize: valueSize }]}>{shown}</Text>
    </View>
  );
}

// ─── Экран ─────────────────────────────────────────────────
export default function MosaicScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  const [word, setWord] = useState<MosaicImage>(
    () => MOSAIC_IMAGES[Math.floor(Math.random() * MOSAIC_IMAGES.length)],
  );
  const [level, setLevel] = useState<MosaicLevel>(2);
  /** Заполнены ли ячейки (индекс = row*level+col) */
  const [placed, setPlaced] = useState<boolean[]>(() => Array(4).fill(false));
  /** Кусочки в лотке (перемешаны) */
  const [shuffled, setShuffled] = useState<Piece[]>(() => makePieces(2));
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  /** Карточка победы поверх всего */
  const [winVisible, setWinVisible] = useState(false);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  /** Летящий кусочек: id + стартовая позиция в координатах корневого View */
  const [drag, setDrag] = useState<{ id: number; left: number; top: number; size: number } | null>(
    null,
  );
  /** Ячейка с золотым пульсом = id тащимого кусочка (index === row*level+col)
   *  Подсвечивается ТОЛЬКО по явному нажатию 💡 (см. handleHint) */
  const [hintId, setHintId] = useState<number | null>(null);
  /** Кулдаун кнопки 💡: 3 с после нажатия кнопка бледная и тап игнорируется */
  const [hintCooldown, setHintCooldown] = useState(false);
  /** Долгий простой: пульсирует ТОЛЬКО кнопка 💡 (приглашение нажать),
   *  правильную ячейку/кусочек это НЕ подсвечивает */
  const [idleHint, setIdleHint] = useState(false);
  /** Настройки родителя (подложка, фиксированный 2×2) */
  const [settings, setSettings] = useState<Settings | null>(null);
  /** Первая игра в жизни: 2×2, без 💡/🔄, подсказка-текст (этап 4) */
  const [onboarding, setOnboarding] = useState(false);
  /**
   * Прогресс прочитан из AsyncStorage. До этого не рисуем холст/лоток и не
   * показываем 💡/🔄: иначе первый кадр — 2×2 без сохранённого уровня (прыжок
   * раскладки на входе) и с кнопками, которые тут же прячутся на онбординге
   */
  const [progressLoaded, setProgressLoaded] = useState(false);
  /** Уровень для следующей мозаики (пришёл из прогресса после победы) */
  const [nextLevel, setNextLevel] = useState<MosaicLevel | null>(null);
  /** Повысился ли уровень на этой победе (для карточки победы) */
  const [levelUpTo, setLevelUpTo] = useState<MosaicLevel | null>(null);

  // Синхронные зеркала для worklet-вызванных колбэков (см. правило реф-состояния)
  const wordRef = useRef(word);
  const placedRef = useRef(placed);
  const levelRef = useRef<MosaicLevel>(level);
  const settingsRef = useRef<Settings | null>(null);
  const celebratingRef = useRef(false);
  /** Загруженный прогресс «Мозаики» (уровень, победы, собранные слова) */
  const progressRef = useRef<MosaicProgress | null>(null);
  /** Последние 3 показанные картинки — чтобы не повторялись подряд */
  const recentRef = useRef<string[]>([]);
  /** Последний промах (кусок вернулся в лоток с «кликом»): ещё 6 с нажатие 💡
   *  подскажет именно его (правило выбора цели, не рандом) */
  const lastWrongPieceRef = useRef<{ id: number; at: number } | null>(null);
  /** Промахи подряд: на 2-м — одно «дыхание» кнопки 💡 (без подсветки ячейки) */
  const wrongStreakRef = useRef(0);
  /** Токен раунда: сбросившийся после смены раунда idle-таймер не срабатывает */
  const roundTokenRef = useRef(0);
  /** id idle-таймера — чтобы сбросить его до срабатывания */
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { schedule } = useTimers();

  // ─── Shared values перетаскивания (экрана: активен всегда один drag) ───
  const dragLock = useSharedValue(-1); // id тащимого кусочка, -1 — свободно
  const dragTX = useSharedValue(0);
  const dragTY = useSharedValue(0);
  const dragScale = useSharedValue(1);
  /** JS-зеркало блокировки (кросс-тредовые чтения shared values не надёжны) */
  const dragLockJsRef = useRef(-1);
  /** Пульс(ы) кнопки 💡: 3 цикла — idle-приглашение, 1 цикл — 2 промаха подряд */
  const hintBtnScale = useSharedValue(1);

  // ─── Измерения в координатах окна ──────────────────────
  const rootRef = useRef<View>(null);
  const boardRef = useRef<View>(null);
  const pieceViewsRef = useRef<Record<number, Measurable | null>>({});
  const pieceStartRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const boardWinRef = useRef<{ x: number; y: number } | null>(null);
  /** Кусочек, для которого onDrop уже принял решение (snap/возврат) — finalize не мешает */
  const dropTokenRef = useRef(-1);

  const registerView = useCallback((id: number, el: Measurable | null) => {
    pieceViewsRef.current[id] = el;
  }, []);

  // ─── Раскладка: холст + лоток ──────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const bannerHeight = r.isWeb ? 56 : 0;
  const availW = r.width - paddingH * 2;
  // из высоты вычитаем ещё и вертикальные отступы content (SIZES.paddingSm ×2),
  // иначе на iPhone SE холст + лоток вылезают за экран
  const availH = r.height - topBarH - paddingH - bannerHeight - SIZES.paddingSm * 2;

  const plan = useMemo(
    () =>
      computeMosaicLayout(
        level * level,
        availW,
        availH,
        /* minCell */ 44,
        /* idealPiece */ r.isSmall ? 64 : r.isTablet || r.isWeb ? 88 : 80,
      ),
    // именно примитивы: `useResponsive()` отдаёт НОВЫЙ объект `r` (и новую `s`)
    // на каждый рендер, из-за чего раскладка пересчитывалась при любом setState
    [level, availW, availH, r.isSmall, r.isTablet, r.isWeb],
  );
  const { boardSize, pieceSize, gap } = plan;
  const cellSize = boardSize / level;

  // актуальные размеры — в ref, чтобы onDrop не зависел от замыкания рендера
  const planRef = useRef({ boardSize, pieceSize, cellSize, level });
  planRef.current = { boardSize, pieceSize, cellSize, level };

  // ─── Idle-приглашение «нажми 💡» (12 с без касаний) ────────────────────
  /** Сбрасывает idle-таймер: гасит пульс и отсчитывает 12 с заново. Сброс —
   *  на любом касании (Gesture.Manual ниже), onDragBegin, handleHint,
   *  commitPlacement, applyRound */
  const resetIdle = useCallback(() => {
    setIdleHint(false);
    if (idleTimerRef.current !== null) {
      // отмена запланированного, не новое планирование (планирует только schedule)
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    const token = roundTokenRef.current;
    idleTimerRef.current = schedule(() => {
      idleTimerRef.current = null;
      // раунд/сессия сменились за время простоя — приглашение не нужно
      if (celebratingRef.current || dragLockJsRef.current >= 0) return;
      if (roundTokenRef.current !== token) return;
      setIdleHint(true);
    }, IDLE_HINT_MS);
  }, [schedule]);

  /** Один цикл «дыхания» кнопки 💡 — мягкий намёк после 2 промахов подряд.
   *  Ячейку это не подсвечивает: подсветка — только по явному нажатию 💡 */
  const triggerHintBreath = useCallback(() => {
    if (reduceMotion) return;
    cancelAnimation(hintBtnScale);
    hintBtnScale.value = withSequence(
      withTiming(1.06, { duration: 450, easing: Easing.inOut(Easing.quad) }),
      withTiming(1, { duration: 450, easing: Easing.inOut(Easing.quad) }),
    );
  }, [reduceMotion, hintBtnScale]);

  // Idle: пульс ТОЛЬКО кнопки 💡, 3 цикла масштаба. При reduceMotion пульса
  // нет — остаётся статичный золотой контур (roundButtonIdleOutline)
  useEffect(() => {
    if (!idleHint || reduceMotion) {
      cancelAnimation(hintBtnScale);
      hintBtnScale.value = 1;
      return;
    }
    hintBtnScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 450, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 450, easing: Easing.inOut(Easing.quad) }),
      ),
      3,
    );
    return () => cancelAnimation(hintBtnScale);
  }, [idleHint, reduceMotion, hintBtnScale]);

  const hintPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: hintBtnScale.value }],
  }));

  // ─── Новая мозаика («Другая картинка» без наград, «Далее» после победы) ───
  const applyRound = useCallback(
    (nextWord: MosaicImage, nextLevel: MosaicLevel) => {
      // не должно остаться незакрытых полётов при смене раунда
      if (dragLockJsRef.current >= 0) {
        dragLock.value = -1;
        dragLockJsRef.current = -1;
      }
      wordRef.current = nextWord;
      placedRef.current = Array(nextLevel * nextLevel).fill(false);
      levelRef.current = nextLevel;
      celebratingRef.current = false;
      dropTokenRef.current = -1;
      // новый раунд гасит подсказку, серию промахов, кулдаун и пульс кнопки 💡
      lastWrongPieceRef.current = null;
      wrongStreakRef.current = 0;
      roundTokenRef.current += 1;
      setHintCooldown(false);
      cancelAnimation(hintBtnScale);
      hintBtnScale.value = 1;
      resetIdle();
      pieceStartRef.current = null;
      dragTX.value = 0;
      dragTY.value = 0;
      dragScale.value = 1;
      setWord(nextWord);
      setLevel(nextLevel);
      setPlaced(placedRef.current);
      setShuffled(makePieces(nextLevel));
      setDrag(null);
      setHintId(null);
      setWinVisible(false);
      setNextLevel(null);
      setLevelUpTo(null);
    },
    [dragLock, dragTX, dragTY, dragScale, resetIdle, hintBtnScale],
  );

  /** Следующая картинка: случайная, без повтора текущей и последних трёх */
  const pickNextWord = useCallback((): MosaicImage => {
    const avoid = new Set([wordRef.current.text, ...recentRef.current]);
    let pool = MOSAIC_IMAGES.filter((w) => !avoid.has(w.text));
    if (pool.length === 0) {
      pool = MOSAIC_IMAGES.filter((w) => w.text !== wordRef.current.text);
    }
    if (pool.length === 0) pool = [...MOSAIC_IMAGES];
    return pool[Math.floor(Math.random() * pool.length)];
  }, []);

  /** Перейти к новой мозаике (текущая уходит в «последние 3») */
  const startNewRound = useCallback(
    (nextLevel: MosaicLevel) => {
      recentRef.current = [...recentRef.current, wordRef.current.text].slice(-3);
      applyRound(pickNextWord(), nextLevel);
    },
    [applyRound, pickNextWord],
  );

  /** 🔄 — новая картинка без наград (ребёнок застрял) */
  const handleNewWord = useCallback(() => {
    if (celebratingRef.current) return;
    playSfx('click');
    Speech.stop();
    startNewRound(levelRef.current);
  }, [startNewRound]);

  /** 💡 — бесплатная подсказка: золотой пульс кусочка и его ячейки.
   *  Цель — по правилу: промах последних 6 с (если ещё не поставлен), иначе
   *  кусочек с минимальным id (детерминированно). Кнопка — кулдаун 3 с,
   *  озвучка фразы не обрывается */
  const handleHint = useCallback(() => {
    if (celebratingRef.current || hintCooldown || dragLockJsRef.current >= 0) return;
    const free: number[] = [];
    placedRef.current.forEach((p, i) => {
      if (!p) free.push(i);
    });
    if (free.length === 0) return;
    const last = lastWrongPieceRef.current;
    const id =
      last && !placedRef.current[last.id] && Date.now() - last.at < WRONG_HINT_WINDOW_MS
        ? last.id
        : free[0]; // placedRef обходим по возрастанию → free[0] и есть минимальный id
    resetIdle();
    setHintCooldown(true);
    schedule(() => setHintCooldown(false), HINT_COOLDOWN_MS);
    playSfx('click');
    Speech.stop();
    void playActionSound('etotkusocheksuda').then((played) => {
      if (!played) {
        Speech.speak('Этот кусочек сюда', { language: 'ru-RU', pitch: 1.15, rate: 0.9 });
      }
    });
    setHintId(id);
    schedule(() => setHintId((prev) => (prev === id ? null : prev)), HINT_MS);
  }, [schedule, hintCooldown, resetIdle]);

  // Прогресс + настройки родителя — при каждом входе на экран (этап 5)
  useFocusEffect(
    useCallback(() => {
      preloadForRoute('mosaic');
      refreshSoundSettings();
      let alive = true;
      (async () => {
        const [starCount, progress, parentSettings] = await Promise.all([
          getStars(),
          loadMosaicProgress(),
          getSettings(),
        ]);
        if (!alive) return;
        setStars(starCount);
        progressRef.current = progress;
        setSettings(parentSettings);
        settingsRef.current = parentSettings;

        // Первая игра в жизни: 2×2 без 💡/🔄 и с текстовой подсказкой
        const firstGame = progress.completed.length === 0;
        setOnboarding(firstGame);
        const target: MosaicLevel =
          firstGame || parentSettings.mosaicAlways2x2 ? 2 : progress.level;
        if (target !== levelRef.current) applyRound(wordRef.current, target);
        setProgressLoaded(true);
      })();
      return () => {
        alive = false;
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        // Ушли с экрана посреди перетаскивания (blur раньше, чем жест дошёл до
        // onFinalize): снимаем блокировку, иначе кусочки больше не таскаются,
        // а «летящий» кусочек остаётся висеть в оверлее
        dragLock.value = -1;
        dragLockJsRef.current = -1;
        dropTokenRef.current = -1;
        pieceStartRef.current = null;
        dragTX.value = 0;
        dragTY.value = 0;
        dragScale.value = 1;
        setDrag(null);
        setHintId(null);
        // сброс подсказочных веток: консоль экрана чиста и на входе
        lastWrongPieceRef.current = null;
        wrongStreakRef.current = 0;
        roundTokenRef.current += 1;
        setHintCooldown(false);
        setIdleHint(false);
        if (idleTimerRef.current !== null) {
          clearTimeout(idleTimerRef.current);
          idleTimerRef.current = null;
        }
      };
    }, [applyRound, dragLock, dragTX, dragTY, dragScale]),
  );

  // Подсказка-текст на первой игре: показать и плавно убрать через 5 с
  const onboardOpacity = useSharedValue(0);
  useEffect(() => {
    if (!onboarding) {
      onboardOpacity.value = 0;
      return;
    }
    onboardOpacity.value = 1;
    onboardOpacity.value = withDelay(4300, withTiming(0, { duration: reduceMotion ? 0 : 700 }));
  }, [onboarding, reduceMotion, onboardOpacity]);
  const onboardStyle = useAnimatedStyle(() => ({ opacity: onboardOpacity.value }));

  // Озвучка задания с новой картинкой: «Собери картинку»
  useEffect(() => {
    schedule(() => {
      // prefetch-монтирование (web, догрев из меню) — старт молча; настоящий
      // вход монтирует экран заново, сообщение звучит как раньше.
      if (!hasUserGesture()) return;
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      void playActionSound('soberikartinku').then((played) => {
        if (!played) {
          Speech.speak('Собери картинку', { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
        }
      });
    }, 350);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word.text]);

  // ─── Drag-колбэки (стабильные: передаются в memo-компоненты) ───

  /** Захват кусочка: измеряем кусочек, корень и холст в координатах окна */
  const onDragBegin = useCallback(
    (id: number) => {
      dragLockJsRef.current = id;
      Haptics.selectionAsync().catch(() => {});
      // АВТО-ПОДСВЕТКИ НЕТ: правильная ячейка не выдаётся на захвате,
      // подсветка — только по явному нажатию 💡 (handleHint)
      resetIdle();
      pieceStartRef.current = null;
      dropTokenRef.current = -1;

      const host = pieceViewsRef.current[id];
      const root = rootRef.current;
      const board = boardRef.current;
      if (!host || !root || !board) return; // измерять нечем — полёт отменится мягко
      board.measureInWindow((bx, by) => {
        boardWinRef.current = { x: bx, y: by };
      });
      root.measureInWindow((rx, ry) => {
        host.measureInWindow((px, py, pw) => {
          if (dragLockJsRef.current !== id) return; // к этому времени уже отпустили
          pieceStartRef.current = { id, x: px, y: py };
          setDrag({ id, left: px - rx, top: py - ry, size: pw });
        });
      });
    },
    [resetIdle],
  );

  /** Завершить перетаскивание: летящий кусочек убрать, блокировку снять.
   *  Подсказку 💡 намеренно НЕ гасим здесь — ребёнок мог нажать её во время
   *  перетаскивания; гасится по таймеру, в applyRound и в cleanup */
  const endDrag = useCallback(() => {
    dragLock.value = -1;
    dragLockJsRef.current = -1;
    dropTokenRef.current = -1;
    pieceStartRef.current = null;
    dragTX.value = 0;
    dragTY.value = 0;
    dragScale.value = 1;
    setDrag(null);
  }, [dragLock, dragTX, dragTY, dragScale]);

  /** Все куски на месте → победа: фанфары, конфетти, голос, награда, карточка */
  const handleWin = useCallback(() => {
    celebratingRef.current = true;
    const winWord = wordRef.current;
    const lv = levelRef.current;
    const forced2x2 = settingsRef.current?.mosaicAlways2x2 ?? false;

    playSfx('win');
    schedule(() => playSfx('star'), 200);
    setConfettiTrigger((c) => c + 1);

    schedule(() => {
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      // «Молодец!» — фраза файлом (actions), слово — записью из words/, если
      // она есть, иначе TTS. Раньше это была одна TTS-фраза «Молодец! Это кот!».
      // Задержка перед словом — от конца файла похвалы (ffprobe + 200 мс):
      // раньше 800 мс нарезали файл «Молодец!» (0.96 с) словом.
      const praiseMs = (getActionAudioDuration('molodec') ?? 800) + 200;
      void playActionSound('molodec').then((played) => {
        if (!played) {
          Speech.speak('Молодец!', {
            language: 'ru-RU',
            pitch: 1.3,
            rate: 0.95,
          });
        }
      });
      schedule(() => {
        void playWordSound(winWord.text).then((played) => {
          if (!played) {
            Speech.speak(winWord.text.toLowerCase(), {
              language: 'ru-RU',
              pitch: 1.3,
              rate: 0.95,
            });
          }
        });
      }, praiseMs);
    }, 350);
    schedule(() => setWinVisible(true), 400);

    // Уровень следующей мозаики считаем сразу, не дожидаясь AsyncStorage
    const progress = progressRef.current;
    if (progress) {
      const wins = { ...progress.wins, [lv]: progress.wins[lv] + 1 };
      const expected = levelAfterWins(lv, wins);
      setNextLevel(forced2x2 ? 2 : expected);
      setLevelUpTo(!forced2x2 && expected !== lv ? expected : null);
    }
    // Первая победа открывает полные элементы управления (💡/🔄)
    setOnboarding(false);

    (async () => {
      const total = await addStars(2);
      setStars(total);
      await incrementBestScore('mosaicWords', 1);
      setSessionCount((s) => s + 1);

      const res = await recordMosaicWin(winWord.text, lv);
      progressRef.current = res.progress;
      const force2x2 = settingsRef.current?.mosaicAlways2x2 ?? false;
      setNextLevel(force2x2 ? 2 : res.nextLevel);
      setLevelUpTo(!force2x2 && res.leveledUp ? res.nextLevel : null);
    })();
  }, [schedule]);

  /** Кусочек встал в ячейку */
  const commitPlacement = useCallback(
    (id: number) => {
      const nextPlaced = placedRef.current.map((p, i) => (i === id ? true : p));
      placedRef.current = nextPlaced;
      setPlaced(nextPlaced);
      setShuffled((prev) => prev.filter((p) => p.id !== id));
      // успех сбрасывает серию промахов и «последний промах» для 💡
      lastWrongPieceRef.current = null;
      wrongStreakRef.current = 0;
      resetIdle();
      // объявление для VoiceOver/TalkBack — ровно одно на постановку
      AccessibilityInfo.announceForAccessibility(
        `Кусочек на месте, ${nextPlaced.filter(Boolean).length} из ${nextPlaced.length}`,
      );
      endDrag();
      if (nextPlaced.every(Boolean)) {
        handleWin();
      }
    },
    [endDrag, handleWin, resetIdle],
  );

  /** Отпустил далеко / в чужую — мягкий возврат в лоток (звук «клик», не «ошибка») */
  const returnHome = useCallback(
    (id: number, softSound: boolean) => {
      if (dragLockJsRef.current !== id) return;
      if (softSound) {
        playSfx('click');
        // Промах «запоминается»: 6 с нажатие 💡 подскажет именно этот кусочек
        lastWrongPieceRef.current = { id, at: Date.now() };
        wrongStreakRef.current += 1;
        if (wrongStreakRef.current === 2) {
          // 2 промаха подряд — мягкий намёк: одно «дыхание» кнопки 💡, без голоса.
          // Ячейку НЕ подсвечиваем: подсветка — только по нажатию 💡
          triggerHintBreath();
        }
        resetIdle();
      }
      dropTokenRef.current = id;
      if (reduceMotion) {
        dragScale.value = withTiming(1, { duration: SNAP_MS_REDUCED });
        dragTX.value = withTiming(0, { duration: SNAP_MS_REDUCED });
        dragTY.value = withTiming(0, { duration: SNAP_MS_REDUCED });
        schedule(() => {
          if (dropTokenRef.current === id) endDrag();
        }, SNAP_MS_REDUCED + 20);
      } else {
        dragScale.value = withSpring(1, { damping: 10, stiffness: 180 });
        dragTX.value = withSpring(0, { damping: 8, stiffness: 140 });
        dragTY.value = withSpring(0, { damping: 8, stiffness: 140 });
        schedule(() => {
          if (dropTokenRef.current === id) endDrag();
        }, RETURN_SETTLE_MS);
      }
    },
    [dragTX, dragTY, dragScale, reduceMotion, endDrag, schedule, resetIdle, triggerHintBreath],
  );

  /** Отмена жеста без onEnd (системный перехват) — тоже убрать кусочек домой */
  const onDragFinalize = useCallback(
    (id: number) => {
      if (dropTokenRef.current === id) return; // onDrop уже в деле
      returnHome(id, false);
    },
    [returnHome],
  );

  /** Отпустил: проверяем ближайшую ячейку; порог широкий — для детей */
  const onDragDrop = useCallback(
    (id: number, tx: number, ty: number) => {
      const start = pieceStartRef.current;
      const board = boardWinRef.current;
      const { cellSize: cell, level: lv, pieceSize: ps } = planRef.current;
      if (!start || start.id !== id || !board) {
        // измерения не успели — безопасный возврат без «ошибки»
        returnHome(id, false);
        return;
      }
      // центр летящего кусочка в координатах окна
      const cx = start.x + ps / 2 + tx;
      const cy = start.y + ps / 2 + ty;

      // ближайшая ячейка (координаты — геометрически от прямоугольника холста)
      let bestIdx = -1;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let row = 0; row < lv; row++) {
        for (let col = 0; col < lv; col++) {
          const dx = board.x + (col + 0.5) * cell - cx;
          const dy = board.y + (row + 0.5) * cell - cy;
          const d = Math.hypot(dx, dy);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = row * lv + col;
          }
        }
      }

      // id кусочка === индекс его правильной ячейки
      if (bestIdx === id && bestDist < cell * SNAP_THRESHOLD) {
        dropTokenRef.current = id;
        playSfx('slide'); // «шшш» ставящегося кусочка + Light (правка 2026-10-30)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        const cellRow = Math.floor(id / lv);
        const cellCol = id % lv;
        const targetTx = board.x + (cellCol + 0.5) * cell - (start.x + ps / 2);
        const targetTy = board.y + (cellRow + 0.5) * cell - (start.y + ps / 2);
        const targetScale = cell / ps; // долетев, кусочек уже размера ячейки
        const dur = reduceMotion ? SNAP_MS_REDUCED : SNAP_MS;
        const ease = Easing.out(Easing.cubic);
        dragTX.value = withTiming(targetTx, { duration: dur, easing: ease });
        dragTY.value = withTiming(targetTy, { duration: dur, easing: ease });
        dragScale.value = withTiming(targetScale, { duration: dur, easing: ease });
        schedule(() => {
          if (dropTokenRef.current === id) commitPlacement(id);
        }, dur + 20);
        return;
      }

      returnHome(id, true);
    },
    [dragTX, dragTY, dragScale, reduceMotion, commitPlacement, returnHome, schedule],
  );

  /** «Далее» — новая мозаика (уровень из прогрессии, «Всегда 2×2» — приоритет) */
  const handleNext = useCallback(() => {
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    playSfx('click');
    const wanted = nextLevel ?? levelRef.current;
    startNewRound(settingsRef.current?.mosaicAlways2x2 ? 2 : wanted);
  }, [startNewRound, nextLevel]);

  /** Тап по карточке победы — услышать слово ещё раз */
  const handleWordRepeat = useCallback(() => {
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    // Запись из words/, если есть, иначе TTS (как было)
    void playWordSound(wordRef.current.text).then((played) => {
      if (!played) {
        Speech.speak(wordRef.current.text.toLowerCase(), {
          language: 'ru-RU',
          pitch: 1.1,
          rate: 0.85,
        });
      }
    });
  }, []);

  // ─── Холст ─────────────────────────────────────────────
  const cells = useMemo(() => {
    const out: Piece[] = [];
    for (let row = 0; row < level; row++) {
      for (let col = 0; col < level; col++) {
        out.push({ id: row * level + col, row, col });
      }
    }
    return out;
  }, [level]);

  // translate — на слое во весь экран; scale — на самом кусочке (иначе
  // масштабился бы вокруг центра экрана)
  const flyTranslateStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dragTX.value }, { translateY: dragTY.value }],
  }));
  const flyScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: dragScale.value }],
  }));

  const dragPiece = drag ? (shuffled.find((p) => p.id === drag.id) ?? null) : null;
  /** Пазловые выступы летящего кусочка (бокс больше хоста на 2·tab) */
  const flyTab = drag ? tabDepthFor(drag.size) : 0;

  /** Любое касание содержимого экрана сбрасывает idle-приглашение «нажми 💡».
   *  Manual не активируется и не мешает Pan-жестам кусочков — только наблюдает */
  const idleTouchGesture = useMemo(
    () =>
      Gesture.Manual()
        .runOnJS(true)
        .onTouchesDown(() => resetIdle()),
    [resetIdle],
  );

  const chipMinW = r.s(r.isSmall ? 52 : 68);
  const chipMinWr = r.s(r.isSmall ? 44 : 56);
  const chipValueSize = r.isSmall ? 16 : 18;
  const btnSize = r.s(r.isSmall ? 44 : 52);
  // Карточка победы: картинка ~55 % свободной высоты, но с запасом на слово,
  // награду и кнопку «Далее» (иначе на SE-landscape карточка не влезает)
  const winImageSize = Math.max(96, Math.min(availW * 0.5, availH * 0.55, availH - r.s(180)));
  /** Бледная подложка картинки (родитель может выключить в настройках) */
  const showGhost = settings?.mosaicShowGhost !== false;

  return (
    <GestureHandlerRootView style={styles.root}>
      <GradientBackground>
        <SafeAreaView style={styles.safeArea}>
          {/* Обёртка для idle-сброса: любой тач внутри экрана считается
              активностью (Manual-жест не мешает Pan-жестам кусочков) */}
          <GestureDetector gesture={idleTouchGesture}>
            <View ref={rootRef} style={styles.rootView}>
              {/* Шапка: назад · название · счётчики · другое слово */}
              <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
                <BackButton />

                <Text
                  style={[
                    styles.title,
                    { fontSize: r.s(r.isSmall ? 15 : 19), maxWidth: r.s(r.isSmall ? 110 : 160) },
                  ]}
                  numberOfLines={1}
                >
                  Мозайка
                </Text>

                <View style={styles.chipsRow}>
                  <ScoreChip
                    emoji="⭐"
                    value={stars}
                    minWidth={chipMinW}
                    valueSize={chipValueSize}
                    label="Звёзды"
                  />
                  <ScoreChip
                    emoji="🧩"
                    value={sessionCount}
                    minWidth={chipMinW}
                    valueSize={chipValueSize}
                    label="Собрано мозаик"
                  />
                  {/* Прогресс раунда: кусочков на холсте из всего количества
                    (placed.filter(Boolean) — без нового state) и размер мозаики */}
                  <ScoreChip
                    emoji="🧩"
                    value={placed.filter(Boolean).length}
                    suffix={placed.length}
                    minWidth={chipMinWr}
                    valueSize={chipValueSize}
                    label="Кусочков на месте"
                  />
                  <View
                    style={[styles.chip, { minWidth: chipMinWr }]}
                    accessibilityLabel={`Уровень: ${level} на ${level}`}
                  >
                    <Text style={[styles.chipValue, { fontSize: chipValueSize }]}>
                      {`${level}×${level}`}
                    </Text>
                  </View>
                  {/* На первой игре подсказка и смена картинки спрятаны (этап 4),
                    а до чтения прогресса не показываем их вовсе — без мигания */}
                  {progressLoaded && !onboarding && (
                    <>
                      <TouchableOpacity
                        style={[
                          styles.roundButton,
                          { width: btnSize, height: btnSize, borderRadius: SIZES.radiusRound },
                          idleHint && reduceMotion && styles.roundButtonIdleOutline,
                          hintCooldown && styles.roundButtonCooldown,
                        ]}
                        onPress={handleHint}
                        disabled={hintCooldown}
                        accessibilityRole="button"
                        accessibilityLabel="Подсказка — какой кусочек куда"
                        accessibilityState={{ disabled: hintCooldown }}
                      >
                        <Reanimated.View style={hintPulseStyle}>
                          <Text style={{ fontSize: r.s(r.isSmall ? 20 : 24) }}>💡</Text>
                        </Reanimated.View>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.roundButton,
                          { width: btnSize, height: btnSize, borderRadius: SIZES.radiusRound },
                        ]}
                        onPress={handleNewWord}
                        accessibilityRole="button"
                        accessibilityLabel="Другая картинка"
                      >
                        <Text style={{ fontSize: r.s(r.isSmall ? 20 : 24) }}>🔄</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>

                <MusicButton />
              </View>

              {/* Контент: холст сверху, лоток снизу */}
              <View style={[styles.content, { paddingHorizontal: paddingH }]}>
                {/* Холст и лоток — только после чтения прогресса: иначе первый
                  кадр рисуется 2×2 и тут же перестраивается в сохранённый уровень */}
                {progressLoaded && (
                  <>
                    {/* Холст — квадрат с подложкой и пунктирной сеткой */}
                    <View
                      ref={boardRef}
                      style={[
                        styles.board,
                        { width: boardSize, height: boardSize, borderRadius: SIZES.radiusSm },
                      ]}
                    >
                      {showGhost && (
                        <Image
                          source={word.image}
                          style={{
                            width: boardSize,
                            height: boardSize,
                            opacity: 0.08,
                            borderRadius: SIZES.radiusSm,
                          }}
                          contentFit="fill"
                          placeholder={APP_THEME.mosaicCellFill}
                          priority="high"
                          // Подложка-призрак не должна всплывать fade'ом после раскладки
                          transition={0}
                        />
                      )}
                      {cells.map((c) => (
                        <BoardCell
                          key={`${level}-${word.text}-${c.id}`}
                          piece={c}
                          source={word.image}
                          n={level}
                          x={c.col * cellSize}
                          y={c.row * cellSize}
                          size={cellSize}
                          placed={placed[c.id]}
                          hinted={hintId === c.id}
                          reduceMotion={reduceMotion}
                        />
                      ))}
                    </View>

                    {/* Лоток с перемешанными кусочками. paddingVertical = глубина
                      пазлового выступа: бокс лотка вмещает выступы верхнего и
                      нижнего ряда, поэтому они не наезжают на холст */}
                    <View style={[styles.tray, { gap, paddingVertical: tabDepthFor(pieceSize) }]}>
                      {shuffled.map((p) => (
                        <TrayPieceView
                          key={`${word.text}-${p.id}`}
                          piece={p}
                          source={word.image}
                          n={level}
                          size={pieceSize}
                          hidden={drag?.id === p.id}
                          hinted={hintId === p.id}
                          reduceMotion={reduceMotion}
                          enabled={!winVisible}
                          winVisible={winVisible}
                          dragLock={dragLock}
                          dragTX={dragTX}
                          dragTY={dragTY}
                          dragScale={dragScale}
                          registerView={registerView}
                          onBegin={onDragBegin}
                          onDrop={onDragDrop}
                          onFinalize={onDragFinalize}
                        />
                      ))}
                    </View>
                  </>
                )}

                {/* Подсказка-текст на первой игре: «Перетащи кусочек на место» */}
                {onboarding && (
                  <Reanimated.View
                    pointerEvents="none"
                    style={[styles.onboardHint, { height: boardSize }, onboardStyle]}
                  >
                    <View style={styles.onboardBubble}>
                      <Text style={[styles.onboardText, { fontSize: r.s(r.isSmall ? 15 : 21) }]}>
                        Перетащи кусочек на место
                      </Text>
                    </View>
                  </Reanimated.View>
                )}
              </View>

              {/* Летящий кусочек — оверлей поверх всего, следует за пальцем */}
              {drag && dragPiece && (
                <Reanimated.View pointerEvents="none" style={[styles.flyLayer, flyTranslateStyle]}>
                  <Reanimated.View
                    style={[
                      styles.flyPiece,
                      { left: drag.left, top: drag.top, width: drag.size, height: drag.size },
                      flyScaleStyle,
                    ]}
                  >
                    <View
                      style={{
                        position: 'absolute',
                        left: -flyTab,
                        top: -flyTab,
                        width: drag.size + flyTab * 2,
                        height: drag.size + flyTab * 2,
                      }}
                    >
                      <PieceFace
                        source={word.image}
                        n={level}
                        row={dragPiece.row}
                        col={dragPiece.col}
                        size={drag.size}
                        uid={`fly-${dragPiece.id}`}
                        outline
                      />
                    </View>
                  </Reanimated.View>
                </Reanimated.View>
              )}
            </View>
          </GestureDetector>

          {/* Конфетти при победе (общий компонент из study) */}
          <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />

          {/* Баннер Яндекс-рекламы — только на вебе (как в других играх) */}
          {r.isWeb && <AdBanner height={bannerHeight} />}

          {/* Карточка победы: целая картинка + слово + «Далее» */}
          <Modal visible={winVisible} transparent animationType="fade" onRequestClose={handleNext}>
            <View style={styles.winOverlay}>
              <TouchableOpacity
                style={styles.winCard}
                activeOpacity={0.9}
                onPress={handleWordRepeat}
                accessibilityRole="button"
                accessibilityLabel={`Картинка ${word.text}. Нажми, чтобы услышать ещё раз`}
              >
                <Image
                  source={word.image}
                  style={{
                    width: winImageSize,
                    height: winImageSize,
                    borderRadius: SIZES.radiusMd,
                  }}
                  contentFit="cover"
                  placeholder={APP_THEME.surfaceMuted}
                  transition={200}
                />
                <View style={styles.winWordRow}>
                  <Text style={{ fontSize: r.s(r.isSmall ? 24 : 32) }}>{word.emoji}</Text>
                  <Text
                    style={[
                      styles.winWord,
                      {
                        fontSize: r.s(r.isSmall ? 26 : 36),
                        // карточка победы белая → тёмный оттенок палитры (≥6:1)
                        color: DEEP_LETTER_COLORS[word.text[0]] ?? APP_THEME.textPrimary,
                      },
                    ]}
                  >
                    {word.text}
                  </Text>
                </View>
                <View style={styles.winReward}>
                  <Text style={{ fontSize: r.s(r.isSmall ? 15 : 18) }}>🧩 Собрано!</Text>
                  <Text style={[styles.winRewardText, { fontSize: r.s(r.isSmall ? 18 : 22) }]}>
                    +2 ⭐
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.winNext, { borderRadius: SIZES.radiusLg }]}
                  onPress={handleNext}
                  accessibilityRole="button"
                  accessibilityLabel="Далее — новая мозаика"
                >
                  <Text style={[styles.winNextText, { fontSize: r.s(r.isSmall ? 17 : 20) }]}>
                    {levelUpTo ? `Далее ${levelUpTo}×${levelUpTo} ➡` : 'Далее ➡'}
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            </View>
          </Modal>
        </SafeAreaView>
      </GradientBackground>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safeArea: { ...SCREEN_STYLES.safeArea },
  rootView: { flex: 1 },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SIZES.radiusSm,
    marginHorizontal: 2,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  chipEmoji: { fontSize: 14 },
  chipValue: {
    fontWeight: 'bold',
    fontSize: 16,
    color: APP_THEME.textPrimary,
  },
  roundButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    marginLeft: 6,
    ...SIZES.shadowMd,
  },
  // Кулдаун 💡: бледная кнопка, тап игнорируется (disabled на Touchable)
  roundButtonCooldown: { opacity: 0.5 },
  // reduceMotion-замена пульса на приглашении: статичный золотой контур
  roundButtonIdleOutline: {
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
  },

  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SIZES.paddingSm,
  },

  board: {
    backgroundColor: APP_THEME.glassLight,
    ...SIZES.shadowMd,
  },
  // Контейнер ячейки: на cellSize + пазловые выступы с двух сторон.
  // Без рамки/фона/overflow — форму рисует SVG (CellShape / PieceFace)
  cellBox: {
    position: 'absolute',
  },

  tray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  // Хост кусочка — ровно size×size (по нему меряется старт drag).
  // Фон/рамку/тень не рисуем: форма пазла уже непрозрачная, а квадратная
  // подложка выдавала бы «плитку» под выступами
  trayPiece: {},
  trayPieceBox: {
    position: 'absolute',
  },

  // Подсказка-текст на первой игре (этап 4)
  onboardHint: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onboardBubble: {
    backgroundColor: APP_THEME.glassSolid,
    borderRadius: SIZES.radiusLg,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingMd,
    ...SIZES.shadowMd,
  },
  onboardText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },

  flyLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  flyPiece: {
    position: 'absolute',
    // тень «отрывает» летящий кусочек от доски
    ...SIZES.shadowLg,
  },

  // ─── Карточка победы ────────────────────────────────────
  winOverlay: {
    flex: 1,
    backgroundColor: APP_THEME.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.paddingLg,
  },
  winCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingMd,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    maxWidth: '100%',
    ...SIZES.shadowXl,
  },
  winWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingSm,
  },
  winWord: {
    fontWeight: 'bold',
  },
  winReward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingXs,
    marginTop: SIZES.paddingSm,
  },
  winRewardText: {
    fontWeight: 'bold',
    color: APP_THEME.starDark,
  },
  winNext: {
    backgroundColor: APP_THEME.accentGreen,
    paddingHorizontal: SIZES.paddingXl,
    paddingVertical: SIZES.paddingMd,
    marginTop: SIZES.paddingMd,
    minHeight: 44,
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  winNextText: {
    fontWeight: 'bold',
    // тёмный текст на accentGreen: 6.3:1 (белый давал 2.0:1 — ниже порога WCAG AA)
    color: APP_THEME.textDark,
  },
});
