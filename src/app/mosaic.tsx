import { petScene } from '../utils/petRewards';
import * as Haptics from 'expo-haptics';
import AdBanner from '../components/AdBanner';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP } from '../utils/rsyLayout';
import { isYandexPlatform } from '../utils/yandex';
import { useSubscriptionActive } from '../utils/subscription';
import { ymGameWin } from '../utils/metrikaGame';
import BackButton from '../components/BackButton';
import BoardCell from '../components/mosaic/BoardCell';
import ForLiveVideo from '../components/ForLiveVideo';
import ScoreChip from '../components/common/ScoreChip';
import FlowButton from '../components/common/FlowButton';
import { SkiaConfettiOnDemand as Confetti, SkiaMagicTrailOnDemand as SkiaMagicTrail } from '../components/skia/SkiaEffects';
import ScreenBackground from '../components/ScreenBackground';
import MusicButton from '../components/MusicButton';
import ColoredWord from '../components/ColoredWord';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTimers } from '../hooks/useTimers';
import { getActionAudioDuration } from '../utils/actionAudio';
import { hasUserGesture } from '../utils/firstGesture';
import { preloadForRoute } from '../utils/mediaPreloader';
import { tabDepthFor } from '../utils/mosaicPath';
import { useReduceMotion } from '../utils/motion';
import PieceFace from '../components/mosaic/PieceFace';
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
 * «Мозаика» - мини-игра: собери картинку из кусочков.
 *
 * Холст N×N с едва заметной подложкой картинки и пунктирными ячейками;
 * кусочки разложены в колонках СЛЕВА и СПРАВА от холста (адаптив
 * 2026-11-16; на портретных/тесных окнах - прежний лоток снизу).
 * Ребёнок перетаскивает кусочек пальцем (Gesture.Pan + Reanimated shared
 * values): правильная ячейка на захвате НЕ подсвечивается - золотой пульс
 * «кусочек + ячейка» только по явному нажатию 💡; после дропа кусочек
 * «примагничивается» (snap). Никакого проигрыша и таймера: все куски на
 * месте → победа, конфетти, +1 ⭐. Вместо перетаскивания можно
 * выбрать кусочек касанием, затем нажать на пустое место.
 *
 * Как устроен drag (этап 2):
 * - у кусочка (колонка или лоток) Gesture.Pan; общий на экран набор shared
 *   values (dragTX/dragTY/dragScale + dragLock) - одновременен только один
 *   drag, блокировка - worklet-guard по dragLock;
 * - на захвате кусочек гаснет (opacity 0), а в корне экрана появляется
 *   «летящий» кусочек в оверлее: left/top = позиция куска (measureInWindow
 *   при захвате) минус позиция корня, далее translate - за пальцем;
 * - координаты ячеек считаем геометрически от прямоугольника холста
 *   (measureInWindow холста при захвате), центр летящего куска сравнивается
 *   с центром ближайшей ячейки, порог cellSize * 0.8 (широкий - для детей);
 *   промах - возврат туда, где кусочек лежал (translate → 0).
 */
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Pressable,
  Modal,
  AccessibilityInfo,
} from 'react-native';
// expo-image: подложка-призрак и карточка победы без «дыр»; SvgImage (пазловые
// кусочки с clipPath) ниже - из react-native-svg, его НЕ заменяем (пазловая форма)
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
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  levelAfterWins,
  loadMosaicProgress,
  recordMosaicWin,
  type MosaicProgress,
} from '../utils/mosaicProgress';
import {
  mosaicImagesFor,
  makePieces,
  computeMosaicLayout,
  pieceScatter,
  SIDE_EDGE_PAD,
  type MosaicImage,
  type MosaicLevel,
  type Piece,
} from '../data/mosaicData';
import { useLang } from '../i18n/language';

/** DEV-предупреждение: записи нет - тишина, TTS-подмены нет (политика snake/memory/build-word). */
function reportMissingVoice(kind: 'word' | 'action', key: string): void {
  if (__DEV__) console.warn(`[mosaic] нет mp3: ${kind}/${key}`);
}

