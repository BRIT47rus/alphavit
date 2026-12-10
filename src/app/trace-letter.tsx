/**
 * «Нарисуй и угадай букву» - свободная рисовалка для детей 2–7 лет.
 *
 * Механика:
 * 1. Холст с эмодзи-шаблоном (в обычном режиме) или пустой (свободное рисование ✏️)
 * 2. Ребёнок рисует свободно (без ограничений)
 * 3. При 10%+ заполнении - активируется кнопка «Далее» в левой колонке + видео wink
 * 4. Тап «Далее» → холст переворачивается → картинка-отгадка + первая буква и слово
 *    (голос называет букву и отгадку: «С, Слон!»)
 * 5. Та же зелёная «Далее» в левой колонке переворачивает холст обратно → новое задание
 *
 * Озвучка (TTS ru-RU, ребёнок не умеет читать): при каждом новом задании голос
 * «Нарисуй …», при сдаче - «Б, Бегемот!» (буква + слово).
 */

import { Speech } from '../utils/speech';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import ForLiveVideo from '../components/ForLiveVideo';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { StrokeLine } from '../components/drawLetter/StrokeViews';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { playSfx, refreshSoundSettings, stopActionSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME, DRAW_PALETTE } from '../utils/theme';
import { DEEP_LETTER_COLORS, hexToRgba } from '../utils/studyColors';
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
  cancelAnimation,
  runOnJS,
  Easing,
} from 'react-native-reanimated';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  PanResponder,
  Platform,
  type ViewStyle,
} from 'react-native';
// expo-image: картинка отгадки без «дыры»; RN-Image из react-native-svg (штампы) не тронут
import { Image } from 'expo-image';
import { addStars, incrementBestScore } from '../utils/storage';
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
import StampSource from '../components/trace/StampSource';
import StampEditPanel from '../components/trace/StampEditPanel';
import PressButton from '../components/common/PressButton';
import CelebrateIcon from '../components/CelebrateIcon';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';
import { pickRandomTaskFor, WINK_VIDEO, type Task } from '../data/traceLetter';
import { useLang } from '../i18n/language';
import {
  BRUSH_MAX,
  BRUSH_MIN,
  GRID_SIZE,
  countFilledCells,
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
// (текст на пустом холсте - запрос владельца: ребёнок сам трогает холст,
// надпись только перекрывала шаблон; её озвучка удалена 2026-11-10
// вместе с mp3-файлом - ключ из ACTION_AUDIO убран)

// Разбить массив на ряды по size (для сетки палитры)
function chunkArray<T>(arr: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < arr.length; i += size) rows.push(arr.slice(i, i + size));
  return rows;
}

// Тап-зона ≥ 44 px для мелких кнопок (детская доступность): недостающее
// до 44 px добирается hitSlop (минимум 4 - как было у крупных кнопок)
function hit44(size: number) {
  const slop = Math.max(4, Math.ceil((44 - size) / 2));
  return { top: slop, bottom: slop, left: slop, right: slop };
}

// Веб: запрет выделения текста/фигур при перетаскивании
// (иначе эмодзи «выделяются» синей рамкой, как текст)
const NO_SELECT = Platform.select({ web: { userSelect: 'none' } }) as unknown as ViewStyle;

// Половина переворота карточки (0° → 90° → 180°): смена задания происходит
// на 90° - по умолчанию волны 2026-11-16 (2 × 220 мс).
const FLIP_HALF_MS = 220;


