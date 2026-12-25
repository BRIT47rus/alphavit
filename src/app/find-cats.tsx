/**
 * «Найди котика» (/find-cats) — hidden-object сцены для детей 2–7 лет.
 *
 * При входе открывается экран выбора уровней (две карточки), «Назад» из
 * уровня возвращает к выбору; снизу на выборе и уровнях зарезервировано
 * место под баннер РСЯ. Два уровня:
 *  1. «Котики на кухне» — большая кухня (1200×896), 8 котов отдельными
 *     спрайтами; нашёл — кот подпрыгивает и получает ✨; рядом со спрятанным
 *     котом — тихое мурр (`pet`), мимо — `pop`.
 *  2. «Буквы в городе» — детализированная улица, 11 букв спрятаны за
 *     предметами, с которых начинаются их слова (за машиной — М, за домом — Д,
 *     за автобусом — А...). Неоткрытая буква выглядывает из-за силуэта
 *     предмета пастельным полупрозрачным краешком (`peek-*.png`); тап по
 *     краешку или предмету открывает на этом месте букву-кружок с подписью
 *     и озвучивает букву + слово (`playVoiceSequence`: letter → word);
 *     повторный тап по букве слушает ещё раз.
 *
 * Обе сцены: перетаскивание пальцем/мышью (PanResponder), зум кнопками 🔍
 * (телефон 1× → 1.8× → 2.6×, десктоп 1 → 1.8 → 2.6 → 3.4 → 4.2×), двойной
 * тап/клик — зум к точке, колесо мыши на web — зум к курсору, 👀 ×3 — подсказка
 * золотым кольцом (с доводкой сцены, если цель за кадром), победа — карточка и
 * ⭐ +1. Старт молчит (правило приложения); пользовательские фразы-задания пока
 * не озвучены — «Найди всех котиков!» / «Найди все буквы!» (запись за владельцем).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import {
  AccessibilityInfo,
  Animated,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Reanimated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import ScreenBackground from '../components/ScreenBackground';
import CatSprite from '../components/cats/CatSprite';
import LetterBadge from '../components/cats/LetterBadge';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { refreshSoundSettings, playSfx, stopActionSound, stopLetterSound, stopWordSound } from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { addStars } from '../utils/storage';
import { LETTER_COLORS } from '../utils/studyColors';
import { CAT_SPRITES, FIND_CATS_SCENE, type CatPlacement } from '../data/catsScenes';
import { CITY_SCENE, type CityLetterPlacement } from '../data/cityScene';
import {
  CATS_ZOOM_MAX,
  CATS_ZOOM_MAX_DESKTOP,
  CATS_ZOOM_MIN,
  CATS_ZOOM_STEPS,
  CATS_ZOOM_STEPS_DESKTOP,
  findCatHit,
  findCatNear,
  hitRadiusPx,
  centerTranslation,
  clampTranslation,
  computeCoverScale,
  zoomAtPoint,
} from '../utils/catsScene';

const SCENE_W = FIND_CATS_SCENE.width;
const SCENE_H = FIND_CATS_SCENE.height;
/** Сколько подсказок-«глазков» можно потратить за раунд. */
const HINT_LIMIT = 3;
/** Сколько держится золотое кольцо подсказки, мс. */
const HINT_MS = 2600;

type LevelId = 'kitchen' | 'city';
type TapStart = { x: number; y: number; tx: number; ty: number };
type LevelCard = { id: LevelId; title: string; subtitle: string; emoji: string; bg: number };

const LEVEL_CARDS: LevelCard[] = [
  {
    id: 'kitchen',
    title: 'Котики на кухне',
    subtitle: 'Найди 8 спрятанных котиков',
    emoji: '🐾',
    bg: FIND_CATS_SCENE.bg,
  },
  {
    id: 'city',
    title: 'Буквы в городе',
    subtitle: 'Найди 11 букв за предметами',
    emoji: '🔤',
    bg: CITY_SCENE.bg,
  },
];

function nextZoomStep(current: number, dir: 1 | -1, steps: readonly number[], max: number): number {
  if (dir > 0) {
    for (const s of steps) {
      if (s > current + 0.05) return s;
    }
    return max;
  }
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const s = steps[i];
    if (s < current - 0.05) return s;
  }
  return CATS_ZOOM_MIN;
}

