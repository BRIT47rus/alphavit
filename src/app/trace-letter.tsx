/**
 * «Нарисуй и угадай букву» — свободная рисовалка для детей 2–7 лет.
 *
 * Механика:
 * 1. Пустой холст с эмодзи-шаблоном (виден, пока включён 💡) + задание «Нарисуй: [слово]»
 * 2. Ребёнок рисует свободно (без ограничений)
 * 3. При 10%+ заполнении — плавно появляется кнопка «Далее» НАД холстом + видео wink
 * 4. Тап «Далее» → холст переворачивается → картинка-отгадка + первая буква и слово
 *    (голос называет букву и отгадку: «С, Слон!»)
 * 5. Кнопка остаётся на месте — та же зелёная «Далее» (тоже над холстом)
 * 6. Тап «Далее» → холст переворачивается обратно → новое задание
 *
 * Озвучка (TTS ru-RU, ребёнок не умеет читать): при каждом новом задании голос
 * «Нарисуй …», при сдаче — «Б, Бегемот!» (буква + слово).
 */

import { Speech } from '../utils/speech';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import ForLiveVideo from '../components/ForLiveVideo';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { G, Path } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { playSfx, refreshSoundSettings, stopActionSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME, DRAW_PALETTE } from '../utils/theme';
import { DEEP_LETTER_COLORS, LETTER_COLORS, hexToRgba } from '../utils/studyColors';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  withSpring,
  withSequence,
  withRepeat,
  interpolate,
  Easing,
} from 'react-native-reanimated';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  PanResponder,
  Platform,
  type ViewStyle,
} from 'react-native';
// expo-image: картинка отгадки без «дыры»; RN-Image из react-native-svg (штампы) не тронут
import { Image } from 'expo-image';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';
import { useVideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника у wink-видео
import VideoWithPoster from '../components/video/VideoWithPoster';
import { EVENT_POSTERS } from '../utils/videoPosters';
import { useTimers } from '../hooks/useTimers';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import ShapeGlyph from '../components/trace/ShapeGlyph';
import SizeSlider from '../components/trace/SizeSlider';
import WatermarkHint from '../components/trace/WatermarkHint';
import TabButton from '../components/trace/TabButton';
import SwatchButton from '../components/trace/SwatchButton';
import StampView from '../components/trace/StampView';
import TraceModal from '../components/trace/TraceModal';
import StampSource from '../components/trace/StampSource';
import { renderRainbowStroke } from '../components/trace/RainbowStroke';
import { pickRandomTask, WINK_VIDEO, type Task } from '../data/traceLetter';
import {
  BRUSH_MAX,
  BRUSH_MIN,
  GRID_SIZE,
  countFilledCells,
  strokePath,
  type BrushMode,
  type Stroke,
} from '../utils/traceShapes';
import {
  SHAPE_LABELS,
  STAMP_EMOJI,
  STAMP_SHAPES,
  type ShapeKind,
  type Stamp,
  type StampKind,
} from '../data/traceStamps';
import { shapeStrokeWidth } from '../utils/traceShapePaths';

// ─── Подсказка «Рисуй пальцем!» удалена 2026-10-30 ───────
// (текст на пустом холсте — запрос владельца: ребёнок сам трогает холст,
// надпись только перекрывала шаблон; её озвучка удалена 2026-11-10
// вместе с mp3-файлом — ключ из ACTION_AUDIO убран)

// Разбить массив на ряды по size (для сетки палитры)
function chunkArray<T>(arr: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < arr.length; i += size) rows.push(arr.slice(i, i + size));
  return rows;
}

// Веб: запрет выделения текста/фигур при перетаскивании
// (иначе эмодзи «выделяются» синей рамкой, как текст)
const NO_SELECT = Platform.select({ web: { userSelect: 'none' } }) as unknown as ViewStyle;

// Опорные точки спектра для радужной кисти — в APP_THEME.rainbowStops (AGENTS пр. 1).
// Штрих разбивается на ~24 сегмента, каждый — своего цвета из этих опорных точек.
const RAINBOW_STOPS = APP_THEME.rainbowStops;

