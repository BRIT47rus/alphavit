import * as Speech from 'expo-speech';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Animated } from 'react-native';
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
  screenW: number,
  fieldH: number,
  bubbleSize: number,
  speedBase: number,
): Bubble {
  const letter = randomLetter(target, forceTarget);
  const maxX = Math.max(1, screenW - bubbleSize);
  const maxY = Math.max(1, fieldH - bubbleSize);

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
    if (minDist > bubbleSize * 1.4) break;
  }

  const speed = speedBase + Math.random() * (speedBase * 0.8);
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

function resolveCollisions(bubbles: Bubble[], bubbleRadius: number) {
  const minDist = bubbleRadius * 2;

  for (let i = 0; i < bubbles.length; i++) {
    const a = bubbles[i];
    if (a.isPopping) continue;
    for (let j = i + 1; j < bubbles.length; j++) {
      const b = bubbles[j];
      if (b.isPopping) continue;

      const ax = a.x + bubbleRadius;
      const ay = a.y + bubbleRadius;
      const bx = b.x + bubbleRadius;
      const by = b.y + bubbleRadius;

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

  const bubbleCount = r.isSmall ? 5 : r.isTablet ? 10 : 7;
  const speedBase = r.isSmall ? 0.9 : r.isTablet ? 2.0 : 1.4;

  const fieldH = r.height - topBarH - hintBarH;
  const screenW = r.width;

  const sizesRef = useRef({
    screenW,
    fieldH,
    bubbleSize: bubbleSizeClamped,
    bubbleRadius,
    speedBase,
  });
  sizesRef.current = {
    screenW,
    fieldH,
    bubbleSize: bubbleSizeClamped,
    bubbleRadius,
    speedBase,
  };

  const bubbleFontSize = Math.floor(bubbleSizeClamped * 0.55);
  const hintTextSize = r.s(r.isSmall ? 14 : 18);
  const hintLetterBoxH = r.s(r.isSmall ? 38 : 48);
  const hintLetterBoxW = r.s(r.isSmall ? 44 : 56);
  const hintLetterSize = r.s(r.isSmall ? 28 : 36);
  const backBtnSize = r.s(r.isSmall ? 28 : 34);
  const scoreBoxMinW = r.s(r.isSmall ? 55 : 70);
  const scoreLabelSize = r.s(r.isSmall ? 8 : 10);
  const scoreValueSize = r.s(r.isSmall ? 12 : 16);

  const [target, setTarget] = useState<string>(
    () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)],
  );
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [stars, setStars] = useState(0);
  const [bubbleList, setBubbleList] = useState<Bubble[]>([]);
  const [taskText, setTaskText] = useState('');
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

  useEffect(() => {
    setHits(0);
    setTaskText(target);

    const { screenW: sw, fieldH: fh, bubbleSize: bs, speedBase: sp } = sizesRef.current;

    const initial: Bubble[] = [];
    for (let i = 0; i < bubbleCount; i++) {
      const forceTarget = i < 3;
      const b = createBubble(
        target,
        forceTarget,
        initial.map((x) => ({ x: x.x, y: x.y })),
        sw,
        fh,
        bs,
        sp,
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
  }, [target, announce, bubbleCount]);

  useEffect(() => {
    const id = setInterval(() => {
      const { screenW: sw, fieldH: fh, bubbleSize: bs, bubbleRadius: br } = sizesRef.current;
      const list = bubblesRef.current;
      const maxX = sw - bs;
      const maxY = fh - bs;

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

      resolveCollisions(list, br);

      list.forEach((b) => {
        if (b.isPopping) return;
        if (b.x < 0) b.x = 0;
        if (b.x > maxX) b.x = maxX;
        if (b.y < 0) b.y = 0;
        if (b.y > maxY) b.y = maxY;
        b.pos.setValue({ x: b.x, y: b.y });
      });
    }, 33);
    return () => clearInterval(id);
  }, []);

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

        setScore((prevScore) => {
          const newScore = prevScore + 1;
          updateBestScore('bubblesScore', newScore, 'max').then((result) => {
            if (result.updated) setBestScore(result.current);
          });
          return newScore;
        });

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
          const { screenW: sw, fieldH: fh, bubbleSize: bs, speedBase: sp } = sizesRef.current;

          setBubbleList((prev) => {
            const without = prev.filter((x) => x.id !== b.id);
            const newB = createBubble(
              targetRef.current,
              false,
              without.map((x) => ({ x: x.x, y: x.y })),
              sw,
              fh,
              bs,
              sp,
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
            if (next >= 3) {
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

  const isOnRecord = score > 0 && score >= bestScore && bestScore > 0;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <TouchableOpacity
            style={{
              width: r.s(44),
              height: topBarH,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={() => {
              playSfx('click');
              router.back();
            }}
          >
            <Text
              style={{
                fontSize: backBtnSize,
                color: APP_THEME.accentBlue,
                fontWeight: 'bold',
                lineHeight: backBtnSize + 2,
              }}
            >
              ←
            </Text>
          </TouchableOpacity>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>
              {isOnRecord ? '🏅 Рекорд!' : 'Очки'}
            </Text>
            <Text
              style={[
                styles.scoreValue,
                {
                  fontSize: scoreValueSize,
                  color: isOnRecord ? APP_THEME.accentGreen : APP_THEME.accentBlue,
                },
              ]}
            >
              {score}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Рекорд</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              🏅 {bestScore}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>До звезды</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.accentGold }]}
            >
              {hits}/3
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreLabel, { fontSize: scoreLabelSize }]}>Звёзды</Text>
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.starDark }]}
            >
              ⭐ {stars}
            </Text>
          </View>
        </View>

        {/* Плашка с буквой */}
        <View style={[styles.hintBar, { height: hintBarH, paddingHorizontal: paddingH }]}>
          <Text style={[styles.hintText, { fontSize: hintTextSize, marginRight: r.s(10) }]}>
            Лопни шарики с буквой
          </Text>
          <View
            style={[
              styles.hintLetterBox,
              {
                minWidth: hintLetterBoxW,
                height: hintLetterBoxH,
                paddingHorizontal: r.s(12),
                borderRadius: r.s(14),
              },
            ]}
          >
            <Text
              style={[
                styles.hintLetter,
                { fontSize: hintLetterSize, lineHeight: hintLetterSize + 4 },
              ]}
            >
              {taskText}
            </Text>
          </View>
        </View>

        {/* Игровое поле */}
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
                  {
                    backgroundColor: b.color,
                    width: bubbleSizeClamped,
                    height: bubbleSizeClamped,
                  },
                ]}
              >
                <Text style={[styles.bubbleText, { fontSize: bubbleFontSize }]}>{b.letter}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  scoreLabel: { color: APP_THEME.textSecondary },
  scoreValue: { fontWeight: 'bold' },

  hintBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: { color: APP_THEME.textPrimary },
  hintLetterBox: {
    backgroundColor: APP_THEME.accentRed,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  hintLetter: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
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
    color: APP_THEME.surface,
    fontWeight: 'bold',
  },
});
