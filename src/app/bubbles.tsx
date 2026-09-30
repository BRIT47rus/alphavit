import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { playSfx, refreshSoundSettings } from '../utils/sounds';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import { addStars, getStars, getBestScores, updateBestScore } from '../utils/storage';

const ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

const LETTER_SOUNDS: { [key: string]: string } = {
  А: 'а',
  Б: 'бэ',
  В: 'вэ',
  Г: 'гэ',
  Д: 'дэ',
  Е: 'е',
  Ё: 'ё',
  Ж: 'жэ',
  З: 'зэ',
  И: 'и',
  Й: 'й',
  К: 'ка',
  Л: 'эль',
  М: 'эм',
  Н: 'эн',
  О: 'о',
  П: 'пэ',
  Р: 'эр',
  С: 'эс',
  Т: 'тэ',
  У: 'у',
  Ф: 'эф',
  Х: 'ха',
  Ц: 'цэ',
  Ч: 'че',
  Ш: 'ша',
  Щ: 'ща',
  Ъ: 'твёрдый знак',
  Ы: 'ы',
  Ь: 'мягкий знак',
  Э: 'э',
  Ю: 'ю',
  Я: 'я',
};

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const TOP_BAR_HEIGHT = 56;
const HINT_HEIGHT = 56;
const FIELD_H = SCREEN_H - TOP_BAR_HEIGHT - HINT_HEIGHT;

const BUBBLE_SIZE = Math.min(80, Math.floor(FIELD_H * 0.28));
const BUBBLE_RADIUS = BUBBLE_SIZE / 2;
const BUBBLE_COUNT = 7;
const TARGET_HITS = 3;
const TICK_MS = 33;

const RESTITUTION = 0.95;

const BUBBLE_COLORS = ['#FF6B6B', '#4D96FF', '#6BCB77', '#FFB800', '#A66DD4', '#FF9F1C', '#3BC9DB'];

const COLOR_CORRECT = '#6BCB77';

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
};

let nextId = 1;

function randomLetter(target: string, forceTarget: boolean): string {
  if (forceTarget) return target;
  let l = target;
  while (l === target) {
    l = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return l;
}

function createBubble(
  target: string,
  forceTarget: boolean,
  excludePositions: { x: number; y: number }[],
): Bubble {
  const letter = randomLetter(target, forceTarget);
  const maxX = Math.max(1, SCREEN_W - BUBBLE_SIZE);
  const maxY = Math.max(1, FIELD_H - BUBBLE_SIZE);

  let x = 0,
    y = 0,
    best = -1;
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
      x = tx;
      y = ty;
    }
    if (minDist > BUBBLE_SIZE * 1.4) break;
  }

  const speed = 1.4 + Math.random() * 1.2;
  const angle = Math.random() * Math.PI * 2;

  return {
    id: nextId++,
    letter,
    isTarget: letter === target,
    color: BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)],
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    pos: new Animated.ValueXY({ x, y }),
    opacity: new Animated.Value(0),
    scale: new Animated.Value(1),
    isPopping: false,
  };
}

function resolveCollisions(bubbles: Bubble[]) {
  const minDist = BUBBLE_RADIUS * 2;

  for (let i = 0; i < bubbles.length; i++) {
    const a = bubbles[i];
    if (a.isPopping) continue;
    for (let j = i + 1; j < bubbles.length; j++) {
      const b = bubbles[j];
      if (b.isPopping) continue;

      const ax = a.x + BUBBLE_RADIUS;
      const ay = a.y + BUBBLE_RADIUS;
      const bx = b.x + BUBBLE_RADIUS;
      const by = b.y + BUBBLE_RADIUS;

      let dx = bx - ax;
      let dy = by - ay;
      let dist = Math.hypot(dx, dy);

      if (dist === 0) {
        dx = Math.random() - 0.5;
        dy = Math.random() - 0.5;
        dist = Math.hypot(dx, dy) || 0.001;
      }

      if (dist >= minDist) continue;

      const nx = dx / dist;
      const ny = dy / dist;

      const overlap = minDist - dist;
      const shift = overlap / 2 + 0.5;

      a.x -= nx * shift;
      a.y -= ny * shift;
      b.x += nx * shift;
      b.y += ny * shift;

      const vrel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vrel > 0) continue;

      const impulse = (-(1 + RESTITUTION) * vrel) / 2;

      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;
    }
  }
}

