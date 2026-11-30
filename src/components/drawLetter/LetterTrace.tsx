/**
 * Холст «Нарисуй букву»: светлый шаблон буквы под реальными штрихами ребёнка.
 * Цвет появляется именно там, где ведут пальцем; прогресс считается по сегментам
 * шаблона, которые ребёнок реально провёл вдоль дорожки. ≥ 80% → onComplete.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import type { DrawLetter } from '../../data/drawLetterData';
import { APP_THEME } from '../../utils/theme';
import { strokePath } from '../../utils/traceShapes';
import { useSkiaLoaded } from '../vocab/skiaLoad';
import SkiaErrorBoundary from '../skia/SkiaErrorBoundary';
import {
  buildSegments,
  COMPLETE_AT,
  coveredFraction,
  addStrokePoint,
  filterStrokePoints,
  insideDrawZone,
  makeCoverState,
  TRACK_WIDTH,
  type Segment,
  type StrokePoint,
} from '../../utils/drawLetterGeometry';

/** Эмодзи вдоль пути - каждые 10% пути (до порога → 8 штук). */
const EMOJI_STEP = 0.1;
const EMOJI_POOL = ['⭐', '✨', '🌸', '🍀', '🎈', '🦋', '🌼'];
const RAINBOW_STOPS = APP_THEME.rainbowStops;
/** Эмодзи на холсте крупнее маленьких экранов - 28–36 px. */
const EMOJI_MIN_PX = 28;
const EMOJI_MAX_PX = 36;

export type TraceStroke = StrokePoint[];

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
  /** true - буква уходит (fade + scale), касания отключены. */
  revealed: boolean;
  onProgress: (p: number) => void;
  onComplete: () => void;
  /** Цвет текущего штриха и признак рисования - для ореола за холстом. */
  onInk?: (ink: { color: string; active: boolean }) => void;
  accessibilityLabel: string;
};