const SNAP_MS = 250; // полёт кусочка к ячейке при попадании
const SNAP_MS_REDUCED = 150; // …и при «Уменьшить движение»
const RETURN_SETTLE_MS = 500; // возврат с withSpring - время на полный отдых пружины
const SNAP_THRESHOLD = 0.8; // радиус притяжения = cellSize * 0.8
const HINT_MS = 4000; // подсказка 💡 горит 4 с
const HINT_COOLDOWN_MS = 3000; // кулдаун кнопки 💡 после нажатия
const IDLE_HINT_MS = 12000; // простой без касаний → приглашение «нажми 💡»
const WRONG_HINT_WINDOW_MS = 6000; // промах «помнит» себя 6 с для 💡
/** Измеряемый элемент (host-инстанс RN View умеет measureInWindow) */
type Measurable = {
  measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void;
};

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
  selected: boolean;
  onSelect: (id: number) => void;
  /** «Уменьшить движение» - пульс выключен, остаётся статичный золотой контур */
  reduceMotion: boolean;
  /** Жест включён (выключается на экране победы) */
  enabled: boolean;
  /** Карточка победы открыта - кусочек прочитается как заблокированный (a11y) */
  winVisible: boolean;
  /** «Разброс» в боковой колонке: детерминированный сдвиг/поворот
   *  (при reduceMotion экран передаёт rotate = 0). В лотке не используется */
  scatter?: { x: number; y: number; rotate: number };
  dragLock: SharedValue<number>;
  dragTX: SharedValue<number>;
  dragTY: SharedValue<number>;
  dragScale: SharedValue<number>;
  /** Регистрация хоста кусочка - экран по нему меряет стартовую позицию */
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
  selected,
  onSelect,
  reduceMotion,
  enabled,
  winVisible,
  scatter,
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

  // Подсказка 💡 - мягкий золотой пульс кусочка (без него - статичный контур)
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

  // «Разброс» - статичный transform хоста: measureInWindow меряет
  // раскладку, сдвиг ≤ 6 px не заметен на захвате летящего кусочка
  const scatterStyle =
    scatter && (scatter.x !== 0 || scatter.y !== 0 || scatter.rotate !== 0)
      ? {
          transform: [
            { translateX: scatter.x },
            { translateY: scatter.y },
            { rotate: `${scatter.rotate}deg` },
          ],
        }
      : null;

  // На вебе Pan обнуляет translation при активации. На 4×4 путь
  // до порога активации бывает больше половины ячейки.
  const touchStart = useSharedValue({ x: 0, y: 0 });
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(enabled)
        .maxPointers(1)
        .shouldCancelWhenOutside(false)
        .onBegin((e) => {
          'worklet';
          touchStart.set({ x: e.absoluteX, y: e.absoluteY });
        })
        .onStart((e) => {
          'worklet';
          // одновременен только один drag
          if (dragLock.value >= 0) return;
          dragLock.value = id;
          dragTX.value = e.absoluteX - touchStart.get().x;
          dragTY.value = e.absoluteY - touchStart.get().y;
          dragScale.value = reduceMotion ? 1 : 1.15;
          scheduleOnRN(onBegin, id);
        })
        .onUpdate((e) => {
          'worklet';
          if (dragLock.value !== id) return;
          dragTX.value = e.absoluteX - touchStart.get().x;
          dragTY.value = e.absoluteY - touchStart.get().y;
        })
        .onEnd((e) => {
          'worklet';
          if (dragLock.value !== id) return;
          scheduleOnRN(onDrop, id, e.absoluteX - touchStart.get().x, e.absoluteY - touchStart.get().y);
        })
        .onFinalize(() => {
          'worklet';
          if (dragLock.value !== id) return;
          // сюда доходим только при отмене жеста: после onDrop lock держится
          // до конца анимации, а JS-guard в onDragFinalize различает случаи
          scheduleOnRN(onFinalize, id);
        }),
    [enabled, id, dragLock, dragTX, dragTY, dragScale, onBegin, onDrop, onFinalize, touchStart, reduceMotion],
  );

  return (
    <GestureDetector gesture={gesture}>
      <Pressable
        ref={setRef}
        pointerEvents={hidden ? 'none' : 'auto'}
        style={[styles.trayPiece, { width: size, height: size, opacity: hidden ? 0 : 1 }, scatterStyle]}
        accessibilityRole="button"
        accessibilityLabel="Кусочек картинки"
        accessibilityHint="Перетащи на место или выбери кусочек и нажми на пустую ячейку"
        onPress={() => onSelect(id)}
        disabled={winVisible}
        accessibilityState={{ disabled: winVisible, selected }}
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
            selected={selected}
            outline
          />
        </Reanimated.View>
      </Pressable>
    </GestureDetector>
  );
});

