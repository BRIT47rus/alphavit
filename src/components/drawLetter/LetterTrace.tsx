/**
 * Холст «Нарисуй букву»: шаблон буквы (серый), пройденная дорожка — радугой,
 * эмодзи вдоль пути каждые 10%. Палец ведёт по трафарету: точки вне дорожки
 * не засчитываются (markCovered). ≥ 80% → onComplete (один раз).
 * После onComplete экран переводит revealed=true — буква уходит (fade + scale).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { DrawLetter } from '../../data/drawLetterData';
import { APP_THEME } from '../../utils/theme';
import { strokePath } from '../../utils/traceShapes';
import {
  buildSegments,
  coveredFraction,
  markCovered,
  TRACK_WIDTH,
  type Segment,
} from '../../utils/drawLetterGeometry';

/** Порог «оживления»: доля пройденного пути. */
export const COMPLETE_AT = 0.8;
/** Эмодзи вдоль пути — каждые 10% пути (до порога → 8 штук). */
const EMOJI_STEP = 0.1;
const EMOJI_POOL = ['⭐', '✨', '🌸', '🍀', '🎈', '🦋', '🌼'];
const RAINBOW_STOPS = APP_THEME.rainbowStops;
/** Эмодзи на холсте крупнее маленьких экранов — 28–36 px. */
const EMOJI_MIN_PX = 28;
const EMOJI_MAX_PX = 36;

type EmojiItem = {
  id: number;
  x: number;
  y: number;
  emoji: string;
  alpha: number;
  delay: number;
};

type Props = {
  drawLetter: DrawLetter;
  size: number;
  reduceMotion: boolean;
  /** true — буква уходит (fade + scale), касания отключены. */
  revealed: boolean;
  onProgress: (p: number) => void;
  onComplete: () => void;
  accessibilityLabel: string;
};

export default function LetterTrace({
  drawLetter,
  size,
  reduceMotion,
  revealed,
  onProgress,
  onComplete,
  accessibilityLabel,
}: Props) {
  const { segments, total } = useMemo(() => buildSegments(drawLetter.strokes), [drawLetter]);
  const templateD = useMemo(
    () => drawLetter.strokes.map((s) => strokePath(s, size, size)).join(' '),
    [drawLetter, size],
  );

  // Пройденные сегменты и состояние — в ref, перерисовка по version
  const [covered] = useState(() => new Uint8Array(segments.length));
  const [version, setVersion] = useState(0);
  const [emojis, setEmojis] = useState<EmojiItem[]>([]);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const nextEmojiRef = useRef(EMOJI_STEP);
  const doneRef = useRef(false);
  const emojiIdRef = useRef(0);
  const revealedRef = useRef(revealed);
  revealedRef.current = revealed;
  const cbRef = useRef({ onProgress, onComplete });
  cbRef.current = { onProgress, onComplete };

  const reveal = useSharedValue(0);
  useEffect(() => {
    if (!revealed) {
      reveal.value = 0;
      return;
    }
    reveal.value = reduceMotion ? 1 : withTiming(1, { duration: 250, easing: Easing.in(Easing.cubic) });
  }, [revealed, reduceMotion, reveal]);

  const letterStyle = useAnimatedStyle(() => ({
    opacity: 1 - reveal.value,
    transform: [{ scale: 1 - 0.5 * reveal.value }],
  }));

  const emojiPx = Math.round(Math.min(EMOJI_MAX_PX, Math.max(EMOJI_MIN_PX, size * 0.11)));

  const addPoint = useCallback(
    (x: number, y: number) => {
      if (revealedRef.current || doneRef.current) return;
      if (x < 0 || x > 1 || y < 0 || y > 1) {
        lastRef.current = null;
        return;
      }
      const from = lastRef.current ?? { x, y };
      lastRef.current = { x, y };
      const fresh = markCovered(from, { x, y }, segments, covered);
      if (fresh.length === 0) return;

      const p = coveredFraction(segments, total, covered);
      setVersion((v) => v + 1);

      const placed: EmojiItem[] = [];
      while (p + 1e-9 >= nextEmojiRef.current && nextEmojiRef.current <= COMPLETE_AT + 1e-9) {
        nextEmojiRef.current += EMOJI_STEP;
        const seg: Segment = segments[fresh[fresh.length - 1]];
        emojiIdRef.current += 1;
        placed.push({
          id: emojiIdRef.current,
          x: (seg.ax + seg.bx) / 2,
          y: (seg.ay + seg.by) / 2,
          emoji: EMOJI_POOL[Math.floor(Math.random() * EMOJI_POOL.length)],
          alpha: 0.6 + Math.random() * 0.2,
          delay: placed.length * 50,
        });
      }
      if (placed.length > 0) setEmojis((prev) => [...prev, ...placed]);

      cbRef.current.onProgress(p);
      if (p + 1e-9 >= COMPLETE_AT) {
        doneRef.current = true;
        cbRef.current.onComplete();
      }
    },
    [segments, total, covered],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !revealedRef.current,
        onMoveShouldSetPanResponder: () => !revealedRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          lastRef.current = null;
          addPoint(locationX / size, locationY / size);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          addPoint(locationX / size, locationY / size);
        },
        onPanResponderRelease: () => {
          lastRef.current = null;
        },
        onPanResponderTerminate: () => {
          lastRef.current = null;
        },
      }),
    [addPoint, size],
  );

  // Радуга: каждый пройденный сегмент — свой цвет по позиции вдоль буквы
  const rainbowNodes = useMemo(() => {
    const n = segments.length;
    const nodes: React.ReactNode[] = [];
    for (let i = 0; i < n; i++) {
      if (!covered[i]) continue;
      const seg = segments[i];
      const t = n <= 1 ? 0.5 : i / (n - 1);
      const stopIdx = Math.min(RAINBOW_STOPS.length - 1, Math.floor(t * RAINBOW_STOPS.length));
      nodes.push(
        <Path
          key={i}
          d={`M ${seg.ax * size} ${seg.ay * size} L ${seg.bx * size} ${seg.by * size}`}
          stroke={RAINBOW_STOPS[stopIdx]}
          strokeWidth={TRACK_WIDTH * size}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />,
      );
    }
    return nodes;
    // version — сигнал перерисовки: covered мутируется в ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segments, covered, version, size]);

  return (
    <View
      {...panResponder.panHandlers}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, letterStyle]} pointerEvents="none">
        <Svg width={size} height={size}>
          <Path
            d={templateD}
            stroke={APP_THEME.surfaceMuted}
            strokeWidth={TRACK_WIDTH * size}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {rainbowNodes}
        </Svg>
        {emojis.map((e) => (
          <TraceEmoji
            key={e.id}
            item={e}
            size={size}
            emojiPx={emojiPx}
            reduceMotion={reduceMotion}
          />
        ))}
      </Animated.View>
    </View>
  );
}

function TraceEmoji({
  item,
  size,
  emojiPx,
  reduceMotion,
}: {
  item: EmojiItem;
  size: number;
  emojiPx: number;
  reduceMotion: boolean;
}) {
  const appear = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    appear.value = withDelay(item.delay, withSpring(1, { damping: 10, stiffness: 180 }));
  }, [appear, item.delay, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: item.alpha * appear.value,
    transform: [{ scale: appear.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.emoji,
        {
          left: item.x * size - emojiPx / 2,
          top: item.y * size - emojiPx / 2,
          width: emojiPx,
          height: emojiPx,
        },
        style,
      ]}
    >
      <Text style={{ fontSize: emojiPx * 0.85 }}>{item.emoji}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  emoji: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
