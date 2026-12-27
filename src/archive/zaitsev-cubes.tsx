import { petScene } from '../utils/petRewards';
/**
 * «Кубики Зайцева» - сборка слова из слоговых кубиков.
 *
 * Методика (упрощённая для мобильного):
 * - Карточка сверху показывает ЦЕЛОЕ слово (не по слогам!) - ребёнок читает.
 * - Кубики: 1 слог = 1 кубик, цвет по типу склада (см. CUBE_COLORS в theme.ts):
 *   · золотой - гласный склад (А, О, У, Я, ...);
 *   · синий - твёрдый склад (МА, ПА, НО, ...);
 *   · зелёный - мягкий склад (МЯ, ЧА, ЩУ, ...).
 * - Кубиков больше, чем слотов (дистракторы по уровню: 4/6/8 - в лотке 6–11
 *   кубиков, среди них минимум 2 контрастных по цвету склада; на онбординге -
 *   1 контрастный, чтобы выбор не был тривиальным «два одинаковых»).
 * - Drag (Gesture.Pan) - основной, tap - fallback для малышей.
 * - Без проигрыша: неверный слот - возврат домой, click (не wrong).
 * - Победа - Modal с «🎵 Стих» / «Далее», без авто-перехода.
 *
 * Архитектура (по mosaic/build-word):
 * - Общий набор shared values экрана (dragTX/TY/Scale + dragLock): одновременно
 *   только один drag/полёт; JS-зеркало dragLockJsRef - кросс-тредовые чтения
 *   shared values не надёжны.
 * - «Летящий» кубик - один, в оверлее корня: left/top от measureInWindow кубика
 *   минус позиция корня, движение - translateX/Y (не left/top!), scale - на
 *   боксе кубика (иначе масштабировался бы вокруг центра экрана).
 * - Состояние для обработчиков - через ref (roundRef, celebratingRef,
 *   flyingRef, wrongStreakRef, recentRef, onboardingRef): колбэки стабильные.
 * - Таймеры - schedule/clearAll из useTimers (чистятся при уходе и раздаче).
 * - Порог попадания slotSize * 0.8; сравнение складов - по тексту слога,
 *   поэтому МА-МА встаёт в любой из двух слотов (порядок неважен).
 * - Раскладка считается раз на раунд (roundKey): после постановки кубика
 *   размеры не прыгают. Ряды лотка фиксируются на раздаче (по исходному
 *   набору кубиков), поставленный кубик заменяется «призраком» (opacity 0.15)
 *   - оставшиеся кубики не двигаются и не перемонтируются вообще.
 */
import { Speech } from '../utils/speech';
import { ymGameWin } from '../utils/metrikaGame';
import { hasUserGesture } from '../utils/firstGesture';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import SideAdBanners from '../components/ads/SideAdBanners';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import ForLiveVideo from '../components/ForLiveVideo';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import AttachedCat from '../components/mascot/AttachedCat';
import AdBanner from '../components/AdBanner';
import { useSubscriptionActive } from '../utils/subscription';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { isYandexPlatform } from '../utils/yandex';
import { reportLetterAnswer } from '../utils/letterStats';
import DiscoBackdrop from '../components/common/DiscoBackdrop';
import { SkiaConfettiOnDemand as Confetti, SkiaMagicTrailOnDemand as SkiaMagicTrail } from '../components/skia/SkiaEffects';
import Mascot, { type MascotPose } from '../components/Mascot';
import Cube from '../components/zaitsev/Cube';
import Slot from '../components/zaitsev/Slot';
import CelebrateIcon from '../components/CelebrateIcon';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Modal, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
// expo-image: карточка слова и карточка победы без «дыр»
import { Image } from 'expo-image';
import Reanimated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import {
  playSfx,
  refreshSoundSettings,
  playActionSound,
  stopActionSound,
  playSyllableSound,
  stopSyllableSound,
  playWordSound,
  stopWordSound,
  playVerseZaitsevSound,
  stopVerseZaitsevSound,
} from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { ACTION_DURATIONS_MS } from '../utils/actionAudio';
import { APP_THEME, CUBE_COLORS, type SyllableKind } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { DEEP_LETTER_COLORS } from '../utils/studyColors';
import { addStars, incrementBestScore } from '../utils/storage';
import { useTimers } from '../hooks/useTimers';
import {
  makeZaitsevRound,
  ZAITSEV_WORDS,
  ZAITSEV_WORDS_EASY,
  type ZaitsevRound,
  type ZaitsevWord,
} from '../data/zaitsevData';
import { loadZaitsevProgress, recordZaitsevWin, type ZaitsevLevel } from '../utils/zaitsevProgress';
import { computeLayout, type Measurable } from './zaitsevLayout';

// ─── Тайминги (как в mosaic/build-word) ───────────────────
const SNAP_MS = 250; // snap кубика в слот после правильного drop
const SNAP_MS_REDUCED = 150; // reduceMotion - без пружинок
const RETURN_SETTLE_MS = 500; // возврат кубика в лоток после промаха
const FLIGHT_MS = 420; // полёт кубика после тапа
const SNAP_THRESHOLD = 0.8; // порог попадания в слот (доля от slotSize)
const HINT_MS = 2600; // сколько горит подсветка 💡
const WIN_SPEECH_DELAY = 350; // пауза после последнего склада перед победной цепочкой
const SYL_SFX_STEP_MS = 650; // шаг между складами в победном проговаривании
const SYL_WORD_GAP_MS = 300; // пауза после складов перед словом целиком
const PRAISE_DELAY_MS = 1200; // пауза между словом и «Молодец!»
/** Похвала файлом: «Молодец! Ты прочитал!» (actions/, ключ записан 2026-10-29).
 *  Имя слова - отдельной записью (WORD_AUDIO): динамическую фразу
 *  «…прочитал УЛИТКА» одним файлом не записать. */
const PRAISE_KEY = 'molodectiprochital';
const PRAISE_WORD_GAP_MS = 150; // пауза между похвалой и повтором слова
const STAR_SFX_DELAY = 200; // playSfx('star') после win
const INTRO_SPEECH_DELAY = 300; // «Собери слово …» после раздачи
const WIN_STARS = 1; // награда за слово (ребаланс 2026-11-13, было 2)

// Заглушка РСЯ - только портрет телефона (волна zaitsev-rsy, 2026-11-18).
// Выключатель планшетов в портрете (728×90 / 468×60), по умолчанию false
// - как в build-word/build-sentence. true = планшеты тоже получают полосу.
const INCLUDE_TABLET_PORTRAIT = false;

// Карточка ×2 и в портрете планшета (768×1024). По умолчанию false - планшет
// в портрете входит в ×2 (карточку увеличиваем, как на десктопе/ландшафте);
// true - оставить планшетный портрет с базовой карточкой. (Волна 2026-11-18.)
const KEEP_TABLET_PORTRAIT_TOO = false;

// Праздничный «диско»-фон собранного слова (как в game/missing-letter): 5 кругов,
// оборот 360° за 1200 мс. Цвета - токены (accentBlue/accentPurple/accentGold/
// accentGreen, 5-й повтор - как в game).
const DISCO_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
] as const;

// ─── Слот ─────────────────────────────────────────────────
// Компонент вынесен в components/zaitsev/Slot.tsx: цветной tint-фон,
// круг-индикатор склада, номер, нижняя полоса, пульс «сюда кладём».