export default function FindCatsScreen() {
  const r = useResponsive();
  const router = useRouter();
  const reduceMotion = useReduceMotion();

  const [layout, setLayout] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  // null — экран выбора уровней (входим в игру через него, не сразу в котиков).
  const [levelId, setLevelId] = useState<LevelId | null>(null);
  const [foundIds, setFoundIds] = useState<Set<string>>(() => new Set());
  const [hintsLeft, setHintsLeft] = useState(HINT_LIMIT);
  const [hintId, setHintId] = useState<string | null>(null);
  const [nudge, setNudge] = useState<{ id: string; n: number } | null>(null);
  const [pulse, setPulse] = useState<{ id: string; n: number } | null>(null);

  const viewportRef = useRef<View>(null);
  const layoutRef = useRef({ w: 0, h: 0 });
  const baseRef = useRef(1);
  const zoomRef = useRef(1);
  const foundRef = useRef<Set<string>>(new Set());
  const startRef = useRef<TapStart>({ x: 0, y: 0, tx: 0, ty: 0 });
  const movedRef = useRef(false);
  const lastTapRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winSoundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceHandleRef = useRef<VoiceSequenceHandle | null>(null);
  const rewardedRef = useRef(false);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const txRef = useRef(0);
  const tyRef = useRef(0);

  const winScale = useRef(new Animated.Value(0.85)).current;
  const winOpacity = useRef(new Animated.Value(0)).current;

  const translateStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }],
  }));

  const isCity = levelId === 'city';
  const scene = isCity ? CITY_SCENE : FIND_CATS_SCENE;
  const placements = scene.placements;
  const hitTargets = useMemo(
    () => placements as readonly (CatPlacement | CityLetterPlacement)[],
    [placements],
  );
  const totalCount = placements.length;
  const allFound = foundIds.size === totalCount;
  const baseScale = layout.w > 0 ? computeCoverScale(layout.w, layout.h, SCENE_W, SCENE_H) : 1;
  const kTotal = baseScale * zoom;
  const layerW = SCENE_W * kTotal;
  const layerH = SCENE_H * kTotal;

  // ─── Раскладка сцены ─────────────────────────────────────
  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      if (width <= 0 || height <= 0) return;
      const prev = layoutRef.current;
      if (Math.abs(prev.w - width) < 1 && Math.abs(prev.h - height) < 1) return;
      layoutRef.current = { w: width, h: height };
      setLayout({ w: width, h: height });
      const base = computeCoverScale(width, height, SCENE_W, SCENE_H);
      baseRef.current = base;
      const c = centerTranslation(width, height, base, SCENE_W, SCENE_H);
      txRef.current = c.tx;
      tyRef.current = c.ty;
      tx.value = c.tx;
      ty.value = c.ty;
      zoomRef.current = 1;
      setZoom(1);
      setHintId(null);
    },
    [tx, ty],
  );

  // ─── Зум ─────────────────────────────────────────────────
  const applyZoom = useCallback(
    (nextZoom: number, focusX?: number, focusY?: number) => {
      const { w, h } = layoutRef.current;
      if (w <= 0 || h <= 0) return;
      const res = zoomAtPoint(
        zoomRef.current,
        txRef.current,
        tyRef.current,
        nextZoom,
        focusX ?? w / 2,
        focusY ?? h / 2,
        baseRef.current,
        SCENE_W,
        SCENE_H,
        w,
        h,
        zoomCfgRef.current.max,
      );
      zoomRef.current = res.zoom;
      txRef.current = res.tx;
      tyRef.current = res.ty;
      tx.value = res.tx;
      ty.value = res.ty;
      setZoom(res.zoom);
    },
    [tx, ty],
  );

  const applyZoomRef = useRef(applyZoom);
  applyZoomRef.current = applyZoom;

  // Десктоп (мышь/колесо) получает больше приближений: картинку можно тянуть во все стороны.
  const isDesktop = r.isWeb && r.width >= 1024;
  const zoomMax = isDesktop ? CATS_ZOOM_MAX_DESKTOP : CATS_ZOOM_MAX;
  const zoomSteps = isDesktop ? CATS_ZOOM_STEPS_DESKTOP : CATS_ZOOM_STEPS;
  const zoomCfgRef = useRef({ max: zoomMax, steps: zoomSteps as readonly number[] });
  zoomCfgRef.current = { max: zoomMax, steps: zoomSteps as readonly number[] };

  // Колесо мыши на web: плавный зум к курсору (кнопки/двойной тап — базовые).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node: any = viewportRef.current;
    if (!node || typeof node.addEventListener !== 'function') return;
    const onWheel = (e: any) => {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      const rect = typeof node.getBoundingClientRect === 'function' ? node.getBoundingClientRect() : { left: 0, top: 0 };
      const fx = e.clientX - rect.left;
      const fy = e.clientY - rect.top;
      const cur = zoomRef.current;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const next = Math.min(zoomCfgRef.current.max, Math.max(CATS_ZOOM_MIN, cur * factor));
      if (Math.abs(next - cur) > 0.005) applyZoomRef.current(next, fx, fy);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, []);

  // ─── Находки и тапы ──────────────────────────────────────
  const clearHintTimer = useCallback(() => {
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  }, []);

  const clearWinTimer = useCallback(() => {
    if (winSoundTimerRef.current) {
      clearTimeout(winSoundTimerRef.current);
      winSoundTimerRef.current = null;
    }
  }, []);

  const cancelVoice = useCallback(() => {
    voiceHandleRef.current?.cancel();
    voiceHandleRef.current = null;
    stopLetterSound();
    stopWordSound();
    stopActionSound();
  }, []);

  const speakLetterWord = useCallback((letter: string, word: string) => {
    voiceHandleRef.current?.cancel();
    voiceHandleRef.current = playVoiceSequence([
      { kind: 'letter', letter },
      { kind: 'word', word },
    ]);
  }, []);

  // В городе нажать можно и по краешку буквы, и по предмету, за которым она спрятана.
  const tapTargets = useMemo(
    () =>
      isCity
        ? CITY_SCENE.placements.flatMap((q) => [{ id: q.id, hitX: q.peek.x, hitY: q.peek.y, hitR: 0.065 }, q])
        : hitTargets,
    [isCity, hitTargets],
  );

  const handleTapRef = useRef<(x: number, y: number) => void>(() => {});

  handleTapRef.current = (x: number, y: number) => {
    const { w, h } = layoutRef.current;
    if (w <= 0 || h <= 0 || allFound) return;
    const search = {
      x,
      y,
      zoom: zoomRef.current,
      tx: txRef.current,
      ty: tyRef.current,
      baseScale: baseRef.current,
      imgW: SCENE_W,
      imgH: SCENE_H,
    };

    const anyHit = findCatHit(tapTargets, new Set<string>(), search);
    const hitLetter = isCity && anyHit ? CITY_SCENE.placements.find((q) => q.id === anyHit.id) : undefined;
    if (anyHit) {
      // Уже открытая буква в городе: повторный тап слушает букву и слово снова.
      if (foundRef.current.has(anyHit.id)) {
        if (hitLetter) {
          speakLetterWord(hitLetter.letter, hitLetter.word);
          setPulse((prev) => ({ id: anyHit.id, n: prev && prev.id === anyHit.id ? prev.n + 1 : 1 }));
          AccessibilityInfo.announceForAccessibility(`${hitLetter.letter}, ${hitLetter.word}`);
        }
        return;
      }

      const next = new Set(foundRef.current);
      next.add(anyHit.id);
      foundRef.current = next;
      setFoundIds(next);
      setNudge(null);
      lastTapRef.current = null;
      const all = next.size === totalCount;
      if (all) {
        clearHintTimer();
        setHintId(null);
      }

      if (hitLetter) {
        speakLetterWord(hitLetter.letter, hitLetter.word);
        AccessibilityInfo.announceForAccessibility(
          all
            ? `Буква ${hitLetter.letter}, ${hitLetter.word}! Все буквы найдены!`
            : `Буква ${hitLetter.letter}, ${hitLetter.word}! Найдено ${next.size} из ${totalCount}`,
        );
        if (all) {
          clearWinTimer();
          winSoundTimerRef.current = setTimeout(() => {
            playSfx('win');
            winSoundTimerRef.current = null;
          }, 650);
        }
      } else {
        playSfx(all ? 'win' : 'correct');
        AccessibilityInfo.announceForAccessibility(
          all ? 'Все котики найдены! Молодец!' : `Найден котик! Найдено ${next.size} из ${totalCount}`,
        );
      }
      return;
    }

    if (!isCity) {
      const near = findCatNear(hitTargets, foundRef.current, search);
      if (near) {
        playSfx('pet');
        setNudge((prev) => ({ id: near.id, n: prev && prev.id === near.id ? prev.n + 1 : 1 }));
        return;
      }
    }

    // Двойной тап по пустому месту — зум к точке (повторный — обратно).
    const now = Date.now();
    const last = lastTapRef.current;
    if (last && now - last.t < 320 && Math.hypot(x - last.x, y - last.y) < 36) {
      lastTapRef.current = null;
      const next = zoomRef.current > 1.05 ? 1 : 1.8;
      applyZoomRef.current(next, x, y);
      playSfx('click');
      return;
    }
    lastTapRef.current = { t: now, x, y };
    playSfx('pop');
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const ne = evt.nativeEvent;
          startRef.current = { x: ne.locationX, y: ne.locationY, tx: txRef.current, ty: tyRef.current };
          movedRef.current = false;
        },
        onPanResponderMove: (_, g) => {
          const { w, h } = layoutRef.current;
          if (w <= 0 || h <= 0) return;
          if (Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8) movedRef.current = true;
          const k = baseRef.current * zoomRef.current;
          const next = clampTranslation(
            startRef.current.tx + g.dx,
            startRef.current.ty + g.dy,
            k,
            SCENE_W,
            SCENE_H,
            w,
            h,
          );
          if (next.tx !== txRef.current || next.ty !== tyRef.current) {
            txRef.current = next.tx;
            tyRef.current = next.ty;
            tx.value = next.tx;
            ty.value = next.ty;
          }
        },
        onPanResponderRelease: () => {
          if (!movedRef.current) {
            handleTapRef.current(startRef.current.x, startRef.current.y);
          }
        },
        onPanResponderTerminate: () => {},
        onPanResponderTerminationRequest: () => false,
      }),
    [tx, ty],
  );

  // ─── Подсказка 👀 ────────────────────────────────────────
  const handleHint = useCallback(() => {
    if (hintsLeft <= 0 || allFound) return;
    const { w, h } = layoutRef.current;
    if (w <= 0 || h <= 0) return;
    const undound = hitTargets.filter((p) => !foundRef.current.has(p.id));
    if (undound.length === 0) return;
    clearHintTimer();

    const k = baseRef.current * zoomRef.current;
    const screenOf = (p: (typeof hitTargets)[number]) => ({
      x: txRef.current + p.hitX * SCENE_W * k,
      y: tyRef.current + p.hitY * SCENE_H * k,
    });
    const visible = undound.filter((p) => {
      const s = screenOf(p);
      return s.x > w * 0.08 && s.x < w * 0.92 && s.y > h * 0.1 && s.y < h * 0.9;
    });
    const candidates = visible.length > 0 ? visible : undound;
    // В кухне чаще подсказываем тем, кто «спрятан» сложнее.
    const hard = candidates.filter((p) => 'tier' in p && p.tier === 'hard');
    const medium = candidates.filter((p) => 'tier' in p && p.tier === 'peek');
    const pool =
      hard.length > 0 && Math.random() < 0.7
        ? hard
        : medium.length > 0 && Math.random() < 0.5
          ? medium
          : candidates;
    const pick = pool[Math.floor(Math.random() * pool.length)];

    // Если кот за пределами экрана — подвигаем сцену к нему, чтобы кольцо
    // подсказки было видно (особенно на телефоне в портрете).
    const sp = screenOf(pick);
    const outside = sp.x < w * 0.08 || sp.x > w * 0.92 || sp.y < h * 0.1 || sp.y > h * 0.9;
    if (outside) {
      const target = clampTranslation(
        w / 2 - pick.hitX * SCENE_W * k,
        h / 2 - pick.hitY * SCENE_H * k,
        k,
        SCENE_W,
        SCENE_H,
        w,
        h,
      );
      txRef.current = target.tx;
      tyRef.current = target.ty;
      if (reduceMotion) {
        tx.value = target.tx;
        ty.value = target.ty;
      } else {
        tx.value = withTiming(target.tx, { duration: 280 });
        ty.value = withTiming(target.ty, { duration: 280 });
      }
    }

    setHintsLeft((n) => Math.max(0, n - 1));
    setHintId(pick.id);
    playSfx('click');
    hintTimerRef.current = setTimeout(() => {
      setHintId(null);
      hintTimerRef.current = null;
    }, HINT_MS);
  }, [allFound, clearHintTimer, hitTargets, hintsLeft, reduceMotion, tx, ty]);

  // ─── Победа и рестарт ───────────────────────────────────
  useEffect(() => {
    if (!allFound) {
      rewardedRef.current = false;
      return;
    }
    if (!rewardedRef.current) {
      rewardedRef.current = true;
      void addStars(1);
    }
    winScale.setValue(reduceMotion ? 1 : 0.85);
    winOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(winOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(winScale, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }),
    ]).start();
  }, [allFound, reduceMotion, winOpacity, winScale]);

  useEffect(
    () => () => {
      clearHintTimer();
      clearWinTimer();
      voiceHandleRef.current?.cancel();
      voiceHandleRef.current = null;
      cancelVoiceSequence();
    },
    [clearHintTimer, clearWinTimer],
  );

  useFocusEffect(
    useCallback(() => {
      void refreshSoundSettings();
      return () => {
        voiceHandleRef.current?.cancel();
        voiceHandleRef.current = null;
        cancelVoiceSequence();
      };
    }, []),
  );

  const resetRound = useCallback(
    (nextLevel?: LevelId | null) => {
      clearHintTimer();
      clearWinTimer();
      cancelVoice();
      cancelVoiceSequence();
      const empty = new Set<string>();
      foundRef.current = empty;
      setFoundIds(empty);
      setHintsLeft(HINT_LIMIT);
      setHintId(null);
      setNudge(null);
      setPulse(null);
      setZoom(1);
      lastTapRef.current = null;
      rewardedRef.current = false;
      if (nextLevel !== undefined) setLevelId(nextLevel);
      const { w, h } = layoutRef.current;
      if (w > 0 && h > 0) {
        const base = computeCoverScale(w, h, SCENE_W, SCENE_H);
        baseRef.current = base;
        zoomRef.current = 1;
        const c = centerTranslation(w, h, base, SCENE_W, SCENE_H);
        txRef.current = c.tx;
        tyRef.current = c.ty;
        tx.value = c.tx;
        ty.value = c.ty;
      }
    },
    [cancelVoice, clearHintTimer, clearWinTimer, tx, ty],
  );

  const restart = useCallback(() => {
    resetRound();
    playSfx('click');
  }, [resetRound]);

  const selectLevel = useCallback(
    (id: LevelId) => {
      resetRound(id);
      playSfx('click');
    },
    [resetRound],
  );

  const goHome = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  // ─── Геометрия рендера ──────────────────────────────────
  const hintPlacement = hintId ? placements.find((p) => p.id === hintId) ?? null : null;
  const hintRing = useMemo(() => {
    if (!hintPlacement || layout.w === 0) return null;
    const rpx = hitRadiusPx(hintPlacement.hitR, SCENE_H, kTotal);
    return {
      left: hintPlacement.hitX * SCENE_W * kTotal - rpx,
      top: hintPlacement.hitY * SCENE_H * kTotal - rpx,
      size: rpx * 2,
    };
  }, [hintPlacement, kTotal, layout.w]);

  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const paddingH = r.padding;
  const zoomInDisabled = zoom >= zoomMax - 0.01;
  const zoomOutDisabled = zoom <= CATS_ZOOM_MIN + 0.01;
  const controlSize = r.s(r.isSmall ? 48 : 52);
  const controlFont = Math.round(controlSize * 0.44);
  // Баннер РСЯ под сценой (как в «Найди и покажи»): место резервируется всегда,
  // RsyPlaceholder сам решает, показывать ли блок (домен/подписка/VK).
  const rsySize = adaptiveRsySize(r, r.isMobilePhone && r.height > r.width);
  const rsyAreaH = isRsySurfaceEnabled() ? BANNER_SAFE_GAP + rsySize.height : 0;
  const compactPicker = r.isMobilePhone || r.isSmall;
  const screenTitle = isCity ? 'Буквы в городе' : 'Найди котика';
  const counterIcon = isCity ? '🔤' : '🐾';
  const taskText = isCity ? '🔍 Найди все буквы!' : '🔍 Найди всех котиков!';

  if (levelId === null) {
    return (
      <ScreenBackground preset="findCats">
        <SafeAreaView style={SCREEN_STYLES.safeArea}>
          <Stack.Screen options={{ title: 'Найди котика' }} />
          <View
            style={[
              SCREEN_STYLES.topBar,
              { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH },
            ]}
          >
            <View style={{ width: topBarBtnH, alignItems: 'flex-start' }}>
              <BackButton />
            </View>
            <View style={styles.topCenter}>
              <Text style={styles.title} numberOfLines={1}>
                Найди котика
              </Text>
            </View>
            <View style={{ width: topBarBtnH, alignItems: 'flex-end' }}>
              <MusicButton hideOnPhone />
            </View>
          </View>
          <View style={[styles.pickerScreen, { paddingHorizontal: paddingH }]}>
            <Text style={[styles.pickerTitle, compactPicker && styles.pickerTitleCompact]}>Выбери уровень</Text>
            <View style={[styles.levelRow, compactPicker && styles.levelRowCompact]}>
              {LEVEL_CARDS.map((lvl) => (
                <TouchableOpacity
                  key={lvl.id}
                  onPress={() => selectLevel(lvl.id)}
                  accessibilityRole="button"
                  accessibilityLabel={lvl.title}
                  style={[styles.levelCard, SIZES.shadowMd, compactPicker && styles.levelCardCompact]}
                >
                  <Image
                    source={lvl.bg}
                    style={[styles.levelImage, compactPicker && styles.levelImageCompact]}
                    contentFit="cover"
                  />
                  <View style={[styles.levelTitleRow, compactPicker && styles.levelTitleRowCompact]}>
                    <Text style={[styles.levelEmoji, compactPicker && styles.levelEmojiCompact]}>{lvl.emoji}</Text>
                    <Text style={[styles.levelTitle, compactPicker && styles.levelTitleCompact]} numberOfLines={2}>
                      {lvl.title}
                    </Text>
                  </View>
                  <Text style={[styles.levelSub, compactPicker && styles.levelSubCompact]} numberOfLines={3}>
                    {lvl.subtitle}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          {rsyAreaH > 0 && (
            <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
              <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
            </View>
          )}
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground preset="findCats">
      <SafeAreaView style={SCREEN_STYLES.safeArea}>
        <Stack.Screen options={{ title: screenTitle }} />

        {/* Шапка: «Назад» · название и счётчик · выбор уровня + музыка */}
        <View
          style={[
            SCREEN_STYLES.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH },
          ]}
        >
          <View style={{ width: topBarBtnH, alignItems: 'flex-start' }}>
            <BackButton
              noBack
              label="К выбору уровней"
              onPress={() => {
                playSfx('click');
                resetRound(null);
              }}
            />
          </View>
          <View style={styles.topCenter}>
            <Text style={styles.title} numberOfLines={1}>
              {screenTitle}
            </Text>
            <View style={styles.counterPill} accessibilityLiveRegion="polite">
              <Text style={styles.counterText}>
                {counterIcon} {foundIds.size} / {totalCount}
              </Text>
            </View>
          </View>
          <View style={{ width: topBarBtnH, alignItems: 'flex-end' }}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* Сцена-вьюпорт */}
        <View style={[styles.sceneOuter, { paddingHorizontal: paddingH, paddingBottom: r.s(6) }]}>
          <View ref={viewportRef} style={[styles.sceneFrame, SIZES.shadowLg]} onLayout={handleLayout}>
            <View style={styles.sceneClip}>
              {layout.w > 0 ? (
                <Reanimated.View style={[styles.sceneLayer, { width: layerW, height: layerH }, translateStyle]}>
                  <Image source={scene.bg} style={StyleSheet.absoluteFill} contentFit="fill" />
                  {isCity
                    ? CITY_SCENE.placements.map((p) => {
                        if (foundIds.has(p.id)) {
                          const dPx = (p.badgeSize ?? 0.1) * layerH;
                          const boxW = dPx * 1.9;
                          return (
                            <LetterBadge
                              key={p.id}
                              placement={p}
                              left={p.peek.x * layerW - boxW / 2}
                              top={p.peek.y * layerH - dPx / 2}
                              width={boxW}
                              diameter={dPx}
                              pulseTick={pulse && pulse.id === p.id ? pulse.n : 0}
                              reduceMotion={reduceMotion}
                            />
                          );
                        }
                        // Неоткрытая буква: из-за предмета выглядывает её краешек
                        // (PNG без фона и обводки, уже обрезанный по контуру предмета).
                        const pSize = p.peek.size * layerH;
                        return (
                          <Image
                            key={`peek-${p.id}`}
                            source={p.peek.source}
                            style={{
                              position: 'absolute',
                              left: p.peek.x * layerW - pSize / 2,
                              top: p.peek.y * layerH - pSize / 2,
                              width: pSize,
                              height: pSize,
                              zIndex: 5,
                            }}
                            contentFit="fill"
                          />
                        );
                      })
                    : FIND_CATS_SCENE.placements.map((p) => {
                        const sprite = CAT_SPRITES[p.sprite];
                        const hPx = p.size * layerH;
                        const wPx = hPx * sprite.aspect;
                        return (
                          <CatSprite
                            key={p.id}
                            placement={p}
                            left={p.x * layerW - wPx / 2}
                            top={p.y * layerH - hPx / 2}
                            width={wPx}
                            height={hPx}
                            found={foundIds.has(p.id)}
                            nudgeTick={nudge && nudge.id === p.id ? nudge.n : 0}
                            reduceMotion={reduceMotion}
                          />
                        );
                      })}
                  {hintRing ? (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.hintRing,
                        {
                          left: hintRing.left,
                          top: hintRing.top,
                          width: hintRing.size,
                          height: hintRing.size,
                          borderRadius: hintRing.size / 2,
                        },
                      ]}
                    />
                  ) : null}
                </Reanimated.View>
              ) : null}
            </View>

            {/* Прозрачный слой жестов поверх сцены (под кнопками) */}
            <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers} />

            {/* Подсказка-плашка до первой находки */}
            {foundIds.size === 0 && !allFound ? (
              <View pointerEvents="none" style={styles.taskPill}>
                <Text style={styles.taskText} numberOfLines={1}>
                  {taskText}
                </Text>
              </View>
            ) : null}

            {/* Плавающие кнопки: 👀 слева снизу, 🔍± справа снизу */}
            <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
              <TouchableOpacity
                onPress={handleHint}
                disabled={hintsLeft <= 0 || allFound}
                accessibilityRole="button"
                accessibilityLabel={hintsLeft > 0 ? `Подсказка, осталось ${hintsLeft}` : 'Подсказки закончились'}
                style={[
                  styles.hintButton,
                  SIZES.shadowMd,
                  {
                    width: controlSize + r.s(18),
                    height: controlSize,
                    borderRadius: SIZES.radiusRound,
                    opacity: hintsLeft > 0 && !allFound ? 1 : 0.45,
                  },
                ]}
              >
                <Text style={{ fontSize: controlFont, lineHeight: controlFont * 1.15 }}>👀</Text>
                <Text style={styles.hintCount}>{hintsLeft}</Text>
              </TouchableOpacity>

              <View style={styles.zoomColumn} pointerEvents="box-none">
                <TouchableOpacity
                  onPress={() => {
                    playSfx('click');
                    applyZoom(nextZoomStep(zoomRef.current, 1, zoomSteps, zoomMax));
                  }}
                  disabled={zoomInDisabled}
                  accessibilityRole="button"
                  accessibilityLabel="Приблизить картинку"
                  style={[
                    styles.ctrlButton,
                    SIZES.shadowMd,
                    { width: controlSize, height: controlSize, borderRadius: SIZES.radiusRound, opacity: zoomInDisabled ? 0.45 : 1 },
                  ]}
                >
                  <Text style={{ fontSize: controlFont, lineHeight: controlFont * 1.15, color: APP_THEME.textPrimary }}>＋</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    playSfx('click');
                    applyZoom(nextZoomStep(zoomRef.current, -1, zoomSteps, zoomMax));
                  }}
                  disabled={zoomOutDisabled}
                  accessibilityRole="button"
                  accessibilityLabel="Отдалить картинку"
                  style={[
                    styles.ctrlButton,
                    SIZES.shadowMd,
                    { width: controlSize, height: controlSize, borderRadius: SIZES.radiusRound, opacity: zoomOutDisabled ? 0.45 : 1 },
                  ]}
                >
                  <Text style={{ fontSize: controlFont, lineHeight: controlFont * 1.15, color: APP_THEME.textPrimary }}>－</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
        {rsyAreaH > 0 && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}
      </SafeAreaView>

      {/* Победа: все коты / буквы найдены */}
      {allFound ? (
        <Animated.View style={[styles.winBackdrop, { opacity: winOpacity }]}>
          <Animated.View style={[styles.winCard, SIZES.shadowXl, { transform: [{ scale: winScale }] }]}>
            <Text style={styles.winEmoji}>{isCity ? '🎉🔤' : '🎉🐱'}</Text>
            <Text style={styles.winTitle}>{isCity ? 'Все буквы найдены!' : 'Все котики найдены!'}</Text>
            <Text style={styles.winText}>
              {isCity ? 'Молодец! Ты нашёл все буквы в городе.' : 'Молодец! Ты нашёл всех котиков на кухне.'}
            </Text>
            {isCity ? (
              <View style={styles.winLetters}>
                {CITY_SCENE.placements.map((p) => (
                  <View
                    key={p.id}
                    style={[
                      styles.winLetterChip,
                      { backgroundColor: LETTER_COLORS[p.letter] ?? APP_THEME.accentGold },
                    ]}
                  >
                    <Text style={styles.winLetterText}>{p.letter}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <View style={styles.winReward}>
              <Text style={styles.winRewardText}>⭐ +1</Text>
            </View>
            <View style={styles.winButtons}>
              <TouchableOpacity
                onPress={restart}
                accessibilityRole="button"
                accessibilityLabel="Играть ещё раз"
                style={[styles.winBtn, SIZES.shadowMd, styles.winBtnPrimary]}
              >
                <Text style={styles.winBtnPrimaryText}>Ещё раз</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  resetRound(null);
                }}
                accessibilityRole="button"
                accessibilityLabel="Выбрать другой уровень"
                style={[styles.winBtn, SIZES.shadowSm, styles.winBtnSecondary]}
              >
                <Text style={styles.winBtnSecondaryText}>Уровни</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={goHome}
                accessibilityRole="button"
                accessibilityLabel="Вернуться в меню"
                style={[styles.winBtn, SIZES.shadowSm, styles.winBtnSecondary]}
              >
                <Text style={styles.winBtnSecondaryText}>В меню</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      ) : null}

    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  topCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  counterPill: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: 12,
    paddingVertical: 3,
    ...SIZES.shadowSm,
  },
  counterText: {
    fontSize: 13,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },

  sceneOuter: {
    flex: 1,
  },
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  pickerScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 8,
  },
  sceneFrame: {
    flex: 1,
    borderRadius: SIZES.radiusXl,
    overflow: 'hidden',
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 3,
    borderColor: APP_THEME.surface,
  },
  sceneClip: {
    flex: 1,
    overflow: 'hidden',
  },
  sceneLayer: {
    position: 'absolute',
    left: 0,
    top: 0,
  },

  hintRing: {
    position: 'absolute',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.glassFaint,
    zIndex: 25,
  },

  taskPill: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    backgroundColor: APP_THEME.glassSolid,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: 14,
    paddingVertical: 7,
    ...SIZES.shadowSm,
  },
  taskText: {
    fontSize: 14,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },

  hintButton: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  hintCount: {
    fontSize: 14,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },

  zoomColumn: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    gap: 8,
  },
  ctrlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },

  winBackdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    zIndex: 100,
    elevation: 100,
  },
  winCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: 22,
    alignItems: 'center',
    gap: 8,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
  },
  winEmoji: {
    fontSize: 44,
    lineHeight: 52,
  },
  winTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  winText: {
    fontSize: 15,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  winLetters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 2,
  },
  winLetterChip: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  winLetterText: {
    fontSize: 16,
    lineHeight: 19,
    fontWeight: '900',
    color: APP_THEME.textOnAccent,
  },
  winReward: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginTop: 2,
  },
  winRewardText: {
    fontSize: 16,
    fontWeight: '900',
    color: APP_THEME.goldTextDark,
  },
  winButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
  },
  winBtn: {
    minHeight: 48,
    minWidth: 128,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  winBtnPrimary: {
    backgroundColor: APP_THEME.accentGreen,
  },
  winBtnPrimaryText: {
    fontSize: 16,
    fontWeight: '900',
    color: APP_THEME.textOnAccent,
  },
  winBtnSecondary: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  winBtnSecondaryText: {
    fontSize: 16,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },

  pickerBackdrop: {
    zIndex: 110,
    elevation: 110,
  },
  pickerBackdropCompact: {
    padding: 12,
  },
  pickerCard: {
    width: '100%',
    maxWidth: 620,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: 20,
    alignItems: 'center',
    gap: 14,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
  },
  pickerCardCompact: {
    padding: 12,
    gap: 10,
  },
  pickerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  pickerTitleCompact: {
    fontSize: 18,
  },
  levelRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  levelRowCompact: {
    flexWrap: 'nowrap',
    gap: 8,
  },
  levelCard: {
    flexGrow: 1,
    flexBasis: 210,
    maxWidth: 270,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    padding: 10,
    borderWidth: 3,
    borderColor: APP_THEME.borderWarm,
    gap: 4,
  },
  levelCardCompact: {
    flexBasis: 0,
    flexShrink: 1,
    maxWidth: '48%',
    padding: 8,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    gap: 2,
  },
  levelCardActive: {
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
  },
  levelImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.surfaceMuted,
  },
  levelImageCompact: {
    borderRadius: SIZES.radiusSm,
  },
  levelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  levelTitleRowCompact: {
    gap: 3,
    marginTop: 3,
    alignItems: 'flex-start',
  },
  levelEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  levelEmojiCompact: {
    fontSize: 14,
    lineHeight: 17,
  },
  levelTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
  },
  levelTitleCompact: {
    fontSize: 13,
    lineHeight: 16,
  },
  levelSub: {
    fontSize: 12,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
  },
  levelSubCompact: {
    fontSize: 10,
    lineHeight: 13,
  },
  levelActiveMark: {
    fontSize: 12,
    fontWeight: '800',
    color: APP_THEME.goldTextDark,
  },
  levelActiveMarkCompact: {
    fontSize: 10,
    lineHeight: 13,
  },
  pickerClose: {
    minHeight: 48,
    minWidth: 160,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  pickerCloseCompact: {
    minHeight: 44,
    paddingVertical: 9,
  },
  pickerCloseText: {
    fontSize: 16,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
});