// ─── Экран ───────────────────────────────────────────────
export default function TraceLetterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const haptic = useSafeHaptic();

  // Текущее задание
  const [currentTask, setCurrentTask] = useState<Task>(() => pickRandomTask());
  // Первая буква слова — для показа на обороте карточки и озвучки («С, Слон!»)
  const firstLetter = currentTask.word[0].toUpperCase();
  const [stars, setStars] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalTraced, setTotalTraced] = useState(0);

  // Рисовалка
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<Stroke | null>(null);
  // Цвет по умолчанию — первый непрозрачный НЕ белый (иначе штрих невидим на холсте)
  const [selectedColor, setSelectedColor] = useState(
    (DRAW_PALETTE.find((c) => c.color !== APP_THEME.surface) ?? DRAW_PALETTE[0]).color,
  );
  // Толщина кисти — ползунок 0..1 между BRUSH_MIN и BRUSH_MAX
  const [brushScale, setBrushScale] = useState(0.4);
  // Режим кисти: обычная / радуга / неон / пастель
  const [brushMode, setBrushMode] = useState<BrushMode>('solid');
  // Эмодзи-шаблон на холсте (💡): «что рисуем» — виден ВСЕГДА, пока включён,
  // даже когда ребёнок уже начал рисовать (шаблон — ориентир для обвода)
  const [showTemplate, setShowTemplate] = useState(true);
  // Открыта тренировка обводки буквы (какая буква)
  const [traceLetter, setTraceLetter] = useState<string | null>(null);
  // Вкладка панели инструментов: цвета и кисти / формочки / эмодзи-наклейки
  const [toolTab, setToolTab] = useState<'colors' | 'shapes' | 'emoji'>('colors');
  // Измеренная высота контента вкладки (для адаптивной пагинации).
  // До первого onLayout = 0 — считаем, что всё влезает (fallback)
  const [availableH, setAvailableH] = useState(0);
  // Страницы палитр формочек и эмодзи (листаются кнопкой «Ещё»)
  const [shapePage, setShapePage] = useState(0);
  const [emojiPage, setEmojiPage] = useState(0);
  // Штампы (формочки и эмодзи), добавленные на холст
  const [stamps, setStamps] = useState<Stamp[]>([]);
  // Ластик — режим стирания штрихов и штампов касанием
  const [eraserOn, setEraserOn] = useState(false);
  // Недавние цвета кисти — до 5 штук
  const [recentColors, setRecentColors] = useState<string[]>([]);
  // «Призрак» при перетаскивании штампа из палитры (координаты окна)
  const [ghost, setGhost] = useState<Stamp | null>(null);

  // Переворот карточки и заполнение
  const [flipped, setFlipped] = useState(false);
  // Идёт анимация переворота: в покое стороны рендерятся БЕЗ 3D-трансформа —
  // иначе веб-браузер растеризует слой и холст виден «в мыло» (blur)
  const [flipActive, setFlipActive] = useState(false);
  const [fillPercent, setFillPercent] = useState(0);

  // Таймеры экрана (очищаются при размонтировании — внутри хука)
  const { schedule } = useTimers();

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);

  // Плотная посадка холста: зазор до соседних элементов всего 2–4px
  const TIGHT_GAP = r.s(r.isSmall ? 2 : 4);
  // Доступная высота под шапкой (SafeAreaView без своих отступов)
  const availH = r.height - topBarH - TIGHT_GAP * 2;

  // ── Панель инструментов (справа) ──
  const cardPadX = r.s(r.isSmall ? 6 : 8);
  const cardPadV = r.s(r.isSmall ? 8 : 10);
  const tabsH = r.s(r.isSmall ? 28 : 32);
  const dividerH = r.s(r.isSmall ? 5 : 7) * 2 + 1;
  const sectionGap = r.s(r.isSmall ? 6 : 8);
  const gridGap = r.s(r.isSmall ? 4 : 6);
  // Блок кисти-ползунка: подпись + ползунок (32) + ряд кнопок режимов (42–48) + зазоры
  const brushBlockH = r.s(12) + r.s(4) + 32 + r.s(6) + r.s(r.isSmall ? 42 : 48) + sectionGap;
  // Второй разделитель (между кружками и кистью) с отступами
  const divider2H = r.s(r.isSmall ? 5 : 7) * 2 + 1;
  // Резерв под ряд «Недавние» (появляется после первого выбранного цвета)
  const recentReserveH = recentColors.length > 0 ? r.s(30) : 0;
  // Высота области контента: точная — из onLayout, до измерения — оценка из окна
  const measuredContentH =
    availableH > 0 ? availableH : availH - cardPadV * 2 - tabsH - dividerH;
  const colorsAreaH = measuredContentH - brushBlockH - divider2H - recentReserveH;
  // Кружки палитры: перебираем число колонок (3/4/5) и берём то,
  // где кружок крупнее — при 19 цветах на телефоне 5 колонок крупнее, чем 3.
  // Волна D (решение владельца): на больших экранах (1920+) панель растёт —
  // база кружка/кнопок 48 вместо 36, иначе панель висела полоской ~210 px
  // рядом с холстом ~1400 px.
  const bigScreen = r.isWeb && r.width >= 1200;
  const paletteLayout = [3, 4, 5].reduce<{ cols: number; size: number }>(
    (best, cols) => {
      const rows = Math.ceil(DRAW_PALETTE.length / cols);
      const byH = Math.floor((colorsAreaH - gridGap * (rows - 1)) / rows);
      const size = Math.max(14, Math.min(r.s(r.isSmall ? 30 : bigScreen ? 48 : 36), byH));
      return size > best.size ? { cols, size } : best;
    },
    { cols: 3, size: 0 },
  );
  const swatchSize = paletteLayout.size;

  // Левая колонка — компактная (задание + кнопки), лишнее место — холсту
  const leftColW = r.s(r.isSmall ? 132 : 162);
  // Кнопки инструментов ↩️ 🗑️ 💡 — компактные круглые (на 1920+ тоже крупнее)
  const toolBtnSize = r.s(r.isSmall ? 30 : bigScreen ? 44 : 36);
  // Правая колонка: ряд из N кружков + поля карточки инструментов + запас
  const rightColW =
    swatchSize * paletteLayout.cols + gridGap * (paletteLayout.cols - 1) + cardPadX * 2 + r.s(8);

  // Холст — ПРЯМОУГОЛЬНИК на всё доступное место между колонками:
  // по ширине — минус внешние поля и зазоры (TIGHT_GAP ×4) и обе колонки;
  // по высоте — всё между шапкой и нижним краем (availH выше).
  const availW = r.width - TIGHT_GAP * 4 - leftColW - rightColW;

  let boardW = availW;
  let boardH = availH;

  // На вебе ограничиваем высоту: 700px, а на очень широком окне — 0.75 высоты
  if (r.isWeb) {
    boardH = Math.min(boardH, r.width > 1200 ? r.height * 0.75 : 700);
  }
  // Соотношение сторон ≤2:1 — холст не превращается в «полосу»
  boardW = Math.min(boardW, boardH * 2);
  boardH = Math.min(boardH, boardW * 2.2);

  // Минимум для маленьких экранов — но никогда не больше доступного места
  boardW = Math.max(boardW, Math.min(240, availW));
  boardH = Math.max(boardH, Math.min(240, availH));
  boardW = Math.floor(boardW);
  boardH = Math.floor(boardH);

  // ── Полоса под кнопкой «Далее» НАД холстом (стрелка-подсказка на макете) ──
  // Холст опускается ниже на высоту кнопки: она не перекрывает область
  // рисования, тапы мимо кнопки (box-none) проходят к градиенту/холсту.
  const nextBtnH = r.s((r.isSmall ? 14 : 16) * 2) + r.s(r.isSmall ? 26 : 32); // паддинги + строка текста
  const btnStripH = r.s(8) + nextBtnH + r.s(6); // отступ сверху + кнопка + зазор до холста
  boardH = Math.max(180, boardH - btnStripH);
  // Пропорции пересчитываются под новую высоту (холст не превращается в «полосу»)
  boardW = Math.floor(Math.min(boardW, boardH * 2));
  boardH = Math.floor(Math.min(boardH, boardW * 2.2));
  // База для относительных размеров (сторона, если бы холст был квадратом)
  const boardBase = Math.min(boardW, boardH);

  // Толщина кисти — из ползунка
  const brushFactor = BRUSH_MIN + brushScale * (BRUSH_MAX - BRUSH_MIN);
  const brushWidth = Math.max(3, Math.round(boardBase * brushFactor));

  // Refs для PanResponder
  const boardWRef = useRef(boardW);
  boardWRef.current = boardW;
  const boardHRef = useRef(boardH);
  boardHRef.current = boardH;
  const colorRef = useRef(selectedColor);
  colorRef.current = selectedColor;
  const brushWidthRef = useRef(brushWidth);
  brushWidthRef.current = brushWidth;
  const flippedRef = useRef(flipped);
  flippedRef.current = flipped;
  const pendingStrokeRef = useRef<Stroke | null>(null);
  // Штрихи: зеркало для ластика
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;
  // Ластик: зеркало для PanResponder холста
  const eraserOnRef = useRef(eraserOn);
  eraserOnRef.current = eraserOn;
  // Режим кисти: зеркало для PanResponder холста
  const brushModeRef = useRef(brushMode);
  brushModeRef.current = brushMode;
  // Штампы: зеркало для PanResponder холста + общая история (штрихи и штампы)
  const stampsRef = useRef(stamps);
  stampsRef.current = stamps;
  const historyRef = useRef<{ type: 'stroke' | 'stamp'; seq: number }[]>([]);
  const seqRef = useRef(0);
  const stampIdRef = useRef(1);
  // Контейнер холста — для перевода координат окна в координаты холста
  const boardRef = useRef<View | null>(null);

  // Голосовые последовательности: задание («Нарисуй» + слово) и отгадка
  // (буква + слово). cleanup экрана их отменяет — фраза не дочитывается в меню.
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const revealVoiceRef = useRef<VoiceSequenceHandle | null>(null);

  // Видео wink
  const winkPlayer = useVideoPlayer(WINK_VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  // Анимация переворота карточки
  const flipValue = useSharedValue(0);

  // Анимация появления кнопки «Далее» (scale + opacity)
  const submitScale = useSharedValue(0);

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('trace-letter');
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setTotalTraced(b.traceLetters ?? 0));

      return () => {
        winkPlayer?.pause();
        // Последовательности (задание/отгадка) живут на своих таймерах — гасим их
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        revealVoiceRef.current?.cancel();
        revealVoiceRef.current = null;
        Speech.stop(); // ушли с экрана — прибор замолкает
        stopActionSound();
      };
    }, [winkPlayer]),
  );

  // Подсчёт заполнения при изменении штрихов и штампов
  useEffect(() => {
    const filled = countFilledCells(strokes, stamps, boardW, boardH);
    const percent = (filled / (GRID_SIZE * GRID_SIZE)) * 100;
    setFillPercent(percent);
  }, [strokes, stamps, boardW, boardH]);

  // Размер нового штампа — 20% меньшей стороны холста
  // (дальше ребёнок меняет его ползунком в панели под штампом)
  const defaultStampSize = Math.round(boardBase * 0.2);

  // Панель редактирования активного штампа (под ним на холсте)
  const stampPanelW = r.s(r.isSmall ? 160 : 180);
  const stampPanelH = 360; // оценочная высота панели (размер+наклон+толщина+цвет) — для clamp и зоны захвата

  // ── Адаптивная пагинация палитр (формочки/эмодзи) ──
  // Кнопки фиксированной высоты; сколько рядов влезает — столько и на странице
  const stampBtnH = r.s(r.isSmall ? 52 : 60);
  const rowH = stampBtnH + gridGap;
  const pagerH = r.s(r.isSmall ? 24 : 28) + sectionGap;
  // Ряды без pager: если всё влезает — «Ещё» не показываем вовсе
  const maxRowsAll = availableH > 0 ? Math.floor(availableH / rowH) : 99;
  const maxItemsAll = maxRowsAll * 2;
  const shapesFitAll = STAMP_SHAPES.length <= maxItemsAll;
  const emojisFitAll = STAMP_EMOJI.length <= maxItemsAll;
  // Если не влезает — резервируем место под pager и считаем размер страницы
  const maxRowsPager = availableH > 0 ? Math.floor((availableH - pagerH - gridGap) / rowH) : 99;
  const maxItemsPerPage = Math.max(4, maxRowsPager * 2);
  const shapesPerPage = shapesFitAll ? STAMP_SHAPES.length : Math.max(4, maxItemsPerPage);
  const emojisPerPage = emojisFitAll ? STAMP_EMOJI.length : Math.max(6, maxItemsPerPage);

  // Можно ли сдать (10%+ заполнение и не перевёрнуто)
  const canSubmit = fillPercent >= 10 && !flipped;

  // Плавно показываем/скрываем кнопку «Далее»
  useEffect(() => {
    if (reduceMotion) {
      submitScale.value = canSubmit ? 1 : 0;
    } else {
      submitScale.value = canSubmit
        ? withSpring(1, { damping: 10, stiffness: 180, mass: 0.7 })
        : withTiming(0, { duration: 200 });
    }
  }, [canSubmit, reduceMotion, submitScale]);

  // «Дыхание» кнопки «Далее» — мягко подсказывает: рисунок готов
  const pulseScale = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !canSubmit) {
      pulseScale.value = withTiming(1, { duration: 150 });
      return;
    }
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [canSubmit, reduceMotion, pulseScale]);

  // Голосовое задание — при старте экрана и при каждом новом задании
  // (ребёнок не умеет читать). Склейка: «Нарисуй» (actions/) + слово из
  // words/ в ИМЕНИТЕЛЬНОМ падеже — `say` («слона») в карте слов нет, ключи
  // там именительные («слон»). Нет записи (лиса, панда) — TTS-фолбэк хелпера.
  useEffect(() => {
    schedule(() => {
      taskVoiceRef.current = playVoiceSequence([
        { kind: 'action', key: 'narisui', fallback: 'Нарисуй' },
        { kind: 'word', word: currentTask.word },
      ]);
    }, 650);
  }, [currentTask.word, currentTask.say, schedule]);

  // Видео wink: запускаем/ставим на паузу в зависимости от canSubmit и flipped
  useEffect(() => {
    if (!winkPlayer) return;
    if (flipped) {
      try {
        winkPlayer.pause();
      } catch {}
    } else if (canSubmit) {
      try {
        winkPlayer.loop = true;
        winkPlayer.muted = true;
        winkPlayer.play();
      } catch {}
    }
  }, [winkPlayer, flipped, canSubmit]);

  // ─── Рисование (PanResponder без ограничений) ──────────
  // Тач на штампе? — холст не должен перехватывать жест (штамп тащится сам).
  // У активного штампа зона шире — вместе с панелью контролов
  const hitStamp = (x: number, y: number): boolean => {
    // Ластик главнее: холст всегда перехватывает жест, чтобы стереть объект
    if (eraserOnRef.current) return false;
    return stampsRef.current.some((st) => {
      if (st.editing) {
        const panelAbove = st.y + st.size / 2 + stampPanelH + 8 > boardHRef.current;
        const top = panelAbove ? st.y - st.size / 2 - stampPanelH - 8 : st.y - st.size / 2;
        const bottom = panelAbove ? st.y - st.size / 2 : st.y + st.size / 2 + stampPanelH + 8;
        return (
          x >= st.x - stampPanelW / 2 - 4 &&
          x <= st.x + stampPanelW / 2 + 4 &&
          y >= top &&
          y <= bottom
        );
      }
      return Math.abs(x - st.x) <= st.size / 2 && Math.abs(y - st.y) <= st.size / 2;
    });
  };

  const commitStroke = useCallback(() => {
    const stroke = pendingStrokeRef.current;
    pendingStrokeRef.current = null;
    if (stroke && stroke.points.length > 0) {
      seqRef.current += 1;
      const seq = seqRef.current;
      historyRef.current.push({ type: 'stroke', seq });
      setStrokes((prev) => [...prev, { ...stroke, seq }]);
    }
    setLiveStroke(null);
  }, []);

  // Ластик: удалить штамп или штрих под пальцем (штрих при этом не создаётся)
  const eraseAt = useCallback(
    (locationX: number, locationY: number) => {
      const w = boardWRef.current || 1;
      const h = boardHRef.current || 1;
      const nx = locationX / w;
      const ny = locationY / h;
      // 1. Штампы — приоритет верхним (идём с конца массива)
      for (let i = stampsRef.current.length - 1; i >= 0; i--) {
        const st = stampsRef.current[i];
        if (Math.hypot(locationX - st.x, locationY - st.y) <= st.size / 2) {
          historyRef.current = historyRef.current.filter((e) => e.seq !== st.seq);
          setStamps((prev) => prev.filter((s) => s.id !== st.id));
          playSfx('click');
          haptic(Haptics.ImpactFeedbackStyle.Light);
          return;
        }
      }
      // 2. Штрихи — по расстоянию до точек (минимальный радиус захвата — 2% холста)
      for (let i = strokesRef.current.length - 1; i >= 0; i--) {
        const st = strokesRef.current[i];
        const radius = Math.max(0.02, (st.width / w) * 0.8);
        if (st.points.some(([px, py]) => Math.hypot(px - nx, py - ny) < radius)) {
          historyRef.current = historyRef.current.filter(
            (e) => !(e.type === 'stroke' && e.seq === st.seq),
          );
          setStrokes((prev) => prev.filter((s) => s.seq !== st.seq));
          playSfx('click');
          haptic(Haptics.ImpactFeedbackStyle.Light);
          return;
        }
      }
    },
    [haptic],
  );

  // Поставить штамп: тап — в центр с лёгким случайным сдвигом,
  // перетаскивание — в точку броска (координаты холста)
  const addStamp = useCallback(
    (kind: StampKind, value: string, atX?: number, atY?: number) => {
      if (flippedRef.current) return;
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      const size = Math.round(Math.min(boardWRef.current, boardHRef.current) * 0.2);
      const half = size / 2;
      const baseX =
        atX ?? boardWRef.current / 2 + (Math.random() - 0.5) * boardWRef.current * 0.24;
      const baseY =
        atY ?? boardHRef.current / 2 + (Math.random() - 0.5) * boardHRef.current * 0.24;
      const x = Math.min(Math.max(baseX, half), Math.max(half, boardWRef.current - half));
      const y = Math.min(Math.max(baseY, half), Math.max(half, boardHRef.current - half));
      seqRef.current += 1;
      historyRef.current.push({ type: 'stamp', seq: seqRef.current });
      const newId = stampIdRef.current++;
      // Все прежние штампы автофиксируются, новый — активный (под ним панель)
      setStamps((prev) => [
        ...prev.map((s) => ({ ...s, editing: false })),
        {
          id: newId,
          kind,
          value,
          x,
          y,
          size,
          color: colorRef.current,
          width: shapeStrokeWidth(size),
          seq: seqRef.current,
          rotation: 0,
          editing: true,
        },
      ]);
    },
    [haptic],
  );

  // Перетаскивание штампа по холсту
  const updateStamp = useCallback((id: number, x: number, y: number) => {
    setStamps((prev) => prev.map((st) => (st.id === id ? { ...st, x, y } : st)));
  }, []);

  // Размер активного штампа (ползунок в панели) — с удержанием в границах холста
  const updateStampSize = useCallback((id: number, newSize: number) => {
    setStamps((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const size = Math.round(newSize);
        const half = size / 2;
        const x = Math.min(Math.max(s.x, half), Math.max(half, boardWRef.current - half));
        const y = Math.min(Math.max(s.y, half), Math.max(half, boardHRef.current - half));
        return { ...s, size, x, y };
      }),
    );
  }, []);

  // Наклон активного штампа
  const updateStampRotation = useCallback((id: number, rotation: number) => {
    setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, rotation } : s)));
  }, []);

  // Толщина обводки активной формочки (ползунок в панели) — мгновенно, как цвет
  const updateStampWidth = useCallback((id: number, width: number) => {
    setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, width } : s)));
  }, []);

  // Удаление штампа перетаскиванием за край холста
  const deleteStamp = useCallback((id: number) => {
    const removed = stampsRef.current.find((st) => st.id === id);
    if (!removed) return;
    historyRef.current = historyRef.current.filter((e) => e.seq !== removed.seq);
    setStamps((prev) => prev.filter((st) => st.id !== id));
    playSfx('click');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }, []);

  // Недавние цвета кисти — до 5 штук, наверх списка
  const pushRecentColor = useCallback((color: string) => {
    setRecentColors((prev) => {
      const filtered = prev.filter((c) => c !== color);
      return [color, ...filtered].slice(0, 5);
    });
  }, []);

  // Цвет активной формочки (кружки в панели под ней) — меняется мгновенно
  const updateStampColor = useCallback(
    (id: number, color: string) => {
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, color } : s)));
    },
    [haptic],
  );

  // «✓ Готово» — зафиксировать штамп (панель скрыта, перетаскивание выключено)
  const applyStamp = useCallback(
    (id: number) => {
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, editing: false } : s)));
    },
    [haptic],
  );

  // Призрак следует за пальцем при перетаскивании из палитры
  const handleStampDragMove = useCallback((pageX: number, pageY: number) => {
    setGhost((g) => (g ? { ...g, x: pageX, y: pageY } : g));
  }, []);

  // Отпускание штампа из палитры: без движения — тап (в центр),
  // бросок над холстом — в точку броска, мимо — отменяем
  const handleStampDrop = useCallback(
    (kind: StampKind, value: string, pageX: number, pageY: number, moved: boolean) => {
      setGhost(null);
      if (flippedRef.current) return;
      if (!moved) {
        addStamp(kind, value);
        return;
      }
      boardRef.current?.measureInWindow((bx, by, bw, bh) => {
        if (pageX >= bx && pageX <= bx + bw && pageY >= by && pageY <= by + bh) {
          addStamp(kind, value, pageX - bx, pageY - by);
        }
      });
    },
    [addStamp],
  );

  // Заготовка обработчиков для источника штампа в палитре
  const stampHandlers = useCallback(
    (kind: StampKind, value: string) => ({
      onTap: () => addStamp(kind, value),
      onDragStart: () =>
        setGhost({
          id: -1,
          seq: -1,
          kind,
          value,
          x: -9999,
          y: -9999,
          size: defaultStampSize,
          color: colorRef.current,
          width: shapeStrokeWidth(defaultStampSize),
          rotation: 0,
          editing: false,
        }),
      onDragMove: handleStampDragMove,
      onDrop: (pageX: number, pageY: number, moved: boolean) =>
        handleStampDrop(kind, value, pageX, pageY, moved),
      onDragCancel: () => setGhost(null),
    }),
    [addStamp, handleStampDragMove, handleStampDrop, defaultStampSize],
  );

  const drawResponder = useMemo(
    () =>
      PanResponder.create({
        // Capture-фазы: первый тап обязан начать штрих — ничего не отдаём наверх.
        // Исключение — тач на штампе: он перехватывает жест сам (перетаскивание)
        onStartShouldSetPanResponderCapture: (evt) => {
          if (flippedRef.current) return false;
          const { locationX, locationY } = evt.nativeEvent;
          return !hitStamp(locationX, locationY);
        },
        onMoveShouldSetPanResponderCapture: (evt) => {
          if (flippedRef.current) return false;
          const { locationX, locationY } = evt.nativeEvent;
          return !hitStamp(locationX, locationY);
        },
        onStartShouldSetPanResponder: () => !flippedRef.current,
        onMoveShouldSetPanResponder: () => !flippedRef.current,
        // Жест не отбирается: штрих не рвётся и не «проглатывается» первым тапом
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          if (flippedRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const w = boardWRef.current || 1;
          const h = boardHRef.current || 1;
          const nx = locationX / w;
          const ny = locationY / h;
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
          // Ластик активен — стираем объект под пальцем, штрих не создаём
          if (eraserOnRef.current) {
            eraseAt(locationX, locationY);
            return;
          }
          // Режим кисти: радуга (цвета отрисуются сегментами вдоль штриха —
          // цвет сохранять не важно), неон (толще + звонкий звук),
          // пастель (цвет с прозрачностью 0.6)
          let strokeColor = colorRef.current;
          let strokeWidth = brushWidthRef.current;
          if (brushModeRef.current === 'rainbow') {
            strokeColor = RAINBOW_STOPS[0]; // любой, не важно — рисуем сегментами
          } else if (brushModeRef.current === 'neon') {
            strokeWidth = Math.round(strokeWidth * 1.2);
            playSfx('star');
          } else if (brushModeRef.current === 'pastel') {
            strokeColor = hexToRgba(colorRef.current, 0.6);
          }
          const stroke: Stroke = {
            points: [[nx, ny]],
            color: strokeColor,
            width: strokeWidth,
            mode: brushModeRef.current,
          };
          pendingStrokeRef.current = stroke;
          setLiveStroke(stroke);
        },
        onPanResponderMove: (evt) => {
          const stroke = pendingStrokeRef.current;
          if (!stroke || flippedRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const w = boardWRef.current || 1;
          const h = boardHRef.current || 1;
          const nx = locationX / w;
          const ny = locationY / h;
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
          const last = stroke.points[stroke.points.length - 1];
          if (last && Math.hypot(nx - last[0], ny - last[1]) < 0.005) return;
          stroke.points.push([nx, ny]);
          setLiveStroke({ ...stroke, points: [...stroke.points] });
        },
        onPanResponderRelease: () => commitStroke(),
        onPanResponderTerminate: () => commitStroke(),
      }),
    [commitStroke, eraseAt],
  );

  // ─── Переворот карточки ────────────────────────────────
  // 3D-трансформ (perspective + rotateY) держится ТОЛЬКО на время анимации:
  // постоянный 3D-слой на вебе заставляет браузер растеризовать SVG-холст и
  // линии становятся размытыми. В покое — статичные плоские стороны.
  const flipCard = useCallback(
    (toBack: boolean) => {
      setFlipped(toBack);
      if (reduceMotion) {
        flipValue.value = toBack ? 1 : 0;
        setFlipActive(false); // без анимации — сразу статичная сторона
      } else {
        setFlipActive(true); // на время анимации включаем 3D-слой
        flipValue.value = withTiming(toBack ? 1 : 0, {
          duration: 600,
          easing: Easing.inOut(Easing.ease),
        });
        schedule(() => setFlipActive(false), 650);
      }
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
    },
    [reduceMotion, flipValue, haptic, schedule],
  );

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(flipValue.value, [0, 1], [0, 180])}deg` },
    ],
    backfaceVisibility: 'hidden' as const,
    opacity: flipValue.value < 0.5 ? 1 : 0,
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(flipValue.value, [0, 1], [180, 360])}deg` },
    ],
    backfaceVisibility: 'hidden' as const,
    opacity: flipValue.value >= 0.5 ? 1 : 0,
  }));

  const submitBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: submitScale.value * pulseScale.value }],
    opacity: submitScale.value,
  }));

  // Пружинное появление буквы на обороте (чуть позже начала flip-анимации)
  const letterScale = useSharedValue(0);
  useEffect(() => {
    if (!flipped) return;
    if (reduceMotion) {
      letterScale.value = 1; // без анимации — сразу в конечном состоянии
      return;
    }
    letterScale.value = 0;
    letterScale.value = withDelay(300, withSpring(1, { damping: 8, stiffness: 140 }));
  }, [flipped, reduceMotion, letterScale]);

  const letterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: letterScale.value }],
  }));

  // ─── Оборот карточки: картинка «выпрыгивает», звёздочки крутятся ──
  const imgScale = useSharedValue(0.8);
  useEffect(() => {
    if (!flipped) {
      imgScale.value = 0.8;
      return;
    }
    if (reduceMotion) {
      imgScale.value = 1;
      return;
    }
    imgScale.value = withDelay(
      300,
      withSequence(withTiming(1.05, { duration: 250 }), withSpring(1, { damping: 8 })),
    );
  }, [flipped, reduceMotion, imgScale]);

  const revealImgStyle = useAnimatedStyle(() => ({ transform: [{ scale: imgScale.value }] }));

  const starRotate = useSharedValue(0);
  useEffect(() => {
    if (!flipped || reduceMotion) return;
    starRotate.value = withRepeat(
      withTiming(360, { duration: 4000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [flipped, reduceMotion, starRotate]);

  const starStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${starRotate.value}deg` }] }));

  // ─── Момент достижения 10%: звук + вибро ──
  // (белая вспышка на кнопке удалена: на вебе rAF мог замереть во время
  // withSequence — flashOpacity застревал на 0.3–0.5 и «заливал» кнопку
  // белым прямоугольником без текста. Сигнал о 10% — звук и пружинка).
  const wasCanSubmit = useRef(false);
  useEffect(() => {
    if (canSubmit && !wasCanSubmit.current) {
      playSfx('star');
      haptic(Haptics.ImpactFeedbackStyle.Medium);
    }
    wasCanSubmit.current = canSubmit;
  }, [canSubmit, haptic]);

  // ─── Кнопки ────────────────────────────────────────────
  const handleUndo = useCallback(() => {
    if (flipped) return;
    playSfx('click');
    const last = historyRef.current[historyRef.current.length - 1];
    if (!last) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    historyRef.current.pop();
    if (last.type === 'stroke') {
      setStrokes((prev) => prev.slice(0, -1));
    } else {
      // Если удалили активный штамп — закрываем его панель редактирования
      setStamps((prev) => prev.filter((st) => st.seq !== last.seq));
    }
  }, [flipped, stamps, haptic]);

  const handleClear = useCallback(() => {
    if (flipped) return;
    playSfx('click');
    if (historyRef.current.length === 0) return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    setStrokes([]);
    setStamps([]);
    setLiveStroke(null);
    pendingStrokeRef.current = null;
    historyRef.current = [];
  }, [flipped, haptic]);

  // «Сдать» — перевернуть на картинку-отгадку
  const handleSubmit = useCallback(() => {
    if (flipped) return;
    flipCard(true);
    // Все штампы фиксируются — на обороте ничего не редактируется
    setStamps((prev) => prev.map((s) => ({ ...s, editing: false })));
    setEraserOn(false); // ластик при сдаче выключается
    playSfx('win');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

    // Ребёнок может не уметь читать — голос называет букву и отгадку: «С, Слон!»
    // (400ms — чтобы основная часть flip-анимации успела пройти).
    // Склейка двух записей: буква из bukvi/, слово из words/ (иначе TTS).
    schedule(() => {
      revealVoiceRef.current = playVoiceSequence([
        { kind: 'letter', letter: firstLetter },
        { kind: 'word', word: currentTask.word },
      ]);
    }, 400);

    (async () => {
      const total = await addStars(1);
      setStars(total);
      const next = await incrementBestScore('traceLetters', 1);
      setTotalTraced(next);
      setSessionCount((s) => s + 1);
    })();
  }, [currentTask.word, firstLetter, flipped, flipCard, schedule]);

  // «Далее» — перевернуть обратно и новое задание
  const handleSkip = useCallback(() => {
    // Отгадка прошлого задания не должна дозвучивать поверх нового
    revealVoiceRef.current?.cancel();
    revealVoiceRef.current = null;
    flipCard(false);
    setStrokes([]);
    setStamps([]);
    setLiveStroke(null);
    setFillPercent(0);
    historyRef.current = [];
    setCurrentTask(pickRandomTask(currentTask.word));
  }, [currentTask.word, flipCard]);

  // ─── SVG: штрихи + живой штрих ─────────────────────────
  const strokesNodes = useMemo(() => {
    const all = liveStroke ? [...strokes, liveStroke] : strokes;
    return all.map((st, i) => {
      const d = strokePath(st.points, boardW, boardH);
      // Радуга — сегменты с плавным переливом цвета вдоль штриха
      if (st.mode === 'rainbow') {
        return renderRainbowStroke(st.points, st.width, boardW, boardH, `rb-${i}`);
      }
      // Неон: широкая полупрозрачная «свечение» + яркая сердцевина
      if (st.mode === 'neon') {
        return (
          <G key={i}>
            <Path
              d={d}
              stroke={hexToRgba(st.color, 0.3)}
              strokeWidth={st.width * 2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d={d}
              stroke={st.color}
              strokeWidth={st.width}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        );
      }
      return (
        <Path
          key={i}
          d={d}
          stroke={st.color}
          strokeWidth={st.width}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  }, [strokes, liveStroke, boardW, boardH]);

  const isEmpty = strokes.length === 0 && stamps.length === 0;

  // Подсказка «Рисуй пальцем!» (текст на пустом холсте + её озвучка) удалена
  // 2026-10-30 по запросу владельца: ребёнок и так трогает холст, а надпись
  // перекрывала эмодзи-шаблон. Сама идея 5-секундной подсказки не возвращается.


  // ─── Содержимое сторон карточки ────────────────────────
  // Лицевая сторона: холст с водяным знаком, штрихами и штампами
  const frontContent = (
    <View
      {...drawResponder.panHandlers}
      accessibilityRole="image"
      accessibilityLabel={`Холст для рисования. Нарисуй ${currentTask.word}`}
      style={[styles.board, { width: boardW, height: boardH, borderRadius: r.s(20) }]}
    >
      <Svg width={boardW} height={boardH}>
        <G>{strokesNodes}</G>
      </Svg>

      {/* Эмодзи-шаблон «что рисуем» — виден всегда, пока включён 💡
          (ребёнок обводит его; бледность 0.35 не заглушает штрихи) */}
      {showTemplate && (
        <WatermarkHint emoji={currentTask.emoji} size={boardBase * 0.68} reduceMotion={reduceMotion} />
      )}

      {/* Подсказка «Рисуй пальцем!» удалена 2026-10-30 (запрос владельца) */}

      {/* Штампы — поверх штрихов; активный редактируется панелью под ним */}
      {stamps.map((st) => (
        <StampView
          key={st.id}
          stamp={st}
          boardW={boardW}
          boardH={boardH}
          panelW={stampPanelW}
          panelH={stampPanelH}
          reduceMotion={reduceMotion}
          disabled={flipped}
          onChange={updateStamp}
          onSizeChange={updateStampSize}
          onRotationChange={updateStampRotation}
          onColorChange={updateStampColor}
          onWidthChange={updateStampWidth}
          onApply={applyStamp}
          onDelete={deleteStamp}
        />
      ))}
    </View>
  );

  // Оборот: картинка-отгадка + первая буква, тире и слово + звёздочки-декор
  const backContent = (
    <>
      {/* Декоративные звёздочки по углам */}
      {/* Вращающиеся звёздочки по углам */}
      <Animated.View style={[styles.revealStar, { top: r.s(10), left: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(22) }}>✨</Text>
      </Animated.View>
      <Animated.View style={[styles.revealStar, { top: r.s(10), right: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(22) }}>✨</Text>
      </Animated.View>

      {/* Картинка с золотым свечением + пружинка появления после флипа */}
      <Animated.View
        style={[
          revealImgStyle,
          {
            borderRadius: r.s(14),
            boxShadow: [
              { offsetX: 0, offsetY: 0, blurRadius: 20, color: hexToRgba(APP_THEME.accentGold, 0.5) },
            ],
          },
        ]}
      >
        {/* «Живая награда»: видео-петля вместо картинки отгадки (если слово покрыто).
            backContent монтируется только при flipActive/flipped — плеер
            не стартует на скрытой стороне карточки. Слово ниже — Text-ом. */}
        <ForLiveVideo
          word={currentTask.word}
          width={boardBase * 0.55}
          height={boardBase * 0.55}
          style={{ borderRadius: r.s(14) }}
          fallback={
            <Image
              source={currentTask.image}
              style={{
                width: boardBase * 0.55,
                height: boardBase * 0.55,
                borderRadius: r.s(14),
              }}
              contentFit="contain"
              placeholder={APP_THEME.surfaceMuted}
              transition={0}
            />
          }
        />
      </Animated.View>

      {/* Первая буква — тире — слово (буква огромная, своего цвета из study) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: r.s(16),
          gap: r.s(12),
        }}
        accessibilityLabel={`${firstLetter}. ${currentTask.word}`}
      >
        {/* Буква — с пружинным появлением */}
        <Animated.Text
          style={[
            letterStyle,
            {
              fontSize: boardBase * 0.22,
              lineHeight: boardBase * 0.24,
              fontWeight: 'bold',
              // доска белая → тёмный оттенок палитры (≥6:1)
              color: DEEP_LETTER_COLORS[firstLetter] ?? APP_THEME.textPrimary,
            },
          ]}
        >
          {firstLetter}
        </Animated.Text>

        {/* Разделитель */}
        <Text style={{ fontSize: boardBase * 0.12, color: APP_THEME.textSecondary }}>—</Text>

        {/* Слово-отгадка */}
        <Text
          style={{
            fontSize: boardBase * 0.13,
            fontWeight: 'bold',
            color: APP_THEME.textPrimary,
          }}
        >
          {currentTask.word}
        </Text>
      </View>

      {/* Тренировка обводки буквы — упрощённая модалка с шаблоном */}
      <TouchableOpacity
        onPress={() => setTraceLetter(firstLetter)}
        style={{
          marginTop: r.s(10),
          backgroundColor: APP_THEME.accentBlue,
          paddingHorizontal: r.s(16),
          paddingVertical: r.s(7),
          borderRadius: r.s(16),
          ...SIZES.shadowSm,
        }}
        accessibilityRole="button"
        accessibilityLabel={`Обвести букву ${firstLetter}`}
      >
        <Text style={{ fontSize: r.s(r.isSmall ? 13 : 16), fontWeight: 'bold', color: APP_THEME.textDark }}>
          ✏️ Обведи букву
        </Text>
      </TouchableOpacity>

      {/* Вращающиеся звёздочки снизу */}
      <Animated.View style={[styles.revealStar, { bottom: r.s(14), left: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(18) }}>⭐</Text>
      </Animated.View>
      <Animated.View style={[styles.revealStar, { bottom: r.s(14), right: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(18) }}>⭐</Text>
      </Animated.View>
    </>
  );

  // Страницы палитр формочек и эмодзи (адаптивные — по числу вмещающихся рядов)
  const shapePages = chunkArray(STAMP_SHAPES, shapesPerPage);
  const emojiPages = chunkArray(STAMP_EMOJI, emojisPerPage);

  // При resize/повороте страницы сбрасываются — нельзя остаться на несуществующей
  useEffect(() => {
    setShapePage(0);
    setEmojiPage(0);
  }, [maxItemsPerPage, shapesPerPage, emojisPerPage]);

  // Листалка палитры: точки-страницы + кнопка «Ещё» (ребёнок не читает — точки)
  const renderPager = (count: number, index: number, onNext: () => void, label: string) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: r.s(8),
        width: '100%',
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: r.s(r.isSmall ? 5 : 6),
            height: r.s(r.isSmall ? 5 : 6),
            borderRadius: r.s(r.isSmall ? 3 : 4),
            backgroundColor: i === index ? APP_THEME.textDark : APP_THEME.hairline,
          }}
        />
      ))}
      <TouchableOpacity
        onPress={onNext}
        disabled={flipped}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.toolBtn,
          {
            height: r.s(r.isSmall ? 24 : 28),
            borderRadius: r.s(14),
            paddingHorizontal: r.s(10),
            opacity: flipped ? 0.5 : 1,
          },
        ]}
      >
        <Text
          style={{
            fontSize: r.s(r.isSmall ? 12 : 14),
            fontWeight: 'bold',
            color: APP_THEME.textPrimary,
          }}
        >
          Ещё ▶️
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScreenBackground preset="traceLetter">
      <SafeAreaView style={[styles.safeArea, NO_SELECT]}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: r.s(r.isSmall ? 55 : 72),
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text style={[styles.scoreValue, { fontSize: r.s(r.isSmall ? 14.4 : 18) }]}>
              ✅ {sessionCount}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: r.s(r.isSmall ? 55 : 72),
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text
              style={[
                styles.scoreValue,
                { fontSize: r.s(r.isSmall ? 14.4 : 18), color: APP_THEME.starDark },
              ]}
            >
              🏅 {totalTraced}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: r.s(r.isSmall ? 55 : 72),
                paddingHorizontal: r.s(8),
                paddingVertical: r.s(3),
                borderRadius: r.s(12),
                marginHorizontal: r.s(2),
              },
            ]}
          >
            <Text
              style={[
                styles.scoreValue,
                { fontSize: r.s(r.isSmall ? 14.4 : 18), color: APP_THEME.starDark },
              ]}
            >
              ⭐ {stars}
            </Text>
          </View>

          {/*
            Выход из тупика. «Далее» появляется только при `canSubmit`
            (заполнено ≥10 % буквы): если у ребёнка не выходит обвести,
            раньше единственным выходом был «Назад» в меню — раунд бросался.
            Кнопка есть всегда, звёзд не даёт (награда — только за обводку).
          */}
          <TouchableOpacity
            onPress={() => {
              playSfx('click');
              void Speech.stop();
              handleSkip();
            }}
            style={{
              width: r.s(44),
              height: r.s(44),
              alignItems: 'center',
              justifyContent: 'center',
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            accessibilityRole="button"
            accessibilityLabel="Другое задание — пропустить это"
          >
            <Text style={{ fontSize: r.s(22) }}>🔄</Text>
          </TouchableOpacity>

          <MusicButton />
        </View>

        {/* Основная строка: задание и кнопки слева | холст | палитра справа.
            Плотная посадка: внешние поля и зазоры — TIGHT_GAP (2–4px) */}
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            paddingHorizontal: TIGHT_GAP,
            gap: TIGHT_GAP,
          }}
        >
          {/* Левая колонка: задание, ластик+wink, инструменты */}
          <View
            style={[
              styles.sideColumn,
              // Без кнопки «Далее» колонка стала короче — чуть больше
              // воздуха между заданием, ластиком и рядом инструментов
              { width: leftColW, gap: r.s(r.isSmall ? 10 : 14) },
            ]}
          >
            {/* Задание — карточка с эмодзи и словом */}
            <View
              style={[
                styles.taskCard,
                {
                  paddingVertical: r.s(r.isSmall ? 8 : 10),
                  paddingHorizontal: r.s(10),
                  borderRadius: r.s(r.isSmall ? 16 : 20),
                  width: '100%',
                },
              ]}
            >
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 44 : 56),
                  lineHeight: r.s(r.isSmall ? 52 : 64),
                }}
              >
                {currentTask.emoji}
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 12 : 14),
                  color: APP_THEME.textSecondary,
                  fontWeight: '600',
                  marginTop: r.s(4),
                }}
              >
                Нарисуй:
              </Text>
              <Text
                numberOfLines={2}
                style={{
                  fontSize: r.s(r.isSmall ? 16 : 20),
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  textAlign: 'center',
                }}
              >
                {currentTask.word}
              </Text>
            </View>

            {/* Ластик + видео wink в одном ряду */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: r.s(8) }}>
              {/* Ластик — стирает штрихи и штампы касанием */}
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  setEraserOn((v) => !v);
                }}
                disabled={flipped || isEmpty}
                accessibilityRole="button"
                accessibilityLabel="Ластик — стирать штрихи и наклейки"
                accessibilityState={{ selected: eraserOn, disabled: flipped || isEmpty }}
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: r.s(44),
                    height: r.s(44),
                    borderRadius: r.s(22),
                    backgroundColor: eraserOn ? APP_THEME.accentOrange : APP_THEME.surface,
                    opacity: flipped || isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 16 : 20) }}>🧽</Text>
              </TouchableOpacity>

              {/* Видео wink — играет, пока доступна сдача (круглое, r.s(44)) */}
              {canSubmit && !reduceMotion && (
                <View
                  style={{
                    width: r.s(44),
                    height: r.s(44),
                    borderRadius: r.s(22),
                    overflow: 'hidden',
                    borderWidth: 2,
                    borderColor: APP_THEME.surface,
                    ...SIZES.shadowSm,
                  }}
                >
                  <VideoWithPoster
                    player={winkPlayer}
                    poster={EVENT_POSTERS.wink}
                    style={{ width: r.s(44), height: r.s(44) }}
                    contentFit="cover"
                  />
                </View>
              )}
            </View>

            {/* Отменить / Очистить / Шаблон 💡 */}
            <View style={{ flexDirection: 'row', gap: r.s(4) }}>
              <TouchableOpacity
                onPress={handleUndo}
                disabled={flipped || isEmpty}
                accessibilityRole="button"
                accessibilityLabel="Отменить последний штрих"
                accessibilityState={{ disabled: flipped || isEmpty }}
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: toolBtnSize,
                    height: toolBtnSize,
                    borderRadius: toolBtnSize / 2,
                    opacity: flipped || isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 14 : 18) }}>↩️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleClear}
                disabled={flipped || isEmpty}
                accessibilityRole="button"
                accessibilityLabel="Очистить холст"
                accessibilityState={{ disabled: flipped || isEmpty }}
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: toolBtnSize,
                    height: toolBtnSize,
                    borderRadius: toolBtnSize / 2,
                    opacity: flipped || isEmpty ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 14 : 18) }}>🗑️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  setShowTemplate((v) => !v);
                }}
                disabled={flipped}
                accessibilityRole="button"
                accessibilityLabel="Шаблон-подсказка: что рисуем"
                accessibilityState={{ selected: showTemplate, disabled: flipped }}
                hitSlop={4}
                style={[
                  styles.toolBtn,
                  {
                    width: toolBtnSize,
                    height: toolBtnSize,
                    borderRadius: toolBtnSize / 2,
                    backgroundColor: showTemplate ? APP_THEME.accentGold : APP_THEME.surface,
                    opacity: flipped ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 14 : 18) }}>💡</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Центр — холст с переворотом */}
          <View style={styles.boardArea}>
            {/* Кнопка «Далее» — НАД холстом, в полосе над его верхним краем
                (туда указывает стрелка-подсказка). box-none: тапы мимо кнопки
                проходят дальше, рисованию она не мешает */}
            <Animated.View
              pointerEvents="box-none"
              style={[
                {
                  position: 'absolute',
                  top: r.s(8),
                  left: 0,
                  right: 0,
                  alignItems: 'center',
                  zIndex: 100,
                },
              ]}
            >
              {canSubmit && !flipped && (
                <Animated.View style={submitBtnStyle}>
                  <TouchableOpacity
                    onPress={handleSubmit}
                    style={[
                      styles.overlayBtn,
                      {
                        paddingVertical: r.s(r.isSmall ? 14 : 16),
                        paddingHorizontal: r.s(r.isSmall ? 32 : 40),
                        borderRadius: r.s(r.isSmall ? 26 : 32),
                      },
                    ]}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Далее"
                  >
                    <Text
                      style={[styles.overlayBtnText, { fontSize: r.s(r.isSmall ? 18 : 22) }]}
                    >
                      Далее
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              )}

              {/* «Далее» после сдачи — там же над холстом, той же зелёной:
                  ребёнок снова видит «куда жать» на самом рисунке */}
              {flipped && (
                <TouchableOpacity
                  onPress={handleSkip}
                  style={[
                    styles.overlayBtn,
                    {
                      paddingVertical: r.s(r.isSmall ? 14 : 16),
                      paddingHorizontal: r.s(r.isSmall ? 32 : 40),
                      borderRadius: r.s(r.isSmall ? 26 : 32),
                    },
                  ]}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Далее"
                >
                  <Text
                    style={[styles.overlayBtnText, { fontSize: r.s(r.isSmall ? 18 : 22) }]}
                  >
                    Далее
                  </Text>
                </TouchableOpacity>
              )}
            </Animated.View>

            {/* Холст — под полосой с кнопкой (marginTop = высота полосы):
                кнопка не перекрывает область рисования */}
            <View
              ref={boardRef}
              style={{
                position: 'relative',
                width: boardW,
                height: boardH,
                marginTop: btnStripH,
              }}
            >
            {flipActive ? (
              // В анимации: обе стороны с 3D-трансформом (perspective + rotateY)
              <>
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    frontStyle,
                    styles.cardFace,
                    { borderRadius: r.s(20) },
                  ]}
                >
                  {frontContent}
                </Animated.View>
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    backStyle,
                    styles.cardFace,
                    styles.revealCard,
                    { borderRadius: r.s(20) },
                  ]}
                >
                  {backContent}
                </Animated.View>
              </>
            ) : (
              // В покое — плоские стороны без 3D-трансформа: браузер не создаёт
              // compositing-слой, SVG остаётся резким (нет blur при первом тапе)
              flipped ? (
                <View style={[styles.cardFace, styles.revealCard, { borderRadius: r.s(20) }]}>
                  {backContent}
                </View>
              ) : (
                <View style={[styles.cardFace, { borderRadius: r.s(20) }]}>
                  {frontContent}
                </View>
              )
            )}
          </View>
          </View>

          {/* Правая колонка: вкладки — цвета/формочки/эмодзи; при сдаче недоступна, но видна */}
          <View style={[styles.sideColumn, { width: rightColW }]}>
            <View
              style={[
                styles.toolsCard,
                {
                  width: '100%', // карточка — ровно по колонке, контент её не разъезжает
                  height: '100%', // карточка — на всю высоту колонки (не обрезается)
                  paddingHorizontal: cardPadX,
                  paddingVertical: r.s(r.isSmall ? 8 : 10),
                  borderRadius: r.s(r.isSmall ? 14 : 18),
                  opacity: flipped ? 0.4 : 1,
                },
              ]}
            >
              {/* Переключатель набора инструментов — активная вкладка синееет плавно */}
              <View style={{ flexDirection: 'row', gap: r.s(4), width: '100%' }}>
                {(
                  [
                    { key: 'colors', icon: '🖌️', label: 'Цвета и кисти' },
                    { key: 'shapes', icon: '⭐', label: 'Формочки' },
                    { key: 'emoji', icon: '😀', label: 'Эмодзи-наклейки' },
                  ] as const
                ).map((t) => (
                  <TabButton
                    key={t.key}
                    icon={t.icon}
                    label={t.label}
                    height={tabsH}
                    iconSize={r.s(r.isSmall ? 13 : 16)}
                    active={toolTab === t.key}
                    disabled={flipped}
                    onPress={() => {
                      playSfx('click');
                      setToolTab(t.key);
                      setEraserOn(false); // смена вкладки выключает ластик
                    }}
                  />
                ))}
              </View>

              {/* Разделитель */}
              <View style={[styles.toolsDivider, { marginVertical: r.s(r.isSmall ? 5 : 7) }]} />

              {/* Размер штампов — отдельный блок под вкладками (для формочек и эмодзи) */}
              {/* Убран: размер теперь меняется ползунками в панели под штампом на холсте */}

              {/* Контент вкладки — распределён по всей оставшейся высоте карточки.
                  onLayout меряет высоту — для адаптивной пагинации (сколько рядов влезает) */}
              <View
                style={{ flex: 1, justifyContent: 'space-evenly', gap: gridGap, width: '100%' }}
                onLayout={(e) => setAvailableH(e.nativeEvent.layout.height)}
              >

              {/* Цвета и кисти — 13 кружков (белый первый) + 3 кисти */}
              {toolTab === 'colors' && (
                <>
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Недавние цвета — до 5 последних выбранных */}
                  {recentColors.length > 0 && (
                    <View
                      style={{
                        flexDirection: 'row',
                        gap: gridGap,
                        justifyContent: 'center',
                        alignItems: 'center',
                        width: '100%',
                      }}
                    >
                      <Text style={{ fontSize: r.s(10), color: APP_THEME.textSecondary }}>
                        Недавние:
                      </Text>
                      {recentColors.map((c) => (
                        <TouchableOpacity
                          key={c}
                          onPress={() => {
                            playSfx('click');
                            colorRef.current = c; // синхронно — до перерисовки
                            setSelectedColor(c);
                            setEraserOn(false);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel="Недавний цвет"
                          hitSlop={4}
                          style={{
                            width: swatchSize * 0.7,
                            height: swatchSize * 0.7,
                            borderRadius: swatchSize * 0.35,
                            backgroundColor: c,
                            borderWidth: 2,
                            borderColor: APP_THEME.hairline,
                          }}
                        />
                      ))}
                    </View>
                  )}

                  {/* Кружки — размер подогнан под доступную высоту без обрезов */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(DRAW_PALETTE, paletteLayout.cols).map((row, ri) => (
                      <View
                        key={ri}
                        style={{ flexDirection: 'row', justifyContent: 'center', gap: gridGap }}
                      >
                        {row.map((c) => {
                          const isActive = selectedColor === c.color;
                          return (
                            <SwatchButton
                              key={c.label}
                              color={c.color}
                              label={c.label}
                              size={swatchSize}
                              active={isActive}
                              disabled={flipped}
                              onPress={() => {
                                playSfx('click');
                                colorRef.current = c.color; // синхронно — до перерисовки
                                setSelectedColor(c.color);
                                pushRecentColor(c.color);
                                setEraserOn(false);
                              }}
                            />
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </View>

                  {/* Разделитель */}
                  <View style={[styles.toolsDivider, { marginVertical: r.s(r.isSmall ? 5 : 7) }]} />

                  {/* Толщина кисти — ползунок с превью-точкой текущего цвета */}
                  <View style={{ width: '100%' }}>
                    <Text
                      style={{
                        fontSize: r.s(r.isSmall ? 10 : 12),
                        color: APP_THEME.textSecondary,
                        marginBottom: r.s(4),
                        textAlign: 'center',
                      }}
                    >
                      Толщина кисти
                    </Text>
                    <SizeSlider
                      value={brushScale}
                      onChange={setBrushScale}
                      disabled={flipped}
                      label="Толщина кисти"
                      preview={
                        <View
                          style={{
                            width: Math.min(26, Math.max(6, Math.round(brushWidth * 1.2))),
                            height: Math.min(26, Math.max(6, Math.round(brushWidth * 1.2))),
                            borderRadius: Math.min(13, Math.max(3, Math.round(brushWidth * 0.6))),
                            backgroundColor: selectedColor,
                          }}
                        />
                      }
                    />
                  </View>

                  {/* Режимы кисти: обычная / радуга / неон / пастель — крупные тапы для детских пальцев */}
                  <View style={{ flexDirection: 'row', gap: r.s(6), width: '100%' }}>
                    {(['solid', 'rainbow', 'neon', 'pastel'] as const).map((mode) => {
                      const isActive = brushMode === mode;
                      const icons = { solid: '●', rainbow: '🌈', neon: '✨', pastel: '○' } as const;
                      const names = { solid: 'Обычная', rainbow: 'Радуга', neon: 'Неон', pastel: 'Пастель' } as const;
                      return (
                        <TouchableOpacity
                          key={mode}
                          onPress={() => {
                            playSfx('click');
                            setBrushMode(mode);
                          }}
                          disabled={flipped}
                          accessibilityRole="button"
                          accessibilityLabel={`Кисть: ${names[mode]}`}
                          accessibilityState={{ selected: isActive, disabled: flipped }}
                          hitSlop={4}
                          style={{
                            flex: 1,
                            height: r.s(r.isSmall ? 42 : 48),
                            borderRadius: r.s(14),
                            backgroundColor: isActive ? APP_THEME.accentBlue : APP_THEME.surface,
                            borderWidth: 2,
                            borderColor: 'transparent',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: r.s(r.isSmall ? 18 : 22),
                              color: isActive ? APP_THEME.surface : APP_THEME.textPrimary,
                            }}
                          >
                            {icons[mode]}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              {/* Формочки — только обводка; тап ставит в центр, drag — куда бросили */}
              {toolTab === 'shapes' && (
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Страница формочек — 2 колонки, кнопки фиксированной высоты */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(shapePages[shapePage] ?? shapePages[0], 2).map((row, ri) => (
                      <View key={ri} style={{ flexDirection: 'row', gap: gridGap }}>
                        {row.map((sh, ci) => (
                          <StampSource
                            key={sh}
                            label={`Формочка: ${SHAPE_LABELS[sh]}`}
                            height={stampBtnH}
                            index={ri * 2 + ci}
                            reduceMotion={reduceMotion}
                            disabled={flipped}
                            preview={
                              <ShapeGlyph
                                shape={sh}
                                size={r.s(r.isSmall ? 28 : 34)}
                                color={selectedColor}
                                strokeWidth={Math.max(3, Math.round(swatchSize * 0.12))}
                              />
                            }
                            {...stampHandlers(sh, sh)}
                          />
                        ))}
                      </View>
                    ))}
                  </View>

                  {/* Листалка — только если формы НЕ влезают целиком */}
                  {!shapesFitAll &&
                    shapePages.length > 1 &&
                    renderPager(
                      shapePages.length,
                      shapePage,
                      () => setShapePage((p) => (p + 1) % shapePages.length),
                      'Ещё формочки',
                    )}
                </View>
              )}

              {/* Эмодзи-наклейки (предметы) — тап ставит в центр, drag — куда бросили */}
              {toolTab === 'emoji' && (
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Страница палитры эмодзи — 2 колонки, кнопки фиксированной высоты */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(emojiPages[emojiPage] ?? emojiPages[0], 2).map((row, ri) => (
                      <View key={ri} style={{ flexDirection: 'row', gap: gridGap }}>
                        {row.map((e, ci) => (
                          <StampSource
                            key={e.char}
                            label={`Эмодзи ${e.label}`}
                            height={stampBtnH}
                            index={ri * 2 + ci}
                            reduceMotion={reduceMotion}
                            disabled={flipped}
                            preview={
                              <Text
                                style={{
                                  fontSize: r.s(r.isSmall ? 24 : 30),
                                  lineHeight: r.s(r.isSmall ? 29 : 36),
                                }}
                              >
                                {e.char}
                              </Text>
                            }
                            {...stampHandlers('emoji', e.char)}
                          />
                        ))}
                      </View>
                    ))}
                  </View>

                  {/* Листалка — только если эмодзи НЕ влезают целиком */}
                  {!emojisFitAll &&
                    emojiPages.length > 1 &&
                    renderPager(
                      emojiPages.length,
                      emojiPage,
                      () => setEmojiPage((p) => (p + 1) % emojiPages.length),
                      'Ещё эмодзи',
                    )}
                </View>
              )}
              </View>
            </View>
          </View>
        </View>

        {/* Тренировка обводки буквы — упрощённая модалка с шаблоном */}
        {traceLetter && (
          <TraceModal
            visible
            letter={traceLetter}
            color={LETTER_COLORS[traceLetter] ?? APP_THEME.accentBlue}
            reduceMotion={reduceMotion}
            onClose={() => setTraceLetter(null)}
          />
        )}

        {/* Призрак штампа при перетаскивании из палитры (касания не перехватывает) */}
        {ghost && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View
              style={{
                position: 'absolute',
                left: ghost.x - ghost.size / 2,
                top: ghost.y - ghost.size / 2,
                width: ghost.size,
                height: ghost.size,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0.9,
              }}
            >
              {ghost.kind === 'emoji' ? (
                <Text
                  style={{
                    fontSize: ghost.size * 0.92,
                    lineHeight: ghost.size,
                    textAlign: 'center',
                  }}
                >
                  {ghost.value}
                </Text>
              ) : (
                <ShapeGlyph
                  shape={ghost.value as ShapeKind}
                  size={ghost.size}
                  color={ghost.color}
                  strokeWidth={ghost.width}
                />
              )}
            </View>
          </View>
        )}
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },

  scoreBox: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  scoreValue: { fontWeight: 'bold', color: APP_THEME.accentBlue },

  // Карточка задания — полупрозрачная белая карточка: эмодзи + слово
  taskCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.glassSolid,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
    ...SIZES.shadowSm,
  },

  // Колонки сбоку от холста — содержимое по центру вертикали
  sideColumn: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  boardArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  cardFace: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },

  board: {
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowMd,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: APP_THEME.hairline,
  },

  // Обратная сторона карточки — радостный «успех»
  revealCard: {
    backgroundColor: APP_THEME.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowLg,
  },
  revealStar: {
    position: 'absolute',
  },

  // Карточка для палитры + кистей
  toolsCard: {
    backgroundColor: APP_THEME.glassSolid,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
    ...SIZES.shadowSm,
  },
  toolsDivider: {
    height: 1,
    backgroundColor: APP_THEME.hairline,
  },

  swatchActive: {
    borderColor: APP_THEME.textDark,
    transform: [{ scale: 1.1 }],
  },
  brushBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
    ...SIZES.shadowSm,
  },

  toolBtn: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },

  // Кнопки «Далее» над холстом (обе — зелёные, текст белый).
  // База без адаптивных размеров: padding/radius/fontSize приходят
  // через style={[styles.overlayBtn, {...}]} — r доступен только в компоненте
  overlayBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowLg,
  },
  overlayBtnText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
});