// ─── Экран ─────────────────────────────────────────────────
export default function MosaicScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  const lang = useLang();
  const mosaicImages = mosaicImagesFor(lang);
  const [word, setWord] = useState<MosaicImage>(
    () => mosaicImages[Math.floor(Math.random() * mosaicImages.length)],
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
  const [selectedId, setSelectedId] = useState<number | null>(null);
  /** Ячейка с золотым пульсом подсвечивается только по нажатию 💡. */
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
   * показываем 💡/🔄: иначе первый кадр - 2×2 без сохранённого уровня (прыжок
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
  /** Последние 3 показанные картинки - чтобы не повторялись подряд */
  const recentRef = useRef<string[]>([]);
  /** Последний промах (кусок вернулся в лоток с «кликом»): ещё 6 с нажатие 💡
   *  подскажет именно его (правило выбора цели, не рандом) */
  const lastWrongPieceRef = useRef<{ id: number; at: number } | null>(null);
  /** Промахи подряд: на 2-м - одно «дыхание» кнопки 💡 (без подсветки ячейки) */
  const wrongStreakRef = useRef(0);
  /** Токен раунда: сбросившийся после смены раунда idle-таймер не срабатывает */
  const roundTokenRef = useRef(0);
  /** id idle-таймера - чтобы сбросить его до срабатывания */
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { schedule } = useTimers();

  // ─── Shared values перетаскивания (экрана: активен всегда один drag) ───
  const dragLock = useSharedValue(-1); // id тащимого кусочка, -1 - свободно
  const dragTX = useSharedValue(0);
  const dragTY = useSharedValue(0);
  const dragScale = useSharedValue(1);
  /** JS-зеркало блокировки (кросс-тредовые чтения shared values не надёжны) */
  const dragLockJsRef = useRef(-1);
  /** Пульс(ы) кнопки 💡: 3 цикла - idle-приглашение, 1 цикл - 2 промаха подряд */
  const hintBtnScale = useSharedValue(1);

  // ─── Измерения в координатах окна ──────────────────────
  const rootRef = useRef<View>(null);
  const boardRef = useRef<View>(null);
  const pieceViewsRef = useRef<Record<number, Measurable | null>>({});
  const pieceStartRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const boardWinRef = useRef<{ x: number; y: number } | null>(null);
  /** Кусочек, для которого onDrop уже принял решение (snap/возврат) - finalize не мешает */
  const dropTokenRef = useRef(-1);

  const registerView = useCallback((id: number, el: Measurable | null) => {
    pieceViewsRef.current[id] = el;
  }, []);

  // ─── Раскладка: холст + лоток ──────────────────────────
  const paddingH = r.padding;
  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  // Портрет телефона: счётчики - второй строкой шапки (в один ряд не влезают: Музыка за краем)
  const isPortraitPhone = r.isMobilePhone && r.height > r.width;
  const topBarH = topBarPadTop + topBarBtnH + (isPortraitPhone ? r.s(30) + 4 : 0) + r.s(6);
  const subscriptionActive = useSubscriptionActive();
  // РСЯ-полоса снизу на планшетах и десктопе вне Яндекс Игр (телефоны - без неё).
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsySize = adaptiveRsySize(r);
  const rsyAreaH = desktopRsy ? BANNER_SAFE_GAP + rsySize.height : 0;
  const bannerHeight = r.isWeb && !r.isMobilePhone && !subscriptionActive && !desktopRsy ? 56 : 0;
  const availW = r.width - paddingH * 2;
  // из высоты вычитаем ещё и вертикальные отступы content (SIZES.paddingSm ×2),
  // иначе на iPhone SE холст + лоток вылезают за экран
  const columnHeight = r.height - topBarH - bannerHeight - rsyAreaH;
  const availH = columnHeight - paddingH - SIZES.paddingSm * 2;

  const plan = useMemo(
    () =>
      computeMosaicLayout(
        level * level,
        level,
        availW,
        availH,
        /* idealPiece */ r.isSmall ? 64 : r.isTablet || r.isWeb ? 88 : 80,
        columnHeight,
      ),
    // именно примитивы: `useResponsive()` отдаёт НОВЫЙ объект `r` (и новую `s`)
    // на каждый рендер, из-за чего раскладка пересчитывалась при любом setState
    [level, availW, availH, columnHeight, r.isSmall, r.isTablet, r.isWeb],
  );
  const { boardSize, pieceSize, gap, mode, side } = plan;
  const cellSize = boardSize / level;

  // актуальные размеры - в ref, чтобы onDrop не зависел от замыкания рендера
  const planRef = useRef({ boardSize, pieceSize, cellSize, level });
  planRef.current = { boardSize, pieceSize, cellSize, level };

  // ─── Idle-приглашение «нажми 💡» (12 с без касаний) ────────────────────
  /** Сбрасывает idle-таймер: гасит пульс и отсчитывает 12 с заново. Сброс -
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
      // раунд/сессия сменились за время простоя - приглашение не нужно
      if (celebratingRef.current || dragLockJsRef.current >= 0) return;
      if (roundTokenRef.current !== token) return;
      setIdleHint(true);
    }, IDLE_HINT_MS);
  }, [schedule]);

  /** Один цикл «дыхания» кнопки 💡 - мягкий намёк после 2 промахов подряд.
   *  Ячейку это не подсвечивает: подсветка - только по явному нажатию 💡 */
  const triggerHintBreath = useCallback(() => {
    if (reduceMotion) return;
    cancelAnimation(hintBtnScale);
    hintBtnScale.value = withSequence(
      withTiming(1.06, { duration: 450, easing: Easing.inOut(Easing.quad) }),
      withTiming(1, { duration: 450, easing: Easing.inOut(Easing.quad) }),
    );
  }, [reduceMotion, hintBtnScale]);

  // Idle: пульс ТОЛЬКО кнопки 💡, 3 цикла масштаба. При reduceMotion пульса
  // нет - остаётся статичный золотой контур (roundButtonIdleOutline)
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
      setSelectedId(null);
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
    let pool = mosaicImages.filter((w) => !avoid.has(w.text));
    if (pool.length === 0) {
      pool = mosaicImages.filter((w) => w.text !== wordRef.current.text);
    }
    if (pool.length === 0) pool = [...mosaicImages];
    return pool[Math.floor(Math.random() * pool.length)];
  }, [mosaicImages]);

  /** Перейти к новой мозаике (текущая уходит в «последние 3») */
  const startNewRound = useCallback(
    (nextLevel: MosaicLevel) => {
      recentRef.current = [...recentRef.current, wordRef.current.text].slice(-3);
      applyRound(pickNextWord(), nextLevel);
    },
    [applyRound, pickNextWord],
  );

  /** 🔄 - новая картинка без наград (ребёнок застрял) */
  const handleNewWord = useCallback(() => {
    if (celebratingRef.current) return;
    playSfx('click');
    Speech.stop();
    startNewRound(levelRef.current);
  }, [startNewRound]);

  /** 💡 - бесплатная подсказка: золотой пульс кусочка и его ячейки.
   *  Сначала выделенный кусочек, затем промах за последние 6 с,
   *  затем свободный кусочек с минимальным id. Кнопка - кулдаун 3 с,
   *  озвучка фразы не обрывается */
  const handleHint = useCallback(() => {
    if (celebratingRef.current || hintCooldown || dragLockJsRef.current >= 0) return;
    const free: number[] = [];
    placedRef.current.forEach((p, i) => {
      if (!p) free.push(i);
    });
    if (free.length === 0) return;
    const last = lastWrongPieceRef.current;
    const id = selectedId ?? (
      last && !placedRef.current[last.id] && Date.now() - last.at < WRONG_HINT_WINDOW_MS
        ? last.id
        : free[0]);
    resetIdle();
    setHintCooldown(true);
    schedule(() => setHintCooldown(false), HINT_COOLDOWN_MS);
    playSfx('click');
    Speech.stop();
    void playActionSound('etotkusocheksuda').then((played) => {
      if (!played) reportMissingVoice('action', 'etotkusocheksuda');
    });
    setHintId(id);
    schedule(() => setHintId((prev) => (prev === id ? null : prev)), HINT_MS);
  }, [schedule, hintCooldown, resetIdle, selectedId]);

  // Прогресс + настройки родителя - при каждом входе на экран (этап 5)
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
        setSelectedId(null);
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
      // prefetch-монтирование (web, догрев из меню) - старт молча; настоящий
      // вход монтирует экран заново, сообщение звучит как раньше.
      if (!hasUserGesture()) return;
      Speech.stop();
      stopLetterSound();
      stopWordSound();
      void playActionSound('soberikartinku').then((played) => {
        if (!played) reportMissingVoice('action', 'soberikartinku');
      });
    }, 350);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word.text]);

  // ─── Drag-колбэки (стабильные: передаются в memo-компоненты) ───

  const selectPiece = useCallback((id: number) => {
    if (dragLockJsRef.current >= 0 || celebratingRef.current || placedRef.current[id]) return;
    playSfx('click');
    resetIdle();
    setSelectedId((current) => current === id ? null : id);
  }, [resetIdle]);

  /** Захват кусочка: измеряем кусочек, корень и холст в координатах окна */
  const onDragBegin = useCallback(
    (id: number) => {
      setSelectedId(null);
      dragLockJsRef.current = id;
      Haptics.selectionAsync().catch(() => {});
      // АВТО-ПОДСВЕТКИ НЕТ: правильная ячейка не выдаётся на захвате,
      // подсветка - только по явному нажатию 💡 (handleHint)
      resetIdle();
      pieceStartRef.current = null;
      dropTokenRef.current = -1;

      const host = pieceViewsRef.current[id];
      const root = rootRef.current;
      const board = boardRef.current;
      if (!host || !root || !board) return; // измерять нечем - полёт отменится мягко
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
   *  Подсказку 💡 намеренно НЕ гасим здесь - ребёнок мог нажать её во время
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
    ymGameWin();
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
      // «Молодец!» - фраза файлом (actions), слово - записью из words/, если
      // она есть, иначе TTS. Раньше это была одна TTS-фраза «Молодец! Это кот!».
      // Задержка перед словом - от конца файла похвалы (ffprobe + 200 мс):
      // раньше 800 мс нарезали файл «Молодец!» (0.96 с) словом.
      const praiseMs = (getActionAudioDuration('molodec') ?? 800) + 200;
      void playActionSound('molodec').then((played) => {
        if (!played) reportMissingVoice('action', 'molodec');
      });
      schedule(() => {
        void playWordSound(winWord.text).then((played) => {
          if (!played) reportMissingVoice('word', winWord.text.toLowerCase());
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
      // Ребаланс звёзд (2026-11-13): победа +1 ⭐ (было +2).
      const total = await addStars(1);
      setStars(total);
      petScene('mosaic', winWord.text);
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
      // объявление для VoiceOver/TalkBack - ровно одно на постановку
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

  const missedPiece = useCallback((id: number) => {
    playSfx('click');
    lastWrongPieceRef.current = { id, at: Date.now() };
    wrongStreakRef.current += 1;
    if (wrongStreakRef.current === 2) triggerHintBreath();
    resetIdle();
  }, [resetIdle, triggerHintBreath]);

  /** Отпустили далеко или в чужую ячейку — мягкий возврат. */
  const returnHome = useCallback(
    (id: number, softSound: boolean) => {
      if (dragLockJsRef.current !== id) return;
      if (softSound) missedPiece(id);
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
    [dragTX, dragTY, dragScale, reduceMotion, endDrag, schedule, missedPiece],
  );

  /** Отмена жеста без onEnd (системный перехват) - тоже убрать кусочек домой */
  const onDragFinalize = useCallback(
    (id: number) => {
      if (dropTokenRef.current === id) return; // onDrop уже в деле
      returnHome(id, false);
    },
    [returnHome],
  );

  // Оба способа сборки используют одну блокировку и одну точку начисления наград.
  const snapPiece = useCallback((id: number, tx: number, ty: number, scale: number) => {
    const token = roundTokenRef.current;
    dropTokenRef.current = id;
    playSfx('correct');
    const duration = reduceMotion ? SNAP_MS_REDUCED : SNAP_MS;
    const config = { duration, easing: Easing.out(Easing.cubic) };
    dragTX.value = withTiming(tx, config);
    dragTY.value = withTiming(ty, config);
    dragScale.value = withTiming(scale, config);
    schedule(() => {
      if (roundTokenRef.current === token && dropTokenRef.current === id) commitPlacement(id);
    }, duration + 20);
  }, [commitPlacement, dragScale, dragTX, dragTY, reduceMotion, schedule]);

  const tapCell = (cellId: number) => {
    const id = selectedId;
    if (id === null || dragLockJsRef.current >= 0 || celebratingRef.current ||
        placedRef.current[id] || placedRef.current[cellId]) return;
    if (id !== cellId) {
      // Оставляем выбор, чтобы можно было сразу попробовать другую ячейку.
      missedPiece(id);
      return;
    }
    const root = rootRef.current;
    const board = boardRef.current;
    const host = pieceViewsRef.current[id];
    if (!root || !board || !host) return;
    const token = roundTokenRef.current;
    dragLockJsRef.current = id;
    dragLock.value = id;
    setSelectedId(null);
    if (reduceMotion) {
      playSfx('correct');
      commitPlacement(id);
      return;
    }
    root.measureInWindow((rx, ry) => {
      board.measureInWindow((bx, by) => {
        host.measureInWindow((x, y, width) => {
          if (token !== roundTokenRef.current || dragLockJsRef.current !== id) return;
          if (!width || planRef.current.cellSize !== cellSize) {
            endDrag();
            return;
          }
          setDrag({ id, left: x - rx, top: y - ry, size: width });
          snapPiece(id, bx + (id % level + 0.5) * cellSize - x - width / 2,
            by + (Math.floor(id / level) + 0.5) * cellSize - y - width / 2, cellSize / width);
        });
      });
    });
  };

  /** Отпустил: проверяем ближайшую ячейку; порог широкий - для детей */
  const onDragDrop = useCallback(
    (id: number, tx: number, ty: number) => {
      const start = pieceStartRef.current;
      const board = boardWinRef.current;
      const { cellSize: cell, level: lv, pieceSize: ps } = planRef.current;
      if (!start || start.id !== id || !board) {
        // измерения не успели - безопасный возврат без «ошибки»
        returnHome(id, false);
        return;
      }
      // центр летящего кусочка в координатах окна
      const cx = start.x + ps / 2 + tx;
      const cy = start.y + ps / 2 + ty;

      // ближайшая ячейка (координаты - геометрически от прямоугольника холста)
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
        snapPiece(id, board.x + (id % lv + 0.5) * cell - start.x - ps / 2,
          board.y + (Math.floor(id / lv) + 0.5) * cell - start.y - ps / 2, cell / ps);
        return;
      }

      returnHome(id, true);
    },
    [returnHome, snapPiece],
  );

  /** «Далее» - новая мозаика (уровень из прогрессии, «Всегда 2×2» - приоритет) */
  const handleNext = useCallback(() => {
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    playSfx('click');
    const wanted = nextLevel ?? levelRef.current;
    startNewRound(settingsRef.current?.mosaicAlways2x2 ? 2 : wanted);
  }, [startNewRound, nextLevel]);

  /** Тап по карточке победы - услышать слово ещё раз */
  const handleWordRepeat = useCallback(() => {
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    // Запись из words/, если есть, иначе TTS (как было)
    void playWordSound(wordRef.current.text).then((played) => {
      if (!played) reportMissingVoice('word', wordRef.current.text.toLowerCase());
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

  // translate - на слое во весь экран; scale - на самом кусочке (иначе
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
   *  Manual не активируется и не мешает Pan-жестам кусочков - только наблюдает */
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

  // ─── Режим 'side': кусочки слева и справа от холста ────────────────────
  const half = Math.ceil(shuffled.length / 2);
  const leftPieces = useMemo(() => shuffled.slice(0, half), [shuffled, half]);
  const rightPieces = useMemo(() => shuffled.slice(half), [shuffled, half]);

  const sideTab = side && !side.compact ? tabDepthFor(side.piece) : 0;

  /** Боковая колонка: подколонки (1–3), кусочки распределены по кругу.
   *  Контейнеры pointerEvents='box-none' - пустые места пропускают тапы */
  const renderSideColumn = (which: 'left' | 'right', pieces: Piece[]) => {
    if (!side || pieces.length === 0) return null;
    const stacks: Piece[][] = Array.from({ length: side.cols }, () => []);
    pieces.forEach((p, i) => stacks[i % side.cols].push(p));
    return (
      <View
        pointerEvents="box-none"
        style={[
          styles.sideCol,
          which === 'left' ? { left: 0 } : { right: 0 },
          {
            width: side.sideW + (SIDE_EDGE_PAD + sideTab) * 2,
            paddingHorizontal: SIDE_EDGE_PAD,
            paddingVertical: sideTab,
            gap: side.gap,
          },
        ]}
      >
        {stacks.map((stack, i) => (
          <View key={i} pointerEvents="box-none" style={styles.sideColStack}>
            {stack.map((p) => {
              const sc = pieceScatter(p.id);
              return (
                <TrayPieceView
                  key={`${word.text}-${p.id}`}
                  piece={p}
                  source={word.image}
                  n={level}
                  size={side.piece}
                  hidden={drag?.id === p.id}
                  selected={selectedId === p.id}
                  onSelect={selectPiece}
                  hinted={hintId === p.id}
                  reduceMotion={reduceMotion}
                  enabled={!winVisible}
                  winVisible={winVisible}
                  // reduceMotion - поворот выключен, сдвиг остаётся
                  scatter={side.compact ? undefined : reduceMotion ? { x: sc.x, y: sc.y, rotate: 0 } : sc}
                  dragLock={dragLock}
                  dragTX={dragTX}
                  dragTY={dragTY}
                  dragScale={dragScale}
                  registerView={registerView}
                  onBegin={onDragBegin}
                  onDrop={onDragDrop}
                  onFinalize={onDragFinalize}
                />
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  /** Холст - квадрат с подложкой и пунктирной сеткой (общий для обоих режимов) */
  const boardNode = (
    <View
      ref={boardRef}
      style={[
        styles.board,
        { width: boardSize, height: boardSize, borderRadius: SIZES.radiusSm },
      ]}
      accessibilityLabel={`Игровое поле ${level} на ${level}`}
    >
      <View pointerEvents="none" style={styles.frame}>
        <Image source={require('../../assets/images/playsets/puzzle-frame.webp')} style={StyleSheet.absoluteFill} />
      </View>
      {showGhost && (
        <Image
          source={word.image}
          style={{
            width: boardSize,
            height: boardSize,
            opacity: 0.08,
            borderRadius: SIZES.radiusSm,
            // Подложка цветом в стиле: строка в placeholder ломается в Glide
            backgroundColor: APP_THEME.mosaicCellFill,
          }}
          contentFit="fill"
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
      {/* Прямоугольные зоны поверх SVG: выступы соседей не забирают касания. */}
      {selectedId !== null && cells.map((c) => !placed[c.id] && (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          accessibilityLabel={`Пустое место, ряд ${c.row + 1}, столбец ${c.col + 1}`}
          onPress={() => tapCell(c.id)}
          style={({ pressed }) => [
            styles.cellTarget,
            { left: c.col * cellSize, top: c.row * cellSize, width: cellSize, height: cellSize },
            pressed && { backgroundColor: APP_THEME.karaokeStripe },
          ]}
        />
      ))}
    </View>
  );

  // Шапка: счётчики и круглые кнопки - общие элементы для двух раскладок (портрет/ландшафт)
  const headerChips = (
    <>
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
    </>
  );
  const headerRoundButtons = progressLoaded && !onboarding ? (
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
        accessibilityLabel="Подсказка - какой кусочек куда"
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
  ) : null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <ScreenBackground preset="mosaic">
        <SafeAreaView style={styles.safeArea}>
          {/* Обёртка для idle-сброса: любой тач внутри экрана считается
              активностью (Manual-жест не мешает Pan-жестам кусочков) */}
          <GestureDetector gesture={idleTouchGesture}>
            <View ref={rootRef} style={styles.rootView}>
              {/* Шапка: назад · название · счётчики · другое слово */}
              <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH }, isPortraitPhone && styles.topBarPortrait]}>
                <BackButton />

                <ColoredWord
                  text="Мозаика"
                  style={[
                    styles.title,
                    { fontSize: r.s(r.isSmall ? 15 : 19), maxWidth: r.s(r.isSmall ? 110 : 160) },
                  ]}
                  withShadow
                />

                {/* На первой игре подсказка и смена картинки спрятаны (этап 4),
                  а до чтения прогресса не показываем их вовсе - без мигания */}
                {isPortraitPhone ? (
                  <>
                    {headerRoundButtons}
                    <MusicButton hideOnPhone />
                    <View style={styles.chipsRowPortrait}>{headerChips}</View>
                  </>
                ) : (
                  <>
                    <View style={styles.chipsRow}>
                      {headerChips}
                      {headerRoundButtons}
                    </View>
                    <MusicButton hideOnPhone />
                  </>
                )}
              </View>

              {/* Контент: холст по центру, кусочки - колонки слева/справа
                  (режим 'side') или лоток снизу (fallback 'tray') */}
              <View
                style={[
                  styles.content,
                  {
                    paddingHorizontal: paddingH,
                    justifyContent: mode === 'side' ? 'center' : 'space-between',
                  },
                ]}
              >
                {/* Холст и кусочки - только после чтения прогресса: иначе первый
                  кадр рисуется 2×2 и тут же перестраивается в сохранённый уровень */}
                {progressLoaded &&
                  (mode === 'side' && side ? (
                    <>
                      {boardNode}
                      {renderSideColumn('left', leftPieces)}
                      {renderSideColumn('right', rightPieces)}
                    </>
                  ) : (
                    <>
                      {boardNode}

                      {/* Лоток с перемешанными кусочками. paddingVertical = глубина
                        пазлового выступа: бокс лотка вмещает выступы верхнего и
                        нижнего ряда, поэтому они не наезжают на холст */}
                      <View style={[styles.tray, {
                        gap, paddingVertical: tabDepthFor(pieceSize),
                        width: plan.perRow * pieceSize + (plan.perRow - 1) * gap,
                      }]}>
                        {shuffled.map((p) => (
                          <TrayPieceView
                            key={`${word.text}-${p.id}`}
                            piece={p}
                            source={word.image}
                            n={level}
                            size={pieceSize}
                            hidden={drag?.id === p.id}
                            selected={selectedId === p.id}
                            onSelect={selectPiece}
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
                  ))}

                {/* Подсказка-текст на первой игре: «Перетащи кусочек на место».
                    На 'side' холст по центру - подсказка на всю высоту контента;
                    на 'tray' - как раньше, от верха и высотой холста */}
                {onboarding && selectedId === null && !drag && !placed.some(Boolean) && (
                  <Reanimated.View
                    pointerEvents="none"
                    style={[
                      styles.onboardHint,
                      mode === 'side' ? { top: 0, bottom: 0 } : { height: boardSize },
                      onboardStyle,
                    ]}
                  >
                    <View style={styles.onboardBubble}>
                      <Text style={[styles.onboardText, { fontSize: r.s(r.isSmall ? 15 : 21) }]}>
                        Перетащи или выбери кусочек
                      </Text>
                    </View>
                  </Reanimated.View>
                )}
              </View>

              {/* Летящий кусочек - оверлей поверх всего, следует за пальцем */}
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
        {/* Skia-шлейф «волшебной пыли» за пальцем при перетаскивании (волна 3):
            только веб - на нативе слушателей window нет; pointerEvents none. */}
        {r.isWeb && <SkiaMagicTrail enabled={r.isWeb} />}

          {/* Баннер Яндекс-рекламы - только на вебе (как в других играх) */}
          {desktopRsy && (
            <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
              <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
            </View>
          )}
          {r.isWeb && !r.isMobilePhone && !desktopRsy && <AdBanner height={bannerHeight} />}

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
                {/* «Живая награда»: видео-петля вместо картинки (если слово покрыто),
                    размер и радиус - как у старой Image; текст слова ниже остаётся Text-ом */}
                <ForLiveVideo
                  word={word.text}
                  width={winImageSize}
                  height={winImageSize}
                  style={{ borderRadius: SIZES.radiusMd }}
                  contentFit="cover"
                  fallback={
                    <Image
                      source={word.image}
                      style={{
                        width: winImageSize,
                        height: winImageSize,
                        borderRadius: SIZES.radiusMd,
                        // Подложка цветом в стиле: строка в placeholder ломается в Glide
                        backgroundColor: APP_THEME.surfaceMuted,
                      }}
                      contentFit="cover"
                      transition={200}
                    />
                  }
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
                    +1 ⭐
                  </Text>
                </View>
                <FlowButton
                  title={levelUpTo ? `Далее ${levelUpTo}×${levelUpTo} ➡` : 'Далее ➡'}
                  onPress={handleNext}
                  reduceMotion={reduceMotion}
                  accessibilityLabel="Далее - новая мозаика"
                  style={{ marginTop: SIZES.paddingMd }}
                  pillStyle={{ borderRadius: SIZES.radiusLg }}
                  textStyle={{ fontSize: r.s(r.isSmall ? 17 : 20) }}
                />
              </TouchableOpacity>
            </View>
          </Modal>
        </SafeAreaView>
      </ScreenBackground>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safeArea: { ...SCREEN_STYLES.safeArea },

  // РСЯ-полоса снизу (высота из rsyAreaH)
  rsyArea: { alignItems: 'center', justifyContent: 'center' },
  rootView: { flex: 1 },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },
  topBarPortrait: {
    flexWrap: 'wrap',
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
  chipsRowPortrait: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: 4,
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

  frame: { position: 'absolute', width: '109%', height: '109%', left: '-4.5%', top: '-4.5%' },
  cellTarget: { position: 'absolute', borderWidth: 1, borderColor: APP_THEME.accentSky },
  board: {
    backgroundColor: APP_THEME.glassLight,
    ...SIZES.shadowMd,
  },

  tray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },

  // ─── Режим 'side': боковые колонки кусочков ─────────────────
  // Контейнер на всю высоту контента; pointerEvents='box-none' - пустые
  // места пропускают касания (не перекрывают холст и фон)
  sideCol: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'center',
  },
  // Подколонка: кусочки распределены по высоте («разбросаны», не стопкой)
  sideColStack: {
    height: '100%',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  // Хост кусочка - ровно size×size (по нему меряется старт drag).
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
});
