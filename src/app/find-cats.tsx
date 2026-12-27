/** Одиннадцать сцен с панорамой, параллаксом и предметами перед фигурками. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Stack, useFocusEffect } from 'expo-router';
import {
  AccessibilityInfo,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  ScrollView,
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
import DepthStage from '../components/cats/DepthStage';
import { ROUNDS, chooseSpots, touchTargets, type Hideout } from '../data/hideouts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { petWin } from '../utils/petRewards';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { refreshSoundSettings, playSfx, stopActionSound, stopLetterSound, stopWordSound } from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { addStars } from '../utils/storage';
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
  overviewTransform,
} from '../utils/catsScene';

// Общая система координат. Маска и панорама используют одну проекцию.
const SCENE_W = 1200;
const SCENE_H = 896;
const HINT_LIMIT = 3;
const HINT_MS = 2600;
const progressKey = '@alphabet_find_cats_';
type TapStart = { x: number; y: number; tx: number; ty: number };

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
  const [area, setBox] = useState({ w: 0, h: 0 });
  const [completed, setCompleted] = useState<string[]>([]);
  const [hard, setHard] = useState(false);
  const [placements, setPlacements] = useState<Hideout[]>([]);
  const cameraX = useSharedValue(0);
  const cameraY = useSharedValue(0);
  useEffect(() => {
    let alive = true;
    AsyncStorage.multiGet(ROUNDS.map(round => progressKey + round.id)).then(entries => {
      const wins = entries.filter(([, value]) => value === '1').map(([key]) => key.slice(progressKey.length));
      if (alive) setCompleted(prev => Array.from(new Set([...prev, ...wins])));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const reduceMotion = useReduceMotion();

  const [layout, setLayout] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState<number>(CATS_ZOOM_MIN);
  // null — экран выбора уровней (входим в игру через него, не сразу в котиков).
  const [levelId, setLevelId] = useState<string | null>(null);
  const [foundIds, setFoundIds] = useState<Set<string>>(() => new Set());
  const [hintsLeft, setHintsLeft] = useState(HINT_LIMIT);
  const [hintId, setHintId] = useState<string | null>(null);
  const [nudge, setNudge] = useState<{ id: string; n: number } | null>(null);
  const [pulse, setPulse] = useState<{ id: string; n: number } | null>(null);

  const viewportRef = useRef<View>(null);
  const layoutRef = useRef({ w: 0, h: 0 });
  const baseRef = useRef(1);
  const zoomRef = useRef<number>(CATS_ZOOM_MIN);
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

  // На финише уменьшаем всю диораму вокруг её центра и одновременно
  // возвращаем камеру из произвольного угла. Движение не меняет зоны поиска.
  const overview = useSharedValue(0);
  const [clean, setClean] = useState(false);
  const scene = ROUNDS.find(round => round.id === levelId) ?? ROUNDS[0];
  const letters = scene.letters;
  const hitTargets = placements;
  const totalCount = placements.length;
  const allFound = totalCount > 0 && foundIds.size === totalCount;
  const baseScale = layout.w > 0 ? computeCoverScale(layout.w, layout.h, SCENE_W, SCENE_H) : 1;
  const kTotal = baseScale * zoom;
  const layerW = SCENE_W * kTotal;
  const layerH = SCENE_H * kTotal;
  const fit = overviewTransform(layout.w, layout.h, layerW, layerH);
  const translateStyle = useAnimatedStyle(() => {
    const t = overview.value;
    return {
      transform: [
        { translateX: tx.value * (1-t) + fit.tx * t },
        { translateY: ty.value * (1-t) + fit.ty * t },
        { scale: 1 + (fit.scale - 1) * t },
      ],
    };
  });
  const mapWidth = 136;
  const mapHeight = mapWidth * SCENE_H / SCENE_W;
  const mapStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -tx.value * mapWidth / layerW }, { translateY: -ty.value * mapHeight / layerH }],
  }));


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
      const c = centerTranslation(width, height, base * CATS_ZOOM_MIN, SCENE_W, SCENE_H);
      txRef.current = c.tx;
      tyRef.current = c.ty;
      tx.value = c.tx;
      ty.value = c.ty;
      zoomRef.current = CATS_ZOOM_MIN;
      setZoom(CATS_ZOOM_MIN);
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
    if (Platform.OS !== 'web' || !levelId || allFound) return;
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
  }, [levelId, allFound]);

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

  const tapTargets = useMemo(() => touchTargets(placements), [placements]);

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
    const hitLetter = letters && anyHit ? placements.find((q) => q.id === anyHit.id) : undefined;
    if (anyHit) {
      // Уже открытая буква: повторный тап слушает букву и слово снова.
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
      if (all || hintId === anyHit.id) {
        clearHintTimer();
        setHintId(null);
      }

      if (hitLetter) {
        setPulse({ id: hitLetter.id, n: 1 });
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
          }, 1550);
        }
      } else {
        playSfx(all ? 'win' : 'correct');
        AccessibilityInfo.announceForAccessibility(
          all ? 'Все котики найдены! Молодец!' : `Найден котик! Найдено ${next.size} из ${totalCount}`,
        );
      }
      return;
    }

    if (!letters) {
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
      const next = zoomRef.current > CATS_ZOOM_MIN + 0.05 ? CATS_ZOOM_MIN : 2.1;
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
    const unfound = hitTargets.filter((p) => !foundRef.current.has(p.id));
    if (unfound.length === 0) return;
    clearHintTimer();

    const k = baseRef.current * zoomRef.current;
    const screenOf = (p: (typeof hitTargets)[number]) => ({
      x: txRef.current + p.hitX * SCENE_W * k,
      y: tyRef.current + p.hitY * SCENE_H * k,
    });
    const visible = unfound.filter((p) => {
      const s = screenOf(p);
      return s.x > w * 0.08 && s.x < w * 0.92 && s.y > h * 0.1 && s.y < h * 0.9;
    });
    const candidates = visible.length > 0 ? visible : unfound;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];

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
      petWin('find-cats');
      setCompleted(prev => prev.includes(scene.id) ? prev : [...prev, scene.id]);
      void AsyncStorage.setItem(progressKey + scene.id, '1').catch(() => {});
    }
    overview.value = reduceMotion ? 1 : withTiming(1, { duration: 920 });
  }, [allFound, overview, reduceMotion, scene.id]);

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
    (nextLevel?: string | null) => {
      clearHintTimer();
      clearWinTimer();
      cancelVoice();
      cancelVoiceSequence();
      const selected = nextLevel === undefined ? scene : ROUNDS.find(round => round.id === nextLevel);
      setPlacements(selected ? chooseSpots(selected, hard) : []);
      overview.value = 0;
      setClean(false);
      cameraX.value = 0;
      cameraY.value = 0;
      const empty = new Set<string>();
      foundRef.current = empty;
      setFoundIds(empty);
      setHintsLeft(HINT_LIMIT);
      setHintId(null);
      setNudge(null);
      setPulse(null);
      setZoom(CATS_ZOOM_MIN);
      lastTapRef.current = null;
      rewardedRef.current = false;
      if (nextLevel !== undefined) setLevelId(nextLevel);
      const { w, h } = layoutRef.current;
      if (w > 0 && h > 0) {
        const base = computeCoverScale(w, h, SCENE_W, SCENE_H);
        baseRef.current = base;
        zoomRef.current = CATS_ZOOM_MIN;
        const c = centerTranslation(w, h, base * CATS_ZOOM_MIN, SCENE_W, SCENE_H);
        txRef.current = c.tx;
        tyRef.current = c.ty;
        tx.value = c.tx;
        ty.value = c.ty;
      }
    },
    [cancelVoice, clearHintTimer, clearWinTimer, tx, ty, cameraX, cameraY, scene, hard, overview],
  );

  const restart = useCallback(() => {
    resetRound();
    playSfx('click');
  }, [resetRound]);

  const selectLevel = useCallback(
    (id: string) => {
      resetRound(id);
      const target = ROUNDS.find(round => round.id === id);
      voiceHandleRef.current = playVoiceSequence([{ kind: 'tts', text: target?.letters ? 'Двигай картинку и ищи буквы за предметами!' : 'Двигай картинку и ищи котят!' }]);
    },
    [resetRound],
  );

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

  const portrait = r.height > r.width;
  const rsySize = adaptiveRsySize(r, r.isMobilePhone && portrait);
  const footer = isRsySurfaceEnabled() ? (
    <View style={{ paddingTop: BANNER_SAFE_GAP, alignItems: 'center' }}>
      <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
    </View>
  ) : null;
  const cols = r.width >= 780 ? 4 : r.width >= 558 ? 3 : 2;
  const compact = r.width < 540;
  const cardWidth = Math.floor((Math.min(1100, r.width - 44) - (cols - 1) * 12) / cols);
  const back = () => { playSfx('click'); resetRound(null); };
  const top = (
    <View style={[SCREEN_STYLES.topBar, { height: r.height < 500 ? 52 : 62, paddingHorizontal: 10, paddingVertical: 4 }]}>
      {levelId ? <BackButton size={44} noBack onPress={back} label="К выбору уровней" /> : <BackButton size={44} />}
      <View style={styles.topCenter}>
        <Text style={[styles.title, { fontSize: compact ? 17 : 22 }]} numberOfLines={1}>
          {levelId ? scene.title : 'Найди котика'}
        </Text>
        <Text style={styles.sub} accessibilityLiveRegion="polite">
          {allFound ? (letters ? 'Все буквы найдены!' : 'Все котята найдены!') : levelId ? (letters ? 'Буквы' : 'Котята') + '   ' + foundIds.size + ' / ' + totalCount : 'Пройдено   ' + completed.length + ' / ' + ROUNDS.length}
        </Text>
      </View>
      <View style={{ width: 44, alignItems: 'flex-end' }}><MusicButton hideOnPhone /></View>
    </View>
  );

  if (!levelId) {
    return (
      <ScreenBackground preset="findCats">
        <SafeAreaView style={SCREEN_STYLES.safeArea}>
          <Stack.Screen options={{ title: 'Найди котика' }} />
          {top}
          <View key="difficulty" style={styles.tools}>
            {[false, true].map(mode => (
              <TouchableOpacity key={String(mode)} accessibilityRole="button"
                accessibilityLabel={mode ? 'Сложнее' : 'Легко'} accessibilityState={{ selected: hard === mode }}
                onPress={() => { setHard(mode); playSfx('click'); }}
                style={[styles.control, SIZES.shadowSm, { paddingHorizontal: 16,
                  backgroundColor: hard === mode ? APP_THEME.accentYellow : APP_THEME.surface }]}>
                <Text style={[styles.title, hard === mode && { color: APP_THEME.flashOnWarm }]}>
                  {mode ? '🔎  Сложнее' : '🐾  Легко'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.picker}>
            {ROUNDS.map((round, i) => {
              const finished = completed.includes(round.id);
              const label = round.letters ? round.count + ' букв' : round.count + ' котят';
              return (
                <TouchableOpacity key={round.id} onPress={() => selectLevel(round.id)}
                  accessibilityLabel={round.title + ', ' + label + (finished ? ', пройдено' : '')}
                  accessibilityRole="button"
                  style={[styles.card, SIZES.shadowMd, { width: cardWidth, borderColor: finished ? APP_THEME.accentGold : APP_THEME.surface }]}>
                  <Image source={round.bg} style={{ width: '100%', aspectRatio: 1.65 }} contentFit="cover" />
                  <View style={styles.tag}><Text style={styles.tagText}>{finished ? '⭐' : i+1}</Text></View>
                  <View style={styles.caption}>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.title, { fontSize: compact ? 14 : 18 }]}>{round.title}</Text>
                    <Text style={styles.sub}>{round.letters ? 'А Б В' : '🐾'}   ·   {label}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          {footer}
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  // При смене экранов React Native Web наблюдает размер узла только с момента
  // его монтирования. Поле получает отдельный ключ и начальный размер до замера.
  const box = area.w && area.h ? area : {
    w: r.width,
    h: Math.max(130, r.height - (r.height < 500 ? 52 : 62) - (footer ? rsySize.height + BANNER_SAFE_GAP : 0)),
  };
  const side = box.w > box.h * 1.62 && box.w > 550;
  const h = Math.max(0, box.h - (side ? 0 : 65));
  const w = Math.max(0, box.w - (side ? Math.min(232, Math.max(184, box.w * 0.26)) : 0));
  const frameW = Math.min(w, h * SCENE_W / SCENE_H);
  const frameH = Math.min(h, frameW * (portrait ? 1.02 : SCENE_H / SCENE_W));
  const last = pulse && placements.find(p => p.id === pulse.id);
  const task = letters ? 'Двигай картинку и ищи буквы' : 'Двигай картинку и ищи котят';
  const next = ROUNDS[(ROUNDS.indexOf(scene) + 1) % ROUNDS.length];
  const moveCamera = (x: number, y: number) => {
    if (reduceMotion || !layout.w || !layout.h || !Number.isFinite(x) || !Number.isFinite(y)) return;
    cameraX.value = withTiming(Math.max(-1, Math.min(1, 2*x/layout.w-1)), { duration: 190 });
    cameraY.value = withTiming(Math.max(-1, Math.min(1, 2*y/layout.h-1)), { duration: 190 });
  };
  const panelStyle = [styles.panel, side && styles.panelSide, side && { width: Math.min(218, Math.max(172, box.w * 0.26 - 12)) }];
  const winText = letters ? 'Все буквы найдены!' : 'Все котята найдены!';
  const controls = allFound ? (
    <View style={panelStyle}>
      {side && box.h > 240 && <Text style={styles.winTitle}>{winText}</Text>}
      <Text style={styles.title}>⭐ +1</Text>
      <View style={styles.tools}>
        <TouchableOpacity onPress={() => setClean(prev => !prev)} accessibilityRole="button"
          accessibilityLabel={clean ? 'Показать находки' : 'Показать только картинку'} style={styles.control}>
          <Text style={styles.title}>{clean ? '🔎' : '🖼️'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={restart} accessibilityRole="button" accessibilityLabel="Играть ещё раз" style={styles.control}>
          <Text style={styles.title}>↻</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => selectLevel(next.id)} accessibilityRole="button"
        accessibilityLabel={'Дальше, ' + next.title} style={[styles.control, { backgroundColor: APP_THEME.accentYellow }]}>
        <Text style={[styles.title, { color: APP_THEME.flashOnWarm }]}>Дальше →</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <View style={panelStyle}>
      {side && box.h > 405 && (
        <View style={{ width: mapWidth, height: mapHeight, overflow: 'hidden', borderRadius: SIZES.radiusSm }}>
          <Image source={scene.bg} style={StyleSheet.absoluteFill} contentFit="fill" />
          <Reanimated.View style={[styles.mapWindow, { width: mapWidth * layout.w/layerW, height: mapHeight * layout.h/layerH }, mapStyle]} />
        </View>
      )}

      <TouchableOpacity accessibilityRole="button" accessibilityLabel={last ? 'Повторить ' + last.word : task}
        onPress={() => last ? speakLetterWord(last.letter, last.word) : playVoiceSequence([{ kind: 'tts', text: task }])}
        style={[styles.prompt, !side && { flex: 1 }]}>
        <Text style={[styles.title, { textAlign: 'center', fontSize: side ? 19 : compact ? 13 : 16 }]} numberOfLines={2}>
          {last ? last.letter + ' · ' + last.word : compact ? '↔ Двигай картинку' : task}
        </Text>
      </TouchableOpacity>
      {side && box.h > 290 && (
        <View style={styles.track}>
          {placements.map((p, index) => (
            <View key={p.id} style={[styles.dot, foundIds.has(p.id) && { backgroundColor: APP_THEME.accentGold }]}>
              <Text style={styles.tagText}>{foundIds.has(p.id) ? p.letter || '✓' : index + 1}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={styles.tools}>
        <TouchableOpacity onPress={handleHint} disabled={!hintsLeft || allFound} accessibilityRole="button"
          accessibilityLabel={'Подсказка, осталось ' + hintsLeft} style={[styles.control, { opacity: hintsLeft ? 1 : 0.52 }]}>
          <Text style={styles.title}>👀 {hintsLeft}</Text>
        </TouchableOpacity>
        {([-1, 1] as const).map(dir => {
          const disabled = dir < 0 ? zoom <= CATS_ZOOM_MIN + 0.01 : zoom >= zoomMax - 0.01;
          return (
            <TouchableOpacity key={dir} accessibilityRole="button" disabled={disabled}
              accessibilityLabel={dir > 0 ? 'Приблизить картинку' : 'Отдалить картинку'}
              onPress={() => { playSfx('click'); applyZoom(nextZoomStep(zoomRef.current, dir, zoomSteps, zoomMax)); }}
              style={[styles.control, { opacity: disabled ? 0.46 : 1 }]}>
              <Text style={[styles.title, { fontSize: 24 }]}>{dir > 0 ? '+' : '−'}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScreenBackground preset="findCats">
      <SafeAreaView style={SCREEN_STYLES.safeArea}>
        <Stack.Screen options={{ title: scene.title }} />
        {top}
        <View key="panorama" onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
          style={[styles.board, side && { flexDirection: 'row' }]}>
          {frameW > 0 && (
            <View style={[styles.frame, { width: frameW, height: frameH },
              allFound && portrait ? { backgroundColor: 'transparent' } : SIZES.shadowLg]}>
              <View ref={viewportRef} style={styles.clip} onLayout={handleLayout}>
                {layout.w > 0 && (
                  <Reanimated.View pointerEvents="none" style={[styles.layer,
                    { width: layerW, height: layerH }, translateStyle,
                    allFound && portrait && { overflow: 'hidden', borderRadius: SIZES.radiusLg / fit.scale }]}>
                    {clean ? (
                      <Image source={scene.bg} style={StyleSheet.absoluteFill} contentFit="fill" />
                    ) : <DepthStage key={scene.id} round={scene} spots={placements} found={foundIds}
                      width={layerW} height={layerH} camera={{ x: cameraX, y: cameraY }}
                      still={reduceMotion || allFound} hint={hintId} nudge={nudge} pulse={pulse} />}
                    {allFound && portrait && <View style={[StyleSheet.absoluteFill, {
                      borderColor: APP_THEME.surface, borderRadius: SIZES.radiusLg / fit.scale, borderWidth: 3 / fit.scale,
                    }]} />}
                    {hintRing && <View style={[styles.hintRing, { left: hintRing.left, top: hintRing.top,
                      width: hintRing.size, height: hintRing.size, borderRadius: hintRing.size/2 }]} />}
                  </Reanimated.View>
                )}
                {!allFound && <View style={[StyleSheet.absoluteFill, Platform.OS === 'web' && { touchAction: 'none', cursor: 'pointer' }]}
                  {...(Platform.OS === 'web' ? { dataSet: { fullscreenOnRelease: 'true' } } : {})}
                  onPointerMove={e => moveCamera(e.nativeEvent.offsetX, e.nativeEvent.offsetY)}
                  onPointerLeave={() => moveCamera(layout.w/2, layout.h/2)}
                  {...panResponder.panHandlers} />}
              </View>
            </View>
          )}
          {controls}
        </View>
        {footer}
      </SafeAreaView>
    </ScreenBackground>
  );
}


const styles = StyleSheet.create({
  topCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '900', color: APP_THEME.textPrimary, fontSize: 16 },
  sub: { fontWeight: '700', fontSize: 13, color: APP_THEME.textSecondary },
  picker: { flexGrow: 1, width: '100%', maxWidth: 1124, padding: 12, alignSelf: 'center',
    flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', alignContent: 'center' },
  card: { backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusLg, overflow: 'hidden', borderWidth: 3 },
  caption: { alignItems: 'center', gap: 2, paddingHorizontal: 2, paddingVertical: 8 },
  tag: { position: 'absolute', top: 6, left: 6, width: 30, height: 30, alignItems: 'center', justifyContent: 'center',
    borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.surface, ...SIZES.shadowSm },
  tagText: { color: APP_THEME.textPrimary, fontWeight: '800', fontSize: 14 },
  board: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  frame: { backgroundColor: APP_THEME.surface, padding: 3, borderRadius: SIZES.radiusLg },
  clip: { flex: 1, overflow: 'hidden', borderRadius: SIZES.radiusMd },
  layer: { position: 'absolute', left: 0, top: 0 },
  panel: { padding: 5, maxWidth: '100%', flexDirection: 'row', gap: 6, alignItems: 'center',
    justifyContent: 'center', backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusLg, ...SIZES.shadowMd },
  panelSide: { flexDirection: 'column', paddingVertical: 12, gap: 12 },
  prompt: { justifyContent: 'center', alignItems: 'center', minHeight: 44, paddingHorizontal: 4 },
  tools: { flexDirection: 'row', gap: 5, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' },
  control: { alignItems: 'center', justifyContent: 'center', minWidth: 44, minHeight: 44,
    backgroundColor: APP_THEME.surfaceLight, borderRadius: SIZES.radiusMd, paddingHorizontal: 8 },
  track: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, justifyContent: 'center', paddingHorizontal: 10 },
  dot: { width: 29, height: 29, borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.surfaceMuted,
    alignItems: 'center', justifyContent: 'center' },
  hintRing: { position: 'absolute', borderWidth: 5, borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.glassFaint, ...SIZES.shadowLg },
  mapWindow: { position: 'absolute', top: 0, left: 0, borderWidth: 3, borderColor: APP_THEME.white,
    backgroundColor: APP_THEME.glassFaint, ...SIZES.shadowSm },
  winTitle: { fontSize: 18, fontWeight: '900', color: APP_THEME.textPrimary, textAlign: 'center' },
});
