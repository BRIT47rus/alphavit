import { petWin, petArtwork } from '../utils/petRewards';
/**
 * Холст раскраски: контурная картинка + штрихи пальцем выбранным цветом.
 *
 * Механика (PanResponder + react-native-svg, как у «Рисовалки»/draw-letter -
 * работает и на web, и в Android-сборке):
 *  - Слои холста: 1) SVG-штрихи ребёнка, 2) ПОВЕРХ - контурная картинка с
 *    mixBlendMode: 'multiply' (RN >= 0.76 на iOS/Android, RNW - CSS
 *    mix-blend-mode). Multiply: белый фон webp «пропускает» штрихи,
 *    а чёрный контур всегда остаётся НАД цветом - раскраска не «замалёвывается».
 *  - Ластик - штрих цветом фона (белый): под multiply он невидим на холсте,
 *    а в SVG перекрывает цветные штрихи ниже. Undo убирает и его.
 *  - Кисть - 3 размера (тонкая/средняя/толстая), «Отменить шаг», «Очистить всё»
 *    с подтверждением (showKidAlert - правило репозитория: не Alert.alert).
 *  - Озвучка входа - «буква + слово» через playVoiceSequence (гейт первого тапа
 *    встроен; у слова без mp3 - TTS-фолбэк). Выбор цвета/ластика - playSfx('pop'),
 *    инструменты - playSfx('click').
 *  - Параметры - ?id=<id> из data/coloringData.ts (в params живут только строки).
 */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Image as RNImage,
  PanResponder,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSkiaLoaded } from '../components/vocab/skiaLoad';
import SkiaErrorBoundary from '../components/skia/SkiaErrorBoundary';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import ScreenBackground from '../components/ScreenBackground';
import MascotPeek from '../components/mascot/MascotPeek';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';
import { COLORING_PAGES, type ColoringPage } from '../data/coloringData';
import { APP_THEME, COLORING_PALETTE } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import SideAdBanners from '../components/ads/SideAdBanners';
import {
  playSfx,
  refreshSoundSettings,
  stopActionSound,
  stopLetterSound,
  stopWordSound,
} from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence, type VoiceStep, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { Speech } from '../utils/speech';
import { showKidAlert } from '../utils/kidAlert';
import { ymReachGoal } from '../utils/metrikaGame';
import { useTimers } from '../hooks/useTimers';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import * as Haptics from 'expo-haptics';

/** Штрих: цвет + толщина (доля стороны холста) + точки в долях 0…1
 *  (нормализованы - переживают поворот экрана и смену размера окна). */
type Stroke = { color: string; w: number; pts: { x: number; y: number }[] };

/** Кисть: доля стороны холста на толщину штриха. */
const BRUSHES = [
  { label: 'Тонкая кисть', ratio: 0.03 },
  { label: 'Средняя кисть', ratio: 0.055 },
  { label: 'Толстая кисть', ratio: 0.09 },
] as const;
/** Ластик - широкий белый штрих (см. шапку файла). */
const ERASER_RATIO = 0.11;

/** Порог пути пальца (доля стороны холста): мельче - точку не добавляем. */
const MIN_POINT_STEP = 0.005;
/** Допуск за кромку холста, после которого штрих фиксируется (палец «вышел»). */
const EDGE_SLACK = 0.03;