export default function LetterTrace({
  drawLetter,
  size,
  reduceMotion,
  revealed,
  onProgress,
  onComplete,
  onInk,
  accessibilityLabel,
}: Props) {
  const { segments, total } = useMemo(() => buildSegments(drawLetter.strokes), [drawLetter]);
  const templateD = useMemo(
    () => drawLetter.strokes.map((s) => strokePath(s, size, size)).join(' '),
    [drawLetter, size],
  );

  // Реальные штрихи ребёнка + текущий неотпущенный штрих.
  // На Skia-слое (после готовности CanvasKit) живой штрих идёт через
  // SharedValue без setState на каждое движение - SVG-фолбэк продолжает
  // через setLiveStroke (веб до загрузки wasm).
  const [strokes, setStrokes] = useState<TraceStroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<TraceStroke | null>(null);
  const currentRef = useRef<TraceStroke>([]);
  // Плоский нормализованный живой штрих для Skia ([x0,y0,x1,y1,...]).
  const liveStrokeSV: SharedValue<number[]> = useSharedValue<number[]>([]);

  // Цвет штриха совпадает с правилом рендера ниже (радуга по индексу штриха).
  // Колбэк - только на начало и конец штриха, не на каждое движение пальца.
  // drawingActive - boolean-статус (setState только на старт/конец штриха:
  // живой штрих на Skia-пути в стейт не пишется вовсе, см. addLivePoint).
  const [drawingActive, setDrawingActive] = useState(false);
  const isDrawing = drawingActive;
  const inkColor = RAINBOW_STOPS[strokes.length % RAINBOW_STOPS.length];
  const onInkRef = useRef(onInk);
  onInkRef.current = onInk;
  useEffect(() => {
    onInkRef.current?.({ color: inkColor, active: isDrawing });
  }, [isDrawing, inkColor]);

  // Покрытие шаблона
  const coverState = useMemo(() => makeCoverState(segments.length), [segments.length]);

  // Готовность CanvasKit (веб): когда готов - штрихи рисует Skia-слой
  // (сглаженные пути, свечение, искры на кончике), до готовности и при
  // неудаче загрузки - SVG-фолбэк (паттерн vocab: useSkiaLoaded).
  // Модуль со статическим импортом Skia вычисляется в момент require(),
  // поэтому require()-ится только по готовности, внутри useMemo.
  const skiaReady = useSkiaLoaded();
  const skiaReadyRef = useRef<boolean | null>(skiaReady);
  skiaReadyRef.current = skiaReady;
  const SkiaLayer = useMemo(
    () => (skiaReady === true ? require('./LetterTraceSkia').default : null),
    [skiaReady],
  );

  const [emojis, setEmojis] = useState<EmojiItem[]>([]);
  const nextEmojiRef = useRef(EMOJI_STEP);
  const doneRef = useRef(false);
  const emojiIdRef = useRef(0);
  const revealedRef = useRef(revealed);
  revealedRef.current = revealed;
  const cbRef = useRef({ onProgress, onComplete });
  cbRef.current = { onProgress, onComplete };

  // Подсказка до первого касания: шаблон мягко «дышит» (opacity 1 ↔ 0.75, 800 мс).
  // Касание, уход буквы или «Уменьшить движение» - статично, без пульса
  const hint = useSharedValue(1);
  const touched = strokes.length > 0 || liveStroke !== null || drawingActive;
  useEffect(() => {
    cancelAnimation(hint);
    if (touched || revealed || reduceMotion) {
      hint.value = 1;
      return undefined;
    }
    hint.value = withRepeat(
      withTiming(0.75, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    return () => cancelAnimation(hint);
  }, [touched, revealed, reduceMotion, hint]);
  const hintStyle = useAnimatedStyle(() => ({ opacity: hint.value }));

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

  // Пересчитать прогресс и эмодзи после новых пройденных сегментов
  const afterCover = useCallback(
    (fresh: number[]) => {
      if (fresh.length === 0) return;
      const p = coveredFraction(segments, total, coverState.covered);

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
    [segments, total, coverState],
  );

  // Штрих фиксируется: палец отпущен или ушёл за зону рисования
  const commitStroke = useCallback(() => {
    const raw = currentRef.current;
    if (raw.length === 0) return;
    currentRef.current = [];
    liveStrokeSV.value = []; // Skia-слой: живой штрих погашен
    setLiveStroke(null);
    setDrawingActive(false);
    const filtered = filterStrokePoints(raw);
    if (filtered.length > 0) setStrokes((prev) => [...prev, filtered]);
  }, []);

  const addLivePoint = useCallback(
    (x: number, y: number) => {
      if (revealedRef.current || doneRef.current) return false;
      const point: StrokePoint = { x, y };
      // За пределами зоны (CLAMP_RADIUS от дорожки) точка не рисуется и не засчитывается:
      // штрих обрывается, новый начнётся, когда палец вернётся в зону
      if (x < 0 || x > 1 || y < 0 || y > 1 || !insideDrawZone(point, segments)) {
        commitStroke();
        return false;
      }
      const last = currentRef.current[currentRef.current.length - 1];
      if (last) {
        const dx = x - last.x;
        const dy = y - last.y;
        if (dx * dx + dy * dy < 1e-10) return false; // игнорируем дубли
      }
      currentRef.current.push(point);
      setDrawingActive(true); // замолкает после первого true (re-render нет)
      // Skia-слой: горячий путь без setState (перерисовка по derived от SV);
      // SVG-фолбэк живёт на setState, как раньше.
      const flat = currentRef.current.flatMap((p) => [p.x, p.y]);
      liveStrokeSV.value = flat;
      if (skiaReadyRef.current !== true) setLiveStroke([...currentRef.current]);
      const fresh = addStrokePoint(point, last ?? null, segments, coverState);
      afterCover(fresh);
      return true;
    },
    [segments, coverState, afterCover, commitStroke, liveStrokeSV],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !revealedRef.current,
        onMoveShouldSetPanResponder: () => !revealedRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          currentRef.current = [];
          const { locationX, locationY } = evt.nativeEvent;
          addLivePoint(locationX / size, locationY / size);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          addLivePoint(locationX / size, locationY / size);
        },
        onPanResponderRelease: () => commitStroke(),
        onPanResponderTerminate: () => commitStroke(),
      }),
    [addLivePoint, commitStroke, size],
  );

  // Рендер реальных штрихов поверх шаблона
  const strokeNodes = useMemo(() => {
    const all: TraceStroke[] = liveStroke ? [...strokes, liveStroke] : strokes;
    return all.map((stroke, idx) => {
      const d = strokePath(stroke.map((p) => [p.x, p.y]), size, size);
      const color = RAINBOW_STOPS[idx % RAINBOW_STOPS.length];
      return (
        <Path
          key={`s-${idx}`}
          d={d}
          stroke={color}
          strokeWidth={TRACK_WIDTH * size * 0.85}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  }, [strokes, liveStroke, size]);

  return (
    <View
      {...panResponder.panHandlers}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, letterStyle]} pointerEvents="none">
        <Animated.View style={[StyleSheet.absoluteFill, hintStyle]} pointerEvents="none">
          {SkiaLayer ? (
            <SkiaErrorBoundary>
              <SkiaLayer templateD={templateD} strokes={strokes} liveStroke={liveStrokeSV} size={size} />
            </SkiaErrorBoundary>
          ) : (
            <Svg width={size} height={size}>
              <Path
                d={templateD}
                stroke={APP_THEME.surfaceMuted}
                strokeWidth={TRACK_WIDTH * size}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {strokeNodes}
            </Svg>
          )}
        </Animated.View>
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