export default function BubblesScreen() {
  const router = useRouter();

  const [target, setTarget] = useState<string>(
    () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)],
  );
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [stars, setStars] = useState(0);
  const [bubbleList, setBubbleList] = useState<Bubble[]>([]);
  const [taskText, setTaskText] = useState('');
  // Лучший результат по очкам
  const [bestScore, setBestScore] = useState(0);

  const bubblesRef = useRef<Bubble[]>([]);
  const targetRef = useRef(target);
  targetRef.current = target;
  const transitioningRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    bubblesRef.current = bubbleList;
  }, [bubbleList]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);

      // Загружаем лучший результат
      getBestScores().then((b) => setBestScore(b.bubblesScore ?? 0));

      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
      };
    }, []),
  );

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  const announce = useCallback((letter: string) => {
    Speech.stop();
    Speech.speak(`Найди букву ${LETTER_SOUNDS[letter]}`, {
      language: 'ru-RU',
      pitch: 1.1,
      rate: 0.85,
    });
  }, []);

  // ─── Инициализация раунда ──────────────────────────────
  useEffect(() => {
    setHits(0);
    setTaskText(target);

    const initial: Bubble[] = [];
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const forceTarget = i < 3;
      const b = createBubble(
        target,
        forceTarget,
        initial.map((x) => ({ x: x.x, y: x.y })),
      );
      initial.push(b);
    }
    setBubbleList(initial);

    initial.forEach((b, idx) => {
      Animated.timing(b.opacity, {
        toValue: 1,
        duration: 320,
        delay: idx * 40,
        useNativeDriver: true,
      }).start();
    });

    transitioningRef.current = false;

    const t = setTimeout(() => announce(target), 300);
    pendingTimeoutsRef.current.push(t);
  }, [target, announce]);

  // ─── Движение + столкновения ────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      const list = bubblesRef.current;
      const maxX = SCREEN_W - BUBBLE_SIZE;
      const maxY = FIELD_H - BUBBLE_SIZE;

      list.forEach((b) => {
        if (b.isPopping) return;
        b.x += b.vx;
        b.y += b.vy;

        if (b.x <= 0) {
          b.x = 0;
          b.vx = Math.abs(b.vx);
        }
        if (b.x >= maxX) {
          b.x = maxX;
          b.vx = -Math.abs(b.vx);
        }
        if (b.y <= 0) {
          b.y = 0;
          b.vy = Math.abs(b.vy);
        }
        if (b.y >= maxY) {
          b.y = maxY;
          b.vy = -Math.abs(b.vy);
        }
      });

      resolveCollisions(list);

      list.forEach((b) => {
        if (b.isPopping) return;
        if (b.x < 0) b.x = 0;
        if (b.x > maxX) b.x = maxX;
        if (b.y < 0) b.y = 0;
        if (b.y > maxY) b.y = maxY;
        b.pos.setValue({ x: b.x, y: b.y });
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  // ─── Мягкий переход между буквами ───────────────────────
  const nextTarget = useCallback(() => {
    if (transitioningRef.current) return;
    transitioningRef.current = true;

    bubblesRef.current.forEach((b, idx) => {
      b.isPopping = true;
      Animated.parallel([
        Animated.timing(b.opacity, {
          toValue: 0,
          duration: 280,
          delay: idx * 25,
          useNativeDriver: true,
        }),
        Animated.timing(b.scale, {
          toValue: 0.5,
          duration: 280,
          delay: idx * 25,
          useNativeDriver: true,
        }),
      ]).start();
    });

    schedule(() => {
      let next = targetRef.current;
      while (next === targetRef.current) {
        next = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      }
      setTarget(next);
    }, 360);
  }, [schedule]);

  // ─── Тап по шарику ───────────────────────────────────────
  const handleBubblePress = useCallback(
    (b: Bubble) => {
      if (transitioningRef.current) return;
      if (b.isPopping) return;

      if (b.isTarget) {
        b.isPopping = true;

        playSfx('pop');

        setBubbleList((prev) =>
          prev.map((x) => (x.id === b.id ? { ...x, color: COLOR_CORRECT } : x)),
        );

        // ─── ОБНОВЛЕНИЕ СЧЁТА И РЕКОРДА ────────────────────
        setScore((prevScore) => {
          const newScore = prevScore + 1;
          updateBestScore('bubblesScore', newScore, 'max').then((result) => {
            if (result.updated) setBestScore(result.current);
          });
          return newScore;
        });
        // ──────────────────────────────────────────────────

        Speech.stop();
        Speech.speak('Молодец!', { language: 'ru-RU', pitch: 1.3, rate: 1.0 });

        Animated.sequence([
          Animated.spring(b.scale, {
            toValue: 1.4,
            friction: 4,
            tension: 140,
            useNativeDriver: true,
          }),
          Animated.delay(220),
          Animated.parallel([
            Animated.timing(b.opacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(b.scale, {
              toValue: 1.75,
              duration: 200,
              useNativeDriver: true,
            }),
          ]),
        ]).start(() => {
          setBubbleList((prev) => {
            const without = prev.filter((x) => x.id !== b.id);
            const newB = createBubble(
              targetRef.current,
              false,
              without.map((x) => ({ x: x.x, y: x.y })),
            );
            Animated.timing(newB.opacity, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }).start();
            return [...without, newB];
          });

          setHits((h) => {
            const next = h + 1;
            if (next >= TARGET_HITS) {
              playSfx('star');
              (async () => {
                const total = await addStars(1);
                setStars(total);
              })();
              schedule(() => nextTarget(), 500);
              return 0;
            }
            return next;
          });
        });
      } else {
        playSfx('wrong');
        Speech.stop();
        Speech.speak('Попробуй ещё', { language: 'ru-RU', pitch: 1.0, rate: 1.0 });
        Animated.sequence([
          Animated.timing(b.scale, { toValue: 0.85, duration: 80, useNativeDriver: true }),
          Animated.spring(b.scale, { toValue: 1, friction: 4, useNativeDriver: true }),
        ]).start();
      }
    },
    [nextTarget, schedule],
  );

  // Идёт ли рекордная партия?
  const isOnRecord = score > 0 && score >= bestScore && bestScore > 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            playSfx('click');
            router.back();
          }}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>{isOnRecord ? '🏅 Рекорд!' : 'Очки'}</Text>
          <Text style={[styles.scoreValue, isOnRecord && { color: '#6BCB77' }]}>{score}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Рекорд</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>🏅 {bestScore}</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>До звезды</Text>
          <Text style={[styles.scoreValue, { color: '#FFB800' }]}>
            {hits}/{TARGET_HITS}
          </Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Звёзды</Text>
          <Text style={[styles.scoreValue, { color: '#B8860B' }]}>⭐ {stars}</Text>
        </View>
      </View>

      <View style={styles.hintBar}>
        <Text style={styles.hintText}>Лопни шарики с буквой</Text>
        <View style={styles.hintLetterBox}>
          <Text style={styles.hintLetter}>{taskText}</Text>
        </View>
      </View>

      <View style={styles.gameArea}>
        {bubbleList.map((b) => (
          <Animated.View
            key={b.id}
            style={[
              styles.bubbleWrap,
              {
                opacity: b.opacity,
                transform: [...b.pos.getTranslateTransform(), { scale: b.scale }],
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleBubblePress(b)}
              style={[
                styles.bubble,
                { backgroundColor: b.color, width: BUBBLE_SIZE, height: BUBBLE_SIZE },
              ]}
            >
              <Text style={[styles.bubbleText, { fontSize: BUBBLE_SIZE * 0.55 }]}>{b.letter}</Text>
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7' },

  topBar: {
    height: TOP_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  backButton: { padding: 8, width: 50, alignItems: 'center' },
  backButtonText: { fontSize: 34, color: '#4D96FF', fontWeight: 'bold', lineHeight: 36 },

  scoreBox: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    minWidth: 65,
    marginHorizontal: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  scoreLabel: { fontSize: 9, color: '#8A8A8A' },
  scoreValue: { fontSize: 14, fontWeight: 'bold', color: '#4D96FF' },

  hintBar: {
    height: HINT_HEIGHT,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  hintText: {
    fontSize: 18,
    color: '#4A4A4A',
    marginRight: 12,
  },
  hintLetterBox: {
    minWidth: 56,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#FF6B6B',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  hintLetter: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 40,
  },

  gameArea: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },

  bubbleWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  bubble: {
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  bubbleText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