export default function ColoringCanvasScreen() {
  const r = useResponsive();
  const { schedule, clearAll } = useTimers();
  const haptic = useSafeHaptic();

  const params = useLocalSearchParams<{ id?: string }>();
  const item: ColoringPage | undefined = useMemo(
    () => COLORING_PAGES.find((page) => page.id === params.id),
    [params.id],
  );
  const ready = Boolean(item && item.isAvailable && item.image != null && item.title);
  const reduceMotion = useReduceMotion();

  // ─── Штрихи, кисть, ластик ───────────────────────────────
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [live, setLive] = useState<Stroke | null>(null);
  const [colorIndex, setColorIndex] = useState(0);
  const [brushIndex, setBrushIndex] = useState(1);
  const [eraser, setEraser] = useState(false);
  // «Готово»: конфетти (общий компонент study) + блокировка повторных тапов
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [saving, setSaving] = useState(false);
  const boardRef = useRef<View>(null);
  const voiceRef = useRef<VoiceSequenceHandle | null>(null);

  const strokesRef = useRef<Stroke[]>([]);
  strokesRef.current = strokes;
  const colorRef = useRef(colorIndex);
  colorRef.current = colorIndex;
  const brushRef = useRef(brushIndex);
  brushRef.current = brushIndex;
  const eraserRef = useRef(eraser);
  eraserRef.current = eraser;
  const readyRef = useRef(ready);
  readyRef.current = ready;
  const liveRef = useRef<Stroke | null>(null);
  // Размер холста в пикселях - точки приходят из PanResponder в px, а штрихи
  // хранятся в долях 0…1; конвертация в обработчике жеста (см. addPoint)
  const boardSizeRef = useRef(1);

  /** Фиксировать текущий (неотпущенный) штрих. */
  const commitStroke = useCallback(() => {
    const raw = liveRef.current;
    if (!raw) return;
    liveRef.current = null;
    setLive(null);
    if (raw.pts.length > 0) setStrokes((prev) => [...prev, raw]);
  }, []);

  const addPoint = useCallback(
    (x: number, y: number) => {
      if (!readyRef.current) return;
      if (x < -EDGE_SLACK || x > 1 + EDGE_SLACK || y < -EDGE_SLACK || y > 1 + EDGE_SLACK) {
        commitStroke(); // палец ушёл за холст - штрих обрывается
        return;
      }
      const cx = Math.min(1, Math.max(0, x));
      const cy = Math.min(1, Math.max(0, y));
      const stroke = liveRef.current;
      const last = stroke?.pts[stroke.pts.length - 1];
      if (last) {
        const dx = cx - last.x;
        const dy = cy - last.y;
        if (dx * dx + dy * dy < MIN_POINT_STEP * MIN_POINT_STEP) return;
      }
      const next: Stroke = {
        // Ластик рисует цветом холста - под multiply он невидим («стерто»)
        color: eraserRef.current ? APP_THEME.white : COLORING_PALETTE[colorRef.current].color,
        w: eraserRef.current ? ERASER_RATIO : BRUSHES[brushRef.current].ratio,
        pts: [...(stroke?.pts ?? []), { x: cx, y: cy }],
      };
      liveRef.current = next;
      setLive(next);
    },
    [commitStroke],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => readyRef.current,
        onMoveShouldSetPanResponder: () => readyRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const s = boardSizeRef.current;
          addPoint(locationX / s, locationY / s);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const s = boardSizeRef.current;
          addPoint(locationX / s, locationY / s);
        },
        onPanResponderRelease: () => commitStroke(),
        onPanResponderTerminate: () => commitStroke(),
      }),
    [addPoint, commitStroke],
  );

  // ─── Голос входа: буква + слово (записи нет - TTS-фолбэк склейки) ──
  const letterRef = useRef(item?.letter ?? '');
  letterRef.current = item?.letter ?? '';
  const titleRef = useRef(item?.title ?? '');
  titleRef.current = item?.title ?? '';

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      // Разметка цели Метрики: вход в раскрашивание (название холста)
      ymReachGoal('open_coloring', { id: letterRef.current || params.id || '' });
      schedule(() => {
        const letter = letterRef.current;
        const title = titleRef.current;
        const steps: VoiceStep[] = [];
        if (letter) steps.push({ kind: 'letter', letter });
        if (title) steps.push({ kind: 'word', word: title });
        if (steps.length > 0) voiceRef.current = playVoiceSequence(steps);
      }, 500);
      return () => {
        clearAll();
        voiceRef.current?.cancel();
        voiceRef.current = null;
        cancelVoiceSequence();
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
      };
    }, [clearAll, schedule, params.id]),
  );

  // ─── Инструменты ─────────────────────────────────────────
  const handlePickColor = useCallback(
    (index: number) => {
      if (!eraserRef.current && index === colorRef.current) return;
      playSfx('pop');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      setEraser(false);
      setColorIndex(index);
    },
    [haptic],
  );

  const handlePickEraser = useCallback(() => {
    if (eraserRef.current) return;
    playSfx('pop');
    haptic(Haptics.ImpactFeedbackStyle.Light);
    setEraser(true);
  }, [haptic]);

  const handlePickBrush = useCallback(
    (index: number) => {
      if (index === brushRef.current && !eraserRef.current) return;
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      setEraser(false);
      setBrushIndex(index);
    },
    [haptic],
  );

  const handleUndo = useCallback(() => {
    if (strokesRef.current.length === 0) return;
    playSfx('click');
    haptic(Haptics.ImpactFeedbackStyle.Light);
    setStrokes((prev) => prev.slice(0, -1));
  }, [haptic]);

  const handleClear = useCallback(() => {
    if (strokesRef.current.length === 0 && !liveRef.current) return;
    playSfx('click');
    // Подтверждение - детский диалог (не Alert.alert): малыш не сотрёт случайно
    showKidAlert('Стереть всё?', 'Раскраска станет чистой, как раньше', [
      {
        text: 'Стереть',
        onPress: () => {
          playSfx('pop');
          haptic(Haptics.ImpactFeedbackStyle.Medium);
          liveRef.current = null;
          setLive(null);
          setStrokes([]);
        },
      },
      { text: 'Оставить', cancel: true },
    ]);
  }, [haptic]);

  // ─── Раскладка ───────────────────────────────────────────
  const paddingH = r.padding;
  const wide = r.width >= r.height;
  const topBarPad = r.s(6);
  const toolBtn = r.s(r.isSmall ? 44 : 50);
  const topBarH = toolBtn + topBarPad * 2;
  const vPad = r.s(8);
  const availW = Math.min(r.width, r.contentMaxWidth) - paddingH * 2;

  // Палитра: кружки 44-52 px (детская тап-зона), сколько влезает в ряд -
  // на телефоне в портрете 2 ряда, в ландшафте и на широких экранах - 1.
  const swatch = toolBtn;
  const swatchGap = r.s(6);
  const swatchCols = Math.max(1, Math.floor((availW + swatchGap) / (swatch + swatchGap)));
  const swatchRows = Math.ceil(COLORING_PALETTE.length / swatchCols);
  const paletteH = swatchRows * swatch + (swatchRows - 1) * swatchGap + r.s(12);
  // Инструменты (кисть ×3 + ластик + undo + clear): в ландшафте - в шапке,
  // в портрете - отдельным рядом над палитрой (в шапку 320 не влезают).
  const toolsH = wide ? 0 : toolBtn + r.s(6);

  // Холст: квадрат по свободному месту (как board в draw-letter).
  // Резина (2026-12-04): на широких окнах холст растёт до 1150
  // (боковые баннеры показываются от ~1710 - конфликтов нет).
  const boardSize = Math.max(
    140,
    Math.floor(Math.min(availW, r.height - topBarH - paletteH - toolsH - vPad * 3, r.width >= 1800 ? 1150 : 1000)),
  );
  boardSizeRef.current = boardSize;

  // ─── «Готово»: праздник + сохранение картинки ────────────
  /**
   * Web: собрать PNG программно - белый фон, SVG-штрихи (строка SVG),
   * поверх - контурная webp с globalCompositeOperation='multiply'
   * (то же смешивание, что на экране). Скачивание bukwosha-raskraska.png.
   */
  const savePictureWeb = useCallback(async (): Promise<void> => {
    if (!item || item.image == null) return;
    const canvas = document.createElement('canvas');
    canvas.width = boardSize;
    canvas.height = boardSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d unavailable');
    ctx.fillStyle = APP_THEME.white;
    ctx.fillRect(0, 0, boardSize, boardSize);

    const loadImage = (src: string): Promise<HTMLImageElement> =>
      new Promise((resolve, reject) => {
        const img = new window.Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('image load failed'));
        img.src = src;
      });

    // Штрихи - из state (та же геометрия, что рисует Svg на экране)
    const allStrokes: Stroke[] = live ? [...strokes, live] : strokes;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${boardSize}" height="${boardSize}">${allStrokes
      .map(
        (stroke) =>
          `<path d="${stroke.pts
            .map(
              (p, i) =>
                `${i === 0 ? 'M' : 'L'}${(p.x * boardSize).toFixed(1)} ${(p.y * boardSize).toFixed(1)}`,
            )
            .join(' ')}" stroke="${stroke.color}" stroke-width="${Math.max(
            6,
            Math.round(stroke.w * boardSize),
          )}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
      )
      .join('')}</svg>`;
    ctx.drawImage(await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`), 0, 0);

    // Контур поверх штрихов - тем же multiply, что на экране
    ctx.globalCompositeOperation = 'multiply';
    const uri = RNImage.resolveAssetSource(item.image).uri;
    if (!uri) throw new Error('no image uri');
    ctx.drawImage(await loadImage(uri), 0, 0, boardSize, boardSize);

    if (strokesRef.current.length > 0) petArtwork(canvas);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('toBlob failed');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bukwosha-raskraska.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  }, [item, boardSize, strokes, live]);

  /**
   * Android: скриншот области холста (react-native-view-shot) -> PNG во
   * временном файле -> в галерею (expo-media-library, с запросом разрешения).
   *
   * Оба модуля - ЛЕНИВЫЕ require внутри нативной ветки: их верхнеуровневый код
   * ломает SSR-бандл (environment=node, static rendering Expo Router) ошибкой
   * «Class extends value undefined» - на web require не вызывается вовсе.
   */
  const savePictureNative = useCallback(async (): Promise<void> => {
    if (!boardRef.current) throw new Error('no board');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { captureRef } = require('react-native-view-shot') as typeof import('react-native-view-shot');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const MediaLibrary = require('expo-media-library') as typeof import('expo-media-library');
    // result: 'tmpfile' -> путь к PNG во временном файле (Promise<string>)
    const shotUri = await captureRef(boardRef.current, {
      format: 'png',
      quality: 1,
      result: 'tmpfile',
    });
    if (!shotUri) throw new Error('no shot uri');
    const { granted } = await MediaLibrary.requestPermissionsAsync();
    if (!granted) throw new Error('media library permission denied');
    await MediaLibrary.saveToLibraryAsync(shotUri);
  }, []);

  const handleFinish = useCallback(() => {
    if (saving) return;
    playSfx('win');
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    // Конфетти/звёздочки - общий компонент проекта (как в study/zaitsev-cubes)
    setConfettiTrigger((c) => c + 1);
    // Цель Метрики: раскраска завершена
    if (strokesRef.current.length > 0) petWin('coloring');
    ymReachGoal('finish_coloring', { id: item?.id ?? '' });
    // Похвала записью (molodec есть в assets/audio/actions - как в draw-letter)
    voiceRef.current = playVoiceSequence([{ kind: 'action', key: 'molodec' }]);
    setSaving(true);
    const finish = Platform.OS === 'web' ? savePictureWeb() : savePictureNative();
    void finish
      .then(() => {
        showKidAlert('Готово!', 'Рисунок сохранён 🎉', [{ text: 'Хорошо' }]);
      })
      .catch(() => {
        showKidAlert('Не получилось', 'Рисунок не сохранился. Попробуй ещё раз.', [
          { text: 'Хорошо' },
        ]);
      })
      .finally(() => setSaving(false));
  }, [saving, haptic, item, savePictureWeb, savePictureNative]);

  // Штрихи в SVG: нормализованные точки × размер холста
  const pathNodes = useMemo(
    () => {
      const allStrokes: Stroke[] = live ? [...strokes, live] : strokes;
      return allStrokes.map((stroke, idx) => ({
        key: `s-${idx}`,
        d: stroke.pts
          .map(
            (p, i) =>
              `${i === 0 ? 'M' : 'L'}${(p.x * boardSize).toFixed(1)} ${(p.y * boardSize).toFixed(1)}`,
          )
          .join(' '),
        color: stroke.color,
        width: Math.max(6, Math.round(stroke.w * boardSize)),
      }));
    },
    [strokes, live, boardSize],
  );

  // Skia-слой штрихов (волна 4): монтируется, когда CanvasKit готов; до
  // готовности и при неудаче загрузки - SVG-фолбэк (паттерн vocab).
  // Модуль со статическим импортом Skia вычисляется в момент require(),
  // поэтому require()-ится только по готовности, внутри useMemo.
  const skiaReady = useSkiaLoaded();
  const SkiaStrokes = useMemo(
    () => (skiaReady === true ? require('../components/coloring/ColoringStrokesSkia').default : null),
    [skiaReady],
  );

  // ─── Заглушка: неизвестный/недоступный id - честный экран с выходом ──
  if (!ready || !item || item.image == null) {    return (
      <ScreenBackground preset="coloringCanvas">
        <SafeAreaView style={styles.safeArea}>
          <View style={[styles.topBar, { paddingHorizontal: paddingH, paddingVertical: topBarPad }]}>
            <BackButton />
          </View>
          <View style={styles.missingWrap}>
            <Text style={[styles.missingEmoji, { fontSize: r.s(56) }]}>🙈</Text>
            <Text style={[styles.missingText, { fontSize: r.s(18) }]}>
              Эта раскраска ещё не готова
            </Text>
          </View>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  // ─── Круглая кнопка-инструмент (кисть/ластик/undo/clear) ──
  const renderToolButton = (
    key: string,
    label: string,
    onPress: () => void,
    children: React.ReactNode,
    selected: boolean,
    tint: string,
  ) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected ? { selected: true } : undefined}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      style={[
        styles.toolBtn,
        {
          width: toolBtn,
          height: toolBtn,
          borderRadius: toolBtn / 2,
          backgroundColor: tint,
          borderColor: selected ? APP_THEME.accentGold : APP_THEME.surface,
          borderWidth: selected ? 4 : 3,
        },
      ]}
    >
      {children}
    </TouchableOpacity>
  );

  const toolButtons = (
    <>
      {/* Кисть: 3 размера - точка-предпросмотр растёт с толщиной */}
      {BRUSHES.map((brush, index) =>
        renderToolButton(
          `brush-${index}`,
          brush.label,
          () => handlePickBrush(index),
          <View
            style={{
              width: Math.round(toolBtn * (0.14 + index * 0.13)),
              height: Math.round(toolBtn * (0.14 + index * 0.13)),
              borderRadius: toolBtn,
              backgroundColor: eraser ? APP_THEME.textMuted : COLORING_PALETTE[colorIndex].color,
            }}
          />,
          !eraser && brushIndex === index,
          APP_THEME.surface,
        ),
      )}
      {/* Ластик: белый кружок с тёплой кромкой (как в рисовалке - eraserTint) */}
      {renderToolButton(
        'eraser',
        'Ластик',
        handlePickEraser,
        <View
          style={{
            width: Math.round(toolBtn * 0.42),
            height: Math.round(toolBtn * 0.42),
            borderRadius: toolBtn / 2,
            backgroundColor: APP_THEME.surface,
            borderWidth: 2,
            borderColor: APP_THEME.borderWarm,
          }}
        />,
        eraser,
        APP_THEME.eraserTint,
      )}
      {/* Отменить шаг */}
      {renderToolButton(
        'undo',
        'Отменить последний штрих',
        handleUndo,
        <Text style={{ fontSize: toolBtn * 0.5 }}>↩️</Text>,
        false,
        APP_THEME.surface,
      )}
      {/* Очистить всё - с подтверждением (showKidAlert) */}
      {renderToolButton(
        'clear',
        'Стереть всё',
        handleClear,
        <Text style={{ fontSize: toolBtn * 0.5 }}>🧹</Text>,
        false,
        APP_THEME.surface,
      )}
    </>
  );

  const paletteButtons = (
    <View
      style={[
        styles.palette,
        {
          paddingHorizontal: paddingH,
          gap: swatchGap,
        },
      ]}
    >
      {COLORING_PALETTE.map((paint, index) => {
        const selected = !eraser && index === colorIndex;
        return (
          <TouchableOpacity
            key={paint.color}
            onPress={() => handlePickColor(index)}
            accessibilityRole="button"
            accessibilityLabel={`Цвет ${paint.label}${selected ? ', выбран' : ''}`}
            accessibilityState={selected ? { selected: true } : undefined}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            style={[
              styles.swatch,
              {
                width: swatch,
                height: swatch,
                borderRadius: swatch / 2,
                backgroundColor: paint.color,
                borderWidth: selected ? 4 : 3,
                borderColor: selected ? APP_THEME.accentGold : APP_THEME.surface,
                ...SIZES.shadowSm,
              },
            ]}
          />
        );
      })}
    </View>
  );

  // ─── Кнопка «Готово»: праздник + сохранение ──────────────
  const finishButton = (
    <TouchableOpacity
      onPress={handleFinish}
      disabled={saving}
      accessibilityRole="button"
      accessibilityLabel="Готово, сохранить рисунок"
      accessibilityState={saving ? { busy: true } : undefined}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      style={[
        styles.finishBtn,
        {
          minHeight: toolBtn,
          borderRadius: toolBtn / 2,
          paddingHorizontal: r.s(14),
          opacity: saving ? 0.6 : 1,
        },
      ]}
    >
      <Text numberOfLines={1} style={[styles.finishText, { fontSize: r.s(16) }]}>
        Готово ✓
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScreenBackground preset="coloringCanvas">
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад + название (+ инструменты в ландшафте) + музыка */}
        <View
          style={[styles.topBar, { paddingHorizontal: paddingH, paddingVertical: topBarPad }, styles.topBarFloat]}
        >
          <BackButton />
          <View style={styles.titleWrap}>
            <Text
              numberOfLines={1}
              style={[styles.title, { fontSize: r.s(18), marginLeft: r.s(10) }]}
            >
              {item.letter} - {item.title}
            </Text>
          </View>
          <View style={styles.topSpacer} />
          {wide && <View style={styles.toolsRow}>{toolButtons}</View>}
          {finishButton}
          <View style={{ marginLeft: r.s(8) }}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* Холст: SVG-штрихи НИЖЕ, картинка-контур ПОВЕРХ с multiply -
            чёрные линии всегда видны поверх цвета. Касания ловит обёртка. */}
        <View style={[styles.body, { paddingHorizontal: paddingH }]}>
          <View
            {...panResponder.panHandlers}
            accessibilityRole="image"
            accessibilityLabel={`Раскраска: буква ${item.letter}, ${item.title}`}
            style={[
              styles.board,
              { width: boardSize, height: boardSize, borderRadius: r.s(24) },
            ]}
          >
            <View style={[StyleSheet.absoluteFill, styles.strokesLayer]}>
              {SkiaStrokes ? (
                <SkiaErrorBoundary>
                  <SkiaStrokes nodes={pathNodes} />
                </SkiaErrorBoundary>
              ) : (
                <Svg width={boardSize} height={boardSize}>
                  {pathNodes.map((node) => (
                    <Path
                      key={node.key}
                      d={node.d}
                      stroke={node.color}
                      strokeWidth={node.width}
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </Svg>
              )}
            </View>
            {/* Контур поверх штрихов; multiply - белый фон webp прозрачен для цвета */}
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.contourLayer,
              ]}
            >
              <Image
                source={item.image}
                style={[StyleSheet.absoluteFill, styles.contourImage]}
                contentFit="contain"
                transition={150}
              />
            </View>
          </View>
        </View>

        {/* Портрет: инструменты отдельным рядом, палитра ниже; ландшафт - только палитра */}
        <View style={{ paddingBottom: vPad }}>
          {!wide && (
            <View style={[styles.toolsRow, { marginBottom: r.s(6) }]}>{toolButtons}</View>
          )}
          {paletteButtons}
        </View>

        {/* Баннеры РСЯ по бокам: только когда окно шире холста
            на ширину баннера + зазор; холст при этом не сдвигается */}
        <SideAdBanners side="left" contentWidth={boardSize} blockId={RSY_SIDE_ID} />
        <SideAdBanners side="right" contentWidth={boardSize} blockId={RSY_SIDE_ID} />

        {/* Конфетти/звёздочки на «Готово» - общий компонент (study/zaitsev-cubes) */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
      </SafeAreaView>
      <MascotPeek
        source={require('../../assets/images/mascot-game/cat-peek-top-brushes-e3.webp')}
        side="left"
        ratio={130 / 180}
        place={{ left: 0, top: '45%' }}
        auto={{ delayMs: 12000, everyMs: 40000, showMs: 3000 }}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
    zIndex: 10,
  },
  titleWrap: { justifyContent: 'center', flexShrink: 1, pointerEvents: 'none' },
  // Шапка прозрачна для касаний вне кнопок (холст заходит под неё на узких экранах)
  topBarFloat: { pointerEvents: 'box-none' },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  topSpacer: { flex: 1 },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: SIZES.paddingXs + 2,
  },
  toolBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  finishBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowSm,
  },
  finishText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  board: {
    // Бумага раскраски всегда белая (как лист А4) - контурный webp наложен
    // с multiply, на тёмной подложке он бы дал белый прямоугольник.
    backgroundColor: APP_THEME.white,
    overflow: 'hidden',
    ...SIZES.shadowLg,
  },
  strokesLayer: { pointerEvents: 'none' },
  // Multiply: контурная картинка смешивается со штрихами - белый фон webp
  // «пропускает» цвет, чёрные линии остаются поверх (RN >= 0.76 и RNW).
  // pointerEvents - в style (RNW 0.21: prop устарел)
  contourLayer: {
    mixBlendMode: 'multiply',
    pointerEvents: 'none',
  },
  contourImage: {},
  palette: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {},
  missingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingXl,
  },
  missingEmoji: { marginBottom: SIZES.paddingMd },
  missingText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
});
