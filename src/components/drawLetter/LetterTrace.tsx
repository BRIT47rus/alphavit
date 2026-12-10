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
import { StrokeLine, strokeLayerStyle } from './StrokeViews';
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
  // Живой штрих НЕ идёт через React state: на 120 Гц это давало полный
  // re-render дерева (SVG + эмодзи) 120 раз в секунду - «рисую, но не вижу».
  // Теперь строка path пишется в shared value, а Path обновляется на UI-потоке
  // (useAnimatedProps). setState - только на старт/конец штриха.
  const [strokes, setStrokes] = useState<TraceStroke[]>([]);
  const currentRef = useRef<TraceStroke>([]);
  // Плоский нормализованный живой штрих для Skia ([x0,y0,x1,y1,...]).
  const liveStrokeSV: SharedValue<number[]> = useSharedValue<number[]>([]);
  // Живой штрих для не-Skia пути: state, обновляется не чаще раза в кадр.
  const [liveStroke, setLiveStroke] = useState<TraceStroke | null>(null);

  // Цвет штриха совпадает с правилом рендера ниже (радуга по индексу штриха).
  // Колбэк - только на начало и конец штриха, не на каждое движение пальца.
  // drawingActive - boolean-статус (setState только на старт/конец штриха:
  // живой штрих на Skia-пути в стейт не пишется вовсе, см. addLivePoint).
  const [drawingActive, setDrawingActive] = useState(false);
  const isDrawing = drawingActive;
  // Не-Skia путь: setState не чаще одного кадра (Android шлёт несколько move за кадр).
  const liveRafRef = useRef<number | null>(null);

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
  // неудаче загрузки - слой View-отрезков StrokeViews (паттерн vocab:
  // useSkiaLoaded). Модуль со статическим импортом Skia вычисляется в момент
  // require(), поэтому require()-ится только по готовности, внутри useMemo.
  // AlphabetKids: гейт нативной Skia живёт в skiaLoad (платформенное
  // расщепление, NATIVE_SKIA_ENABLED=false) - отдельный флага не нужно.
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
  const touched = strokes.length > 0 || drawingActive;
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
    if (liveRafRef.current != null) {
      cancelAnimationFrame(liveRafRef.current);
      liveRafRef.current = null;
    }
    liveStrokeSV.value = []; // Skia-слой: живой штрих погашен
    setLiveStroke(null);
    setDrawingActive(false);
    const filtered = filterStrokePoints(raw);
    if (filtered.length > 0) setStrokes((prev) => [...prev, filtered]);
  }, [liveStrokeSV]);

  // Не-Skia путь: живой штрих в state не чаще одного кадра.
  const flushLive = useCallback(() => {
    if (skiaReadyRef.current === true) return;
    if (liveRafRef.current != null) return;
    liveRafRef.current = requestAnimationFrame(() => {
      liveRafRef.current = null;
      setLiveStroke(currentRef.current.length ? [...currentRef.current] : null);
    });
  }, []);

  useEffect(
    () => () => {
      if (liveRafRef.current != null) cancelAnimationFrame(liveRafRef.current);
    },
    [],
  );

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
        if (dx * dx + dy * dy < 0.004 * 0.004) return false; // дребезг
      }
      currentRef.current.push(point);
      setDrawingActive(true); // замолкает после первого true (re-render нет)
      // Skia-слой: горячий путь без setState (перерисовка по derived от SV);
      // View-фолбэк - отложенный setState раз в кадр (см. flushLive).
      if (skiaReadyRef.current === true) {
        liveStrokeSV.value = currentRef.current.flatMap((p) => [p.x, p.y]);
      } else {
        flushLive();
      }
      const fresh = addStrokePoint(point, last ?? null, segments, coverState);
      afterCover(fresh);
      return true;
    },
    [segments, coverState, afterCover, commitStroke, liveStrokeSV, flushLive],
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

  // Рендер реальных штрихов поверх шаблона.
  // Завершённые штрихи мемоизируем отдельно от живого: обновление живого
  // штриха раз в кадр не пересобирает пути уже нарисованных линий.
  // Штрихи - View-отрезками (StrokeViews): динамически добавляемый <Path>
  // в react-native-svg на Android (Fabric) не рендерится - тот же корень,
  // что в coloring-canvas/trace-letter (RuStore-паттерн 2, пиксель-тест 0).
  const committedNodes = useMemo(
    () =>
      strokes.map((stroke, idx) => (
        <StrokeLine
          key={`s-${idx}`}
          points={stroke.map((p) => ({ x: p.x * size, y: p.y * size }))}
          color={RAINBOW_STOPS[idx % RAINBOW_STOPS.length]}
          width={TRACK_WIDTH * size * 0.85}
        />
      )),
    [strokes, size],
  );
  const liveColor = RAINBOW_STOPS[strokes.length % RAINBOW_STOPS.length];
  const livePx = useMemo(
    () => (liveStroke ?? []).map((p) => ({ x: p.x * size, y: p.y * size })),
    [liveStroke, size],
  );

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
            <>
              <Svg width={size} height={size}>
                <Path
                  d={templateD}
                  stroke={APP_THEME.surfaceMuted}
                  strokeWidth={TRACK_WIDTH * size}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <View style={strokeLayerStyle} pointerEvents="none">
                {committedNodes}
                <StrokeLine points={livePx} color={liveColor} width={TRACK_WIDTH * size * 0.85} />
              </View>
            </>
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
      <Text allowFontScaling={false} style={{ fontSize: emojiPx * 0.85 }}>{item.emoji}</Text>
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
