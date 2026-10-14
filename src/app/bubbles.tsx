import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import AdBanner from '../components/AdBanner';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME, BG_GRADIENT } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';

import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Animated, AccessibilityInfo, Easing } from 'react-native';
import { getBestScores, updateBestScore } from '../utils/storage';

const ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');
const VOWELS = 'АЕЁИОУЫЭЮЯ'.split('');

const LETTER_WORDS: { [key: string]: string } = {
  А: 'Арбуз', Б: 'Банан', В: 'Виноград', Г: 'Гриб', Д: 'Дом',
  Е: 'Енот', Ё: 'Ёжик', Ж: 'Жираф', З: 'Зебра', И: 'Игрушка',
  Й: 'Йогурт', К: 'Корова', Л: 'Лев', М: 'Медведь', Н: 'Носорог',
  О: 'Облако', П: 'Пингвин', Р: 'Рыба', С: 'Слон', Т: 'Тигр',
  У: 'Утка', Ф: 'Футбол', Х: 'Хлеб', Ц: 'Цветок', Ч: 'Часы',
  Ш: 'Шапка', Щ: 'Щенок', Ъ: 'Подъезд', Ы: 'Сыр', Ь: 'Медведь',
  Э: 'Эскимо', Ю: 'Юла', Я: 'Яблоко',
};

const LETTER_SOUNDS: { [key: string]: string } = {
  А: 'а', Б: 'бэ', В: 'вэ', Г: 'гэ', Д: 'дэ',
  Е: 'е', Ё: 'ё', Ж: 'жэ', З: 'зэ', И: 'и',
  Й: 'й', К: 'ка', Л: 'эль', М: 'эм', Н: 'эн',
  О: 'о', П: 'пэ', Р: 'эр', С: 'эс', Т: 'тэ',
  У: 'у', Ф: 'эф', Х: 'ха', Ц: 'цэ', Ч: 'че',
  Ш: 'ша', Щ: 'ща', Ъ: 'твёрдый знак', Ы: 'ы',
  Ь: 'мягкий знак', Э: 'э', Ю: 'ю', Я: 'я',
};

const RESTITUTION = 0.95;

/** Сколько верно лопнутых шариков нужно для смены буквы */
const TARGET_HITS_PER_LETTER = 3;

/** Эмодзи-«подарки»: русские названия начинаются с буквы (по 1–5 на букву,
 *  чтобы три шарика одной буквы дарили три РАЗНЫХ эмодзи) */
const LETTER_EMOJI: { [key: string]: string[] } = {
  А: ['🍉', '🍍', '🍊', '👨‍🚀'],
  Б: ['🍌', '🥁', '🦋', '🦛'],
  В: ['🍇', '🚲', '🐺', '🌋'],
  Г: ['🍄', '🎸', '🕊️', '🍐'],
  Д: ['🏠', '🐉', '🍈', '🐬'],
  Е: ['🦝'],
  Ё: ['🦔', '🎄'],
  Ж: ['🦒', '🪲'],
  З: ['🦓', '🏰', '☂️'],
  И: ['🧸', '🦃'],
  Й: ['🥛'],
  К: ['🐄', '🐱', '🦘', '🎠'],
  Л: ['🦁', '🍋', '🦢', '💡'],
  М: ['🐻', '🍦', '🚗', '🍝'],
  Н: ['🦏', '👃', '🔪'],
  О: ['☁️', '🐙', '🥒', '🐑'],
  П: ['🐧', '🍕', '🐔', '🚂'],
  Р: ['🐟', '🌹', '🤖'],
  С: ['🐘', '☀️', '✈️', '🧂', '⛄'],
  Т: ['🐯', '🍅', '🚕', '🎂'],
  У: ['🦆', '🐌', '👂'],
  Ф: ['⚽', '🚩', '🏮'],
  Х: ['🍞', '🐹', '🏒'],
  Ц: ['🌼', '🎪', '🐣', '🔢'],
  Ч: ['🕐', '🍵', '🐢'],
  Ш: ['🧢', '🎈', '🎩'],
  Щ: ['🐶', '🪥'],
  Ъ: ['🎉'],
  Ы: ['🎉'],
  Ь: ['🎉'],
  Э: ['🍨'],
  Ю: ['🪀', '🛖'],
  Я: ['🍎', '🍓', '⚓', '🦎'],
};

/** Погоды для волшебного квадрата (3 цвета градиента — как у BG_GRADIENT) */
type Weather = {
  key: 'sun' | 'rain' | 'snow' | 'storm' | 'winter' | 'autumn' | 'night' | 'fog' | 'rainbow';
  emoji: string;
  label: string;
  colors: readonly string[];
  /** Свои позиции цветов (для радуги — 7 цветов) */
  locations?: readonly number[];
};

const WEATHERS: Weather[] = [
  // Лето (солнце) — тёплые тона, зима — холодные
  { key: 'sun', emoji: '☀️', label: 'Солнце!', colors: ['#FFC46B', '#FFE2A3', '#FFECD0'] },
  { key: 'rain', emoji: '🌧️', label: 'Дождь!', colors: ['#9FB6C6', '#C6D3DC', '#DFE7EC'] },
  { key: 'snow', emoji: '🌨️', label: 'Снег!', colors: ['#C9E4F6', '#E6F3FB', '#F3F9FD'] },
  { key: 'storm', emoji: '⚡', label: 'Молнии!', colors: ['#5A5070', '#7D7391', '#9C93AB'] },
  { key: 'winter', emoji: '❄️', label: 'Зима!', colors: ['#8FBFE3', '#C2DDF2', '#E3F0FA'] },
  { key: 'autumn', emoji: '🍂', label: 'Осень!', colors: ['#F3C98B', '#EAB072', '#DD9A5E'] },
  { key: 'night', emoji: '🌙', label: 'Ночь!', colors: ['#1E2A4A', '#2E3B5E', '#4A5578'] },
  { key: 'fog', emoji: '🌫️', label: 'Туман!', colors: ['#C9CCD1', '#DDDFE3', '#ECEEF0'] },
  {
    key: 'rainbow',
    emoji: '🌈',
    label: 'Радуга!',
    colors: ['#F8B4B4', '#F8D4A8', '#F5F0B0', '#BDE8B8', '#B4D8F0', '#C8B4E8', '#F0B4D8'],
    locations: [0, 0.17, 0.33, 0.5, 0.66, 0.83, 1],
  },
];

const BUBBLE_COLORS = [
  APP_THEME.accentRed, APP_THEME.accentBlue, APP_THEME.accentGreen,
  APP_THEME.accentGold, APP_THEME.accentPurple, APP_THEME.accentOrange, APP_THEME.accentTurquoise,
];