// ─── Экран ───────────────────────────────────────────────
export default function TraceLetterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const haptic = useSafeHaptic();

  // Текущее задание
  const lang = useLang();
  const [currentTask, setCurrentTask] = useState<Task>(() => pickRandomTaskFor(lang));
  // Первая буква слова - для показа на обороте карточки и озвучки («С, Слон!»)
  const firstLetter = currentTask.word[0].toUpperCase();

  // Рисовалка
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<Stroke | null>(null);
  // Цвет по умолчанию - первый непрозрачный НЕ белый (иначе штрих невидим на холсте)
  const [selectedColor, setSelectedColor] = useState(
    (DRAW_PALETTE.find((c) => c.color !== APP_THEME.surface) ?? DRAW_PALETTE[0]).color,
  );
  // Толщина кисти - ползунок 0..1 между BRUSH_MIN и BRUSH_MAX.
  // По умолчанию минимум (самая тонкая линия) - ребёнок может сделать толще сам.
  const [brushScale, setBrushScale] = useState(0);
  // Режим кисти: обычная / пастель
  const [brushMode, setBrushMode] = useState<BrushMode>('solid');
  // Режим «свободное рисование» (✏️): шаблон скрыт, «Далее» выключено,
  // нет отгадки и звёзд - ребёнок просто рисует.
  const [freeDraw, setFreeDraw] = useState(false);
  // Вкладка панели инструментов: цвета и кисти / формочки / эмодзи-наклейки
  const [toolTab, setToolTab] = useState<'colors' | 'shapes' | 'emoji'>('colors');
  // Измеренная высота контента вкладки (для адаптивной пагинации).
  // До первого onLayout = 0 - считаем, что всё влезает (fallback)
  const [availableH, setAvailableH] = useState(0);
  // Страницы палитр формочек и эмодзи (листаются кнопкой «Ещё»)
  const [shapePage, setShapePage] = useState(0);
  const [emojiPage, setEmojiPage] = useState(0);
  // Штампы (формочки и эмодзи), добавленные на холст
  const [stamps, setStamps] = useState<Stamp[]>([]);
  // Ластик - режим стирания штрихов и штампов касанием
  const [eraserOn, setEraserOn] = useState(false);
  // Недавние цвета кисти - до 5 штук
  const [recentColors, setRecentColors] = useState<string[]>([]);
  // «Призрак» при перетаскивании штампа из палитры (координаты окна)
  const [ghost, setGhost] = useState<Stamp | null>(null);

  // Переворот карточки и заполнение
  const [flipped, setFlipped] = useState(false);
  // Идёт анимация переворота: в покое стороны рендерятся БЕЗ 3D-трансформа -
  // иначе веб-браузер растеризует слой и холст виден «в мыло» (blur)
  const [flipActive, setFlipActive] = useState(false);
  const [fillPercent, setFillPercent] = useState(0);
  // Праздник сдачи: триггер конфетти (инкремент = новый залп)
  const [celebrateTick, setCelebrateTick] = useState(0);

  // Таймеры экрана (очищаются при размонтировании - внутри хука)
  const { schedule } = useTimers();

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  // Воздух в шапке (блок E волны wave2, паттерн memory / bubbles / game v2):
  // раньше полоса была ровно высотой с кнопку (topBarH = 44/52) и «Назад»/
  // «Музыка» прилепали к верхнему краю (y = 0, тень обрезалась). Центрирование
  // внутри общих BackButton/MusicButton уже есть - прижим был снаружи.
  // Теперь topBarH = padTop + кнопка + padBottom.
  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  // Плотная посадка холста: зазор до соседних элементов всего 2–4px
  const TIGHT_GAP = r.s(r.isSmall ? 2 : 4);
  // Блок D волны wave2: на телефоне в landscape холст заезжает ПОД шапку
  // («полный overlap»): верх холста уходит под шапку, кнопки шапки остаются
  // видимыми и кликабельными поверх (zIndex 10 + pointerEvents box-none).
  // Пороги обводки пропорциональные - пересчёт не нужен: штрихи хранятся
  // нормализованно (nx = locationX / w), countFilledCells делит на boardW/H,
  // watermark/кисть/штампы считаются от boardBase.
  // Портрет телефона - глобальный оверлей «Поверни телефон» (OrientationGate);
  // планшет и web - раскладка прежняя (overlap не включается).
  const headerOverlap = r.isMobilePhone && r.isLandscape;
  const overlapTop = headerOverlap ? topBarH : 0;
  // Портрет телефона (3C.2b): кнопки действий - ряд под шапкой, холст - по центру,
  // инструменты - нижняя панель на всю ширину. Ландшафт/десктоп - прежняя схема.
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const actionRowH = portraitPhone ? 60 : 0;
  // Портрет: 48 вкладки + палитра 2×44 (+ ряд «Недавние») + ряд кисти 60 + отступы
  const toolsPanelH = portraitPhone ? 262 : 0;
  // Доступная высота под холст: при overlap шапка не вычитается (холст
  // начинается от верхнего края экрана, под шапкой)
  const availH =
    r.height - TIGHT_GAP * 2 - (headerOverlap ? 0 : topBarH) - actionRowH - toolsPanelH;

  // ── Панель инструментов (справа) ──
  const cardPadX = r.s(r.isSmall ? 6 : 8);
  const cardPadV = r.s(r.isSmall ? 8 : 10);
  // Портрет: 48 = зона касания 44 + рамка вкладки 2 px сверху и снизу
  const tabsH = portraitPhone ? 48 : r.s(r.isSmall ? 28 : 32);
  const dividerH = r.s(r.isSmall ? 5 : 7) * 2 + 1;
  const sectionGap = r.s(r.isSmall ? 6 : 8);
  const gridGap = r.s(r.isSmall ? 4 : 6);
  // Блок кисти-ползунка: подпись + ползунок (32) + ряд кнопок режимов (42–48) + зазоры
  const brushBlockH = r.s(12) + r.s(4) + 32 + r.s(6) + r.s(r.isSmall ? 42 : 48) + sectionGap;
  // Второй разделитель (между кружками и кистью) с отступами
  const divider2H = r.s(r.isSmall ? 5 : 7) * 2 + 1;
  // Резерв под ряд «Недавние» (появляется после первого выбранного цвета)
  const recentReserveH = recentColors.length > 0 ? r.s(30) : 0;
  // Высота области контента: точная - из onLayout, до измерения - оценка из окна
  const measuredContentH =
    availableH > 0 ? availableH : availH - cardPadV * 2 - tabsH - dividerH;
  const colorsAreaH = measuredContentH - brushBlockH - divider2H - recentReserveH;
  // Кружки палитры: перебираем число колонок (3/4/5) и берём то,
  // где кружок крупнее - при 19 цветах на телефоне 5 колонок крупнее, чем 3.
  // Волна D (решение владельца): на больших экранах (1920+) панель растёт -
  // база кружка/кнопок 48 вместо 36, иначе панель висела полоской ~210 px
  // рядом с холстом ~1400 px.
  const bigScreen = r.isWeb && r.width >= 1200;
  // На телефоне правая колонка фиксирована (phoneRightW) - кружки ограничены и по ширине
  const phoneRightW = r.s(124);
  const paletteLayoutAuto = [3, 4, 5].reduce<{ cols: number; size: number }>(
    (best, cols) => {
      const rows = Math.ceil(DRAW_PALETTE.length / cols);
      const byH = Math.floor((colorsAreaH - gridGap * (rows - 1)) / rows);
      const byW = r.isMobilePhone
        ? Math.floor((phoneRightW - cardPadX * 2 - r.s(8) - gridGap * (cols - 1)) / cols)
        : Infinity;
      const size = Math.max(14, Math.min(r.s(r.isSmall ? 30 : bigScreen ? 48 : 36), byH, byW));
      return size > best.size ? { cols, size } : best;
    },
    { cols: 3, size: 0 },
  );
  // Портрет: кружки 44×44, два ряда по 7 - в горизонтальном скролле (3C.2b, Q1)
  const paletteLayout = portraitPhone
    ? { cols: Math.ceil(DRAW_PALETTE.length / 2), size: 44 }
    : paletteLayoutAuto;
  const swatchSize = paletteLayout.size;

  // Левая колонка - «Далее» + ластик/wink + инструменты; лишнее место - холсту
  // На телефоне колонки уже: холст - главное (десктоп - как было)
  const leftColW = portraitPhone ? 0 : r.isMobilePhone ? r.s(112) : r.s(r.isSmall ? 132 : 162);
  // Кнопки инструментов ↩️ ✏️ - компактные круглые (на 1920+ тоже крупнее)
  // (кнопка очистки холста удалена 2026-11-16: остаются ластик 🧽 - стирает
  // касанием, ↩️ отмена и ✏️ - сброс штрихов; застрять без неё невозможно)
  const toolBtnSize = portraitPhone ? 44 : r.isMobilePhone ? r.s(32) : r.s(r.isSmall ? 30 : bigScreen ? 44 : 36);
  // Правая колонка: ряд из N кружков + поля карточки инструментов + запас.
  // Портрет - нижняя панель на всю ширину.
  const rightColW = portraitPhone
    ? r.width - TIGHT_GAP * 2
    : r.isMobilePhone
      ? phoneRightW
      : swatchSize * paletteLayout.cols + gridGap * (paletteLayout.cols - 1) + cardPadX * 2 + r.s(8);

  // Холст - ПРЯМОУГОЛЬНИК на всё доступное место между колонками:
  // по ширине - минус внешние поля и зазоры (TIGHT_GAP ×4) и обе колонки;
  // по высоте - всё между шапкой и нижним краем (availH выше).
  const availW = Math.max(0, r.width - TIGHT_GAP * 4 - leftColW - (portraitPhone ? 0 : rightColW));

  // Редактирование штампа - в правой колонке вместо инструментов (отдельной полосы нет)
  const editingStamp = stamps.find((st) => st.editing) ?? null;
  const boardAvailH = Math.max(0, availH);

  let boardW = availW;
  let boardH = boardAvailH;

  // Соотношение сторон ≤2:1 - холст не превращается в «полосу»
  boardW = Math.min(boardW, boardH * 2);
  boardH = Math.min(boardH, boardW * 2.2);

  // Минимум для маленьких экранов - не больше реально доступного места
  boardW = Math.max(boardW, Math.min(180, availW));
  boardH = Math.max(boardH, Math.min(180, boardAvailH));
  boardW = Math.floor(boardW);
  boardH = Math.floor(boardH);

  // База для относительных размеров (сторона, если бы холст был квадратом)
  const boardBase = Math.min(boardW, boardH);

  // Толщина кисти - из ползунка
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
  // Контейнер холста - для перевода координат окна в координаты холста
  const boardRef = useRef<View | null>(null);

  // Голосовые последовательности: задание («Нарисуй» + слово) и отгадка
  // (буква + слово). cleanup экрана их отменяет - фраза не дочитывается в меню.
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const revealVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  /** Отложенный старт задания (650 мс после монтирования): blur не должен дать ему сыграть в меню. */
  const taskIntroTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Видео wink. Play в setup-колбэке НЕ вызываем (RuStore-волна 2): колбэк
  // бежит при монтировании, и декодер работал с самого входа на экран, хотя
  // видео видно только при canSubmit (в рендере). Старт/пауза - в эффекте
  // [flipped, canSubmit] ниже.
  const winkPlayer = useVideoPlayer(WINK_VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
  });

  // Анимация переворота карточки
  const flipValue = useSharedValue(0);


  useFocusEffect(
    useCallback(() => {
      preloadForRoute('trace-letter');
      refreshSoundSettings();

      return () => {
        // try/catch (RuStore-волна 2, вылет «Рисовалки»): cleanup
        // useFocusEffect бежит ПОСЛЕ релиза плеера в cleanup useVideoPlayer
        // (хук объявлен раньше - его cleanup первым), и pause() по
        // освобождённому shared object синхронно ронял приложение.
        try {
          winkPlayer?.pause();
        } catch {}
        // Последовательности (задание/отгадка) живут на своих таймерах - гасим их
        if (taskIntroTimerRef.current) {
          clearTimeout(taskIntroTimerRef.current);
          taskIntroTimerRef.current = null;
        }
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        revealVoiceRef.current?.cancel();
        revealVoiceRef.current = null;
        // Незавершённый флип: анимация останавливается, колбэк не переключит
        // state размонтированного экрана
        cancelAnimation(flipValue);
        Speech.stop(); // ушли с экрана - прибор замолкает
        stopActionSound();
      };
    }, [winkPlayer, flipValue]),
  );

  // Подсчёт заполнения при изменении штрихов и штампов
  useEffect(() => {
    const filled = countFilledCells(strokes, stamps, boardW, boardH);
    const percent = (filled / (GRID_SIZE * GRID_SIZE)) * 100;
    setFillPercent(percent);
  }, [strokes, stamps, boardW, boardH]);

  // Размер нового штампа - 20% меньшей стороны холста
  // (дальше ребёнок меняет его ползунком в панели под штампом)
  const defaultStampSize = Math.round(boardBase * 0.2);

  // Редактирование активного штампа - в правой колонке (StampEditPanel вместо инструментов).

  // ── Адаптивная пагинация палитр (формочки/эмодзи) ──
  // Кнопки фиксированной высоты; сколько рядов влезает - столько и на странице
  const stampBtnH = r.s(r.isSmall ? 52 : 60);
  const rowH = stampBtnH + gridGap;
  // Кнопка «Ещё…» - зона касания 44 на портрете
  const pagerBtnH = portraitPhone ? 44 : r.s(r.isSmall ? 24 : 28);
  const pagerH = pagerBtnH + sectionGap;
  // Ряды без pager: если всё влезает - «Ещё» не показываем вовсе
  const maxRowsAll = availableH > 0 ? Math.floor(availableH / rowH) : 99;
  const maxItemsAll = maxRowsAll * 2;
  const shapesFitAll = STAMP_SHAPES.length <= maxItemsAll;
  const emojisFitAll = STAMP_EMOJI.length <= maxItemsAll;
  // Если не влезает - резервируем место под pager и считаем размер страницы
  const maxRowsPager = availableH > 0 ? Math.floor((availableH - pagerH - gridGap) / rowH) : 99;
  const maxItemsPerPage = Math.max(4, maxRowsPager * 2);
  const shapesPerPage = shapesFitAll ? STAMP_SHAPES.length : Math.max(4, maxItemsPerPage);
  const emojisPerPage = emojisFitAll ? STAMP_EMOJI.length : Math.max(6, maxItemsPerPage);

  // Можно ли сдать (10%+ заполнение, не перевёрнуто, не свободное рисование)
  const canSubmit = fillPercent >= 10 && !flipped && !freeDraw;



  // Голосовое задание - при старте экрана и при каждом новом задании
  // (ребёнок не умеет читать). Склейка: «Нарисуй» (actions/) + слово из
  // words/ в ИМЕНИТЕЛЬНОМ падеже - `say` («слона») в карте слов нет, ключи
  // там именительные («слон»). Нет записи (лиса, панда) - TTS-фолбэк хелпера.
  useEffect(() => {
    const t = setTimeout(() => {
      taskIntroTimerRef.current = null;
      taskVoiceRef.current = playVoiceSequence([
        { kind: 'action', key: 'narisui', fallback: 'Нарисуй' },
        { kind: 'word', word: currentTask.word },
      ]);
    }, 650);
    taskIntroTimerRef.current = t;
    return () => {
      clearTimeout(t);
      taskIntroTimerRef.current = null;
    };
  }, [currentTask.word, currentTask.say]);

  // Видео wink: старт только при !flipped && canSubmit, иначе пауза
  // (раньше при пустом холсте крутилось с монтирования - см. useVideoPlayer).
  useEffect(() => {
    if (!winkPlayer) return;
    try {
      if (!flipped && canSubmit) {
        winkPlayer.loop = true;
        winkPlayer.muted = true;
        winkPlayer.play();
      } else {
        winkPlayer.pause();
      }
    } catch {}
  }, [winkPlayer, flipped, canSubmit]);

  // ─── Рисование (PanResponder без ограничений) ──────────
  // Тач на штампе? - холст не должен перехватывать жест (штамп тащится сам).
  // У активного штампа зона шире - вместе с панелью контролов
  const hitStamp = (x: number, y: number): boolean => {
    // Ластик главнее: холст всегда перехватывает жест, чтобы стереть объект
    if (eraserOnRef.current) return false;
    return stampsRef.current.some((st) => {
      // Расстояние до центра штампа - универсально для эмодзи, формочек и любого наклона
      const hitRadius = st.size * 0.6;
      return Math.hypot(x - st.x, y - st.y) <= hitRadius;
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

  // Живой штрих в state не чаще одного кадра (QA-2, рекомендация соседнего
  // агента по перфу): раньше КАЖДЫЙ onPanResponderMove копировал весь массив
  // точек и пересобирал все линии холста - на длинном штрихе работа росла и
  // «Рисовалка» тяжелела на глазах. Колбэк кадра сам гасится по
  // pendingStrokeRef (коммит/сброс его обнуляют), на анмаунте - отмена rAF.
  const liveRafRef = useRef<number | null>(null);
  const flushLiveStroke = useCallback(() => {
    if (liveRafRef.current != null) return;
    liveRafRef.current = requestAnimationFrame(() => {
      liveRafRef.current = null;
      const stroke = pendingStrokeRef.current;
      if (!stroke || stroke.points.length === 0) return;
      setLiveStroke({ ...stroke, points: [...stroke.points] });
    });
  }, []);
  useEffect(
    () => () => {
      if (liveRafRef.current != null) cancelAnimationFrame(liveRafRef.current);
    },
    [],
  );

  // Ластик: удалить штамп или штрих под пальцем (штрих при этом не создаётся)
  const eraseAt = useCallback(
    (locationX: number, locationY: number) => {
      const w = boardWRef.current || 1;
      const h = boardHRef.current || 1;
      const nx = locationX / w;
      const ny = locationY / h;
      // 1. Штампы - приоритет верхним (идём с конца массива)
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
      // 2. Штрихи - по расстоянию до точек (минимальный радиус захвата - 2% холста)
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

  // Поставить штамп: тап - в центр с лёгким случайным сдвигом,
  // перетаскивание - в точку броска (координаты холста)
  const addStamp = useCallback(
    (kind: StampKind, value: string, atX?: number, atY?: number) => {
      if (flippedRef.current || flipBusyRef.current) return;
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
      // Все прежние штампы автофиксируются, новый - активный (под ним панель)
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

  // Размер активного штампа (ползунок в панели) - с удержанием в границах холста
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

  // Толщина обводки активной формочки (ползунок в панели) - мгновенно, как цвет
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

  // Недавние цвета кисти - до 5 штук, наверх списка
  const pushRecentColor = useCallback((color: string) => {
    setRecentColors((prev) => {
      const filtered = prev.filter((c) => c !== color);
      return [color, ...filtered].slice(0, 5);
    });
  }, []);

  // Цвет активной формочки (кружки в панели под ней) - меняется мгновенно
  const updateStampColor = useCallback(
    (id: number, color: string) => {
      playSfx('click');
      haptic(Haptics.ImpactFeedbackStyle.Light);
      setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, color } : s)));
    },
    [haptic],
  );

  // «✓ Готово» - зафиксировать штамп (панель скрыта, перетаскивание выключено)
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

  // Отпускание штампа из палитры: без движения - тап (в центр),
  // бросок над холстом - в точку броска, мимо - отменяем
  const handleStampDrop = useCallback(
    (kind: StampKind, value: string, pageX: number, pageY: number, moved: boolean) => {
      setGhost(null);
      if (flippedRef.current || flipBusyRef.current) return;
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
        // Capture-фазы: первый тап обязан начать штрих - ничего не отдаём наверх.
        // Исключение - тач на штампе: он перехватывает жест сам (перетаскивание)
        // Блокировка и на перевороте (flipBusy): flipped снимается на 90°,
        // а флип ещё идёт до 180°.
        onStartShouldSetPanResponderCapture: (evt) => {
          if (flippedRef.current || flipBusyRef.current) return false;
          const { locationX, locationY } = evt.nativeEvent;
          return !hitStamp(locationX, locationY);
        },
        onMoveShouldSetPanResponderCapture: (evt) => {
          if (flippedRef.current || flipBusyRef.current) return false;
          const { locationX, locationY } = evt.nativeEvent;
          return !hitStamp(locationX, locationY);
        },
        onStartShouldSetPanResponder: () => !flippedRef.current && !flipBusyRef.current,
        onMoveShouldSetPanResponder: () => !flippedRef.current && !flipBusyRef.current,
        // Жест не отбирается: штрих не рвётся и не «проглатывается» первым тапом
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          if (flippedRef.current || flipBusyRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const w = boardWRef.current || 1;
          const h = boardHRef.current || 1;
          const nx = locationX / w;
          const ny = locationY / h;
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
          // Ластик активен - стираем объект под пальцем, штрих не создаём
          if (eraserOnRef.current) {
            eraseAt(locationX, locationY);
            return;
          }
          // Режим кисти: обычная или пастель (цвет с прозрачностью 0.6)
          let strokeColor = colorRef.current;
          if (brushModeRef.current === 'pastel') {
            strokeColor = hexToRgba(colorRef.current, 0.6);
          }
          const stroke: Stroke = {
            points: [[nx, ny]],
            color: strokeColor,
            width: brushWidthRef.current,
            mode: brushModeRef.current,
          };
          pendingStrokeRef.current = stroke;
          setLiveStroke(stroke);
        },
        onPanResponderMove: (evt) => {
          const stroke = pendingStrokeRef.current;
          if (!stroke || flippedRef.current || flipBusyRef.current) return;
          const { locationX, locationY } = evt.nativeEvent;
          const w = boardWRef.current || 1;
          const h = boardHRef.current || 1;
          const nx = locationX / w;
          const ny = locationY / h;
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
          const last = stroke.points[stroke.points.length - 1];
          if (last && Math.hypot(nx - last[0], ny - last[1]) < 0.005) return;
          stroke.points.push([nx, ny]);
          // Копия точек + setState - один раз в кадр, не на каждый move.
          flushLiveStroke();
        },
        onPanResponderRelease: () => commitStroke(),
        onPanResponderTerminate: () => commitStroke(),
      }),
    [commitStroke, eraseAt, flushLiveStroke],
  );

  // ─── Переворот карточки ────────────────────────────────
  // Двухфазный переворот (0° → 90° → 180°, 2 × FLIP_HALF_MS): слово, эмодзи
  // и картинка меняются ТОЛЬКО на 90° - карточка к ребёнку рёбрами, обе
  // стороны скрыты opacity-гейтом. Раньше state задания обновлялся ДО
  // анимации, и в середине переворота мелькала картинка НОВОГО задания
  // (баг 2026-11-16).
  // 3D-трансформ (perspective + rotateY) держится ТОЛЬКО на время анимации:
  // постоянный 3D-слой на вебе заставляет браузер растеризовать SVG-холст и
  // линии становятся размытыми. В покое - статичные плоские стороны.
  // Гонки: тапы во время анимации игнорируются (busy-ref проверяют кнопки).
  const flipBusyRef = useRef(false);
  // Свежее слово для смены задания из колбэка анимации (worklet-замыкание
  // читает ref, а не устаревшее замыкание)
  const currentWordRef = useRef(currentTask.word);
  currentWordRef.current = currentTask.word;

  // Конец переворота: снять 3D-слой (SVG снова резкий) и разрешить следующий тап
  const flipDone = useCallback(() => {
    flipBusyRef.current = false;
    setFlipActive(false);
  }, []);

  // Сброс холста + новое задание. Вызывается на 90° при перевороте на лицевую
  // сторону (обе стороны в этот момент скрыты) и сразу при reduceMotion.
  const swapTaskContent = useCallback(() => {
    setFlipped(false);
    setStrokes([]);
    setStamps([]);
    setLiveStroke(null);
    setFillPercent(0);
    historyRef.current = [];
    pendingStrokeRef.current = null;
    setFreeDraw(false); // новое задание начинается в обычном режиме
    setCurrentTask(pickRandomTaskFor(lang, currentWordRef.current));
  }, []);

  // Вторая половина переворота на лицевую сторону: 90° → 0°, уже с новым
  // заданием (лицевая сторона проявляется из-под opacity-гейта)
  const flipToFrontSecondHalf = useCallback(() => {
    swapTaskContent();
    flipValue.value = withTiming(
      0,
      { duration: FLIP_HALF_MS, easing: Easing.out(Easing.ease) },
      (finished) => {
        if (finished) runOnJS(flipDone)();
      },
    );
  }, [flipValue, flipDone, swapTaskContent]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(flipValue.value, [0, 1], [0, 180])}deg` },
    ],
    backfaceVisibility: 'hidden' as const,
    // На 90° (value = 0.5) ОБЕ стороны скрыты: в этот момент меняется слово
    opacity: flipValue.value < 0.5 ? 1 : 0,
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(flipValue.value, [0, 1], [180, 360])}deg` },
    ],
    backfaceVisibility: 'hidden' as const,
    // Строго > 0.5: на 90° обе стороны скрыты - swap не виден ни в одном кадре
    opacity: flipValue.value > 0.5 ? 1 : 0,
  }));


  // Пружинное появление буквы на обороте (чуть позже начала flip-анимации)
  const letterScale = useSharedValue(0);
  useEffect(() => {
    if (!flipped) return;
    if (reduceMotion) {
      letterScale.value = 1; // без анимации - сразу в конечном состоянии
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
  // withSequence - flashOpacity застревал на 0.3–0.5 и «заливал» кнопку
  // белым прямоугольником без текста. Сигнал о 10% - звук и пружинка).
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
      // Если удалили активный штамп - закрываем его панель редактирования
      setStamps((prev) => prev.filter((st) => st.seq !== last.seq));
    }
  }, [flipped, stamps, haptic]);

  // «Сдать» - перевернуть на картинку-отгадку. Контент оборота = текущее
  // задание, поэтому смены слова на 90° не нужно: одна фаза 0° → 180°.
  const handleSubmit = useCallback(() => {
    if (!canSubmit || flipBusyRef.current) return;
    flipBusyRef.current = true;
    // Все штампы фиксируются - на обороте ничего не редактируется
    setStamps((prev) => prev.map((s) => ({ ...s, editing: false })));
    setEraserOn(false); // ластик при сдаче выключается
    playSfx('click');
    playSfx('win');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // Праздник сдачи: конфетти + звезда-«поп» на обороте (reduceMotion гасит
    // анимацию внутри компонентов - иконка статична, конфетти не залпает)
    setCelebrateTick((t) => t + 1);

    if (reduceMotion) {
      // Без анимации - сразу статичный оборот, отгадка озвучивается немедленно
      flipValue.value = 1;
      setFlipped(true);
      setFlipActive(false);
      flipBusyRef.current = false;
      revealVoiceRef.current = playVoiceSequence([
        { kind: 'letter', letter: firstLetter },
        { kind: 'word', word: currentTask.word },
      ]);
    } else {
      // Контент оборота - текущее задание: setFlipped сразу (reveal-анимации
      // буквы/картинки стартуют с задержкой 300 мс - во второй половине флипа)
      setFlipped(true);
      setFlipActive(true); // на время анимации включаем 3D-слой
      flipValue.value = withTiming(
        1,
        { duration: FLIP_HALF_MS * 2, easing: Easing.inOut(Easing.ease) },
        (finished) => {
          if (finished) runOnJS(flipDone)();
        },
      );
      // Ребёнок может не уметь читать - голос называет букву и отгадку:
      // «С, Слон!». Стартует ПОСЛЕ переворота (было 400 мс - голос начинался
      // раньше конца флипа). Склейка: буква из bukvi/, слово из words/.
      schedule(() => {
        revealVoiceRef.current = playVoiceSequence([
          { kind: 'letter', letter: firstLetter },
          { kind: 'word', word: currentTask.word },
        ]);
      }, FLIP_HALF_MS * 2 + 40);
    }

    // Прогресс и звёзды продолжают писаться в AsyncStorage как раньше
    // (счётчики из шапки убраны 2026-11-16 - UI их больше не показывает,
    // но трофеи/рекорды в storage.ts не тронуты).
    void addStars(1);
    void incrementBestScore('traceLetters', 1);
  }, [canSubmit, currentTask.word, firstLetter, reduceMotion, flipValue, flipDone, schedule]);

  // «Далее»/«Другое задание» - перевернуть обратно и дать новое задание.
  // Слово меняется на 90° (см. flipToFrontSecondHalf): во время первой
  // половины переворота оборот ещё показывает СТАРУЮ картинку-отгадку.
  const handleSkip = useCallback(() => {
    if (flipBusyRef.current) return;
    // Отгадка прошлого задания не должна дозвучивать поверх нового
    revealVoiceRef.current?.cancel();
    revealVoiceRef.current = null;
    playSfx('click');
    haptic(Haptics.ImpactFeedbackStyle.Light);
    if (reduceMotion) {
      // Без анимации - мгновенная замена задания (звук задания стартует
      // по эффекту смены currentTask)
      flipValue.value = 0;
      setFlipActive(false);
      swapTaskContent();
      return;
    }
    flipBusyRef.current = true;
    setFlipActive(true); // на время анимации включаем 3D-слой
    // Первая половина: 180° → 90° - оборот ещё показывает старое задание
    flipValue.value = withTiming(
      0.5,
      { duration: FLIP_HALF_MS, easing: Easing.in(Easing.ease) },
      (finished) => {
        if (finished) runOnJS(flipToFrontSecondHalf)();
      },
    );
  }, [reduceMotion, flipValue, haptic, swapTaskContent, flipToFrontSecondHalf]);

  // ─── Штрихи: View-отрезки вместо SVG (RuStore-волна 2, 2026-12-03) ───
  // Динамически добавляемый <Path> в react-native-svg 15.15.4 (Fabric) на
  // Android не рендерится: штрихи засчитывались, но были невидимы (пиксель-
  // тест давал 0 красных). Каждый штрих - цепочка мемоизированных
  // View-палочек (StrokeLine из drawLetter/StrokeViews: сегмент со
  // стабильными числовыми пропами не перерисовывается, монтируется только
  // новый хвост). Тот же приём, что в coloring-canvas/draw-letter.
  //
  // 2026-12-10 (QA-2, перф): завершённые штрихи мемоизируются отдельно от
  // живого - рост живого больше не пересобирает старые линии; живой
  // обновляется не чаще кадра (см. flushLiveStroke), а не на каждый move.
  const committedNodes = useMemo(
    () =>
      strokes.map((st, si) => (
        <StrokeLine
          key={`s${si}`}
          points={st.points.map(([px, py]) => ({ x: px * boardW, y: py * boardH }))}
          color={st.color}
          width={Math.max(3, Math.round(st.width))}
        />
      )),
    [strokes, boardW, boardH],
  );
  const livePx = useMemo(
    () =>
      liveStroke
        ? liveStroke.points.map(([px, py]) => ({ x: px * boardW, y: py * boardH }))
        : [],
    [liveStroke, boardW, boardH],
  );
  const liveW = liveStroke ? Math.max(3, Math.round(liveStroke.width)) : 3;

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
      {/* Слой штрихов: absoluteFill View с overflow hidden - штрихи не
          вылезают за скруглённый холст (роль прежнего viewBox у Svg) */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: r.s(20), overflow: 'hidden' }]}
      >
        {committedNodes}
        {liveStroke != null && <StrokeLine points={livePx} color={liveStroke.color} width={liveW} />}
      </View>

      {/* Эмодзи-шаблон «что рисуем» - виден в обычном режиме
          (ребёнок обводит его; бледность 0.35 не заглушает штрихи) */}
      {!freeDraw && (
        <WatermarkHint emoji={currentTask.emoji} size={boardBase * 0.68} reduceMotion={reduceMotion} />
      )}

      {/* Подсказка «Рисуй пальцем!» удалена 2026-10-30 (запрос владельца) */}

      {/* Штампы - поверх штрихов; активный перетаскивается, панель - внизу экрана */}
      {stamps.map((st) => (
        <StampView
          key={st.id}
          stamp={st}
          boardW={boardW}
          boardH={boardH}
          reduceMotion={reduceMotion}
          disabled={flipped}
          onChange={updateStamp}
          onDelete={deleteStamp}
        />
      ))}
    </View>
  );

  // Оборот: картинка-отгадка + первая буква, тире и слово + звёздочки-декор
  const backContent = (
    <>
      {/* Праздничная звезда - «поп» при каждом показе оборота
          («Уменьшить движение»: иконка статична, без анимации) */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          // overlap: звезда - ниже кнопок шапки (верх холста уходит под шапку)
          top: r.s(2) + overlapTop,
          left: 0,
          right: 0,
          alignItems: 'center',
        }}
      >
        <CelebrateIcon kind="star" size={r.s(34)} reduceMotion={reduceMotion} animate="pop" />
      </View>

      {/* Декоративные звёздочки по углам */}
      {/* Вращающиеся звёздочки по углам */}
      <Animated.View
        style={[styles.revealStar, { top: r.s(10) + overlapTop, left: r.s(14) }, starStyle]}
      >
        <Text style={{ fontSize: r.s(22) }}>✨</Text>
      </Animated.View>
      <Animated.View
        style={[styles.revealStar, { top: r.s(10) + overlapTop, right: r.s(14) }, starStyle]}
      >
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
            backContent монтируется только при flipActive/flipped - плеер
            не стартует на скрытой стороне карточки. Слово ниже - Text-ом. */}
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
                // Подложка цветом в стиле: строка в placeholder ломается в Glide
                backgroundColor: APP_THEME.surfaceMuted,
              }}
              contentFit="contain"
              transition={0}
            />
          }
        />
      </Animated.View>

      {/* Первая буква - тире - слово (буква огромная, своего цвета из study) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: r.s(16),
          gap: r.s(12),
        }}
        accessibilityLabel={`${firstLetter}. ${currentTask.word}`}
      >
        {/* Буква - с пружинным появлением */}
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
        <Text style={{ fontSize: boardBase * 0.12, color: APP_THEME.textSecondary }}>-</Text>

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


      {/* Вращающиеся звёздочки снизу */}
      <Animated.View style={[styles.revealStar, { bottom: r.s(14), left: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(18) }}>⭐</Text>
      </Animated.View>
      <Animated.View style={[styles.revealStar, { bottom: r.s(14), right: r.s(14) }, starStyle]}>
        <Text style={{ fontSize: r.s(18) }}>⭐</Text>
      </Animated.View>
    </>
  );

  // Страницы палитр формочек и эмодзи (адаптивные - по числу вмещающихся рядов)
  const shapePages = chunkArray(STAMP_SHAPES, shapesPerPage);
  const emojiPages = chunkArray(STAMP_EMOJI, emojisPerPage);

  // При resize/повороте страницы сбрасываются - нельзя остаться на несуществующей
  useEffect(() => {
    setShapePage(0);
    setEmojiPage(0);
  }, [maxItemsPerPage, shapesPerPage, emojisPerPage]);

  // Листалка палитры: точки-страницы + кнопка «Ещё» (ребёнок не читает - точки)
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
      <PressButton
        onPress={onNext}
        disabled={flipped}
        reduceMotion={reduceMotion}
        hitSlop={hit44(pagerBtnH)}
        accessibilityLabel={label}
        style={[
          styles.toolBtn,
          {
            height: pagerBtnH,
            borderRadius: r.s(14),
            paddingHorizontal: r.s(10),
            opacity: flipped ? 0.5 : 1,
          },
        ]}
      >
        <Text
          style={{
            fontSize: Math.max(12, r.s(r.isSmall ? 12 : 14)),
            fontWeight: 'bold',
            color: APP_THEME.textPrimary,
          }}
        >
          Ещё ▶️
        </Text>
      </PressButton>
    </View>
  );

  // Выбор цвета палитры: стабильный колбэк - ряды палитры мемоизируются и
  // не пересобираются на каждый move-ивент рисования (RuStore-волна 2).
  const handleSelectColor = useCallback(
    (c: (typeof DRAW_PALETTE)[number]) => {
      playSfx('click');
      colorRef.current = c.color; // синхронно - до перерисовки
      setSelectedColor(c.color);
      pushRecentColor(c.color);
      setEraserOn(false);
    },
    [pushRecentColor],
  );

  // Ряды палитры (кружки SwatchButton): на портрете - в горизонтальном скролле
  const paletteRowsNode = useMemo(
    () =>
      chunkArray(DRAW_PALETTE, paletteLayout.cols).map((row, ri) => (
        <View
          key={ri}
          style={{
            flexDirection: 'row',
            justifyContent: portraitPhone ? 'flex-start' : 'center',
            gap: gridGap,
          }}
        >
          {row.map((c) => (
            <SwatchButton
              key={c.label}
              color={c.color}
              label={c.label}
              size={swatchSize}
              active={selectedColor === c.color}
              disabled={flipped}
              onPress={() => handleSelectColor(c)}
            />
          ))}
        </View>
      )),
    [
      paletteLayout.cols,
      portraitPhone,
      gridGap,
      swatchSize,
      selectedColor,
      flipped,
      handleSelectColor,
    ],
  );

  return (
    <ScreenBackground preset="traceLetter">
      <SafeAreaView style={[styles.safeArea, NO_SELECT]}>
        {/* Шапка: «Назад» слева · пустой центр (счётчики ✅/🏅/⭐ убраны
            2026-11-16, данные продолжают писаться в AsyncStorage) · справа
            «Другое задание» + музыка. Элементы не растягиваются на всю ширину. */}
        <View
          style={[
            styles.topBar,
            {
              height: topBarH,
              paddingTop: topBarPadTop,
              paddingBottom: r.s(6),
              paddingHorizontal: paddingH,
              // Блок D: шапка ПОВЕРХ холста (overlap) - кнопки кликабельны,
              // пустые места пропускают касания в холст
              zIndex: headerOverlap ? 10 : undefined,
            },
          ]}
          pointerEvents={headerOverlap ? 'box-none' : 'auto'}
        >
          <BackButton />

          {/* Пустой центр: пропускает касания в холст под шапкой (overlap) */}
          <View style={{ flex: 1 }} pointerEvents="none" />

          <View
            style={{ flexDirection: 'row', alignItems: 'center', gap: r.s(8) }}
            pointerEvents="box-none"
          >
            {/*
              Выход из тупика. «Далее» появляется только при `canSubmit`
              (заполнено ≥10 % буквы): если у ребёнка не выходит обвести,
              раньше единственным выходом был «Назад» в меню - раунд бросался.
              Кнопка есть всегда, звёзд не даёт (награда - только за обводку).
            */}
            <PressButton
              onPress={() => {
                playSfx('click');
                void Speech.stop();
                handleSkip();
              }}
              reduceMotion={reduceMotion}
              hitSlop={4}
              accessibilityLabel="Другое задание - пропустить это"
              style={{
                width: portraitPhone ? 44 : r.s(44),
                height: portraitPhone ? 44 : r.s(44),
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: r.s(22) }}>🔄</Text>
            </PressButton>

            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* Основная строка: задание и кнопки слева | холст | палитра справа.
            Плотная посадка: внешние поля и зазоры - TIGHT_GAP (2–4px).
            Блок D (overlap): на телефоне в landscape строка тянется на
            высоту шапки вверх (marginTop: -topBarH) - холст начинается от
            верхнего края ПОД шапкой; боковые колонки компенсируются
            paddingTop, их контент остаётся ниже кнопок шапки. */}
        <View
          style={{
            flex: 1,
            flexDirection: portraitPhone ? 'column' : 'row',
            paddingHorizontal: TIGHT_GAP,
            gap: TIGHT_GAP,
            marginTop: headerOverlap ? -topBarH : 0,
          }}
        >
          {/* Левая колонка: «Далее», ластик+wink, инструменты */}
          <View
            style={[
              styles.sideColumn,
              portraitPhone
                ? styles.actionRowPortrait
                : {
                    width: leftColW,
                    gap: r.s(r.isSmall ? 10 : 14),
                    // overlap: контент колонки - ниже кнопок шапки
                    paddingTop: overlapTop,
                  },
            ]}
          >
            {/* Кнопка «Далее» - сдача рисунка / следующее задание */}
            <PressButton
              onPress={flipped ? handleSkip : handleSubmit}
              disabled={!canSubmit && !flipped}
              reduceMotion={reduceMotion}
              accessibilityLabel="Далее"
              accessibilityState={{ disabled: !canSubmit && !flipped }}
              style={[
                styles.overlayBtn,
                {
                  width: portraitPhone ? 52 : '100%',
                  minHeight: portraitPhone ? 52 : r.s(r.isSmall ? 44 : 52),
                  paddingVertical: r.s(r.isSmall ? 8 : 10),
                  paddingHorizontal: r.s(r.isSmall ? 10 : 12),
                  borderRadius: r.s(r.isSmall ? 16 : 20),
                  opacity: !canSubmit && !flipped ? 0.5 : 1,
                },
              ]}
            >
              {r.isMobilePhone ? (
                <Svg width={r.s(28)} height={r.s(28)} viewBox="0 0 24 24">
                  <Path
                    d="M9 4 L17 12 L9 20"
                    stroke={APP_THEME.textDark}
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </Svg>
              ) : (
                <Text style={[styles.overlayBtnText, { fontSize: r.s(r.isSmall ? 16 : 20) }]}>
                  Далее
                </Text>
              )}
            </PressButton>

            {/* Ластик + видео wink в одном ряду */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: r.s(8) }}>
              {/* Ластик - стирает штрихи и штампы касанием */}
              <PressButton
                onPress={() => {
                  playSfx('click');
                  setEraserOn((v) => !v);
                }}
                disabled={flipped || isEmpty}
                reduceMotion={reduceMotion}
                hitSlop={4}
                accessibilityLabel="Ластик - стирать штрихи и наклейки"
                accessibilityState={{ selected: eraserOn, disabled: flipped || isEmpty }}
                style={[
                  styles.toolBtn,
                  {
                    width: portraitPhone ? 44 : r.s(44),
                    height: portraitPhone ? 44 : r.s(44),
                    borderRadius: portraitPhone ? 22 : r.s(22),
                    backgroundColor: eraserOn ? APP_THEME.accentOrange : APP_THEME.surface,
                    opacity: flipped || isEmpty ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 16 : 20) }}>🧽</Text>
              </PressButton>

              {/* Видео wink - играет, пока доступна сдача (круглое, r.s(44)) */}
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

            {/* Отменить / Свободное рисование ✏️ (кнопка «Очистить» удалена 2026-11-16) */}
            <View style={{ flexDirection: 'row', gap: r.s(4) }}>
              <PressButton
                onPress={handleUndo}
                disabled={flipped || isEmpty}
                reduceMotion={reduceMotion}
                hitSlop={hit44(toolBtnSize)}
                accessibilityLabel="Отменить последний штрих"
                accessibilityState={{ disabled: flipped || isEmpty }}
                style={[
                  styles.toolBtn,
                  {
                    width: toolBtnSize,
                    height: toolBtnSize,
                    borderRadius: toolBtnSize / 2,
                    opacity: flipped || isEmpty ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 14 : 18) }}>↩️</Text>
              </PressButton>
              <PressButton
                onPress={() => {
                  playSfx('click');
                  setFreeDraw((v) => !v);
                  // Переключение режима - чистый лист (без сброса штампов)
                  setStrokes([]);
                  setLiveStroke(null);
                  setFillPercent(0);
                  pendingStrokeRef.current = null;
                  historyRef.current = [];
                }}
                disabled={flipped}
                reduceMotion={reduceMotion}
                hitSlop={hit44(toolBtnSize)}
                accessibilityLabel="Свободное рисование"
                accessibilityState={{ selected: freeDraw, disabled: flipped }}
                style={[
                  styles.toolBtn,
                  {
                    width: toolBtnSize,
                    height: toolBtnSize,
                    borderRadius: toolBtnSize / 2,
                    backgroundColor: freeDraw ? APP_THEME.accentGold : APP_THEME.surface,
                    opacity: flipped ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: r.s(r.isSmall ? 14 : 18) }}>✏️</Text>
              </PressButton>
            </View>
          </View>

          {/* Центр - холст с переворотом */}
          <View style={styles.boardArea}>
            <View
              ref={boardRef}
              style={{
                position: 'relative',
                width: boardW,
                height: boardH,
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
              // В покое - плоские стороны без 3D-трансформа: браузер не создаёт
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

          {/* Правая колонка: вкладки - цвета/формочки/эмодзи; при сдаче недоступна, но видна */}
          <View
            style={[
              styles.sideColumn,
              portraitPhone
                ? { width: rightColW, height: toolsPanelH, paddingTop: 0 }
                : { width: rightColW, paddingTop: overlapTop },
            ]}
          >
            <View
              style={[
                styles.toolsCard,
                {
                  width: '100%', // карточка - ровно по колонке, контент её не разъезжает
                  height: '100%', // карточка - на всю высоту колонки (не обрезается)
                  paddingHorizontal: cardPadX,
                  paddingVertical: r.s(r.isSmall ? 8 : 10),
                  borderRadius: r.s(r.isSmall ? 14 : 18),
                  opacity: flipped ? 0.4 : 1,
                },
              ]}
            >
              {editingStamp && !flipped ? (
                <StampEditPanel
                  stamp={editingStamp}
                  boardBase={boardBase}
                  width={rightColW - cardPadX * 2}
                  onSizeChange={updateStampSize}
                  onRotationChange={updateStampRotation}
                  onWidthChange={updateStampWidth}
                  onColorChange={updateStampColor}
                  onApply={applyStamp}
                  onCancel={deleteStamp}
                />
              ) : (
              <>
              {/* Переключатель набора инструментов - активная вкладка синееет плавно */}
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

              {/* Размер штампов - отдельный блок под вкладками (для формочек и эмодзи) */}
              {/* Убран: размер теперь меняется ползунками в панели под штампом на холсте */}

              {/* Контент вкладки - распределён по всей оставшейся высоте карточки.
                  onLayout меряет высоту - для адаптивной пагинации (сколько рядов влезает) */}
              <View
                style={
                  portraitPhone
                    ? styles.toolsContentPortrait
                    : { flex: 1, justifyContent: 'space-evenly', gap: gridGap, width: '100%' }
                }
                onLayout={(e) => setAvailableH(e.nativeEvent.layout.height)}
              >

              {/* Цвета и кисти - 13 кружков (белый первый) + 3 кисти */}
              {toolTab === 'colors' && (
                <>
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Недавние цвета - до 5 последних выбранных */}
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
                      <Text style={{ fontSize: Math.max(12, r.s(12)), color: APP_THEME.textSecondary }}>
                        Недавние:
                      </Text>
                      {recentColors.map((c) => (
                        <TouchableOpacity
                          key={c}
                          onPress={() => {
                            playSfx('click');
                            colorRef.current = c; // синхронно - до перерисовки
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

                  {/* Кружки - на портрете горизонтальный скролл (кружки 44), иначе - по ширине */}
                  {portraitPhone ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={{ width: '100%' }}
                    >
                      <View style={{ gap: gridGap }}>{paletteRowsNode}</View>
                    </ScrollView>
                  ) : (
                    <View style={{ gap: gridGap, width: '100%' }}>{paletteRowsNode}</View>
                  )}
                </View>

                  {/* Разделитель (на портрете не нужен: кисть стоит справа от палитры) */}
                  <View
                    style={[
                      styles.toolsDivider,
                      { marginVertical: r.s(r.isSmall ? 5 : 7) },
                      portraitPhone && { display: 'none' },
                    ]}
                  />

                  {/* Толщина кисти - ползунок с превью-точкой текущего цвета */}
                  <View style={portraitPhone ? { width: 170 } : { width: '100%' }}>
                    <Text
                      style={{
                        fontSize: Math.max(12, r.s(r.isSmall ? 12 : 12)),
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
                      trackHeight={portraitPhone ? 44 : 32}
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

                  {/* Режимы кисти: обычная / пастель - крупные тапы для детских пальцев */}
                  <View
                    style={{
                      flexDirection: 'row',
                      gap: r.s(6),
                      width: portraitPhone ? 120 : '100%',
                    }}
                  >
                    {(['solid', 'pastel'] as const).map((mode) => {
                      const isActive = brushMode === mode;
                      const icons = { solid: '●', pastel: '○' } as const;
                      const names = { solid: 'Обычная', pastel: 'Пастель' } as const;
                      const modeBtnH = portraitPhone ? 48 : r.s(r.isSmall ? 42 : 48);
                      return (
                        <PressButton
                          key={mode}
                          onPress={() => {
                            playSfx('click');
                            setBrushMode(mode);
                          }}
                          reduceMotion={reduceMotion}
                          hitSlop={hit44(modeBtnH)}
                          accessibilityLabel={`Кисть: ${names[mode]}`}
                          accessibilityState={{ selected: isActive, disabled: flipped }}
                          style={{
                            flex: 1,
                            height: modeBtnH,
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
                        </PressButton>
                      );
                    })}
                  </View>
                </>
              )}

              {/* Формочки - только обводка; тап ставит в центр, drag - куда бросили */}
              {toolTab === 'shapes' && (
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Страница формочек - 2 колонки, кнопки фиксированной высоты */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(shapePages[shapePage] ?? shapePages[0], 2).map((row, ri) => (
                      <View key={ri} style={{ flexDirection: 'row', gap: gridGap }}>
                        {row.map((sh, ci) => (
                          <StampSource
                            key={sh}
                            label={`Формочка: ${SHAPE_LABELS[sh]}`}
                            height={stampBtnH}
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

                  {/* Листалка - только если формы НЕ влезают целиком */}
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

              {/* Эмодзи-наклейки (предметы) - тап ставит в центр, drag - куда бросили */}
              {toolTab === 'emoji' && (
                <View style={{ gap: gridGap, width: '100%' }}>
                  {/* Страница палитры эмодзи - 2 колонки, кнопки фиксированной высоты */}
                  <View style={{ gap: gridGap, width: '100%' }}>
                    {chunkArray(emojiPages[emojiPage] ?? emojiPages[0], 2).map((row, ri) => (
                      <View key={ri} style={{ flexDirection: 'row', gap: gridGap }}>
                        {row.map((e, ci) => (
                          <StampSource
                            key={e.char}
                            label={`Эмодзи ${e.label}`}
                            height={stampBtnH}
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

                  {/* Листалка - только если эмодзи НЕ влезают целиком */}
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
              </>
              )}
            </View>
          </View>
        </View>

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

        {/* Конфетти при сдаче задания (pointerEvents none - тапы не мешает;
            reduceMotion внутри компонента - не залпает) */}
        <Confetti trigger={celebrateTick} reduceMotion={reduceMotion} />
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

  // Карточка задания - полупрозрачная белая карточка: эмодзи + слово
  taskCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.glassSolid,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
    ...SIZES.shadowSm,
  },

  // Колонки сбоку от холста - содержимое по центру вертикали
  sideColumn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Портрет: кнопки действий одним рядом под шапкой
  actionRowPortrait: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  // Портрет: содержимое вкладок - строка с переносом (палитра, кисть справа)
  toolsContentPortrait: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    gap: 6,
    width: '100%',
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
    // Волна 2026-11-16: мягкая тень под полотном (подложка «листа бумаги»)
    ...SIZES.shadowLg,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: APP_THEME.hairline,
  },

  // Обратная сторона карточки - радостный «успех»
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

  // Кнопки «Далее» над холстом (обе - зелёные, текст белый).
  // База без адаптивных размеров: padding/radius/fontSize приходят
  // через style={[styles.overlayBtn, {...}]} - r доступен только в компоненте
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
