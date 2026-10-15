import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME, BG_GRADIENT } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { addStars, getBestScores, updateBestScore } from '../utils/storage';
import {
  LETTER_EMOJI,
  LETTER_SOUNDS,
  LETTER_WORDS,
  TARGET_HITS_PER_LETTER,
  WEATHERS,
  type Weather,
} from '../data/bubbles';
import {
  BASE_FRAME_MS,
  createBubble,
  randomTargetLetter,
  stepBubbles,
  type Bubble,
  type BubbleMode,
} from '../utils/bubblePhysics';
import BubbleView from '../components/bubbles/BubbleView';
import WeatherLayer from '../components/bubbles/WeatherLayer';
import EffectsLayer, {
  type Bolt,
  type FlyEmoji,
  type PopEffect,
  type Ring,
  type Shard,
} from '../components/bubbles/EffectsLayer';
import ProgressDots from '../components/bubbles/ProgressDots';
import OverlayPanel from '../components/bubbles/OverlayPanel';
import CollectionModal from '../components/bubbles/CollectionModal';
import { useWeatherFx } from '../components/bubbles/useWeatherFx';
import { Animated, Easing, PanResponder, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/** Порядок букв для режима «А→Я» */
const ALPHABET_ORDER = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');
const COLLECTION_KEY = '@alphabet_bubbles_collection';
const TODDLER_KEY = '@alphabet_bubbles_toddler';
/** Через сколько минут игры предлагаем отдохнуть (настройка для родителей — по желанию) */
const SESSION_LIMIT_MS = 15 * 60 * 1000;
const TRANSITION_MS = 700;
const NEXT_ROUND_MS = 1700;
const TODDLER_COUNT = 4;

type Overlay = 'pause' | 'rest' | null;

let uidCounter = 1;
const nextUid = () => uidCounter++;

async function saveJson(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function persistBest(value: number) {
  if (value > 0) updateBestScore('bubblesScore', value);
}

export default function BubblesScreen() {
  const r = useResponsive();
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  // ─── РАЗМЕРЫ ──────────────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintBarH = r.s(r.isSmall ? 46 : 56);
  const modeBarH = r.s(58);
  const bannerHeight = r.isWeb ? r.s(56) : 0;

  const [measuredFieldH, setMeasuredFieldH] = useState(0);
  const fieldH =
    measuredFieldH || Math.max(160, r.height - topBarH - hintBarH - modeBarH - bannerHeight);
  const screenW = r.width;

  // ─── СОСТОЯНИЕ ────────────────────────────────────────
  const [mode, setMode] = useState<BubbleMode>('all');
  const [toddler, setToddler] = useState(false);
  const [target, setTarget] = useState<string>(() => randomTargetLetter('all'));
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [level, setLevel] = useState(1);
  const [combo, setCombo] = useState(0);
  const [targetHits, setTargetHits] = useState(0);
  const [taskText, setTaskText] = useState('');
  const [bubbleList, setBubbleList] = useState<Bubble[]>([]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [popEffects, setPopEffects] = useState<PopEffect[]>([]);
  const [flyEmojis, setFlyEmojis] = useState<FlyEmoji[]>([]);
  const [rings, setRings] = useState<Ring[]>([]);
  const [bolts, setBolts] = useState<Bolt[]>([]);
  const [shards, setShards] = useState<Shard[]>([]);
  const [comboText, setComboText] = useState('');
  const [weather, setWeather] = useState<Weather | null>(null);
  const [crossfadeColor, setCrossfadeColor] = useState<string>(BG_GRADIENT.colors[1]);
  const [introEmoji, setIntroEmoji] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [restCycle, setRestCycle] = useState(0);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [collection, setCollection] = useState<string[]>([]);

  const bubblesRef = useRef<Bubble[]>([]);
  const targetRef = useRef(target);
  targetRef.current = target;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const transitioningRef = useRef(false);
  const scoreRef = useRef(0);
  scoreRef.current = score;
  const comboRef = useRef(0);
  comboRef.current = combo;
  const levelRef = useRef(1);
  levelRef.current = level;
  const hitsRef = useRef(0);
  const targetHitsRef = useRef(0);
  targetHitsRef.current = targetHits;
  const alphabetIndexRef = useRef(0);
  const usedFlyEmojiRef = useRef<number[]>([]);
  const collectionRef = useRef<string[]>([]);
  const pausedRef = useRef(false);
  pausedRef.current = overlay !== null || collectionOpen;
  const speedRef = useRef(1);
  speedRef.current = reduceMotion ? 0.35 : 1;
  const weatherFxRef = useRef({ speed: 1, gravity: 0 });
  weatherFxRef.current = {
    speed: weather?.key === 'winter' ? 0.5 : 1,
    gravity: weather?.key === 'autumn' ? 0.02 : 0,
  };
  const sizesRef = useRef({ screenW, fieldH });
  sizesRef.current = { screenW, fieldH };
  const handlePressRef = useRef<(b: Bubble) => void>(() => {});
  const gestureRef = useRef({ hit: new Set<number>(), ox: 0, oy: 0 });
  const fieldRef = useRef<View>(null);
  const blinkCleanupsRef = useRef<Map<number, () => void>>(new Map());

  const bubbleSize = r.isSmall
    ? Math.floor(Math.min(r.width, r.height) * 0.22)
    : r.isTablet
      ? Math.floor(Math.min(r.width, r.height) * 0.16)
      : Math.floor(Math.min(r.width, r.height) * 0.22);
  const bubbleSizeClamped = Math.max(
    40,
    Math.min(Math.round(bubbleSize * (toddler ? 1.15 : 1)), 110),
  );
  const bubbleFontSize = Math.floor(bubbleSizeClamped * 0.55);
  const baseCount = toddler ? TODDLER_COUNT : r.isSmall ? 7 : r.isTablet ? 14 : 10;
  const speedBase = (r.isSmall ? 0.9 : r.isTablet ? 2.0 : 1.4) * 0.9;

  const spawnConfigRef = useRef({
    toddler: false,
    baseCount: 10,
    speed: 1,
    spawnSize: 60,
    allowEnemy: true,
    allowLightning: true,
  });
  spawnConfigRef.current = {
    toddler,
    baseCount,
    speed: speedBase,
    spawnSize: r.isSmall ? bubbleSizeClamped * 0.8 : bubbleSizeClamped,
    allowEnemy: !toddler,
    allowLightning: !toddler,
  };

  const hintTextSize = r.s(r.isSmall ? 14 : 18);
  const hintLetterBoxH = r.s(r.isSmall ? 38 : 48);
  const hintLetterBoxW = r.s(r.isSmall ? 44 : 56);
  const hintLetterSize = r.s(r.isSmall ? 28 : 36);
  const scoreBoxMinW = r.s(r.isSmall ? 55 : 70);

  const bgFadeAnim = useRef(new Animated.Value(0)).current;
  const weatherFadeAnim = useRef(new Animated.Value(0)).current;
  const weatherIntroAnim = useRef(new Animated.Value(0)).current;

  const weatherFx = useWeatherFx(weather, reduceMotion);

  // ─── ЗАГРУЗКА НАСТРОЕК ────────────────────────────────
  useEffect(() => {
    getBestScores()
      .then((b) => setBest(b.bubblesScore ?? 0))
      .catch(() => {});
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(TODDLER_KEY);
        if (raw) setToddler(JSON.parse(raw) === true);
      } catch {}
      try {
        const raw = await AsyncStorage.getItem(COLLECTION_KEY);
        if (raw) {
          const list = JSON.parse(raw) as string[];
          collectionRef.current = list;
          setCollection(list);
        }
      } catch {}
    })();
  }, []);

  // ─── ВЫБОР ЗАДАНИЯ И РАУНДЫ ───────────────────────────
  const speakTask = useCallback(
    (letter: string, delay: number) => {
      schedule(() => {
        Speech.stop();
        Speech.speak(`Найди букву ${letter}`, { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
      }, delay);
    },
    [schedule],
  );

  const pickNewTarget = useCallback(
    (speechDelay = 700) => {
      let newTarget: string;
      if (modeRef.current === 'order') {
        const nextIdx = (alphabetIndexRef.current + 1) % ALPHABET_ORDER.length;
        alphabetIndexRef.current = nextIdx;
        newTarget = ALPHABET_ORDER[nextIdx];
      } else {
        newTarget = randomTargetLetter(modeRef.current);
      }
      setTarget(newTarget);
      setTaskText('Найди букву');
      speakTask(newTarget, speechDelay);
    },
    [speakTask],
  );

  const spawnBubbles = useCallback(
    (t: string) => {
      usedFlyEmojiRef.current = [];
      const cfg = spawnConfigRef.current;
      const { screenW: sw, fieldH: fh } = sizesRef.current;
      const count = cfg.toddler ? cfg.baseCount : cfg.baseCount + (levelRef.current - 1) * 2;
      const positions: { x: number; y: number }[] = [];
      const newBubbles: Bubble[] = [];
      for (let i = 0; i < count; i++) {
        // Минимум 3 шарика с нужной буквой (и хотя бы один «обманщик»)
        const b = createBubble({
          target: t,
          forceTarget: i < 3 && i < count - 1,
          excluded: positions,
          screenW: sw,
          fieldH: fh,
          bubbleSize: cfg.spawnSize,
          speed: cfg.speed + levelRef.current * 0.3,
          mode: modeRef.current,
          allowEnemy: cfg.allowEnemy && levelRef.current >= 3,
        });
        positions.push({ x: b.x + b.size / 2, y: b.y + b.size / 2 });
        newBubbles.push(b);
      }
      // Волшебный квадрат с погодой 🌈 — примерно в каждом втором раунде
      if (Math.random() < 0.6) {
        const candidates = newBubbles.filter((b) => b.type === 'normal' && !b.isTarget);
        if (candidates.length > 0) {
          const m = candidates[Math.floor(Math.random() * candidates.length)];
          m.type = 'magic';
          m.color = APP_THEME.accentPink;
          m.size = Math.round(m.size * 0.85);
          m.magicWeather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
        }
      }
      // Молния ⚡ — примерно в 30% раундов (не в режиме малышей)
      if (cfg.allowLightning && Math.random() < 0.3) {
        const candidates = newBubbles.filter((b) => b.type === 'normal' && !b.isTarget);
        if (candidates.length > 0) {
          const m = candidates[Math.floor(Math.random() * candidates.length)];
          m.type = 'lightning';
          m.color = APP_THEME.accentAmber;
          m.size = Math.round(m.size * 0.85);
        }
      }
      bubblesRef.current = newBubbles;
      setBubbleList(newBubbles);
    },
    [],
  );

  // ─── ЭФФЕКТЫ ──────────────────────────────────────────
  const showComboText = useCallback(
    (text: string) => {
      setComboText(text);
      schedule(() => setComboText(''), 800);
    },
    [schedule],
  );

  const addPopEffect = useCallback((x: number, y: number, color: string, emoji = '✨') => {
    const id = nextUid();
    const anim = new Animated.Value(0);
    setPopEffects((prev) => [...prev, { id, x, y, color, emoji, anim }]);
    Animated.timing(anim, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setPopEffects((prev) => prev.filter((e) => e.id !== id));
    });
  }, []);

  const addShards = useCallback((x: number, y: number, color: string) => {
    const id = nextUid();
    const anim = new Animated.Value(0);
    const parts = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.6;
      const d = 36 + Math.random() * 24;
      return { dx: Math.cos(a) * d, dy: Math.sin(a) * d };
    });
    setShards((prev) => [...prev, { id, x, y, color, anim, parts }]);
    Animated.timing(anim, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setShards((prev) => prev.filter((s) => s.id !== id));
    });
  }, []);

  /** Шарик лопает с осколками и убирается с поля (раунд не перезапускается) */
  const popAndRemoveBubble = useCallback(
    (bubble: Bubble) => {
      bubble.isPopping = true;
      addShards(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, bubble.color);
      Animated.parallel([
        Animated.timing(bubble.scale, { toValue: 0.2, duration: 220, useNativeDriver: true }),
        Animated.timing(bubble.opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]).start();
      schedule(() => {
        bubblesRef.current = bubblesRef.current.filter((b) => b.id !== bubble.id);
        setBubbleList((prev) => prev.filter((b) => b.id !== bubble.id));
      }, 240);
    },
    [addShards, schedule],
  );

  // ─── КОЛЛЕКЦИЯ ЭМОДЗИ ─────────────────────────────────
  /** Случайный эмодзи «на букву» — в рамках раунда без повторов */
  const pickFlyEmoji = useCallback((letter: string): string => {
    const list = LETTER_EMOJI[letter] ?? ['🌟'];
    if (usedFlyEmojiRef.current.length >= list.length) usedFlyEmojiRef.current = [];
    let idx = Math.floor(Math.random() * list.length);
    for (let guard = 0; usedFlyEmojiRef.current.includes(idx) && guard < 10; guard++) {
      idx = (idx + 1) % list.length;
    }
    usedFlyEmojiRef.current.push(idx);
    return list[idx];
  }, []);

  const collectEmoji = useCallback((letter: string, emoji: string) => {
    const key = `${letter}${emoji}`;
    if (collectionRef.current.includes(key)) return;
    const next = [...collectionRef.current, key];
    collectionRef.current = next;
    setCollection(next);
    saveJson(COLLECTION_KEY, next);
  }, []);

  /** Из места лопнувшего целевого шарика вверх улетает эмодзи «на букву» и попадает в коллекцию */
  const addFlyEmoji = useCallback(
    (x: number, y: number, letter: string) => {
      const emoji = pickFlyEmoji(letter);
      collectEmoji(letter, emoji);
      const id = nextUid();
      const anim = new Animated.Value(0);
      const fade = new Animated.Value(1);
      setFlyEmojis((prev) => [...prev, { id, x, y, emoji, anim, fade }]);
      Animated.parallel([
        Animated.timing(anim, { toValue: -110, duration: 1100, useNativeDriver: true }),
        Animated.sequence([
          Animated.delay(650),
          Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: true }),
        ]),
      ]).start(({ finished }) => {
        if (finished) setFlyEmojis((prev) => prev.filter((e) => e.id !== id));
      });
    },
    [pickFlyEmoji, collectEmoji],
  );

  const addRing = useCallback((x: number, y: number, color: string) => {
    const id = nextUid();
    const anim = new Animated.Value(0);
    setRings((prev) => [...prev, { id, x, y, color, anim }]);
    Animated.timing(anim, { toValue: 1, duration: 550, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setRings((prev) => prev.filter((rr) => rr.id !== id));
    });
  }, []);

  // ─── ПОГОДА ───────────────────────────────────────────
  /** Плавная смена погоды: эффекты гаснут → фон перетекает → эффекты и интро проявляются */
  const animateWeather = useCallback(
    (w: Weather | null) => {
      const nextColors = w ? w.colors : BG_GRADIENT.colors;
      if (w) {
        // Голосом называем погоду — дети не читают интро-эмодзи
        Speech.stop();
        Speech.speak(w.label.replace('!', ''), { language: 'ru-RU', pitch: 1.1, rate: 0.95 });
      }
      Animated.timing(weatherFadeAnim, { toValue: 0, duration: w ? 500 : 600, useNativeDriver: true }).start(() => {
        setCrossfadeColor(nextColors[1]);
        Animated.timing(bgFadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start(() => {
          setWeather(w);
          Animated.timing(bgFadeAnim, { toValue: 0, duration: 550, useNativeDriver: true }).start();
          if (w) {
            Animated.timing(weatherFadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }).start();
            setIntroEmoji(w.emoji);
            weatherIntroAnim.setValue(0);
            Animated.sequence([
              Animated.spring(weatherIntroAnim, { toValue: 1, friction: 4, tension: 70, useNativeDriver: true }),
              Animated.delay(700),
              Animated.timing(weatherIntroAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
            ]).start(({ finished }) => {
              if (finished) setIntroEmoji(null);
            });
          }
        });
      });
    },
    [bgFadeAnim, weatherFadeAnim, weatherIntroAnim],
  );

  const resetWeather = useCallback(() => {
    setWeather(null);
    setIntroEmoji(null);
    bgFadeAnim.setValue(0);
    weatherFadeAnim.setValue(0);
    weatherIntroAnim.setValue(0);
  }, [bgFadeAnim, weatherFadeAnim, weatherIntroAnim]);

  // ─── ЛОГИКА РАУНДА ────────────────────────────────────
  /** Засчитать один лопнутый цель-шарик; после последнего — новая буква и новый раунд */
  const registerTargetHit = useCallback(() => {
    if (transitioningRef.current) return;
    const next = targetHitsRef.current + 1;
    if (next >= TARGET_HITS_PER_LETTER) {
      targetHitsRef.current = next;
      setTargetHits(next);
      schedule(() => {
        targetHitsRef.current = 0;
        setTargetHits(0);
      }, 500);
      showComboText('Все лопнули! 🎉');
      // Погода держалась до конца раунда — при смене буквы гаснет
      animateWeather(null);
      transitioningRef.current = true;
      setIsTransitioning(true);
      pickNewTarget(NEXT_ROUND_MS);
      schedule(() => {
        spawnBubbles(targetRef.current);
        transitioningRef.current = false;
        setIsTransitioning(false);
      }, TRANSITION_MS);
    } else {
      targetHitsRef.current = next;
      setTargetHits(next);
    }
  }, [schedule, showComboText, pickNewTarget, spawnBubbles, animateWeather]);

  const handleBubblePress = useCallback(
    (bubble: Bubble) => {
      if (bubble.isPopping || transitioningRef.current) return;

      if (bubble.type === 'enemy') {
        // Лопнули врага — штраф, враг исчезает
        playSfx('wrong');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        setScore((s) => Math.max(0, s - 1));
        setCombo(0);
        addPopEffect(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.danger, '💥');
        popAndRemoveBubble(bubble);
        return;
      }

      if (bubble.type === 'bonus') {
        // Звезда 💥: взрыв, шарики вокруг лопаются или разлетаются
        playSfx('win');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        const cx = bubble.x + bubble.size / 2;
        const cy = bubble.y + bubble.size / 2;
        popAndRemoveBubble(bubble);
        addRing(cx, cy, APP_THEME.accentGold);
        addPopEffect(cx, cy, APP_THEME.accentGold, '💥');
        addPopEffect(cx - 30, cy - 20, APP_THEME.accentGold, '🌟');
        addPopEffect(cx + 28, cy + 16, APP_THEME.accentOrange, '✨');
        const bs = spawnConfigRef.current.spawnSize;
        for (const b of [...bubblesRef.current]) {
          if (b.isPopping) continue;
          const dx = b.x + b.size / 2 - cx;
          const dy = b.y + b.size / 2 - cy;
          const d = Math.hypot(dx, dy) || 1;
          if (d < bs * 0.5) {
            popAndRemoveBubble(b);
            addPopEffect(b.x + b.size / 2, b.y + b.size / 2, APP_THEME.accentGold, '💥');
            if (b.isTarget && b.letter === targetRef.current) {
              const fx = b.x + b.size / 2;
              const fy = b.y + b.size / 2;
              const fl = b.letter;
              schedule(() => addFlyEmoji(fx, fy, fl), 250);
              registerTargetHit();
            }
          } else if (d < bs * 2) {
            const force = 6 * (1 - d / (bs * 2)) + 1.5;
            b.vx += (dx / d) * force;
            b.vy += (dy / d) * force;
          }
        }
        return;
      }

      if (bubble.type === 'lightning') {
        // Молния ⚡: бьёт вниз, задетые шарики лопаются
        playSfx('star');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        const cx = bubble.x + bubble.size / 2;
        const startY = bubble.y;
        popAndRemoveBubble(bubble);
        addPopEffect(cx, startY, APP_THEME.accentAmber, '⚡');
        addRing(cx, startY, APP_THEME.accentAmber);
        const boltId = nextUid();
        const fall = new Animated.Value(0);
        const boltOpacity = new Animated.Value(0);
        setBolts((prev) => [...prev, { id: boltId, x: cx, startY, fall, opacity: boltOpacity }]);
        Animated.sequence([
          Animated.timing(boltOpacity, { toValue: 1, duration: 50, useNativeDriver: true }),
          Animated.timing(boltOpacity, { toValue: 0.3, duration: 70, useNativeDriver: true }),
          Animated.timing(boltOpacity, { toValue: 1, duration: 50, useNativeDriver: true }),
          Animated.timing(boltOpacity, { toValue: 0, duration: 110, useNativeDriver: true }),
        ]).start();
        Animated.timing(fall, {
          toValue: 1,
          duration: 260,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }).start(() => {
          const fh = sizesRef.current.fieldH;
          for (const b of [...bubblesRef.current]) {
            if (b.isPopping) continue;
            const bx = b.x + b.size / 2;
            if (Math.abs(bx - cx) < Math.max(44, b.size * 0.7) && b.y + b.size / 2 > startY) {
              popAndRemoveBubble(b);
              addPopEffect(b.x + b.size / 2, b.y + b.size / 2, APP_THEME.accentGold, '💥');
              if (b.isTarget && b.letter === targetRef.current) {
                const fx = b.x + b.size / 2;
                const fy = b.y + b.size / 2;
                const fl = b.letter;
                schedule(() => addFlyEmoji(fx, fy, fl), 250);
                registerTargetHit();
              }
            }
          }
          addRing(cx, Math.max(20, fh - r.s(20)), APP_THEME.accentAmber);
          setBolts((prev) => prev.filter((bb) => bb.id !== boltId));
        });
        return;
      }

      if (bubble.type === 'magic') {
        // Волшебный квадрат 🌈 — конфетти и новая погода на фоне
        playSfx('win');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        popAndRemoveBubble(bubble);
        const cx = bubble.x + bubble.size / 2;
        const cy = bubble.y + bubble.size / 2;
        const confetti = ['🎉', '🎊', '✨', '💖', '🌈', '⭐'];
        confetti.forEach((emoji) => {
          addPopEffect(
            cx + (Math.random() - 0.5) * 90,
            cy + (Math.random() - 0.5) * 90,
            APP_THEME.accentPink,
            emoji,
          );
        });
        const w = bubble.magicWeather ?? WEATHERS[0];
        animateWeather(w);
        showComboText(`${w.emoji} ${w.label}`);
        return;
      }

      const isCorrect = bubble.letter === targetRef.current;
      if (isCorrect) {
        playSfx('correct');
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        const newCombo = comboRef.current + 1;
        setCombo(newCombo);
        const points = 1 + Math.floor(newCombo / 3);
        setScore((s) => s + points);
        hitsRef.current += 1;

        Speech.stop();
        const word = LETTER_WORDS[bubble.letter] || bubble.letter;
        Speech.speak(`${LETTER_SOUNDS[bubble.letter]}, ${word}!`, {
          language: 'ru-RU',
          pitch: 1.1,
          rate: 0.9,
        });

        if (newCombo === 3) showComboText('Отлично! 🔥');
        else if (newCombo === 5) showComboText('Супер! 🌟');
        else if (newCombo === 10) showComboText('Невероятно! 👑');

        addPopEffect(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.accentGreen, '✨');
        popAndRemoveBubble(bubble);
        const flyX = bubble.x + bubble.size / 2;
        const flyY = bubble.y + bubble.size / 2;
        const flyLetter = bubble.letter;
        schedule(() => addFlyEmoji(flyX, flyY, flyLetter), 250);

        // Уровень — каждые 10 верных шариков; за уровень — звезда в копилку
        const newLevel = Math.floor(hitsRef.current / 10) + 1;
        if (newLevel !== levelRef.current) {
          levelRef.current = newLevel;
          setLevel(newLevel);
          playSfx('win');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          showComboText(`Уровень ${newLevel}! ⭐`);
          addStars(1).catch(() => {});
        }

        registerTargetHit();
      } else {
        playSfx('wrong');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        setCombo(0);
        addPopEffect(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.danger, '💥');
      }
    },
    [
      addPopEffect,
      showComboText,
      popAndRemoveBubble,
      addFlyEmoji,
      addRing,
      animateWeather,
      registerTargetHit,
      schedule,
      r,
    ],
  );

  handlePressRef.current = handleBubblePress;

  /** Начало раунда: сбрасываем поле, при необходимости — очки и уровень */
  const beginRound = useCallback(
    (m: BubbleMode, resetScore: boolean) => {
      clearAll();
      transitioningRef.current = false;
      setIsTransitioning(false);
      bubblesRef.current = [];
      setBubbleList([]);
      setPopEffects([]);
      setFlyEmojis([]);
      setRings([]);
      setBolts([]);
      setShards([]);
      setComboText('');
      setCombo(0);
      comboRef.current = 0;
      setTargetHits(0);
      targetHitsRef.current = 0;
      if (resetScore) {
        setScore(0);
        scoreRef.current = 0;
        setLevel(1);
        levelRef.current = 1;
        hitsRef.current = 0;
      }
      resetWeather();
      alphabetIndexRef.current = 0;
      const t = randomTargetLetter(m);
      targetRef.current = t;
      setTarget(t);
      setTaskText('Найди букву');
      speakTask(t, 700);
      schedule(() => spawnBubbles(t), 200);
    },
    [clearAll, resetWeather, speakTask, schedule, spawnBubbles],
  );

  const switchMode = useCallback(
    (m: BubbleMode) => {
      playSfx('click');
      setMode(m);
      modeRef.current = m;
      beginRound(m, false);
    },
    [beginRound],
  );

  const toggleToddler = useCallback(() => {
    playSfx('click');
    const next = !toddler;
    setToddler(next);
    saveJson(TODDLER_KEY, next);
    beginRound(modeRef.current, false);
  }, [toddler, beginRound]);

  // Автостарт: игра начинается сразу при входе на экран
  useEffect(() => {
    beginRound(modeRef.current, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── ЖИЗНЕННЫЙ ЦИКЛ ЭКРАНА ────────────────────────────
  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      return () => {
        Speech.stop();
        clearAll();
        bubblesRef.current = [];
        transitioningRef.current = false;
        setIsTransitioning(false);
        persistBest(scoreRef.current);
      };
    }, [clearAll]),
  );

  // Физика: цикл останавливается, когда экран не в фокусе
  useFocusEffect(
    useCallback(() => {
      let raf = 0;
      let last = 0;
      let alive = true;
      const tick = (ts: number) => {
        if (!alive) return;
        const dt = last ? Math.min(ts - last, 50) / BASE_FRAME_MS : 1;
        last = ts;
        if (!pausedRef.current) {
          const fx = weatherFxRef.current;
          stepBubbles(bubblesRef.current, {
            screenW: sizesRef.current.screenW,
            fieldH: sizesRef.current.fieldH,
            speed: speedRef.current * fx.speed,
            gravity: fx.gravity,
            dt,
          });
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => {
        alive = false;
        cancelAnimationFrame(raf);
      };
    }, []),
  );

  // Отдых: после длинной сессии предлагаем передохнуть
  useEffect(() => {
    const t = setTimeout(() => setOverlay((o) => o ?? 'rest'), SESSION_LIMIT_MS);
    return () => clearTimeout(t);
  }, [restCycle]);

  const pauseGame = useCallback(() => {
    playSfx('click');
    persistBest(scoreRef.current);
    setOverlay('pause');
  }, []);

  const resumeGame = useCallback(() => {
    playSfx('click');
    setOverlay((o) => {
      if (o === 'rest') setRestCycle((c) => c + 1);
      return null;
    });
  }, []);

  // ─── ЭФФЕКТЫ ПО СПИСКУ ШАРИКОВ ────────────────────────
  // Появление шариков (только для новых — повторные рендеры не мигают)
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    bubbleList.forEach((b, i) => {
      if (b.entered) return;
      b.entered = true;
      b.opacity.setValue(0);
      b.scale.setValue(0);
      const t = setTimeout(() => {
        Animated.parallel([
          Animated.spring(b.opacity, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
          Animated.spring(b.scale, { toValue: 1, friction: 5, tension: 100, useNativeDriver: true }),
        ]).start();
      }, i * 40);
      timers.push(t);
    });
    return () => timers.forEach(clearTimeout);
  }, [bubbleList]);

  // Моргание глаз у каждого обычного шарика — со своим интервалом
  useEffect(() => {
    const map = blinkCleanupsRef.current;
    const aliveIds = new Set<number>();
    bubbleList.forEach((b) => {
      if (b.type !== 'normal') return;
      aliveIds.add(b.id);
      if (map.has(b.id)) return;
      let alive = true;
      const timers: ReturnType<typeof setTimeout>[] = [];
      const loop = () => {
        if (!alive) return;
        const t = setTimeout(() => {
          if (!alive) return;
          Animated.sequence([
            Animated.timing(b.blink, { toValue: 1, duration: 90, useNativeDriver: true }),
            Animated.delay(130),
            Animated.timing(b.blink, { toValue: 0, duration: 90, useNativeDriver: true }),
          ]).start(({ finished }) => {
            if (finished && alive) loop();
          });
        }, 1200 + Math.random() * 4000);
        timers.push(t);
      };
      loop();
      map.set(b.id, () => {
        alive = false;
        timers.forEach(clearTimeout);
        b.blink.stopAnimation();
      });
    });
    map.forEach((cleanup, id) => {
      if (!aliveIds.has(id)) {
        cleanup();
        map.delete(id);
      }
    });
  }, [bubbleList]);

  useEffect(() => {
    const map = blinkCleanupsRef.current;
    return () => {
      map.forEach((cleanup) => cleanup());
      map.clear();
    };
  }, []);

  // Осень: шарики уменьшаются на 20% и становятся тёплыми
  useEffect(() => {
    if (weather?.key !== 'autumn') return;
    const warmColors = [
      APP_THEME.accentTangerine,
      APP_THEME.accentDeepOrange,
      APP_THEME.accentAmber,
      APP_THEME.accentGold,
    ];
    let i = 0;
    bubblesRef.current.forEach((b) => {
      if (b.type !== 'normal') return;
      b.size = Math.round(b.size * 0.8);
      b.color = warmColors[i++ % warmColors.length];
    });
    setBubbleList([...bubblesRef.current]);
  }, [weather]);

  // ─── УПРАВЛЕНИЕ КАСАНИЕМ: ТАП И СВАЙП ─────────────────
  const hitBubble = useCallback((x: number, y: number, allowEnemy: boolean): Bubble | undefined => {
    const list = bubblesRef.current;
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (b.isPopping) continue;
      if (!allowEnemy && b.type === 'enemy') continue;
      const cx = b.x + b.size / 2;
      const cy = b.y + b.size / 2;
      if (Math.hypot(x - cx, y - cy) <= b.size / 2 + 6) return b;
    }
    return undefined;
  }, []);

  /** Тап — по любому шарику (включая врага); свайп — лопает обычные и бонусные, врага не трогает */
  const popAt = useCallback(
    (pageX: number, pageY: number, isTap: boolean) => {
      if (pausedRef.current) return;
      const g = gestureRef.current;
      const b = hitBubble(pageX - g.ox, pageY - g.oy, isTap);
      if (!b || g.hit.has(b.id)) return;
      g.hit.add(b.id);
      handlePressRef.current(b);
    },
    [hitBubble],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !pausedRef.current,
        onStartShouldSetPanResponderCapture: () => !pausedRef.current,
        onMoveShouldSetPanResponder: () => !pausedRef.current,
        onMoveShouldSetPanResponderCapture: () => !pausedRef.current,
        onPanResponderGrant: (e) => {
          const { pageX, pageY } = e.nativeEvent;
          gestureRef.current.hit.clear();
          fieldRef.current?.measureInWindow((x, y) => {
            gestureRef.current.ox = x;
            gestureRef.current.oy = y;
            popAt(pageX, pageY, true);
          });
        },
        onPanResponderMove: (e) => popAt(e.nativeEvent.pageX, e.nativeEvent.pageY, false),
        onPanResponderRelease: () => gestureRef.current.hit.clear(),
        onPanResponderTerminate: () => gestureRef.current.hit.clear(),
      }),
    [popAt],
  );

  const handleActivate = useCallback((b: Bubble) => handlePressRef.current(b), []);

  const openCollection = useCallback(() => {
    playSfx('click');
    setCollectionOpen(true);
  }, []);

  // ─── ВЫЧИСЛЕНИЯ ДЛЯ РАЗМЕТКИ ─────────────────────────
  return (
    <GradientBackground colors={weather ? weather.colors : undefined} locations={weather?.locations}>
      <SafeAreaView style={styles.safeArea}>
        {/* ВЕРХНЯЯ ПАНЕЛЬ */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />
          <View style={styles.spacer} />
          <TouchableOpacity
            onPress={openCollection}
            style={styles.hudBtn}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`Коллекция, собрано ${collection.length}`}
          >
            <Text style={styles.hudText}>🎒 {collection.length}</Text>
          </TouchableOpacity>
          <View style={styles.levelBox} accessibilityLabel={`Уровень ${level}`}>
            <Text style={styles.levelLabel}>Ур.</Text>
            <Text style={styles.levelValue}>{level}</Text>
          </View>
          {!toddler && (
            <View style={[styles.scoreBox, { minWidth: scoreBoxMinW }]}>
              <Text style={styles.scoreLabel}>Очки</Text>
              <Text style={styles.scoreValue}>{score}</Text>
              {best > 0 && <Text style={styles.bestText}>рекорд {Math.max(best, score)}</Text>}
            </View>
          )}
          <TouchableOpacity
            onPress={pauseGame}
            style={styles.hudBtn}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Пауза"
          >
            <Text style={styles.hudText}>⏸️</Text>
          </TouchableOpacity>
        </View>

        {/* ЗАДАНИЕ: буква и прогресс раунда одной плашкой */}
        <View style={[styles.hintBar, { height: hintBarH }]}>
          <Text style={[styles.hintText, { fontSize: hintTextSize }]}>{taskText}</Text>
          <View style={[styles.hintLetterBox, { width: hintLetterBoxW, height: hintLetterBoxH }]}>
            <Text style={[styles.hintLetter, { fontSize: hintLetterSize }]}>{target}</Text>
          </View>
          <ProgressDots
            total={TARGET_HITS_PER_LETTER}
            filled={targetHits}
            size={r.s(9)}
            gap={4}
            reduceMotion={reduceMotion}
            accessibilityLabel={`Лопнуто шариков: ${targetHits} из ${TARGET_HITS_PER_LETTER}`}
          />
          {combo >= 3 && (
            <View style={styles.comboBadge}>
              <Text style={styles.comboText}>🔥 x{combo}</Text>
            </View>
          )}
        </View>

        {/* ИГРОВОЕ ПОЛЕ: тап и свайп обрабатываются одним PanResponder */}
        <View
          ref={fieldRef}
          style={styles.field}
          onLayout={(e) => setMeasuredFieldH(Math.round(e.nativeEvent.layout.height))}
          {...panResponder.panHandlers}
        >
          {bubbleList.map((bubble) => (
            <BubbleView
              key={bubble.id}
              bubble={bubble}
              fontSize={bubbleFontSize}
              sleepy={weather?.key === 'night'}
              onActivate={handleActivate}
            />
          ))}

          <EffectsLayer
            popEffects={popEffects}
            flyEmojis={flyEmojis}
            rings={rings}
            bolts={bolts}
            shards={shards}
            introEmoji={introEmoji}
            introAnim={weatherIntroAnim}
            comboText={comboText}
            fieldH={fieldH}
            s={r.s}
            ghostLetter={isTransitioning ? target : null}
            reduceMotion={reduceMotion}
          />

          {weather && (
            <WeatherLayer
              weather={weather}
              fieldH={fieldH}
              screenW={screenW}
              fade={weatherFadeAnim}
              fx={weatherFx}
              s={r.s}
            />
          )}
        </View>

        {/* ПАНЕЛЬ РЕЖИМОВ */}
        <View style={styles.modeBar}>
          {([
            { key: 'all', label: 'Все', emoji: '🔤' },
            { key: 'vowels', label: 'Гласные', emoji: '🅰️' },
            { key: 'order', label: 'А→Я', emoji: '🔡' },
          ] as const).map((m) => (
            <TouchableOpacity
              key={m.key}
              onPress={() => switchMode(m.key)}
              style={[styles.modeButton, mode === m.key && styles.modeButtonActive]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={m.label}
              accessibilityState={{ selected: mode === m.key }}
            >
              <Text style={styles.modeEmoji}>{m.emoji}</Text>
              <Text style={styles.modeLabel}>{m.label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={toggleToddler}
            style={[styles.modeButton, toddler && styles.modeButtonActive]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={toddler ? 'Режим малышей включён' : 'Режим малышей выключен'}
            accessibilityState={{ selected: toddler }}
          >
            <Text style={styles.modeEmoji}>👶</Text>
            <Text style={styles.modeLabel}>Малыши</Text>
          </TouchableOpacity>
        </View>

        {/* РЕКЛАМНЫЙ БАННЕР (только веб) */}
        {r.isWeb && <AdBanner height={bannerHeight} />}

        <OverlayPanel
          visible={overlay !== null}
          emoji={overlay === 'rest' ? '🌳' : '⏸️'}
          title={overlay === 'rest' ? 'Отдохни немножко!' : 'Пауза'}
          actions={[
            { label: overlay === 'rest' ? 'Ещё!' : 'Продолжить', emoji: '▶️', onPress: resumeGame },
            { label: 'Выйти', emoji: '🏠', onPress: () => router.back() },
          ]}
        />

        <CollectionModal
          visible={collectionOpen}
          collected={collection}
          onClose={() => setCollectionOpen(false)}
        />
      </SafeAreaView>

      {/* Плавная переходная заливка при смене погоды */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.weatherCrossfade,
          { backgroundColor: crossfadeColor, opacity: bgFadeAnim },
        ]}
      />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar, justifyContent: 'space-between' },
  spacer: { flex: 1 },

  hudBtn: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
    ...SIZES.shadowSm,
  },
  hudText: { fontSize: 16, fontWeight: 'bold', color: APP_THEME.textPrimary },

  levelBox: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 10,
    marginLeft: 6,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.accentYellow,
    ...SIZES.shadowSm,
  },
  levelLabel: { fontSize: 10, color: APP_THEME.textDark },
  levelValue: { fontSize: 16, fontWeight: 'bold', color: APP_THEME.textDark },

  scoreBox: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    backgroundColor: APP_THEME.surface,
    marginLeft: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowSm,
  },
  scoreLabel: { fontSize: 10, color: APP_THEME.textSecondary },
  scoreValue: { fontSize: 16, fontWeight: 'bold', color: APP_THEME.textPrimary },
  bestText: { fontSize: 10, color: APP_THEME.textSecondary },

  hintBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 10,
    paddingHorizontal: 14,
    backgroundColor: APP_THEME.glassSoft,
    borderRadius: SIZES.radiusRound,
    ...SIZES.shadowSm,
  },
  hintText: { color: APP_THEME.textPrimary, fontWeight: '600' },
  hintLetterBox: {
    backgroundColor: APP_THEME.accentBlue,
    borderRadius: SIZES.radiusSm,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
  hintLetter: { color: APP_THEME.surface, fontWeight: 'bold' },

  comboBadge: {
    backgroundColor: APP_THEME.accentOrange,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: SIZES.radiusSm,
  },
  comboText: { color: APP_THEME.textPrimary, fontWeight: 'bold', fontSize: 12 },

  field: { flex: 1, overflow: 'hidden' },

  modeBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
    paddingBottom: 6,
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusSm,
    backgroundColor: APP_THEME.glassLight,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  modeButtonActive: { backgroundColor: APP_THEME.accentYellow, borderColor: APP_THEME.accentGold },
  modeEmoji: { fontSize: 14, marginRight: 4 },
  modeLabel: { fontSize: 12, fontWeight: 'bold', color: APP_THEME.textPrimary },

  weatherCrossfade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