type BubbleType = 'normal' | 'bonus' | 'enemy' | 'magic' | 'lightning';

type Bubble = {
  id: number;
  letter: string;
  isTarget: boolean;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pos: Animated.ValueXY;
  opacity: Animated.Value;
  scale: Animated.Value;
  isPopping: boolean;
  size: number;
  type: BubbleType;
  /** Моргание глаз (0 — открыты, 1 — закрыты) */
  blink: Animated.Value;
  /** Эффект появления уже проигран (чтобы не мигал при удалении соседей) */
  entered: boolean;
  /** Какую погоду покажет волшебный квадрат */
  magicWeather?: Weather;
};

let nextId = 1;

function randomLetter(target: string, forceTarget: boolean, mode: 'all' | 'vowels' | 'order'): string {
  const pool = mode === 'vowels' ? VOWELS : ALPHABET;
  if (forceTarget) return target;
  let l = target;
  while (l === target) {
    l = pool[Math.floor(Math.random() * pool.length)];
  }
  return l;
}

function createBubble(
  target: string,
  forceTarget: boolean,
  excludePositions: { x: number; y: number }[],
  screenW: number,
  fieldH: number,
  bubbleSize: number,
  speedBase: number,
  mode: 'all' | 'vowels' | 'order',
  alphabetIndex: number,
  allowEnemy: boolean,
): Bubble {
  const letter = randomLetter(target, forceTarget, mode);
  const maxX = Math.max(1, screenW - bubbleSize);
  const maxY = Math.max(1, fieldH - bubbleSize);

  let x = 0, y = 0, best = -1;
  for (let attempt = 0; attempt < 12; attempt++) {
    const tx = Math.random() * maxX;
    const ty = Math.random() * maxY;
    let minDist = Infinity;
    for (const p of excludePositions) {
      const d = Math.hypot(tx - p.x, ty - p.y);
      if (d < minDist) minDist = d;
    }
    if (minDist > best) {
      best = minDist;
      x = tx; y = ty;
    }
    if (minDist > bubbleSize * 1.4) break;
  }

  const speed = speedBase + Math.random() * (speedBase * 0.8);
  const angle = Math.random() * Math.PI * 2;

  // 10% шанс бонусного шарика, 8% шанс врага (враг — только с 3 уровня)
  let type: BubbleType = 'normal';
  const rand = Math.random();
  if (rand < 0.1) type = 'bonus';
  else if (rand < 0.18 && allowEnemy) type = 'enemy';
  // Цель задания ВСЕГДА обычный шарик — иначе её нельзя лопнуть как правильную
  if (letter === target) type = 'normal';

  const size = type === 'bonus' ? bubbleSize * 0.7 : type === 'enemy' ? bubbleSize * 0.9 : bubbleSize;

  return {
    id: nextId++,
    letter,
    isTarget: letter === target,
    color: type === 'bonus' ? APP_THEME.accentGold : type === 'enemy' ? APP_THEME.textDark : BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)],
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    pos: new Animated.ValueXY({ x, y }),
    opacity: new Animated.Value(0),
    scale: new Animated.Value(1),
    isPopping: false,
    size,
    type,
    blink: new Animated.Value(0),
    entered: false,
  };
}

function resolveCollisions(bubbles: Bubble[], bubbleRadius: number) {
  const minDist = bubbleRadius * 2;
  for (let i = 0; i < bubbles.length; i++) {
    const a = bubbles[i];
    if (a.isPopping) continue;
    for (let j = i + 1; j < bubbles.length; j++) {
      const b = bubbles[j];
      if (b.isPopping) continue;
      const ax = a.x + bubbleRadius, ay = a.y + bubbleRadius;
      const bx = b.x + bubbleRadius, by = b.y + bubbleRadius;
      let dx = bx - ax, dy = by - ay;
      let dist = Math.hypot(dx, dy);
      if (dist === 0) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; dist = Math.hypot(dx, dy) || 0.001; }
      if (dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = minDist - dist;
      const shift = overlap / 2 + 0.5;
      a.x -= nx * shift; a.y -= ny * shift;
      b.x += nx * shift; b.y += ny * shift;
      const vrel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vrel > 0) continue;
      const impulse = (-(1 + RESTITUTION) * vrel) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
    }
  }
}