// ─── Экран ─────────────────────────────────────────────────
export default function ZaitsevCubesScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();
  /** reduceMotion в стабильных колбэках (без пересоздания) */
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;

  // ─── Состояние ─────────────────────────────────────────
  const [round, setRound] = useState<ZaitsevRound | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [winVisible, setWinVisible] = useState(false);
  const [wrong, setWrong] = useState({ id: 0, token: 0 });
  const [hintCubId, setHintCubId] = useState<number | null>(null);
  const [hintSlotIndex, setHintSlotIndex] = useState<number | null>(null);
  /** Номер слова в сессии (1-based) - каждое 5-е золотое */
  const [sessionWordNum, setSessionWordNum] = useState(0);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  /** Диско-фон собранного слова: общий DiscoBackdrop, снимает себя по onDone */
  const [discoOn, setDiscoOn] = useState(false);
  /** Летящий/тащимый кубик: позиция в координатах корневого View */
  const [drag, setDrag] = useState<{ id: number; left: number; top: number; size: number } | null>(null);
  /** Первая игра в жизни: easy-слово, 1 контрастный дистрактор, без 💡/🔄 */
  const [onboarding, setOnboarding] = useState(false);
  /** Прогресс прочитан - до этого не рисуем раунд (без прыжка раскладки) */
  const [progressLoaded, setProgressLoaded] = useState(false);
  /** Ключ раздачи - раскладка считается раз на раунд */
  const [roundKey, setRoundKey] = useState(0);
  const [mascotSad, setMascotSad] = useState(false);
  /** Уровень, открытый последней победой (показываем на карточке «Далее») */
  const [levelUpTo, setLevelUpTo] = useState<ZaitsevLevel | null>(null);

  // ─── Синхронные зеркала (правило реф-состояния) ────────
  const roundRef = useRef<ZaitsevRound | null>(null);
  const celebratingRef = useRef(false);
  const flyingRef = useRef(false);
  const onboardingRef = useRef(false);
  const levelRef = useRef<ZaitsevLevel>(1);
  const wrongStreakRef = useRef(0);
  /** Последние 3 слова - чтобы не повторялись подряд */
  const recentRef = useRef<string[]>([]);
  /** Кубиков в раунде на момент раздачи (для раскладки лотка) */
  const cubeCountRef = useRef(2);
  /** Исходный набор кубиков раунда - ряды лотка строятся по нему (см. trayRowsArr) */
  const initialCubesRef = useRef<ZaitsevRound['cubes']>([]);
  const mascotSadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Shared values drag/полёта (один жест за раз) ──────
  const dragLock = useSharedValue(-1); // id тащимого кубика, -1 - свободно
  const dragTX = useSharedValue(0);
  const dragTY = useSharedValue(0);
  const dragScale = useSharedValue(1);
  /** JS-зеркало блокировки */
  const dragLockJsRef = useRef(-1);
  /** Кубик, для которого drop уже принял решение - finalize не мешает */
  const dropTokenRef = useRef(-1);
  /** Стартовые координаты кубика (хост) в окне */
  const cubeStartRef = useRef<{ id: number; x: number; y: number; w: number } | null>(null);

  // ─── Измерения ─────────────────────────────────────────
  const rootRef = useRef<View>(null);
  const slotsRowRef = useRef<View>(null);
  const rowWinRef = useRef<{ x: number; y: number } | null>(null);
  /**
   * Реальные центры слотов в координатах окна, измеряются на onDragBegin.
   * Формула «row.left + i * slotStride» предполагает прижатие слотов к левому
   * краю, а slotsRow центрирует содержимое (justifyContent: 'center') - при
   * любых отступах/рамках ряда расчёт уезжает мимо. Измерение надёжнее.
   */
  const slotCentersRef = useRef<{ x: number; y: number }[]>([]);
  const cubeViewsRef = useRef<Record<number, Measurable | null>>({});
  const slotRefs = useRef<Record<number, View | null>>({});

  const registerCubeView = useCallback((id: number, el: Measurable | null) => {
    cubeViewsRef.current[id] = el;
  }, []);

  /**
   * Сообщить об отсутствующей mp3 (TTS-подмены в экране нет - решение владельца:
   * голос = только записи). Предупреждение видно лишь в DEV и врёт при
   * выключенном тумблере «Включить озвучку» - это осознанно (паттерн memory.tsx).
   */
  const reportMissingVoice = useCallback(
    (kind: 'word' | 'syllable' | 'action' | 'verse', key: string) => {
      if (__DEV__) console.warn(`[zaitsev] нет mp3: ${kind}/${key}`);
    },
    [],
  );

  /** Голосовая склейка задания раунда - отменяется при уходе/смене слова */
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);

  const resetMascotSad = useCallback(() => {
    if (mascotSadTimerRef.current) {
      clearTimeout(mascotSadTimerRef.current);
      mascotSadTimerRef.current = null;
    }
    setMascotSad(false);
  }, []);

  // ─── Раскладка ─────────────────────────────────────────
  const paddingH = r.padding;
  // Воздух в шапке (волна 2026-11-16, паттерн memory/game/missing-letter):
  // полоса шапки начиналась с y=0 без внутреннего паддинга и равнялась
  // высоте кнопки - «Назад»/«Музыка» заполняли её целиком и прилепали к
  // верхнему краю. Теперь воздух сверху и снизу, кнопки центрированы.
  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  // ─── Заглушка РСЯ внизу (волна zaitsev-rsy, 2026-11-18) ───
  // ТОЛЬКО портрет телефона (INCLUDE_TABLET_PORTRAIT - выключатель планшетов,
  // по умолчанию false как в build-word/build-sentence). Ландшафт (и телефона,
  // и планшета) и десктоп исключены. Полоса - sibling снизу, место занято
  // всегда: при подключении реального SDK контент не прыгнет.
  // «Планшет» на вебе нельзя брать из `r.isTablet` (там deviceType всегда
  // 'web') - по геометрии окна, как в match3/memory/missing-letter.
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const tabletViewport =
    r.isTablet || (r.isWeb && Math.min(r.width, r.height) > 600 && r.width < 1400);
  const tabletPortrait = tabletViewport && r.height > r.width;
  const subscriptionActive = useSubscriptionActive();
  // Планшеты и десктоп вне Яндекс Игр: РСЯ-полоса снизу (телефоны - только портрет).
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsyShown = isRsySurfaceEnabled() && ((INCLUDE_TABLET_PORTRAIT ? portraitPhone || tabletPortrait : portraitPhone) || desktopRsy);
  // Размеры блока: адаптивный слот - телефон 320×50/320×100,
  // планшет/десктоп 728×90 → 970×90 на широких окнах (468×60 в узком окне).
  const rsySize = adaptiveRsySize(r, portraitPhone);
  const rsyAreaH = rsyShown ? BANNER_SAFE_GAP + rsySize.height : 0;
  // Баннер платформы - только веб без телефона; при показанной РСЯ-полосе
  // не рисуется вовсе (дублей нет, setBannerVisible лишний раз не дёргается).
  const bannerHeight = r.isWeb && !r.isMobilePhone && !subscriptionActive && !rsyShown ? 56 : 0;
  const availW = Math.min(r.width - paddingH * 2, 720); // веб: контент центрирован
  const availH = r.height - topBarH - bannerHeight - rsyAreaH - SIZES.paddingSm * 2;

  // ─── Карточка ×2 (волна 2026-11-18) ───
  // НЕ трогаем размер карточки только в мобильном портрете (по условию).
  // Планшет в портрете входит в ×2 - переключатель KEEP_TABLET_PORTRAIT_TOO
  // (по умолчанию false) возвращает старое поведение одной правкой.
  // «Планшет» на вебе - по геометрии окна (deviceType всегда 'web').
  const mobilePortrait = r.isMobilePhone && r.height > r.width;
  const keepSize = KEEP_TABLET_PORTRAIT_TOO
    ? mobilePortrait || (tabletViewport && r.height > r.width)
    : mobilePortrait;
  const bigCard = !keepSize;

  const nSlots = round ? round.slots.length : 2;
  // 2026-12-11 (QA-3, RuStore): замеры раскладки в logcat для отладки
  // лотка, уходящего за нижний край на S22.
  if (!r.isWeb) {
    console.log(
      `[zaitsev-cubes] layout: H=${r.height} W=${r.width} availH=${availH} availW=${availW} ` +
      `topBar=${topBarH} banner=${bannerHeight} rsy=${rsyAreaH}`,
    );
  }
  const layout = useMemo(
    () =>
      computeLayout(
        availW,
        // Хром карточки слова (паддинги 8×2, рамка 2×2, отступ до лотка r.s(12)):
        // без него бюджет занижен на ~32 dp и лоток уезжает за нижний край
        availH - (SIZES.paddingSm * 2 + 4 + r.s(12)),
        nSlots,
        // кубиков считаем по раздаче: постановки внутри раунда не меняют раскладку
        cubeCountRef.current,
        r,
        { bigCard },
      ),
    // примитивы - как в mosaic: `r` новый объект на каждый рендер
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [availW, availH, nSlots, roundKey, r.isSmall, r.isTablet, r.isWeb],
  );
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  // ─── Лоток: 1–3 ряда + «накиданность» кубиков ──────────
  /**
   * Ряды лотка. Число рядов и состав рядов фиксируются на РАЗДАЧЕ (по
   * initialCubesRef): поставленный кубик не удаляется из ряда, а заменяется
   * «призраком» (см. aliveIds в рендере). Поэтому при постановках кубики
   * гарантированно не двигаются и не перемонтируются (key и позиция в массиве
   * неизменны) - лоток не «перестраивается» после каждого успеха.
   */
  const trayRowsArr = useMemo(() => {
    const initial = initialCubesRef.current;
    if (initial.length === 0) return [];
    const rowCount = Math.max(1, layout.trayRows);
    const perRow = Math.max(1, Math.ceil(initial.length / rowCount));
    const arr: ZaitsevRound['cubes'][] = [];
    for (let i = 0; i < initial.length; i += perRow) {
      arr.push(initial.slice(i, i + perRow));
    }
    return arr;
    // начальный список меняется только с раздачей (roundKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey, layout.trayRows]);

  /** id кубиков, ещё стоящих в лотке (поставленные → «призрак»-placeholder) */
  const aliveIds = useMemo(() => new Set((round?.cubes ?? []).map((c) => c.id)), [round]);

  /**
   * Постоянный сдвиг/поворот каждого кубика (хеш по id, детерминированный):
   * при перерисовках - например, когда другой кубик летит в слот - кубики не
   * дёргаются. «Накиданы, как настоящие кубики на столе», а не ровная полка.
   */
  const cubeOffsets = useMemo(() => {
    const m: Record<number, { dx: number; dy: number; rot: number }> = {};
    (round?.cubes ?? []).forEach((c) => {
      const seed = c.id * 9301 + 49297;
      m[c.id] = {
        dx: ((seed % 100) / 100 - 0.5) * 12, // −6..+6 px
        dy: ((seed % 63) / 63 - 0.5) * 8, // −4..+4 px
        rot: ((seed % 41) / 41 - 0.5) * 6, // −3..+3°
      };
    });
    return m;
  }, [round]);

  // ─── Завершить drag: летящий кубик убрать, блокировки снять ──
  const endDrag = useCallback(() => {
    dragLock.value = -1;
    dragLockJsRef.current = -1;
    dropTokenRef.current = -1;
    cubeStartRef.current = null;
    slotCentersRef.current = [];
    dragTX.value = 0;
    dragTY.value = 0;
    dragScale.value = 1;
    setDrag(null);
  }, [dragLock, dragTX, dragTY, dragScale]);

  // ─── Победа ────────────────────────────────────────────
  const handleWin = useCallback(() => {
    ymGameWin();
    celebratingRef.current = true;
    setCelebrating(true);
    const winWord = roundRef.current?.word;
    if (!winWord) return;

    playSfx('win');
    // Отчёт родителю: слово из складов собрано - первая буква слова (2026-12-09)
    void reportLetterAnswer(winWord.text.charAt(0), true);
    schedule(() => playSfx('star'), STAR_SFX_DELAY);
    setConfettiTrigger((c) => c + 1);
    // Диско-фон победы (как в game): общий слой за контентом, снимает себя
    // по onDone (1200 мс; reduceMotion - статичный слой 400 мс). Поверх
    // существующей золотой рамки золотого слова - разные слои, не конфликтуют.
    setDiscoOn(true);

    // Методика Зайцева: победное слово - по слогам, затем целиком, затем
    // похвала. Цепочка стартует после короткого хвоста последнего склада
    // (commitPlacement уже произнёс слово целиком) - WIN_SPEECH_DELAY.
    // Все шаги - записями (slogi/ → bukvi/ для одинарных гласных, bukvi/words/,
    // actions/); нет записи - тишина + DEV-репорт, TTS не подменяет.
    const syls = winWord.syllables.map((s) => s.text);
    let delay = WIN_SPEECH_DELAY;
    syls.forEach((s) => {
      schedule(() => {
        Speech.stop();
        void playSyllableSound(s.toLowerCase()).then((played) => {
          if (!played) reportMissingVoice('syllable', s.toLowerCase());
        });
      }, delay);
      delay += SYL_SFX_STEP_MS;
    });
    schedule(() => {
      Speech.stop();
      stopWordSound();
      void playWordSound(winWord.text.toLowerCase()).then((played) => {
        if (!played) reportMissingVoice('word', winWord.text.toLowerCase());
      });
    }, delay + SYL_WORD_GAP_MS);
    // Похвала: «Молодец! Ты прочитал!» файлом, затем (после фактической
    // длительности записи) слово ещё раз - так фраза звучит цельно и с именем
    // слова, хотя одной записью динамическое слово не сделать.
    const praiseAt = delay + SYL_WORD_GAP_MS + PRAISE_DELAY_MS;
    schedule(() => {
      Speech.stop();
      stopActionSound();
      void playActionSound(PRAISE_KEY).then((played) => {
        if (!played) reportMissingVoice('action', PRAISE_KEY);
      });
    }, praiseAt);
    schedule(() => {
      stopWordSound();
      void playWordSound(winWord.text.toLowerCase()).then((played) => {
        if (!played) reportMissingVoice('word', winWord.text.toLowerCase());
      });
    }, praiseAt + (ACTION_DURATIONS_MS[PRAISE_KEY] ?? 1000) + PRAISE_WORD_GAP_MS);
    // Карточка победы - после похвалы (не перекрывает её)
    schedule(() => setWinVisible(true), praiseAt);

    // Первая победа открывает полные элементы управления (💡/🔄)
    onboardingRef.current = false;
    setOnboarding(false);

    (async () => {
      // Награды пишутся в AsyncStorage, UI-счётчики шапки удалены
      // (волна 2026-11-16): звёзды/рекорд читают трофеи и меню, не шапка.
      await addStars(WIN_STARS);
      petScene('zaitsev-cubes', winWord.text);
      await incrementBestScore('zaitsevWords', 1);
      const res = await recordZaitsevWin(winWord.text);
      if (res.leveledUp && res.nextLevel !== levelRef.current) {
        setLevelUpTo(res.nextLevel);
      } else {
        setLevelUpTo(null);
      }
      levelRef.current = res.nextLevel;
    })();
  }, [reportMissingVoice, schedule]);

  /** Кубик встал в слот (общее для drag-snap и тапа) */
  const commitPlacement = useCallback(
    (id: number, slotIndex: number) => {
      const st = roundRef.current;
      if (!st) return;
      const cube = st.cubes.find((c) => c.id === id);
      if (!cube) {
        endDrag();
        return;
      }
      flyingRef.current = false;
      // Успех - серия промахов завершена: маскот не должен грустить «по старым»
      // ошибкам (сброс до расчёта следующей серии)
      wrongStreakRef.current = 0;
      resetMascotSad();
      const slots = st.slots.map((p, i) => (i === slotIndex ? cube.syl : p));
      const next: ZaitsevRound = { word: st.word, slots, cubes: st.cubes.filter((c) => c.id !== id) };
      roundRef.current = next;
      setRound(next);
      endDrag();
      playSfx('correct');
      Speech.stop();
      stopSyllableSound();
      // Озвучиваем ТОЛЬКО текущий слог. Раньше проигрывались все собранные
      // подряд, ребёнок слышал «у-лит» вместо «лит». Методика Зайцева - слог
      // как единица, не накопление.
      // Полное слово - отдельное событие (сборка завершена): слово целиком,
      // похвала - в handleWin.
      const filledCount = slots.filter((s) => s !== null).length;
      if (filledCount === slots.length) {
        stopWordSound();
        void playWordSound(st.word.text.toLowerCase()).then((played) => {
          if (!played) reportMissingVoice('word', st.word.text.toLowerCase());
        });
      } else {
        void playSyllableSound(cube.syl.text.toLowerCase()).then((played) => {
          if (!played) reportMissingVoice('syllable', cube.syl.text.toLowerCase());
        });
      }
      if (slots.every((p) => p !== null)) {
        handleWin();
      }
    },
    [endDrag, handleWin, reportMissingVoice, resetMascotSad],
  );

  /** Мягкий возврат кубика в лоток (промах - звук «клик», не «ошибка») */
  const returnHome = useCallback(
    (id: number, softSound: boolean) => {
      if (dragLockJsRef.current !== id) return;
      if (softSound) playSfx('click');
      dropTokenRef.current = id;
      if (reduceMotionRef.current) {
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
    [dragTX, dragTY, dragScale, endDrag, schedule],
  );

  /** Отмена жеста без onEnd (системный перехват) - вернуть домой без звука */
  const onDragFinalize = useCallback(
    (id: number) => {
      if (dropTokenRef.current === id) return; // onDrop уже в деле
      returnHome(id, false);
    },
    [returnHome],
  );

  /** Захват кубика: измеряем кубик, корень, ряд слотов и центры самих слотов */
  const onDragBegin = useCallback((id: number) => {
    if (celebratingRef.current || flyingRef.current) return;
    dragLockJsRef.current = id;
    Haptics.selectionAsync().catch(() => {});
    dropTokenRef.current = -1;
    cubeStartRef.current = null;

    // Центры слотов - измерением (justifyContent: 'center' у ряда, формулой
    // от левого края не считается; см. slotCentersRef)
    const st = roundRef.current;
    if (st) {
      const slotCenters: { x: number; y: number }[] = [];
      st.slots.forEach((_, i) => {
        const el = slotRefs.current[i];
        if (!el) return;
        el.measureInWindow((sx, sy, sw, sh) => {
          slotCenters[i] = { x: sx + sw / 2, y: sy + sh / 2 };
        });
      });
      slotCentersRef.current = slotCenters;
    }

    const host = cubeViewsRef.current[id];
    const root = rootRef.current;
    const row = slotsRowRef.current;
    if (!host || !root || !row) return; // измерять нечем - drop вернёт домой мягко
    row.measureInWindow((bx, by) => {
      rowWinRef.current = { x: bx, y: by };
    });
    root.measureInWindow((rx, ry) => {
      host.measureInWindow((px, py, pw) => {
        if (dragLockJsRef.current !== id) return; // к этому времени уже отпустили
        cubeStartRef.current = { id, x: px, y: py, w: pw };
        setDrag({ id, left: px - rx, top: py - ry, size: pw });
      });
    });
  }, []);

  /** Отпустил: ближайший ПУСТОЙ слот; склад совпал - snap, иначе - возврат */
  const onDragDrop = useCallback(
    (id: number, tx: number, ty: number) => {
      const start = cubeStartRef.current;
      const row = rowWinRef.current;
      const st = roundRef.current;
      if (!start || start.id !== id || !row || !st) {
        returnHome(id, false);
        return;
      }
      const cube = st.cubes.find((c) => c.id === id);
      if (!cube) {
        returnHome(id, false);
        return;
      }
      // центр летящего кубика в координатах окна (хост - квадрат: h = w)
      const cx = start.x + start.w / 2 + tx;
      const cy = start.y + start.w / 2 + ty;

      const { slotSize, slotStride } = layoutRef.current;
      // центры пустых слотов: сначала измеренные на onDragBegin (ряд
      // центрирует содержимое), при отсутствии измерений - формула от левого
      // края ряда (прежнее поведение)
      const centers = slotCentersRef.current;
      const centerFor = (i: number): { x: number; y: number } => {
        const m = centers[i];
        if (m) return m;
        return {
          x: row.x + i * slotStride + slotSize / 2,
          y: row.y + slotSize / 2,
        };
      };
      let bestIdx = -1;
      let bestDist = Number.POSITIVE_INFINITY;
      let bestCenter: { x: number; y: number } | null = null;
      for (let i = 0; i < st.slots.length; i++) {
        if (st.slots[i] !== null) continue;
        const center = centerFor(i);
        const d = Math.hypot(center.x - cx, center.y - cy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
          bestCenter = center;
        }
      }

      if (
        bestIdx >= 0 &&
        bestCenter &&
        bestDist < slotSize * SNAP_THRESHOLD &&
        st.word.syllables[bestIdx].text === cube.syl.text
      ) {
        // Попадание: snap к измеренному центру слота, масштаб передней грани → slotSize
        dropTokenRef.current = id;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        const targetTx = bestCenter.x - (start.x + start.w / 2);
        const targetTy = bestCenter.y - (start.y + start.w / 2);
        const targetScale = slotSize / layoutRef.current.cubeSize;
        const dur = reduceMotionRef.current ? SNAP_MS_REDUCED : SNAP_MS;
        const ease = Easing.out(Easing.cubic);
        dragTX.value = withTiming(targetTx, { duration: dur, easing: ease });
        dragTY.value = withTiming(targetTy, { duration: dur, easing: ease });
        dragScale.value = withTiming(targetScale, { duration: dur, easing: ease });
        schedule(() => {
          if (dropTokenRef.current === id) commitPlacement(id, bestIdx);
        }, dur + 20);
        return;
      }

      returnHome(id, true);
    },
    [commitPlacement, returnHome, schedule, dragTX, dragTY, dragScale],
  );

  /** Полёт кубика после тапа (fallback для малышей) - тот же оверлей */
  const startFlight = useCallback(
    (cubeId: number, slotIndex: number) => {
      if (flyingRef.current) return;
      const root = rootRef.current;
      const host = cubeViewsRef.current[cubeId];
      const slot = slotRefs.current[slotIndex];
      if (!root || !host || !slot || reduceMotionRef.current) {
        commitPlacement(cubeId, slotIndex);
        return;
      }
      flyingRef.current = true;
      dragLock.value = cubeId;
      dragLockJsRef.current = cubeId;
      dropTokenRef.current = -1;
      // Страховка (как в build-word): если измерение не состоится, flyingRef
      // «залипнет» и все тапы заблокируются - добиваем placement принудительно
      schedule(() => {
        if (flyingRef.current) commitPlacement(cubeId, slotIndex);
      }, FLIGHT_MS + 500);
      root.measureInWindow((rx, ry) => {
        host.measureInWindow((px, py, pw) => {
          if (dragLockJsRef.current !== cubeId) return;
          cubeStartRef.current = { id: cubeId, x: px, y: py, w: pw };
          setDrag({ id: cubeId, left: px - rx, top: py - ry, size: pw });
          slot.measureInWindow((sx, sy, sw, sh) => {
            if (dragLockJsRef.current !== cubeId) return;
            if (!flyingRef.current) return;
            dropTokenRef.current = cubeId;
            const targetTx = sx + sw / 2 - (px + pw / 2);
            const targetTy = sy + sh / 2 - (py + pw / 2);
            const targetScale = layoutRef.current.slotSize / layoutRef.current.cubeSize;
            dragTX.value = withTiming(targetTx, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) });
            dragTY.value = withTiming(targetTy, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) });
            dragScale.value = withTiming(targetScale, { duration: FLIGHT_MS, easing: Easing.out(Easing.cubic) });
            schedule(() => {
              if (dropTokenRef.current === cubeId) commitPlacement(cubeId, slotIndex);
            }, FLIGHT_MS + 20);
          });
        });
      });
    },
    [commitPlacement, schedule, dragLock, dragTX, dragTY, dragScale],
  );

  /** Тап по кубику в лотке: правильный - летит в первый подходящий слот, иначе - тряска */
  const handleCubeTap = useCallback(
    (cubeId: number) => {
      if (celebratingRef.current || flyingRef.current) return;
      const st = roundRef.current;
      if (!st) return;
      const cube = st.cubes.find((c) => c.id === cubeId);
      if (!cube) return;
      const firstEmpty = st.slots.findIndex((p) => p === null);
      if (firstEmpty === -1) return;
      resetMascotSad();

      if (st.word.syllables[firstEmpty].text === cube.syl.text) {
        startFlight(cubeId, firstEmpty);
        return;
      }
      // Промах: мягкая реакция без словесного «Не так»
      wrongStreakRef.current += 1;
      playSfx('click');
      setWrong((prev) => ({ id: cubeId, token: prev.token + 1 }));
      if (wrongStreakRef.current >= 2) {
        // Маскот коротко грустит (800 мс) - без «ошибок» в звуке и речи
        if (mascotSadTimerRef.current) clearTimeout(mascotSadTimerRef.current);
        setMascotSad(true);
        mascotSadTimerRef.current = setTimeout(() => {
          mascotSadTimerRef.current = null;
          setMascotSad(false);
        }, 800);
      }
    },
    [resetMascotSad, startFlight],
  );

  /** Долгий тап по кубику - произнести склад (запись слота, обычный темп) */
  const handleCubeLongPress = useCallback(
    (cubeId: number) => {
      if (celebratingRef.current || flyingRef.current) return;
      const cube = roundRef.current?.cubes.find((c) => c.id === cubeId);
      if (!cube) return;
      Speech.stop();
      stopSyllableSound();
      // Замедленных записей слогов нет (slogi/ - один темп), поэтому «медленно»
      // больше не растягивается: играет обычная запись склада. Если понадобится
      // медленный темп - отдельная папка slogi_slow/ (P2 в аудите).
      void playSyllableSound(cube.syl.text.toLowerCase()).then((played) => {
        if (!played) reportMissingVoice('syllable', cube.syl.text.toLowerCase());
      });
    },
    [reportMissingVoice],
  );

  // ─── Раздача ───────────────────────────────────────────
  const applyRound = useCallback(
    (nextWord: ZaitsevWord, distractorCount?: number) => {
      clearAll();
      // Новая раздача - старый голос не должен дочитываться поверх неё:
      // склейка задания, слоги, слово, фраза, TTS (каналы независимы).
      taskVoiceRef.current?.cancel();
      taskVoiceRef.current = null;
      Speech.stop();
      stopActionSound();
      stopSyllableSound();
      stopWordSound();
      celebratingRef.current = false;
      wrongStreakRef.current = 0;
      flyingRef.current = false;
      dropTokenRef.current = -1;
      cubeStartRef.current = null;
      dragLock.value = -1;
      dragLockJsRef.current = -1;
      dragTX.value = 0;
      dragTY.value = 0;
      dragScale.value = 1;
      const fresh = makeZaitsevRound(nextWord, levelRef.current, distractorCount);
      cubeCountRef.current = fresh.cubes.length;
      initialCubesRef.current = fresh.cubes;
      roundRef.current = fresh;
      recentRef.current = [nextWord.text, ...recentRef.current.filter((t) => t !== nextWord.text)].slice(0, 3);
      setRound(fresh);
      setRoundKey((k) => k + 1);
      setSessionWordNum((n) => n + 1);
      setCelebrating(false);
      setWinVisible(false);
      setWrong({ id: 0, token: 0 });
      setHintCubId(null);
      setHintSlotIndex(null);
      setDrag(null);
      setLevelUpTo(null);
    },
    [clearAll, dragLock, dragTX, dragTY, dragScale],
  );

  /** Следующее слово: случайное, без повтора текущего и последних трёх */
  const pickNextWord = useCallback((): ZaitsevWord => {
    const pool = onboardingRef.current ? ZAITSEV_WORDS_EASY : ZAITSEV_WORDS;
    const avoid = new Set([roundRef.current?.word.text ?? '', ...recentRef.current]);
    let candidates = pool.filter((w) => !avoid.has(w.text));
    if (candidates.length === 0) candidates = pool.filter((w) => w.text !== roundRef.current?.word.text);
    if (candidates.length === 0) candidates = [...pool];
    return candidates[Math.floor(Math.random() * candidates.length)];
  }, []);

  const dealNext = useCallback(() => {
    applyRound(pickNextWord());
  }, [applyRound, pickNextWord]);

  // ─── Прогресс + онбординг при входе (как в mosaic) ─────
  useFocusEffect(
    useCallback(() => {
      preloadForRoute('zaitsev-cubes');
      refreshSoundSettings();
      let alive = true;
      (async () => {
        const progress = await loadZaitsevProgress();
        if (!alive) return;
        levelRef.current = progress.level;
        // Онбординг: играем впервые (или прогресс стёрт родителем)
        const firstGame = !progress.seen && progress.collected.length === 0;
        onboardingRef.current = firstGame;
        setOnboarding(firstGame);
        // Первый вход / возврат после празднования - всегда новое слово
        const pool = firstGame ? ZAITSEV_WORDS_EASY : ZAITSEV_WORDS;
        const first = pool[Math.floor(Math.random() * pool.length)];
        recentRef.current = [first.text];
        applyRound(first, firstGame ? 1 : undefined);
        setProgressLoaded(true);
      })();
      return () => {
        alive = false;
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        Speech.stop();
        stopActionSound();
        stopSyllableSound();
        stopWordSound();
        stopVerseZaitsevSound();
        clearAll();
        // Диско-фон победы не «доигрывает» за экраном (паттерн game)
        setDiscoOn(false);
        // Ушли в середине drag/полёта - снять блокировки, иначе кубики «залипнут»
        dragLock.value = -1;
        dragLockJsRef.current = -1;
        dropTokenRef.current = -1;
        cubeStartRef.current = null;
        slotCentersRef.current = [];
        dragTX.value = 0;
        dragTY.value = 0;
        dragScale.value = 1;
        flyingRef.current = false;
        setDrag(null);
        setWinVisible(false);
        setHintCubId(null);
        setHintSlotIndex(null);
        celebratingRef.current = false;
        resetMascotSad();
      };
    }, [applyRound, clearAll, dragLock, dragTX, dragTY, dragScale, resetMascotSad]),
  );

  // Озвучка задания в начале раунда: «Собери слово!» + слово - обе записи
  // (actions/ + bukvi/words/), склейка через playVoiceSequence: гейт «первый тап»
  // и отмена предыдущей склейки уже внутри. TTS в экране больше нет.
  const wordText = round?.word.text;
  useEffect(() => {
    if (!wordText) return;
    schedule(() => {
      // prefetch-монтирование (web) - старт молча; настоящий вход монтирует
      // экран заново и сообщение прозвучит.
      if (!hasUserGesture()) return;
      taskVoiceRef.current?.cancel();
      Speech.stop();
      stopActionSound();
      stopSyllableSound();
      stopWordSound();
      taskVoiceRef.current = playVoiceSequence([
        { kind: 'action', key: 'soberislovo' },
        { kind: 'word', word: wordText },
      ]);
    }, INTRO_SPEECH_DELAY);
  }, [wordText, schedule]);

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

  // Золотое слово (каждое 5-е): рамка «дышит» (как в build-word)
  const golden = sessionWordNum > 0 && sessionWordNum % 5 === 0;
  const goldPulse = useSharedValue(0);
  useEffect(() => {
    if (!golden || reduceMotion) {
      cancelAnimation(goldPulse);
      goldPulse.value = 0;
      return;
    }
    goldPulse.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
    return () => cancelAnimation(goldPulse);
  }, [golden, reduceMotion, goldPulse]);
  const goldBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(goldPulse.value, [0, 1], [APP_THEME.accentGold, APP_THEME.goldBright]),
  }));

  // Пустой лоток при победе: плавно растворяется (round.cubes опустел),
  // чтобы перед карточкой победы не оставалось «провала» в макете
  const trayFade = useSharedValue(1);
  useEffect(() => {
    const empty = round?.cubes.length === 0;
    trayFade.value = withTiming(empty ? 0 : 1, {
      duration: reduceMotion ? 0 : 250,
    });
  }, [round?.cubes.length, reduceMotion, trayFade]);
  const trayFadeStyle = useAnimatedStyle(() => ({ opacity: trayFade.value }));

  /** 💡 - подсветить кубик для ПЕРВОГО пустого слота и сам слот */
  const handleHint = useCallback(() => {
    if (celebratingRef.current || flyingRef.current || dragLockJsRef.current >= 0) return;
    const st = roundRef.current;
    if (!st) return;
    // Подсказка ведёт к первому пустому слоту (nextEmptyIndex), не к случайному.
    // Раньше при нескольких пустых слотах могла подсказать последний (или
    // средний), путая ребёнка: он видел «мыш → слот 3», хотя ставить надо в 1-й.
    const emptySlot = st.slots.findIndex((p) => p === null);
    if (emptySlot === -1) return; // нечего подсказывать
    const correctText = st.word.syllables[emptySlot].text;
    const pick = st.cubes.find((c) => c.syl.text === correctText);
    if (!pick) return; // кубика нужного склада нет в лотке (не должно быть)
    const slotIdx = emptySlot;
    if (__DEV__) console.log('[zaitsev] hint → slot', emptySlot, 'cube', pick.syl.text);
    playSfx('click');
    Speech.stop();
    stopActionSound();
    void playActionSound('etotkubiksuda').then((played) => {
      if (!played) reportMissingVoice('action', 'etotkubiksuda');
    });
    setHintCubId(pick.id);
    setHintSlotIndex(slotIdx);
    schedule(() => {
      setHintCubId((prev) => (prev === pick.id ? null : prev));
      setHintSlotIndex((prev) => (prev === slotIdx ? null : prev));
    }, HINT_MS);
  }, [reportMissingVoice, schedule]);

  /** 🔄 - новое слово без наград (ребёнок застрял) */
  const handleSkip = useCallback(() => {
    if (celebratingRef.current || dragLockJsRef.current >= 0) return;
    playSfx('click');
    Speech.stop();
    dealNext();
  }, [dealNext]);

  /** Тап по карточке - услышать слово ещё раз (запись из bukvi/words/) */
  const handleWordPress = useCallback(() => {
    if (celebratingRef.current || !wordText) return;
    Speech.stop();
    stopWordSound();
    void playWordSound(wordText).then((played) => {
      if (!played) reportMissingVoice('word', wordText.toLowerCase());
    });
  }, [reportMissingVoice, wordText]);

  /** «Далее» на карточке победы */
  const handleNext = useCallback(() => {
    playSfx('click');
    Speech.stop();
    stopWordSound();
    // Стих мог ещё дочитываться - новая раздача его не должна слышать
    stopVerseZaitsevSound();
    dealNext();
  }, [dealNext]);

  /**
   * «🎵 Стих» - прочитать стих, не закрывая карточку победы.
   *
   * Играет запись из styhi_zaitsev/ (verseZaitsevAudio.ts): стихи zaitsevData.ts
   * отличаются от buildWords.ts (12 из 13 - другие двустишия, «кот» в
   * build-word отсутствует), поэтому styhi_words/ (verseAudio.ts) на этом
   * экране НЕ используется. Нет записи - тишина + DEV-репорт, TTS-подмены нет
   * (решение владельца «голос = записи»).
   */
  const handleVersePress = useCallback(() => {
    const w = roundRef.current?.word;
    if (!w || !w.verse) return;
    playSfx('click');
    Speech.stop();
    stopSyllableSound();
    stopWordSound();
    stopActionSound();
    stopVerseZaitsevSound();
    void playVerseZaitsevSound(w.text).then((played) => {
      if (!played) reportMissingVoice('verse', w.text);
    });
  }, [reportMissingVoice]);

  /** Тап по картинке победы - услышать слово ещё раз (запись из bukvi/words/) */
  const handleWinWordRepeat = useCallback(() => {
    const w = roundRef.current?.word;
    if (!w) return;
    Speech.stop();
    stopWordSound();
    void playWordSound(w.text.toLowerCase()).then((played) => {
      if (!played) reportMissingVoice('word', w.text.toLowerCase());
    });
  }, [reportMissingVoice]);

  // ─── Shared values → стили оверлея ─────────────────────
  // translate - на слое во весь экран; scale - на боксе кубика (как в mosaic)
  const flyTranslateStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dragTX.value }, { translateY: dragTY.value }],
  }));
  const flyScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: dragScale.value }],
  }));

  // ─── Адаптивные значения шапки ─────────────────────────
  const btnSize = topBarBtnH;
  /** Иконки 💡/🔄: доля кнопки, lineHeight ≥ fontSize (эмодзи не «прилипает») */
  const headerIconSize = r.s(r.isSmall ? 20 : 24);
  const canFitSide = r.width >= 360;
  const winImageSize = Math.max(96, Math.min(availW * 0.5, availH * 0.55, availH - r.s(180)));

  // ─── Модалка победы: потолки от вьюпорта (волна 2026-11-18) ───
  // modalW/modalMaxH - потолок, не фикс: карточка победы не может быть шире
  // вьюпорта минус паддинги (прецедент build-sentence: на web r.padding = 24,
  // фиксы шире контейнера вылетали). modalMaxH - не выше вьюпорта.
  // mobilePortrait объявлен в блоке раскладки (используется и там, и здесь).
  const modalW = Math.min(r.width - 2 * r.padding, r.isMobilePhone ? 560 : 720);
  const modalMaxH = r.height - 2 * SIZES.paddingLg;
  // Потолок области прокрутки: минус вертикальный хром карточки (паддинги
  // paddingMd сверху и снизу + золотая рамка 3×2). Контент, который не влезает
  // (низкие ландшафты, длинные подписи уровня), скроллится внутри карточки.
  const winScrollMaxH = Math.max(120, modalMaxH - SIZES.paddingMd * 2 - 6);
  // Строковая раскладка «картинка | инфо» - только там, где колонка инфо
  // гарантированно влезает: ландшафт и десктоп/планшет. В портрете телефона
  // шириной ≥ 360 (375/390) строка не помещалась: колонка «инфо» вылетала за
  // вьюпорт вместе с кнопкой «Далее (уровень N) ➡» (воспроизведено на
  // 375×667: right кнопки 410.7 > 375) - там колонка, как на 320-м портрете.
  const winRow = canFitSide && !mobilePortrait;
  // Слово: кегль от ширины модалки (adjustsFontSizeToFit на web не работает,
  // прецедент build-sentence). На рабочих вьюпортах кап не срабатывает
  // (320×568 → 31, 1440×900 → 43 - как и было), включается на длинных словах
  // в узких модалках; перенос - numberOfLines 2.
  const winWordFont = Math.min(r.s(r.isSmall ? 26 : 36), Math.round(modalW * 0.115));
  const mascotPose: MascotPose = celebrating
    ? 'happy'
    : mascotSad
      ? 'sad'
      : onboarding
        ? 'hint'
        : hintCubId !== null
          ? 'hint'
          : 'idle';
  const mascotSize = r.s(r.isSmall ? 40 : 56);

  const word = round?.word ?? null;
  const nextEmptyIndex = round ? round.slots.findIndex((x) => x === null) : -1;
  const dragCube = drag ? round?.cubes.find((c) => c.id === drag.id) ?? null : null;
  // Прогресс сборки - только для a11y-лейбла ряда слотов (визуальный счётчик
  // «N из M» удалён 2026-11-18: ребёнок 2–7 не читает мелкие числа, ход сборки
  // и так виден по заполнению слотов; логика победы - по slots.every, не тут)
  const filledCount = round ? round.slots.filter((s) => s !== null).length : 0;
  const totalSlots = round?.slots.length ?? 0;

  return (
    <GestureHandlerRootView style={styles.root}>
      <ScreenBackground preset="zaitsevCubes">
        {/* Диско-фон собранного слова (как в game/missing-letter): первым
            ребёнком - за контентом, pointerEvents none (внутри компонента),
            тапы проходят насквозь. Снимает себя по onDone (1200 мс; reduceMotion
            - статичный слой 400 мс), cleanup фокуса тоже гасит. */}
        {discoOn && (
          <DiscoBackdrop
            colors={DISCO_COLORS}
            bounds={{ width: r.width, height: r.height }}
            reduceMotion={reduceMotion}
            onDone={() => setDiscoOn(false)}
          />
        )}
        <SafeAreaView style={styles.safeArea}>
          <View ref={rootRef} style={styles.rootView}>
            {/* Шапка: назад · 💡/🔄/музыка справа, центр пуст. Счётчики (звёзды /
                слов за игру / всего прочитано) удалены (волна 2026-11-16),
                название игры убрано (по решению владельца, как в build-word v3):
                данные продолжают писаться в AsyncStorage, UI их больше не
                показывает. */}
            <View
              style={[
                styles.topBar,
                {
                  height: topBarH,
                  paddingTop: topBarPadTop,
                  paddingBottom: r.s(6),
                  paddingHorizontal: paddingH,
                },
              ]}
            >
              <BackButton />

              <View style={styles.headerButtons}>
                {/* На онбординге подсказка и смена слова спрятаны (как в mosaic) */}
                {progressLoaded && !onboarding && (
                  <>
                    <TouchableOpacity
                      style={[styles.roundButton, { width: btnSize, height: btnSize, borderRadius: SIZES.radiusRound }]}
                      onPress={handleHint}
                      accessibilityRole="button"
                      accessibilityLabel="Подсказка - какой кубик куда"
                    >
                      <Text style={{ fontSize: headerIconSize, lineHeight: headerIconSize * 1.1 }}>💡</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.roundButton, { width: btnSize, height: btnSize, borderRadius: SIZES.radiusRound }]}
                      onPress={handleSkip}
                      accessibilityRole="button"
                      accessibilityLabel="Другое слово"
                    >
                      <Text style={{ fontSize: headerIconSize, lineHeight: headerIconSize * 1.1 }}>🔄</Text>
                    </TouchableOpacity>
                  </>
                )}

                <MusicButton hideOnPhone />
              </View>
            </View>

            {/* Контент - только после чтения прогресса (без прыжка раскладки) */}
            {round && word && progressLoaded && (
              <View style={[styles.content, { paddingHorizontal: paddingH, maxWidth: availW }]}>
                {/* Карточка: ЦЕЛОЕ слово + картинка; тап - услышать ещё раз */}
                <AttachedCat
                  source={require('../../assets/images/mascot-game/cat-peek-top-book-11.webp')}
                  ratio={180 / 126}
                  side="top"
                  offset={50}
                  delayMs={2400}
                  everyMs={12000}
                  showMs={2600}
                >
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleWordPress}
                  accessibilityRole="button"
                  accessibilityLabel={`Слово ${word.text}. Нажми, чтобы услышать ещё раз`}
                  style={[styles.card, { marginBottom: r.s(12) }, golden && { borderWidth: 3 }]}
                >
                  <Image
                    source={word.image}
                    style={{
                      width: layout.imageSize,
                      height: layout.imageSize,
                      borderRadius: SIZES.radiusMd,
                      // Подложка цветом в стиле: строка в placeholder ломается в Glide
                      backgroundColor: APP_THEME.surfaceMuted,
                    }}
                    contentFit="cover"
                    transition={200}
                  />
                  <View style={styles.cardWordRow}>
                    {/* Белая карточка → тёмный оттенок палитры букв (≥6:1, как в mosaic) */}
                    <Text
                      style={[
                        styles.cardWord,
                        {
                          fontSize: r.s(r.isSmall ? 22 : 28),
                          color: DEEP_LETTER_COLORS[word.text[0]] ?? APP_THEME.accentBlue,
                        },
                      ]}
                    >
                      {word.text}
                    </Text>
                    <Text style={{ fontSize: r.s(24) }}>{word.emoji}</Text>
                  </View>
                  {/* Золотой бейдж - картинка медали вместо эмодзи (часть G) */}
                  {golden && (
                    <View style={styles.goldTrophy} pointerEvents="none">
                      <CelebrateIcon
                        kind="medal"
                        size={r.s(r.isSmall ? 24 : 30)}
                        reduceMotion={reduceMotion}
                        animate="bounce"
                      />
                    </View>
                  )}
                  {/* Пульс золотой рамки - поверх статичной обводки (как в build-word) */}
                  {golden && (
                    <Reanimated.View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        { borderRadius: SIZES.radiusXl, borderWidth: 3 },
                        goldBorderStyle,
                      ]}
                    />
                  )}
                </TouchableOpacity>
                </AttachedCat>

                {/* Разделители: группа «слоты + кубики» центрируется в остатке
                    высоты под карточкой. Раньше space-between у content
                    растягивал оба зазора поровну: на планшетном портрете
                    768×1024 слоты висели в 278 px от карточки и в 283 px от
                    лотка («раскладка дышит»). Теперь слоты вплотную к лотку
                    (s(8)) и по центру остатка - на мобильном портрете позиции
                    слотов/кубиков почти не изменились (293→291/430→351). */}
                <View style={[styles.spacer, { maxHeight: r.isMobilePhone && r.width > r.height ? 60 : 160 }]} />

                {/* Слоты: ряд пустых ячеек по числу слогов; цвет = тип склада */}
                <View
                  ref={slotsRowRef}
                  style={[styles.slotsRow, { gap: layout.gap, marginBottom: layout.gap }]}
                  accessibilityLabel={`Собрано ${filledCount} из ${totalSlots} слогов`}
                >
                  {round.slots.map((p, i) => (
                    <Slot
                      key={`${roundKey}-${i}`}
                      kind={word.syllables[i].kind}
                      index={i + 1}
                      syllable={p}
                      isNext={i === nextEmptyIndex}
                      hinted={hintSlotIndex === i}
                      celebrating={celebrating}
                      size={layout.slotSize}
                      depth={layout.depth}
                      reduceMotion={reduceMotion}
                      slotRef={(el) => {
                        slotRefs.current[i] = el;
                      }}
                    />
                  ))}
                </View>

                {/* Лоток: 1–3 ряда, кубики «накиданы» со стабильным сдвигом;
                    при победе (лоток пуст) плавно растворяется */}
                <Reanimated.View style={[styles.trayWrap, trayFadeStyle]}>
                  <View style={[styles.tray, { gap: layout.gap, paddingVertical: layout.trayPad }]}>
                    {trayRowsArr.map((row, ri) => (
                      <View key={`${roundKey}-row${ri}`} style={[styles.trayRow, { gap: layout.gap }]}>
                        {row.map((cube) => {
                          const off = cubeOffsets[cube.id] ?? { dx: 0, dy: 0, rot: 0 };
                          // Поставленный кубик оставляет «призрак» (тот же размер
                          // и сдвиг, opacity 0.15): ряды лотка не схлопываются,
                          // остальные кубики стоят на местах
                          if (!aliveIds.has(cube.id)) {
                            const ghostColors = CUBE_COLORS[cube.syl.kind as SyllableKind];
                            return (
                              <View
                                key={`${roundKey}-ghost-${cube.id}`}
                                style={{
                                  opacity: 0.15,
                                  transform: [
                                    { translateX: off.dx },
                                    { translateY: off.dy },
                                    { rotate: `${reduceMotion ? 0 : off.rot}deg` },
                                  ],
                                }}
                              >
                                <View style={{ width: layout.cubeSize + layout.depth, height: layout.cubeSize + layout.depth }}>
                                  <View
                                    style={{
                                      position: 'absolute',
                                      left: 0,
                                      top: layout.depth,
                                      width: layout.cubeSize,
                                      height: layout.cubeSize,
                                      backgroundColor: ghostColors.bg,
                                    }}
                                  />
                                </View>
                              </View>
                            );
                          }
                          return (
                            <View
                              key={`${roundKey}-${cube.id}`}
                              style={{
                                opacity: drag?.id === cube.id ? 0 : 1,
                                transform: [
                                  { translateX: off.dx },
                                  { translateY: off.dy },
                                  // «Уменьшить движение» - без поворота, сдвиг остаётся
                                  { rotate: `${reduceMotion ? 0 : off.rot}deg` },
                                ],
                              }}
                              pointerEvents={drag?.id === cube.id ? 'none' : 'auto'}
                            >
                              <Cube
                                syllable={cube.syl}
                                size={layout.cubeSize}
                                cubeId={cube.id}
                                reduceMotion={reduceMotion}
                                dimmed={drag?.id === cube.id}
                                hinted={hintCubId === cube.id}
                                wrongToken={wrong.id === cube.id ? wrong.token : 0}
                                onPress={() => handleCubeTap(cube.id)}
                                onLongPress={() => handleCubeLongPress(cube.id)}
                                dragEnabled
                                dragLock={dragLock}
                                dragTX={dragTX}
                                dragTY={dragTY}
                                dragScale={dragScale}
                                onDragBegin={onDragBegin}
                                onDragDrop={onDragDrop}
                                onDragFinalize={onDragFinalize}
                                innerRef={(el) => {
                                  registerCubeView(cube.id, el);
                                }}
                              />
                            </View>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </Reanimated.View>

                {/* Нижний разделитель: пара (слоты + лоток) центрируется
                    в остатке высоты между карточкой и низом контента */}
                <View style={[styles.spacer, { maxHeight: r.isMobilePhone && r.width > r.height ? 60 : 160 }]} />
              </View>
            )}

            {/* Подсказка-текст на первой игре: «Перетащи кубики на место» */}
            {onboarding && round && (
              <Reanimated.View pointerEvents="none" style={[styles.onboardHint, onboardStyle]}>
                <View style={styles.onboardBubble}>
                  <Text style={[styles.onboardText, { fontSize: r.s(r.isSmall ? 15 : 21) }]}>
                    Перетащи кубики на место
                  </Text>
                </View>
              </Reanimated.View>
            )}

            {/* Маскот снизу-слева. Он абсолютом ВНУТРИ rootView (flex:1),
                а полоса РСЯ - sibling под rootView: дно rootView и так
                поднимается на rsyAreaH, доп.формула из memory не нужна
                (там маскот абсолютом на уровне всего экрана). На десктопе
                позиция не изменилась ни на px. */}
            <View pointerEvents="none" style={[styles.mascot, { left: r.s(8), bottom: bannerHeight + r.s(4) }]}>
              <Mascot pose={mascotPose} size={mascotSize} reduceMotion={reduceMotion} />
            </View>

            {/* Летящий кубик - оверлей поверх всего, следует за пальцем */}
            {drag && dragCube && (
              <Reanimated.View pointerEvents="none" style={[styles.flyLayer, flyTranslateStyle]}>
                <Reanimated.View
                  style={[
                    styles.flyCube,
                    { left: drag.left, top: drag.top, width: drag.size, height: drag.size },
                    flyScaleStyle,
                  ]}
                >
                  <Cube
                    syllable={dragCube.syl}
                    size={layout.cubeSize}
                    reduceMotion={reduceMotion}
                    entrance={false}
                    disabled
                    a11yRole="image"
                    accessibilityLabel={`Кубик ${dragCube.syl.text}`}
                  />
                </Reanimated.View>
              </Reanimated.View>
            )}
          </View>

          {/* Конфетти при победе (общий компонент из study) */}
          <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        {/* Skia-шлейф «волшебной пыли» за пальцем при перетаскивании (волна 3):
            только веб - на нативе слушателей window нет; pointerEvents none. */}
        {r.isWeb && <SkiaMagicTrail enabled={r.isWeb} />}

          {/* Баннер Яндекс-рекламы - только на вебе (как в других играх);
              на портрете с РСЯ-полосой не рисуется - дублей нет */}
          {r.isWeb && !r.isMobilePhone && !rsyShown && <AdBanner height={bannerHeight} />}

          {/* РСЯ-заглушка (портрет телефона): полоса - sibling снизу (не overlay),
              высота rsyAreaH вычтена из availH - при подключении реального SDK
              контент не прыгнет. Как в build-word/build-sentence/match3/memory. */}
          {rsyShown && (
            <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
              <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
            </View>
          )}

          {/* Карточка победы: картинка + слово + «+2 ⭐» + «🎵 Стих» / «Далее» */}
          <Modal visible={winVisible} transparent animationType="fade" onRequestClose={handleNext}>
            <View style={styles.winOverlay}>
              {/* modalW/modalMaxH - потолок от вьюпорта (не фикс); контент, который
                  не влезает в потолок высоты, скроллится внутри карточки */}
              <View style={[styles.winCard, { maxWidth: modalW, maxHeight: modalMaxH }]}>
                <ScrollView
                  style={{ maxHeight: winScrollMaxH }}
                  bounces={false}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={[styles.winBody, winRow && { flexDirection: 'row' }]}>
                    <TouchableOpacity
                      onPress={handleWinWordRepeat}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel={`Картинка ${word?.text ?? ''}. Нажми, чтобы услышать ещё раз`}
                    >
                      {word && (
                        /* «Живая награда»: видео-петля вместо картинки (если слово покрыто),
                            размер и радиус - как у старой Image; слово справа остаётся Text-ом.
                            contain: сцена целиком (кадр 1.6:1 в квадратном боксе - видимое
                            видео в пропорции кадра, прецедент build-sentence), фолбэк-фото
                            остаётся cover (квадратный кроп по дизайну карточки) */
                        <ForLiveVideo
                          word={word.text}
                          width={winImageSize}
                          height={winImageSize}
                          style={{ borderRadius: SIZES.radiusMd }}
                          contentFit="contain"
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
                      )}
                    </TouchableOpacity>
                    <View style={styles.winInfo}>
                      <View style={styles.winWordRow}>
                        <Text style={{ fontSize: r.s(r.isSmall ? 24 : 32) }}>{word?.emoji}</Text>
                        <Text
                          numberOfLines={2}
                          style={[
                            styles.winWord,
                            {
                              fontSize: winWordFont,
                              color: word ? DEEP_LETTER_COLORS[word.text[0]] ?? APP_THEME.textPrimary : APP_THEME.textPrimary,
                            },
                          ]}
                        >
                          {word?.text}
                        </Text>
                      </View>
                      <View style={styles.winReward}>
                        <Text style={{ fontSize: r.s(r.isSmall ? 15 : 18) }}>🧊 Прочитано!</Text>
                        <Text style={[styles.winRewardText, { fontSize: r.s(r.isSmall ? 18 : 22) }]}>+{WIN_STARS} ⭐</Text>
                      </View>
                      {word?.verse && (
                        <TouchableOpacity
                          style={[styles.winButton, winRow && styles.winButtonStretch, { borderRadius: SIZES.radiusLg }]}
                          onPress={handleVersePress}
                          accessibilityRole="button"
                          accessibilityLabel="Послушать стих про слово"
                        >
                          <Text style={[styles.winButtonText, { fontSize: r.s(r.isSmall ? 16 : 19) }]}>🎵 Стих</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={[styles.winButton, styles.winButtonPrimary, winRow && styles.winButtonStretch, { borderRadius: SIZES.radiusLg }]}
                        onPress={handleNext}
                        accessibilityRole="button"
                        accessibilityLabel="Следующее слово"
                      >
                        <Text style={[styles.winButtonText, styles.winButtonPrimaryText, { fontSize: r.s(r.isSmall ? 17 : 20) }]}>
                          {levelUpTo ? `Далее (уровень ${levelUpTo}) ➡` : 'Далее ➡'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </ScrollView>
              </View>
            </View>
          </Modal>
        </SafeAreaView>

        {/* Боковые колонны РСЯ (2026-12-04): absolute в пустых полях окна
            (контент капнут 720 px) - сами скрываются, если места нет. */}
        <SideAdBanners side="left" contentWidth={availW} blockId={RSY_SIDE_ID} />
        <SideAdBanners side="right" contentWidth={availW} blockId={RSY_SIDE_ID} />
      </ScreenBackground>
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
  // Название игры удалено из шапки (по решению владельца, как в
  // build-word v3/B): центр пуст, музыка - в правой группе с 💡/🔄.
  // Счётчики шапки удалены вместе со своими стилями и компонентом-чипом
  // (волна 2026-11-16, блок A)
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roundButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    marginLeft: 6,
    ...SIZES.shadowMd,
  },

  content: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    alignItems: 'center',
    // Группа «слоты + лоток» центрируется в остатке высоты под карточкой
    // (разделители styles.spacer). space-between растягивал зазоры поровну:
    // слоты висели далеко и от карточки, и от лотка (768×1024: 278/283 px).
    // Здесь карточка прижата к шапке (позиция на мобильном портрете не менялась).
  },

  // Разделитель центрирования группы «слоты + лоток» (см. content). Кап 160:
  // на очень высоких вьюпортах группа тянется к карточке, а не уплывает
  // в центр экрана целиком - «дышащий» воздух остаётся внизу, под лотком.
  spacer: { flex: 1, maxHeight: 160 },

  card: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingSm,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowMd,
  },
  cardWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  cardWord: {
    fontWeight: 'bold',
  },
  goldTrophy: {
    position: 'absolute',
    top: 4,
    right: 8,
  },

  slotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },

  trayWrap: {
    alignSelf: 'stretch',
  },
  tray: {
    flexDirection: 'column',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  trayRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  onboardHint: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '88%',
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

  // Полоса РСЯ-заглушки (портрет телефона): высота из rsyAreaH
  // (блок 320×50 + s(8)); как в build-word/build-sentence/match3/memory.
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  mascot: {
    position: 'absolute',
  },

  flyLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  flyCube: {
    position: 'absolute',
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
    ...SIZES.shadowXl,
  },
  winBody: {
    alignItems: 'center',
    gap: SIZES.paddingMd,
  },
  winInfo: {
    alignItems: 'center',
    gap: SIZES.paddingSm,
    // Строковая раскладка: колонка инфо сжимается, а не выталкивает контент за
    // вьюпорт (воспроизведено на 375×667 - кнопка «Далее (уровень N) ➡»
    // уезжала на right 410 при ширине 375). В колонке не влияет.
    flexShrink: 1,
    minWidth: 0,
  },
  winWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  winWord: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  winReward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: APP_THEME.surfaceLight,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: 4,
    borderRadius: SIZES.radiusMd,
  },
  winRewardText: {
    fontWeight: 'bold',
    color: APP_THEME.starDark,
  },
  winButton: {
    minHeight: 48, // тап-минимум для ребёнка (было 44)
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    backgroundColor: APP_THEME.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  // В строковой раскладке кнопки занимают всю ширину колонки инфо: длинная
  // подпись «Далее (уровень N) ➡» переносится на 2 строки, а не уезжает за край
  winButtonStretch: {
    alignSelf: 'stretch',
  },
  winButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  winButtonPrimary: {
    backgroundColor: APP_THEME.accentGreen,
  },
  winButtonPrimaryText: {
    // Контраст (2026-12-04): тёмный текст на зелёной кнопке (правило 5)
    color: APP_THEME.textDark,
  },
});