export default function BubblesScreen() {
  const r = useResponsive();

  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const hintBarH = r.s(r.isSmall ? 46 : 56);

  const bubbleSize = r.isSmall
    ? Math.floor(Math.min(r.width, r.height) * 0.22)
    : r.isTablet
      ? Math.floor(Math.min(r.width, r.height) * 0.16)
      : Math.floor(Math.min(r.width, r.height) * 0.22);
  const bubbleSizeClamped = Math.max(40, Math.min(bubbleSize, 110));
  const bubbleRadius = bubbleSizeClamped / 2;

  const bubbleCount = r.isSmall ? 7 : r.isTablet ? 14 : 10;
  // Скорость снижена на 10% — маленьким детям легче попадать
  const speedBase = (r.isSmall ? 0.9 : r.isTablet ? 2.0 : 1.4) * 0.9;

  // Высота поля: считаем с запасом до onLayout, затем берём реальную
  // (раньше не учитывались панель режимов и баннер — шарики уезжали под низ)
  const modeBarH = r.s(44);
  const bannerHeight = r.isWeb ? r.s(56) : 0;
  const [measuredFieldH, setMeasuredFieldH] = useState(0);
  const fieldH =
    measuredFieldH || Math.max(160, r.height - topBarH - hintBarH - modeBarH - bannerHeight);
  const screenW = r.width;

  const [reduceMotion, setReduceMotion] = useState(false);
  const speedFactorRef = useRef(1);
  speedFactorRef.current = reduceMotion ? 0.35 : 1;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  const sizesRef = useRef({ screenW, fieldH, bubbleSize: bubbleSizeClamped, bubbleRadius, speedBase });
  sizesRef.current = { screenW, fieldH, bubbleSize: bubbleSizeClamped, bubbleRadius, speedBase };

  const bubbleFontSize = Math.floor(bubbleSizeClamped * 0.55);
  const hintTextSize = r.s(r.isSmall ? 14 : 18);
  const hintLetterBoxH = r.s(r.isSmall ? 38 : 48);
  const hintLetterBoxW = r.s(r.isSmall ? 44 : 56);
  const hintLetterSize = r.s(r.isSmall ? 28 : 36);
  const scoreBoxMinW = r.s(r.isSmall ? 55 : 70);
  const scoreLabelSize = r.s(10);
  const scoreValueSize = r.s(r.isSmall ? 12 : 16);

  // ─── СОСТОЯНИЕ ИГРЫ ────────────────────────────────────
  const [target, setTarget] = useState<string>(
    () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)],
  );
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [bubbleList, setBubbleList] = useState<Bubble[]>([]);
  const [taskText, setTaskText] = useState('');
  const [bestScore, setBestScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [level, setLevel] = useState(1);
  const [targetHits, setTargetHits] = useState(0);
  const [mode, setMode] = useState<'all' | 'vowels' | 'order'>('all');
  const [alphabetIndex, setAlphabetIndex] = useState(0);
  const [popEffects, setPopEffects] = useState<
    { id: number; x: number; y: number; color: string; emoji: string }[]
  >([]);
  /** Погода от волшебного квадрата (null — обычный фон) */
  const [weather, setWeather] = useState<Weather | null>(null);
  /** Летающие эмодзи-подарки после лопания целевых шариков */
  const [flyEmojis, setFlyEmojis] = useState<
    { id: number; x: number; y: number; emoji: string; anim: Animated.Value; fade: Animated.Value }[]
  >([]);
  /** Расходящиеся кольца от взрывов */
  const [rings, setRings] = useState<{ id: number; x: number; y: number; color: string; anim: Animated.Value }[]>([]);
  /** Удары молнии (beam + падающая вспышка) */
  const [bolts, setBolts] = useState<
    { id: number; x: number; startY: number; fall: Animated.Value; opacity: Animated.Value }[]
  >([]);
  /** Цвет переходной заливки при смене погоды */
  const [crossfadeColor, setCrossfadeColor] = useState<string>(BG_GRADIENT.colors[1]);
  /** Большое эмодзи-интро при смене погоды */
  const [introEmoji, setIntroEmoji] = useState<string | null>(null);

  /** Погодные правила физики: зима — вдвое медленнее, осень — «прибиваются» вниз */
  const weatherFxRef = useRef({ speed: 1, gravity: 0 });
  weatherFxRef.current = {
    speed: weather?.key === 'winter' ? 0.5 : 1,
    gravity: weather?.key === 'autumn' ? 0.02 : 0,
  };

  const bgFadeAnim = useRef(new Animated.Value(0)).current;
  const weatherFadeAnim = useRef(new Animated.Value(0)).current;
  const weatherIntroAnim = useRef(new Animated.Value(0)).current;
  const weatherTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [comboText, setComboText] = useState('');

  const bubblesRef = useRef<Bubble[]>([]);
  const targetRef = useRef(target);
  targetRef.current = target;
  const transitioningRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scoreRef = useRef(0);
  scoreRef.current = score;
  const comboRef = useRef(0);
  comboRef.current = combo;
  const maxComboRef = useRef(0);
  maxComboRef.current = maxCombo;
  const hitsRef = useRef(0);
  hitsRef.current = hits;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const alphabetIndexRef = useRef(0);
  alphabetIndexRef.current = alphabetIndex;
  const levelRef = useRef(1);
  levelRef.current = level;
  const targetHitsRef = useRef(0);
  targetHitsRef.current = targetHits;
  /** Индексы эмодзи, уже использованные в этом раунде (3 шарика → 3 разных эмодзи) */
  const usedFlyEmojiRef = useRef<number[]>([]);

  useEffect(() => {
    (async () => {
      const b = await getBestScores();
      setBestScore(b.bubblesScore ?? 0);
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      return () => {
        Speech.stop();
        pendingTimeoutsRef.current.forEach(clearTimeout);
        bubblesRef.current = [];
        transitioningRef.current = false;
      };
    }, []),
  );

  /** Голосовое задание: «Найди букву X» (для детей, которые не читают) */
  const speakTask = useCallback((letter: string, delay: number) => {
    const t = setTimeout(() => {
      Speech.stop();
      Speech.speak(`Найди букву ${letter}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });
    }, delay);
    pendingTimeoutsRef.current.push(t);
  }, []);

  const pickNewTarget = useCallback(
    (speechDelay = 700) => {
      let newTarget: string;
      if (modeRef.current === 'order') {
        const nextIdx = (alphabetIndexRef.current + 1) % ALPHABET.length;
        setAlphabetIndex(nextIdx);
        newTarget = ALPHABET[nextIdx];
      } else {
        newTarget = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      }
      setTarget(newTarget);
      setTaskText(`Найди букву`);
      speakTask(newTarget, speechDelay);
    },
    [speakTask],
  );

  const spawnBubbles = useCallback((t: string) => {
    usedFlyEmojiRef.current = []; // новый раунд — эмодзи-подарки начинаются заново
    const { screenW: sw, fieldH: fh, bubbleSize: bs, speedBase: spd } = sizesRef.current;
    const count = bubbleCount + (levelRef.current - 1) * 2;
    const positions: { x: number; y: number }[] = [];
    const newBubbles: Bubble[] = [];
    for (let i = 0; i < count; i++) {
      // Минимум 3 шарика с нужной буквой (и хотя бы один «обманщик»)
      const isTarget = i < 3 && i < count - 1;
      const b = createBubble(
        t, isTarget, positions, sw, fh,
        r.isSmall ? bs * 0.8 : bs, spd + levelRef.current * 0.3,
        modeRef.current, alphabetIndexRef.current, levelRef.current >= 3,
      );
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
    // Молния ⚡ — бьёт вниз и лопает шарики под собой (примерно в 30% раундов)
    if (Math.random() < 0.3) {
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
    setGameStarted(true);
  }, [bubbleCount, r.isSmall]);

  const showComboText = useCallback((text: string) => {
    setComboText(text);
    setTimeout(() => setComboText(''), 800);
  }, []);

  const addPopEffect = useCallback((x: number, y: number, color: string, emoji = '✨') => {
    const id = Date.now() + Math.random();
    setPopEffects((prev) => [...prev, { id, x, y, color, emoji }]);
    setTimeout(() => {
      setPopEffects((prev) => prev.filter((e) => e.id !== id));
    }, 600);
  }, []);

  /** Шарик лопает с анимацией и убирается с поля (раунд не перезапускается) */
  const popAndRemoveBubble = useCallback((bubble: Bubble) => {
    bubble.isPopping = true;
    Animated.parallel([
      Animated.timing(bubble.scale, { toValue: 0.2, duration: 220, useNativeDriver: true }),
      Animated.timing(bubble.opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(() => {
      bubblesRef.current = bubblesRef.current.filter((b) => b.id !== bubble.id);
      setBubbleList((prev) => prev.filter((b) => b.id !== bubble.id));
    }, 240);
    pendingTimeoutsRef.current.push(t);
  }, []);

  /** Случайный эмодзи «на букву» — в рамках раунда без повторов,
   *  чтобы три шарика одной буквы подарили три разных эмодзи */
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

  /** Из места лопнувшего целевого шарика вверх улетает эмодзи «на эту букву» */
  const addFlyEmoji = useCallback(
    (x: number, y: number, letter: string) => {
      const emoji = pickFlyEmoji(letter);
      const id = Date.now() + Math.random();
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
    [pickFlyEmoji],
  );

  /** Кольцо-ударная волна от взрыва */
  const addRing = useCallback((x: number, y: number, color: string) => {
    const id = Date.now() + Math.random();
    const anim = new Animated.Value(0);
    setRings((prev) => [...prev, { id, x, y, color, anim }]);
    Animated.timing(anim, { toValue: 1, duration: 550, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setRings((prev) => prev.filter((rr) => rr.id !== id));
    });
  }, []);

  /** Плавная смена погоды: эффекты гаснут → фон перетекает → эффекты и интро проявляются */
  const animateWeather = useCallback(
    (w: Weather | null) => {
      const nextColors = w ? w.colors : BG_GRADIENT.colors;
      if (weatherTimerRef.current) {
        clearTimeout(weatherTimerRef.current);
        weatherTimerRef.current = null;
      }
      Animated.timing(weatherFadeAnim, { toValue: 0, duration: w ? 500 : 600, useNativeDriver: true }).start(() => {
        setCrossfadeColor(nextColors[1]);
        Animated.timing(bgFadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start(() => {
          setWeather(w);
          Animated.timing(bgFadeAnim, { toValue: 0, duration: 550, useNativeDriver: true }).start();
          if (w) {
            Animated.timing(weatherFadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }).start();
            // Большое эмодзи-интро в центре экрана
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

  /** Мгновенный сброс погоды (рестарт или смена режима) */
  const resetWeather = useCallback(() => {
    if (weatherTimerRef.current) {
      clearTimeout(weatherTimerRef.current);
      weatherTimerRef.current = null;
    }
    setWeather(null);
    setIntroEmoji(null);
    bgFadeAnim.setValue(0);
    weatherFadeAnim.setValue(0);
    weatherIntroAnim.setValue(0);
  }, [bgFadeAnim, weatherFadeAnim, weatherIntroAnim]);

  /** Засчитать один лопнутый цель-шарик; после 3-го — новая буква и новый раунд */
  const registerTargetHit = useCallback(() => {
    if (transitioningRef.current) return;
    const newTargetHits = targetHitsRef.current + 1;
    if (newTargetHits >= TARGET_HITS_PER_LETTER) {
      targetHitsRef.current = 0;
      setTargetHits(0);
      showComboText('Все лопнули! 🎉');
      // Погода держалась до конца раунда — при смене буквы гаснет
      animateWeather(null);
      // Замораживаем поле и запускаем новый раунд с новой буквой
      transitioningRef.current = true;
      pickNewTarget(1700);
      const rt = setTimeout(() => {
        spawnBubbles(targetRef.current);
        transitioningRef.current = false;
      }, 700);
      pendingTimeoutsRef.current.push(rt);
    } else {
      targetHitsRef.current = newTargetHits;
      setTargetHits(newTargetHits);
    }
  }, [showComboText, pickNewTarget, spawnBubbles, animateWeather]);

  const handleBubblePress = useCallback((bubble: Bubble) => {
    if (bubble.isPopping || transitioningRef.current || gameOver) return;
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
      // Звезда-событие 💥: взрыв, и все шарики вокруг разлетаются
      playSfx('win');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const cx = bubble.x + bubble.size / 2;
      const cy = bubble.y + bubble.size / 2;
      popAndRemoveBubble(bubble);
      addRing(cx, cy, APP_THEME.accentGold);
      addPopEffect(cx, cy, APP_THEME.accentGold, '💥');
      addPopEffect(cx - 30, cy - 20, APP_THEME.accentGold, '🌟');
      addPopEffect(cx + 28, cy + 16, APP_THEME.accentOrange, '✨');
      // Ударная волна: вплотную к взрыву — лопаются, в радиусе 2 шариков — разлетаются
      const bs = sizesRef.current.bubbleSize;
      for (const b of [...bubblesRef.current]) {
        if (b.isPopping) continue;
        const dx = b.x + b.size / 2 - cx;
        const dy = b.y + b.size / 2 - cy;
        const d = Math.hypot(dx, dy) || 1;
        if (d < bs * 0.5) {
          // В половину шарика от взрыва — лопаются
          popAndRemoveBubble(b);
          addPopEffect(b.x + b.size / 2, b.y + b.size / 2, APP_THEME.accentGold, '💥');
          if (b.isTarget && b.letter === targetRef.current) {
            const fx = b.x + b.size / 2;
            const fy = b.y + b.size / 2;
            const fl = b.letter;
            const ft = setTimeout(() => addFlyEmoji(fx, fy, fl), 250);
            pendingTimeoutsRef.current.push(ft);
            registerTargetHit();
          }
        } else if (d < bs * 2) {
          // До двух шариков — разлетаются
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
      const boltId = Date.now() + Math.random();
      const fall = new Animated.Value(0);
      const boltOpacity = new Animated.Value(0);
      setBolts((prev) => [...prev, { id: boltId, x: cx, startY, fall, opacity: boltOpacity }]);
      // Вспышка луча
      Animated.sequence([
        Animated.timing(boltOpacity, { toValue: 1, duration: 50, useNativeDriver: true }),
        Animated.timing(boltOpacity, { toValue: 0.3, duration: 70, useNativeDriver: true }),
        Animated.timing(boltOpacity, { toValue: 1, duration: 50, useNativeDriver: true }),
        Animated.timing(boltOpacity, { toValue: 0, duration: 110, useNativeDriver: true }),
      ]).start();
      // Падение разряда вниз — и удар
      Animated.timing(fall, {
        toValue: 1,
        duration: 260,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        const { fieldH: fh } = sizesRef.current;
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
              const ft = setTimeout(() => addFlyEmoji(fx, fy, fl), 250);
              pendingTimeoutsRef.current.push(ft);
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
      // Волшебный квадрат 🌈 — конфетти и новая погода на фоне!
      playSfx('win');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      popAndRemoveBubble(bubble);
      const cx = bubble.x + bubble.size / 2;
      const cy = bubble.y + bubble.size / 2;
      const confetti = ['🎉', '🎊', '✨', '💖', '🌈', '⭐'];
      for (let i = 0; i < confetti.length; i++) {
        addPopEffect(
          cx + (Math.random() - 0.5) * 90,
          cy + (Math.random() - 0.5) * 90,
          APP_THEME.accentPink,
          confetti[i],
        );
      }
      const w = bubble.magicWeather ?? WEATHERS[0];
      animateWeather(w);
      showComboText(`${w.emoji} ${w.label}`);
      return;
    }

    const isCorrect = bubble.letter === targetRef.current;
    if (isCorrect) {
      // Правильно!
      playSfx('correct');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const newCombo = comboRef.current + 1;
      setCombo(newCombo);
      if (newCombo > maxComboRef.current) setMaxCombo(newCombo);
      const points = 1 + Math.floor(newCombo / 3);
      setScore((s) => s + points);
      setHits((h) => h + 1);

      // Озвучка буквы и слова
      Speech.stop();
      const word = LETTER_WORDS[bubble.letter] || bubble.letter;
      Speech.speak(`${LETTER_SOUNDS[bubble.letter]}, ${word}!`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.9,
      });

      // Комбо-текст
      if (newCombo === 3) showComboText('Отлично! 🔥');
      else if (newCombo === 5) showComboText('Супер! 🌟');
      else if (newCombo === 10) showComboText('Невероятно! 👑');

      addPopEffect(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.accentGreen, '✨');
      // Шарик лопает и исчезает — раунд НЕ перезапускается
      popAndRemoveBubble(bubble);
      // Через мгновение из его места вверх улетает эмодзи «на букву» (С → слон 🐘)
      const flyX = bubble.x + bubble.size / 2;
      const flyY = bubble.y + bubble.size / 2;
      const flyLetter = bubble.letter;
      const flyT = setTimeout(() => addFlyEmoji(flyX, flyY, flyLetter), 250);
      pendingTimeoutsRef.current.push(flyT);

      // Уровень
      const newLevel = Math.floor((hitsRef.current + 1) / 10) + 1;
      if (newLevel !== levelRef.current) {
        setLevel(newLevel);
        playSfx('win');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        showComboText(`Уровень ${newLevel}! 🎉`);
      }

      // Новая буква — только когда лопнуты все 3 шарика с этой буквой
      registerTargetHit();
    } else {
      // Неправильно
      playSfx('wrong');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setCombo(0);
      addPopEffect(bubble.x + bubble.size / 2, bubble.y + bubble.size / 2, APP_THEME.danger, '💥');
    }
  }, [gameOver, addPopEffect, showComboText, popAndRemoveBubble, addFlyEmoji, addRing, animateWeather, registerTargetHit]);

  /** Смена режима: очки и уровень сохраняем, жизнь и прогресс — заново */
  const switchMode = useCallback(
    (m: 'all' | 'vowels' | 'order') => {
      playSfx('click');
      setMode(m);
      modeRef.current = m;
      pendingTimeoutsRef.current.forEach(clearTimeout);
      pendingTimeoutsRef.current = [];
      transitioningRef.current = false;
      bubblesRef.current = [];
      setBubbleList([]);
      setLives(3);
      setCombo(0);
      setMaxCombo(0);
      setGameOver(false);
      setGameStarted(false);
      setTargetHits(0);
      targetHitsRef.current = 0;
      setAlphabetIndex(0);
      setPopEffects([]);
      resetWeather();
      setFlyEmojis([]);
      const t = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      setTarget(t);
      targetRef.current = t;
      setTaskText('Найди букву');
      speakTask(t, 700);
      const spawnT = setTimeout(() => spawnBubbles(t), 200);
      pendingTimeoutsRef.current.push(spawnT);
    },
    [spawnBubbles, speakTask],
  );

  const startGame = useCallback(() => {
    setScore(0);
    setHits(0);
    setLives(3);
    setCombo(0);
    setMaxCombo(0);
    setGameOver(false);
    setGameStarted(false);
    setLevel(1);
    setTargetHits(0);
    targetHitsRef.current = 0;
    setAlphabetIndex(0);
    setPopEffects([]);
    resetWeather();
    setFlyEmojis([]);
    pendingTimeoutsRef.current.forEach(clearTimeout);
    pendingTimeoutsRef.current = [];
    const t = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    setTarget(t);
    setTaskText('Найди букву');
    speakTask(t, 700);
    const spawnT = setTimeout(() => spawnBubbles(t), 200);
    pendingTimeoutsRef.current.push(spawnT);
  }, [spawnBubbles, speakTask]);

  // Автостарт: игра начинается сразу при входе на экран
  useEffect(() => {
    startGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Физика
  useEffect(() => {
    let raf: ReturnType<typeof requestAnimationFrame>;
    const tick = () => {
      const { screenW: sw, fieldH: fh, bubbleRadius: br, speedBase: spd } = sizesRef.current;
      const fx = weatherFxRef.current;
      const mul = speedFactorRef.current * fx.speed;
      const grav = fx.gravity;
      const active = bubblesRef.current.filter((b) => !b.isPopping);
      for (const b of active) {
        b.x += b.vx * mul;
        b.y += b.vy * mul;
        // Осень — шарики «прибиваются» книзу, как опавшие листья
        if (grav > 0) b.vy += grav * mul;
        if (b.x <= 0) { b.x = 0; b.vx = Math.abs(b.vx); }
        if (b.x >= sw - b.size) { b.x = sw - b.size; b.vx = -Math.abs(b.vx); }
        if (b.y <= 0) { b.y = 0; b.vy = Math.abs(b.vy); }
        if (b.y >= fh - b.size) { b.y = fh - b.size; b.vy = -Math.abs(b.vy); }
        b.pos.setValue({ x: b.x, y: b.y });
      }
      resolveCollisions(active, br);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Сохранение рекорда
  useEffect(() => {
    if (score > 0) {
      updateBestScore('bubblesScore', score);
    }
  }, [score]);

  // Анимация появления шариков (только для новых — повторные рендеры не мигают)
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

  // Моргание глаз у всех шариков (у каждого — свой случайный интервал)
  const blinkCleanupsRef = useRef<Map<number, () => void>>(new Map());
  useEffect(() => {
    const aliveIds = new Set<number>();
    bubbleList.forEach((b) => {
      if (b.type !== 'normal') return;
      aliveIds.add(b.id);
      if (blinkCleanupsRef.current.has(b.id)) return;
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
      blinkCleanupsRef.current.set(b.id, () => {
        alive = false;
        timers.forEach(clearTimeout);
        b.blink.stopAnimation();
      });
    });
    // Убираем «призраки» удалённых шариков
    blinkCleanupsRef.current.forEach((cleanup, id) => {
      if (!aliveIds.has(id)) {
        cleanup();
        blinkCleanupsRef.current.delete(id);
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

  // Осень: шарики уменьшаются на 20% и становятся тёплыми (оранжевый/красный/жёлтый)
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

  // ─── ПОГОДА (эффект волшебного квадрата) ──────────────
  // Падающие частицы: капли дождя, снежинки, листья, метеоры, искры
  const weatherParticles = useMemo(() => {
    if (!weather) return [];
    // Фикс: у солнца и тумана падающих частиц НЕТ (раньше солнце ошибочно рисовало капли дождя)
    if (weather.key === 'sun' || weather.key === 'fog') return [];
    const isLeaf = weather.key === 'autumn';
    const isSnowEmoji = weather.key === 'winter';
    const isMeteo = weather.key === 'night';
    const isSparkle = weather.key === 'rainbow';
    const count =
      weather.key === 'rain' ? 26 : weather.key === 'storm' ? 14 : isMeteo ? 3 : isSparkle ? 12 : 18;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      xPct: Math.random() * 96,
      delay: isMeteo ? 1500 + Math.random() * 5000 : Math.random() * 3500,
      duration:
        weather.key === 'rain' || weather.key === 'storm'
          ? 800 + Math.random() * 600
          : isMeteo
            ? 1400 + Math.random() * 1200
            : 3800 + Math.random() * 2600,
      size: 6 + Math.random() * 8,
      emoji: isLeaf
        ? i % 2 === 0
          ? '🍂'
          : '🍃'
        : isSnowEmoji
          ? '❄️'
          : isMeteo
            ? '🌠'
            : isSparkle
              ? '✨'
              : null,
      anim: new Animated.Value(0),
    }));
  }, [weather]);

  // Мерцающие звёзды (ночь)
  const nightStars = useMemo(() => {
    if (weather?.key !== 'night') return [];
    return Array.from({ length: 30 }, (_, i) => ({
      id: i,
      xPct: Math.random() * 96,
      yPct: Math.random() * 68,
      size: 3 + Math.random() * 4,
      anim: new Animated.Value(0),
    }));
  }, [weather]);

  useEffect(() => {
    if (nightStars.length === 0) return;
    let alive = true;
    const loops: (() => void)[] = [];
    nightStars.forEach((s) => {
      const run = () => {
        if (!alive) return;
        Animated.sequence([
          Animated.timing(s.anim, { toValue: 1, duration: 900 + Math.random() * 1400, useNativeDriver: true }),
          Animated.timing(s.anim, { toValue: 0, duration: 900 + Math.random() * 1400, useNativeDriver: true }),
        ]).start(({ finished }) => {
          if (finished && alive) run();
        });
      };
      s.anim.setValue(Math.random());
      run();
      loops.push(() => s.anim.stopAnimation());
    });
    return () => {
      alive = false;
      loops.forEach((fn) => fn());
    };
  }, [nightStars]);

  // Плывущие облака тумана
  const fogBlobs = useMemo(() => {
    if (weather?.key !== 'fog') return [];
    return Array.from({ length: 6 }, (_, i) => ({
      id: i,
      size: 90 + Math.random() * 90,
      topPct: Math.random() * 85,
      duration: 12000 + Math.random() * 8000,
      anim: new Animated.Value(0),
    }));
  }, [weather]);

  useEffect(() => {
    if (fogBlobs.length === 0) return;
    let alive = true;
    const loops: (() => void)[] = [];
    fogBlobs.forEach((f) => {
      const run = () => {
        if (!alive) return;
        Animated.timing(f.anim, {
          toValue: 1,
          duration: f.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && alive) {
            f.anim.setValue(0);
            run();
          }
        });
      };
      run();
      loops.push(() => f.anim.stopAnimation());
    });
    return () => {
      alive = false;
      loops.forEach((fn) => fn());
    };
  }, [fogBlobs]);

  useEffect(() => {
    if (weatherParticles.length === 0) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const loops: (() => void)[] = [];
    weatherParticles.forEach((p) => {
      const run = () => {
        if (!alive) return;
        Animated.timing(p.anim, {
          toValue: 1,
          duration: p.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && alive) {
            p.anim.setValue(0);
            run();
          }
        });
      };
      const t = setTimeout(run, p.delay);
      timers.push(t);
      loops.push(() => p.anim.stopAnimation());
    });
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      loops.forEach((fn) => fn());
    };
  }, [weatherParticles]);

  // Пульсирующее солнце
  const sunAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (weather?.key !== 'sun') return;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      Animated.sequence([
        Animated.timing(sunAnim, { toValue: 1, duration: 1600, useNativeDriver: true }),
        Animated.timing(sunAnim, { toValue: 0, duration: 1600, useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (finished && alive) loop();
      });
    };
    loop();
    return () => {
      alive = false;
      sunAnim.setValue(0);
    };
  }, [weather, sunAnim]);

  // Вспышки молний
  const flashAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (weather?.key !== 'storm') return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      if (!alive) return;
      Animated.sequence([
        Animated.timing(flashAnim, { toValue: 0.75, duration: 60, useNativeDriver: true }),
        Animated.timing(flashAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.delay(90),
        Animated.timing(flashAnim, { toValue: 0.45, duration: 60, useNativeDriver: true }),
        Animated.timing(flashAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
      const t = setTimeout(run, 1800 + Math.random() * 2200);
      timers.push(t);
    };
    const first = setTimeout(run, 500);
    timers.push(first);
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      flashAnim.setValue(0);
    };
  }, [weather, flashAnim]);

  return (
    <GradientBackground colors={weather ? weather.colors : undefined} locations={weather?.locations}>
      <SafeAreaView style={styles.safeArea}>
        {/* ВЕРХНЯЯ ПАНЕЛЬ */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />
          <View style={{ flex: 1 }} />
          <View style={[styles.scoreBox, { minWidth: scoreBoxMinW }]}>
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Очки</Text>
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize }]}>{score}</Text>
          </View>
        </View>

        {/* ЗАДАНИЕ */}
        {/* ЗАДАНИЕ: буква и комбо одной компактной плашкой */}
        <View style={[styles.hintBar, { height: hintBarH }]}>
          <Text style={[styles.hintText, { fontSize: hintTextSize }]}>{taskText}</Text>
          <View style={[styles.hintLetterBox, { width: hintLetterBoxW, height: hintLetterBoxH }]}>
            <Text style={[styles.hintLetter, { fontSize: hintLetterSize }]}>{target}</Text>
          </View>
          {combo >= 3 && (
            <View style={styles.comboBadge}>
              <Text style={styles.comboText}>🔥 x{combo}</Text>
            </View>
          )}
        </View>

        {/* ИГРОВОЕ ПОЛЕ (высота измеряется через onLayout) */}
        <View
          style={styles.field}
          onLayout={(e) => setMeasuredFieldH(Math.round(e.nativeEvent.layout.height))}
        >
          {bubbleList.map((bubble) => (
            <Animated.View
              key={bubble.id}
              style={{
                position: 'absolute',
                left: bubble.pos.x,
                top: bubble.pos.y,
                width: bubble.size,
                height: bubble.size,
                opacity: bubble.opacity,
                transform: [{ scale: bubble.scale }],
              }}
            >
              <TouchableOpacity
                onPress={() => handleBubblePress(bubble)}
                activeOpacity={0.8}
                style={{ width: '100%', height: '100%' }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={
                  bubble.type === 'enemy'
                    ? 'Опасный шарик, не лопать'
                    : bubble.type === 'bonus'
                      ? 'Бонусная звезда, тапай и получай очки'
                      : bubble.type === 'magic'
                        ? 'Волшебный квадрат, меняет погоду'
                        : bubble.type === 'lightning'
                          ? 'Молния, бьёт по шарикам внизу'
                          : `Шарик с буквой ${bubble.letter}`
                }
              >
                <View
                  style={[
                    styles.bubble,
                    {
                      width: bubble.size,
                      height: bubble.size,
                      borderRadius:
                        bubble.type === 'magic'
                          ? bubble.size * 0.3
                          : bubble.type === 'lightning'
                            ? bubble.size * 0.18
                            : bubble.size / 2,
                      backgroundColor: bubble.color,
                      borderWidth: bubble.isTarget ? 3 : 0,
                      borderColor: bubble.isTarget ? APP_THEME.accentGold : 'transparent',
                    },
                  ]}
                >
                  {/* Глазки (моргают у каждого шарика со своим интервалом) */}
                  {bubble.type === 'normal' && (
                    <View style={styles.eyesContainer}>
                      <Animated.View
                        style={[
                          styles.eye,
                          {
                            backgroundColor: APP_THEME.surface,
                            height: bubble.blink.interpolate({ inputRange: [0, 1], outputRange: [10, 2] }),
                          },
                        ]}
                      >
                        <View style={[styles.pupil, { backgroundColor: APP_THEME.textDark }]} />
                      </Animated.View>
                      <Animated.View
                        style={[
                          styles.eye,
                          {
                            backgroundColor: APP_THEME.surface,
                            height: bubble.blink.interpolate({ inputRange: [0, 1], outputRange: [10, 2] }),
                          },
                        ]}
                      >
                        <View style={[styles.pupil, { backgroundColor: APP_THEME.textDark }]} />
                      </Animated.View>
                    </View>
                  )}
                  <Text style={[styles.bubbleLetter, { fontSize: bubbleFontSize }]}>
                    {bubble.type === 'enemy'
                      ? '👾'
                      : bubble.type === 'bonus'
                        ? '⭐'
                        : bubble.type === 'magic'
                          ? (bubble.magicWeather?.emoji ?? '🌈')
                          : bubble.type === 'lightning'
                            ? '⚡'
                            : bubble.letter}
                  </Text>
                </View>
              </TouchableOpacity>
            </Animated.View>
          ))}

          {/* Эффекты лопанья */}
          {popEffects.map((effect) => (
            <Animated.View
              key={effect.id}
              style={[styles.popEffect, { left: effect.x - 15, top: effect.y - 15 }]}
              pointerEvents="none"
            >
              <Text style={[styles.popEffectText, { color: effect.color }]}>{effect.emoji}</Text>
            </Animated.View>
          ))}

          {/* Комбо-текст */}
          {comboText !== '' && (
            <View style={styles.comboTextContainer} pointerEvents="none">
              <Text style={styles.comboTextBig}>{comboText}</Text>
            </View>
          )}

          {/* Летающие эмодзи-подарки (после лопания цели) */}
          {flyEmojis.map((f) => (
            <Animated.Text
              key={f.id}
              pointerEvents="none"
              style={[
                styles.flyEmoji,
                {
                  left: f.x - r.s(24),
                  top: f.y - r.s(24),
                  fontSize: r.s(44),
                  opacity: f.fade,
                  transform: [{ translateY: f.anim }],
                },
              ]}
            >
              {f.emoji}
            </Animated.Text>
          ))}

          {/* Кольца от взрывов (звезда, молния) */}
          {rings.map((rr) => (
            <Animated.View
              key={rr.id}
              pointerEvents="none"
              style={[
                styles.shockRing,
                {
                  left: rr.x - r.s(45),
                  top: rr.y - r.s(45),
                  borderColor: rr.color,
                  transform: [
                    { scale: rr.anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.4] }) },
                  ],
                  opacity: rr.anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
                },
              ]}
            />
          ))}

          {/* Удары молнии: луч и падающий разряд */}
          {bolts.map((bo) => (
            <React.Fragment key={bo.id}>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.boltBeam,
                  {
                    left: bo.x - r.s(3),
                    top: bo.startY,
                    height: Math.max(20, fieldH - bo.startY),
                    opacity: bo.opacity,
                  },
                ]}
              />
              <Animated.Text
                pointerEvents="none"
                style={[
                  styles.boltStreak,
                  {
                    left: bo.x - r.s(20),
                    top: bo.startY,
                    fontSize: r.s(38),
                    opacity: bo.opacity,
                    transform: [
                      {
                        translateY: bo.fall.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, Math.max(40, fieldH - bo.startY - r.s(30))],
                        }),
                      },
                    ],
                  },
                ]}
              >
                ⚡
              </Animated.Text>
            </React.Fragment>
          ))}

          {/* Большое эмодзи-интро при смене погоды */}
          {introEmoji && (
            <View style={styles.weatherIntroWrap} pointerEvents="none">
              <Animated.Text
                style={[
                  styles.weatherIntro,
                  {
                    fontSize: r.s(90),
                    opacity: weatherIntroAnim,
                    transform: [
                      { scale: weatherIntroAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.2] }) },
                    ],
                  },
                ]}
              >
                {introEmoji}
              </Animated.Text>
            </View>
          )}

          {/* ПОГОДА (эффект волшебного квадрата) */}
          {weather && (
            <Animated.View style={[styles.weatherOverlay, { opacity: weatherFadeAnim }]} pointerEvents="none">
              {/* Солнце */}
              {weather.key === 'sun' && (
                <Animated.Text
                  style={[
                    styles.weatherSun,
                    {
                      fontSize: r.s(54),
                      transform: [
                        { scale: sunAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
                      ],
                      opacity: sunAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }),
                    },
                  ]}
                >
                  ☀️
                </Animated.Text>
              )}

              {/* Падающие частицы: капли, снежинки, листья */}
              {weatherParticles.map((p) =>
                p.emoji ? (
                  <Animated.Text
                    key={p.id}
                    style={[
                      styles.weatherParticle,
                      {
                        left: `${p.xPct}%`,
                        fontSize: r.s(16),
                        transform: [
                          {
                            translateY: p.anim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [-40, fieldH + 40],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    {p.emoji}
                  </Animated.Text>
                ) : (
                  <Animated.View
                    key={p.id}
                    style={[
                      styles.weatherParticle,
                      weather.key === 'snow'
                        ? {
                            width: p.size,
                            height: p.size,
                            borderRadius: p.size / 2,
                            backgroundColor: 'rgba(255,255,255,0.95)',
                            borderColor: 'rgba(180,210,235,0.6)',
                            borderWidth: 1,
                          }
                        : {
                            width: r.s(3),
                            height: r.s(14),
                            borderRadius: SIZES.radiusRound,
                            backgroundColor: 'rgba(90,140,190,0.55)',
                          },
                      {
                        left: `${p.xPct}%`,
                        transform: [
                          {
                            translateY: p.anim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [-40, fieldH + 40],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                ),
              )}

              {/* Вспышки молний */}
              {weather.key === 'storm' && (
                <Animated.View style={[styles.weatherFlash, { opacity: flashAnim }]} />
              )}

              {/* Деревья внизу (зима, снег, осень) */}
              {(weather.key === 'winter' || weather.key === 'snow' || weather.key === 'autumn') && (
                <Text style={styles.weatherTrees} numberOfLines={1}>
                  🌲 🌳 🌲 🌳 🌲 🌳 🌲 🌳 🌲
                </Text>
              )}

              {/* Мерцающие звёзды (ночь) */}
              {nightStars.map((s) => (
                <Animated.View
                  key={s.id}
                  style={[
                    styles.nightStar,
                    {
                      left: `${s.xPct}%`,
                      top: `${s.yPct}%`,
                      width: s.size,
                      height: s.size,
                      borderRadius: s.size / 2,
                      opacity: s.anim.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }),
                    },
                  ]}
                />
              ))}

              {/* Плывущий туман */}
              {fogBlobs.map((f) => (
                <Animated.View
                  key={f.id}
                  style={[
                    styles.fogBlob,
                    {
                      width: f.size,
                      height: f.size,
                      borderRadius: f.size / 2,
                      top: `${f.topPct}%`,
                      transform: [
                        {
                          translateX: f.anim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-160, screenW + 160],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              ))}
            </Animated.View>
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
            >
              <Text style={styles.modeEmoji}>{m.emoji}</Text>
              <Text style={styles.modeLabel}>{m.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* GAME OVER */}
        {gameOver && (
          <View style={styles.gameOverOverlay}>
            <View style={styles.gameOverCard}>
              <Text style={styles.gameOverEmoji}>😢</Text>
              <Text style={styles.gameOverTitle}>Игра окончена</Text>
              <Text style={styles.gameOverScore}>Очки: {score}</Text>
              <Text style={styles.gameOverBest}>Рекорд: {Math.max(score, bestScore)}</Text>
              {maxCombo >= 3 && (
                <Text style={styles.gameOverCombo}>Лучшее комбо: x{maxCombo}</Text>
              )}
              <TouchableOpacity
                style={styles.restartButton}
                onPress={startGame}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Начать заново"
              >
                <Text style={styles.restartButtonText}>Играть снова</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* РЕКЛАМНЫЙ БАННЕР (только веб) */}
        {r.isWeb && <AdBanner height={bannerHeight} />}
      </SafeAreaView>

      {/* Плавная переходная заливка при смене погоды */}
      <Animated.View
        pointerEvents="none"
        style={[styles.weatherCrossfade, { backgroundColor: crossfadeColor, opacity: bgFadeAnim }]}
      />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar, justifyContent: 'space-between' },

  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: SIZES.radiusMd,
  },
  scoreLabel: { color: APP_THEME.textSecondary },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.textPrimary },

  hintBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 10,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: SIZES.radiusRound,
    ...SIZES.shadowSm,
  },
  hintText: { color: APP_THEME.textPrimary, fontWeight: '600' },
  hintLetterBox: {
    backgroundColor: APP_THEME.accentBlue,
    // Более прямоугольный — как клетка с печатной буквой
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
  hintLetter: { color: APP_THEME.surface, fontWeight: 'bold' },

  flyEmoji: { position: 'absolute', textAlign: 'center' },

  weatherOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  weatherSun: { position: 'absolute', top: 8, right: 16 },
  weatherParticle: { position: 'absolute' },
  weatherFlash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  weatherTrees: {
    position: 'absolute',
    bottom: 2,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 20,
    opacity: 0.85,
  },
  nightStar: { position: 'absolute', backgroundColor: '#FFFFFF' },
  fogBlob: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.35)' },
  weatherCrossfade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  weatherIntroWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weatherIntro: { textAlign: 'center' },
  shockRing: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 4,
  },
  boltBeam: {
    position: 'absolute',
    width: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,235,120,0.9)',
  },
  boltStreak: { position: 'absolute', textAlign: 'center' },

  comboBadge: {
    backgroundColor: APP_THEME.accentOrange,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: SIZES.radiusSm,
  },
  comboText: { color: APP_THEME.textPrimary, fontWeight: 'bold', fontSize: 12 },

  field: { flex: 1, overflow: 'hidden' },

  bubble: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  eyesContainer: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 2,
  },
  eye: {
    width: 10,
    height: 10,
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  pupil: { width: 4, height: 4, borderRadius: 2 },
  bubbleLetter: { color: APP_THEME.textPrimary, fontWeight: 'bold' },

  popEffect: { position: 'absolute', width: 30, height: 30, justifyContent: 'center', alignItems: 'center' },
  popEffectText: { fontSize: 24 },

  comboTextContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  comboTextBig: { fontSize: 32, fontWeight: 'bold', color: APP_THEME.accentOrange, textShadowColor: '#000', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 4 },

  modeBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 6,
    paddingBottom: 10,
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: SIZES.radiusSm,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  modeButtonActive: { backgroundColor: APP_THEME.accentYellow, borderColor: APP_THEME.accentGold },
  modeEmoji: { fontSize: 14, marginRight: 4 },
  modeLabel: { fontSize: 11, fontWeight: 'bold', color: APP_THEME.textPrimary },

  gameOverOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  gameOverCard: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: 24,
    alignItems: 'center',
    minWidth: 280,
    borderWidth: 3,
    borderColor: APP_THEME.accentRed,
    ...SIZES.shadowLg,
  },
  gameOverEmoji: { fontSize: 48, marginBottom: 8 },
  gameOverTitle: { fontSize: 22, fontWeight: 'bold', color: APP_THEME.textPrimary, marginBottom: 8 },
  gameOverScore: { fontSize: 18, fontWeight: '600', color: APP_THEME.textPrimary, marginBottom: 4 },
  gameOverBest: { fontSize: 14, color: APP_THEME.textSecondary, marginBottom: 4 },
  gameOverCombo: { fontSize: 14, color: APP_THEME.accentOrange, marginBottom: 16 },
  restartButton: {
    backgroundColor: APP_THEME.accentGreen,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: SIZES.radiusLg,
    ...SIZES.shadowMd,
  },
  restartButtonText: { fontSize: 16, fontWeight: 'bold', color: APP_THEME.textPrimary },
});
