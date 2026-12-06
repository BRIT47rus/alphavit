import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { haptic, setHapticsEnabled } from '../utils/haptics';
import Svg, {
  Circle,
  Defs,
  G,
  Image as SvgImage,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import Confetti from '../components/maze/Confetti';
import WinBurst from '../components/maze/WinBurst';
import CatAura from '../components/maze/CatAura';
import RainbowWalls from '../components/maze/RainbowWalls';
import CollectBurst from '../components/maze/CollectBurst';
import WordSlots from '../components/maze/WordSlots';
import { BigButton, SecondaryButton } from '../components/maze/MazeButtons';
import FlyLetter, { type FlyLetterItem } from '../components/maze/FlyLetter';
import GoldGlow from '../components/maze/GoldGlow';
import BonusPickup, { type BonusKind } from '../components/maze/BonusPickup';
import StarCell from '../components/maze/StarCell';
import DogBeam from '../components/maze/DogBeam';
import DogView from '../components/maze/DogView';
import MiniMap from '../components/maze/MiniMap';
import PortalCell from '../components/maze/PortalCell';
import NightLayer from '../components/maze/NightLayer';
import Snowfall from '../components/maze/Snowfall';
import ThemeMotes from '../components/maze/ThemeMotes';
import HowToPlay from '../components/maze/HowToPlay';
import { useRequireUnlock } from '../utils/accessGate';
import { LEVELS, dailyLevel, dateKey, levelBySlug, nextLevel, STAGES, isStageComplete, stageOfLevelNumber, stageTheme, type LevelInfo, type StageInfo } from '../data/levels';
import { catSkinById } from '../data/catSkins';
import { AWARD_META } from '../data/awards';
import { riddleFor } from '../data/riddles';
import { SECRET_WORDS, secretWordsUnlocked } from '../data/secretWords';
import { WORD_ART, type WordArt } from '../data/wordImages';
import { WORD_DECOR } from '../data/levelDecor';
import { GAME_ART } from '../data/gameArt';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import {
  buildLevel,
  CAT_JUMP_DISTANCE,
  CAT_JUMP_MS,
  chaseStep,
  deadEnds,
  decorCells,
  distField,
  DOG_ALERT_MS,
  DOG_BEAM_RANGE,
  DOG_BODY_RADIUS,
  DOG_CATCH_DISTANCE,
  DOG_CHASE_SENSE,
  DOG_CHASE_SPEED_MULT,
  DOG_CHASE_STAMINA_MS,
  DOG_DISTRACT_MS,
  DOG_FOLLOW_TAU_MS,
  DOG_LOSE_MS,
  DOG_PATROL_SPEED,
  DOG_TIRED_REST_MS,
  followPointer,
  followTarget,
  hasLineOfSight,
  hitsWalls,
  inVisionCone,
  interiorWallsPath,
  isOpen,
  isVowel,
  neighbor,
  normalizeAngle,
  pickBoneTarget,
  pickLampCells,
  pickPatrolTarget,
  pickPortalCells,
  wallSegments,
  MAGNET_GOAL_RANGE,
  MAGNET_RANGE,
  type Cell,
  type DecorCell,
  type Dir,
  type MazeLevel,
  type Point,
} from '../utils/mazeEngine';
import { useTimers } from '../hooks/useTimers';
import { playSfx } from '../utils/sounds';
import { stopAllSounds } from '../utils/audioEngine';
import { playLetterVoice, playWordVoice, playPraiseVoice, playSyllableVoice, stopVoicePlayback } from '../utils/voice';
import { splitSyllables } from '../utils/wordMazeEngine';
import { markCompleted, markDailyDone, bumpDailyStreak, bumpBonusFishTotal, bumpBonusShieldTotal, bumpSecretTotal, grantAward, loadCompleted, loadStars, loadDailyStreak, loadSecretTotal, loadBonusFishTotal, loadBonusShieldTotal, saveStarBest, type Difficulty, type AwardId } from '../utils/storage';
import { ratingStarsWithTime, parTimeForSize } from '../utils/rating';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME, FONT_FAMILY_SYSTEM, MAZE_THEMES, type MazeThemeId } from '../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { openExternal, printSheetUrl } from '../utils/links';
import { hasWordRhymeVoice, playRhymeVoice, playWordRhymeVoice } from '../utils/rhymeAudio';

// ─────────────────────────────────────────────────────────
// «Лабиринты» - игровое поле.
//
// Механика (по печатным листам bukwosha.ru/pechat/labirinty/):
// котёнок идёт из левого верхнего угла к звезде в правом нижнем; буквы
// слова стоят на верной дорожке и собираются ПО ПОРЯДКУ (как читаются на
// листе): текущая буква подсвечена золотом с пульсом - и на поле, и в
// слоте шапки. Гласные - тёплые фишки, согласные - холодные.
//
// УПРАВЛЕНИЕ - котёнок «на поводке» у указателя: на вебе мышь ведёт его
// без нажатия, палец - пока ведёт (PanResponder). Движение свободное,
// не по клеткам: небольшое отставание и плавное скольжение вдоль стен,
// сквозь стены кот не проходит. Стрелки/WASD остаются бонусом клавиатуры.
//
// Оформление: стены - диагональный градиент «переливания»; рамка поля
// скруглена (единый радиус с карточкой - без «разнобоя углов»); на фоне
// поля - полупрозрачная картинка слова из азбуки (ватермарка) и
// деревья-декор в клетках вне дорожки.
//
// Пёсик-эмодзи (с буквы Е) выбегает при первой собранной букве. Два
// режима: патруль - медленно ходит и светит лучом, погоня включается,
// если кот 2 с был в луче; потерял кота на 4 с - снова патруль. Движение
// пёсика непрерывное, как у котёнка, маршрут - BFS по клеткам. Поимка -
// мягкий рестарт: кот на старт, буквы остаются.
//
// Рендер: лист/ватермарка/стены/деревья/буквы - статичный SVG (viewBox
// в клетках - масштаб следует за полем); котёнок/звезда/пёсик/подсветка
// - Animated-слои поверх. Оверлеи задания/поимки - СОСЕДИ свайп-слоя:
// PanResponder не должен отбирать тапы у больших кнопок.
// ─────────────────────────────────────────────────────────

type Phase = 'ready' | 'playing' | 'won' | 'caught' | 'gate';

const cellKey = (c: Cell) => `${c.x},${c.y}`;

// Метаданные наград живут в data/awards.ts - та же полка показывается в альбоме.

// Вибрация - общая настройка из utils/haptics (на вебе тихий no-op).

type MazeBoardArtProps = {
  maze: MazeLevel;
  interior: string;
  wallStops: readonly string[];
  wallRx: number;
  sheetRx: number;
  wm: number;
  paper: string;
  wallShadow: string;
  wallHighlight: string;
  watermarkOpacity: number;
  treeOpacity: number;
  decor: DecorCell[];
  art: WordArt;
  reduceMotion: boolean;
};

/**
 * Статичная «художественная» часть поля: бумага, ватермарка, декор, стены
 * и радужное переливание. Отдельный memo-компонент: след и подсказки
 * обновляются по кадрам, а стены не должны перерисовываться вместе с ними.
 */
const MazeBoardArt = React.memo(function MazeBoardArt({
  maze,
  interior,
  wallStops,
  wallRx,
  sheetRx,
  wm,
  paper,
  wallShadow,
  wallHighlight,
  watermarkOpacity,
  treeOpacity,
  decor,
  art,
  reduceMotion,
}: MazeBoardArtProps) {
  return (
    <>
      <Defs>
        {/* «Переливание» стен: диагональный градиент по акцентам */}
        <LinearGradient id="mazeWalls" x1="0" y1="0" x2="1" y2="1">
          {wallStops.map((c, i) => (
            <Stop key={i} offset={i / Math.max(1, wallStops.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
      </Defs>

      {/* «Лист» лабиринта: тёплая бумага + радиус карточки - углы единые */}
      <Rect x={0} y={0} width={maze.size} height={maze.size} rx={sheetRx} fill={paper} />

      {/* Ватермарка слова из азбуки (или эмодзи-фолбэк) */}
      {art.image !== undefined ? (
        <SvgImage
          href={art.image}
          x={wm}
          y={wm}
          width={maze.size - wm * 2}
          height={maze.size - wm * 2}
          opacity={watermarkOpacity}
          preserveAspectRatio="xMidYMid meet"
        />
      ) : (
        art.emoji !== undefined && (
          <SvgText
            x={maze.size / 2}
            y={maze.size / 2 + maze.size * 0.16}
            fontSize={maze.size * 0.42}
            textAnchor="middle"
            opacity={watermarkOpacity}
          >
            {art.emoji}
          </SvgText>
        )
      )}

      {/* Деревья-декор в клетках вне дорожки */}
      {decor.map((d) => (
        <SvgText
          key={`${d.cell.x},${d.cell.y}`}
          x={d.cell.x + 0.5}
          y={d.cell.y + 0.63}
          fontSize={0.4}
          textAnchor="middle"
          opacity={treeOpacity}
        >
          {d.emoji}
        </SvgText>
      ))}

      {/* Стены-«изгородь»: тёмный контур-тень со смещением даёт объём,
          поверх - градиент переливания. Скруглённая рамка + внутренние сегменты. */}
      <G transform="translate(0.035, 0.05)" opacity={1}>
        <Rect
          x={0.065}
          y={0.065}
          width={maze.size - 0.13}
          height={maze.size - 0.13}
          rx={wallRx}
          fill="none"
          stroke={wallShadow}
          strokeWidth={0.15}
        />
        <Path
          d={interior}
          stroke={wallShadow}
          strokeWidth={0.15}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </G>
      <Rect
        x={0.065}
        y={0.065}
        width={maze.size - 0.13}
        height={maze.size - 0.13}
        rx={wallRx}
        fill="none"
        stroke="url(#mazeWalls)"
        strokeWidth={0.13}
      />
      <Path
        d={interior}
        stroke="url(#mazeWalls)"
        strokeWidth={0.13}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Светлая «макушка» изгороди: тонкая линия сверху градиента -
          трава подсвечена солнцем, стены не плоские. */}
      <G transform="translate(-0.012, -0.02)">
        <Path
          d={interior}
          stroke={wallHighlight}
          strokeWidth={0.035}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.7}
        />
      </G>

      {/* Мягкое радужное переливание стен */}
      <RainbowWalls interior={interior} size={maze.size} rx={wallRx} reduceMotion={reduceMotion} />
    </>
  );
});

/** Мягкая кнопка-инструмент под полем: иконка + короткая подпись. */
function ToolButton({
  icon,
  label,
  a11y,
  onPress,
  disabled = false,
  tone,
}: {
  icon: string;
  label: string;
  a11y: string;
  onPress: () => void;
  disabled?: boolean;
  tone: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.toolBtn,
        { borderColor: tone },
        disabled && styles.toolBtnUsed,
        { transform: [{ scale: pressed && !disabled ? 0.92 : 1 }] },
      ]}
    >
      <Text style={styles.toolIcon}>{icon}</Text>
      <Text style={styles.toolLabel}>{label}</Text>
    </Pressable>
  );
}

/** Самая дальняя (по манхэттену) клетка от точки - запасной спавн пёсика. */
function farthestCell(maze: MazeLevel, from: Cell): Cell {
  let best: Cell = maze.finish;
  let bestDist = -1;
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < maze.size; x++) {
      const d = Math.abs(x - from.x) + Math.abs(y - from.y);
      if (d > bestDist) {
        bestDist = d;
        best = { x, y };
      }
    }
  }
  return best;
}

/** Самая дальняя свободная клетка по BFS - спавн пёсика вне финиша/букв. */
function farthestFreeCell(maze: MazeLevel, from: Cell, avoid: ReadonlySet<string>): Cell {
  const dist = distField(maze, from);
  let best: Cell = maze.start;
  let bestDist = -1;
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < maze.size; x++) {
      if (avoid.has(`${x},${y}`)) continue;
      const d = dist[y * maze.size + x]!;
      if (Number.isFinite(d) && d > bestDist) {
        bestDist = d;
        best = { x, y };
      }
    }
  }
  return bestDist >= 0 ? best : farthestCell(maze, from);
}

/** Секунды → «м:сс» для карточки победы. */
function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export default function MazeScreen() {
  const unlocked = useRequireUnlock();
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  // ─── Уровень ────────────────────────────────────────────
  const params = useLocalSearchParams<{ slug?: string; difficulty?: string; dog?: string; voice?: string; hints?: string; magnet?: string; theme?: string; sniff?: string; skin?: string; free?: string; night?: string; winter?: string; gate?: string; vibration?: string; syllable?: string }>();
  const difficulty: Difficulty = params.difficulty === 'easy' ? 'easy' : 'medium';
  const isEasy = difficulty === 'easy';
  const dogEnabled = params.dog !== '0';
  const voiceEnabled = params.voice !== '0';
  setHapticsEnabled(params.vibration !== '0');
  const hintsEnabled = params.hints !== '0';
  const magnetOn = params.magnet !== '0';
  const sniffEnabled = params.sniff !== '0';
  /** Свободный порядок (для малышей): любая не собранная буква принимается. */
  const freeOrder = params.free === '1';
  /** Ночной режим: темнота, фонарик у кота и зажигаемые фонарики. */
  const nightMode = params.night === '1';
  /** Зимнее событие: снегопад, ледяная тема и снежные следы. */
  const winterMode = params.winter === '1';
  /** Чтение по слогам: собранный слог звучит записью целиком. */
  const syllableMode = params.syllable === '1';
  /** «Ворота-картинка»: у звезды выбираем картинку к собранному слову. */
  const gateOn = params.gate === '1';
  const gateOnRef = useRef(gateOn);
  gateOnRef.current = gateOn;
  const catSkin = catSkinById(params.skin);
  const level: LevelInfo = useMemo(
    () => levelBySlug(params.slug) ?? LEVELS[0]!,
    [params.slug],
  );
  const stage = STAGES[stageOfLevelNumber(level.number)] ?? STAGES[0]!;
  /** «Авто» - мир стадии; конкретная тема - ручной выбор в настройках. */
  const themeSetting: MazeThemeId | 'auto' =
    params.theme === 'candy' || params.theme === 'forest' || params.theme === 'space' || params.theme === 'castle'
      ? params.theme
      : 'auto';
  const mazeTheme: MazeThemeId = winterMode
    ? 'winter'
    : themeSetting === 'auto'
      ? stageTheme(stage.index)
      : themeSetting;
  const dogOn = level.hasDog && dogEnabled;
  // Палитра темы поля - токены из theme.ts (MAZE_THEMES), hex в экране нет.
  const themePalette = MAZE_THEMES[mazeTheme];
  const maze: MazeLevel = useMemo(
    () => buildLevel(level.letter, level.word, { difficulty }),
    [level, difficulty],
  );
  const dogAlertMs = isEasy ? 1800 : DOG_ALERT_MS;
  const dogLoseMs = isEasy ? 2600 : DOG_LOSE_MS;
  const dogChaseSense = isEasy ? 5.0 : DOG_CHASE_SENSE;
  const dogCatchDist = isEasy ? 0.48 : DOG_CATCH_DISTANCE;
  const dogChaseMult = isEasy ? 1.45 : DOG_CHASE_SPEED_MULT;
  const dogPatrolSpeed = isEasy ? 1.0 : DOG_PATROL_SPEED;
  const interior = useMemo(() => interiorWallsPath(maze.size, maze.vw, maze.hw), [maze]);
  const decor = useMemo(
    () => decorCells(maze, level.letter, level.word, mazeTheme, WORD_DECOR[level.slug]),
    [maze, level, mazeTheme],
  );
  const art = WORD_ART[level.slug] ?? {};
  const bonuses = useMemo(() => {
    const occupied = new Set<string>([
      cellKey(maze.start),
      cellKey(maze.finish),
      ...maze.letterCells.map(cellKey),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    const free: Cell[] = [];
    for (let y = 1; y < maze.size - 1; y++) {
      for (let x = 1; x < maze.size - 1; x++) {
        const k = cellKey({ x, y });
        if (!occupied.has(k)) free.push({ x, y });
      }
    }
    // deterministic pick, четыре разных вида бонусов
    const kinds: BonusKind[] = dogOn ? ['fish', 'shield', 'freeze', 'slow'] : ['fish', 'shield'];
    const out: { kind: BonusKind; cell: Cell }[] = [];
    const used = new Set<string>();
    for (let i = 0; i < kinds.length && free.length > 0; i++) {
      const start = (level.number * (7 + i * 6) + i * 13) % free.length;
      let cell: Cell | null = null;
      for (let step = 0; step < free.length; step++) {
        const candidate = free[(start + step) % free.length]!;
        if (!used.has(cellKey(candidate))) {
          cell = candidate;
          break;
        }
      }
      if (!cell) break;
      used.add(cellKey(cell));
      out.push({ kind: kinds[i]!, cell });
    }
    return out;
  }, [decor, dogOn, level.number, maze]);

  /**
   * Секретики: 1–2 тупика вне дорожки, букв и бонусов. Награда за
   * исследование - ребёнок учится заглядывать в тупики, а не бояться их.
   */
  const secretCells = useMemo(() => {
    const occupied = new Set<string>([
      cellKey(maze.start),
      cellKey(maze.finish),
      ...maze.letterCells.map(cellKey),
      ...bonuses.map((b) => cellKey(b.cell)),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    const ends = deadEnds(maze).filter((c) => !occupied.has(cellKey(c)));
    const count = Math.min(2, 1 + (level.number % 2), ends.length);
    const out: Cell[] = [];
    for (let i = 0; i < count; i++) {
      const c = ends[Math.floor(((i + 0.5) * ends.length) / count)];
      if (c && !out.some((o) => o.x === c.x && o.y === c.y)) out.push(c);
    }
    return out;
  }, [bonuses, decor, level.number, maze]);

  /**
   * Порталы стадий (с «Лесной тропы»): две свободные клетки, между ними
   * кот телепортируется. Сид от уровня - у уровня всегда одна пара.
   */
  const portals = useMemo(() => {
    if (stage.index < 1) return null;
    const avoid = new Set<string>([
      cellKey(maze.start),
      cellKey(maze.finish),
      ...maze.letterCells.map(cellKey),
      ...bonuses.map((b) => cellKey(b.cell)),
      ...secretCells.map(cellKey),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    let seed = level.number * 7919 + 13;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return pickPortalCells(maze, avoid, rng);
  }, [bonuses, decor, level.number, maze, secretCells, stage.index]);

  /**
   * Фонарики ночного режима: зажжённые тапом светят постоянно и
   * открывают часть лабиринта. Расстановка детерминирована уровнем.
   */
  const lamps = useMemo(() => {
    if (!nightMode) return [];
    const avoid = new Set<string>([
      cellKey(maze.start),
      cellKey(maze.finish),
      ...maze.letterCells.map(cellKey),
      ...bonuses.map((b) => cellKey(b.cell)),
      ...secretCells.map(cellKey),
      ...(portals ?? []).map(cellKey),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    let seed = level.number * 104729 + 7;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return pickLampCells(maze, avoid, Math.max(3, Math.round(maze.size * 0.6)), rng);
  }, [bonuses, decor, level.number, maze, nightMode, portals, secretCells]);

  /**
   * «Два маршрута»: буквы-обманки в тупиках (режим «Задания»). Они не из
   * слова - ребёнок учится не хватать всё блестящее. Касание обманки рвёт
   * комбо и показывает мягкую подсказку, но не отнимает жизнь.
   */
  const decoyCells = useMemo<{ cell: Cell; letter: string }[]>(() => {
    if (!gateOn) return [];
    const occupied = new Set<string>([
      cellKey(maze.start),
      cellKey(maze.finish),
      ...maze.letterCells.map(cellKey),
      ...bonuses.map((b) => cellKey(b.cell)),
      ...secretCells.map(cellKey),
      ...(portals ?? []).map(cellKey),
      ...lamps.map(cellKey),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    const ends = deadEnds(maze).filter((c) => !occupied.has(cellKey(c)));
    const pool = ['Ж', 'Ш', 'Ф', 'Ц', 'Ч', 'Щ', 'Ы', 'Э'];
    const out: { cell: Cell; letter: string }[] = [];
    for (let i = 0; i < Math.min(2, ends.length); i++) {
      const c = ends[Math.floor(((i + 0.5) * ends.length) / 2)]!;
      if (out.some((o) => o.cell.x === c.x && o.cell.y === c.y)) continue;
      out.push({ cell: c, letter: pool[(level.number * 3 + i * 5) % pool.length]! });
    }
    return out;
  }, [bonuses, decor, gateOn, lamps, level.number, maze, portals, secretCells]);

  /**
   * Слоги слова и где кончается каждый (индекс последней буквы → слог).
   * В режиме «Слоги» при сборе этой буквы звучит весь слог записью.
   */
  const syllableEnds = useMemo(() => {
    const ends = new Map<number, string>();
    let acc = 0;
    for (const s of splitSyllables(level.word)) {
      acc += [...s].length;
      ends.set(acc - 1, s.toLowerCase());
    }
    return ends;
  }, [level.word]);
  const syllablesLabel = useMemo(() => splitSyllables(level.word).join('-'), [level.word]);

  /** Клетка → индекс буквы слова (для сбора). */
  const letterAt = useMemo(() => {
    const map = new Map<string, number>();
    maze.letterCells.forEach((c, i) => map.set(cellKey(c), i));
    return map;
  }, [maze]);

  // ─── Состояние раунда ───────────────────────────────────
  const [phase, setPhase] = useState<Phase>('ready');
  const phaseRef = useRef<Phase>('ready');
  /** Пауза для родителя: останавливает кадры, не теряя прогресс. */
  const [paused, setPaused] = useState(false);
  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  /** Собрано букв (0..word.length). При свободном порядке - счётчик. */
  const [collectedCount, setCollectedCount] = useState(0);
  const [lives, setLives] = useState(3);
  const livesRef = useRef(3);
  const collectedCountRef = useRef(0);
  /** Свободный порядок: какие именно буквы уже собраны. */
  const [collectedFlags, setCollectedFlags] = useState<boolean[]>(() =>
    level.word.split('').map(() => false),
  );
  const collectedFlagsRef = useRef<boolean[]>(collectedFlags);
  const collected = useMemo(
    () =>
      freeOrder
        ? level.word.split('').map((_, i) => collectedFlags[i] === true)
        : level.word.split('').map((_, i) => i < collectedCount),
    [collectedCount, collectedFlags, freeOrder, level],
  );
  /** Индекс текущей буквы для золотой подсветки; -1 - всё собрано. */
  const currentIdx = freeOrder
    ? collectedFlags.findIndex((f) => !f)
    : collectedCount < level.word.length
      ? collectedCount
      : -1;

  /** Ходовики: позиции в ref - цикл кадров не зависит от рендера. */
  const catRef = useRef<Cell>({ ...maze.start });
  /** Центр котёнка в координатах клеток (свободное движение). */
  const catPosRef = useRef<Point>({ x: maze.start.x + 0.5, y: maze.start.y + 0.5 });
  /** Центр пёсика в координатах клеток (тоже свободное движение). */
  const dogRef = useRef<Cell>({ ...maze.finish });
  const dogPosRef = useRef<Point>({ x: maze.finish.x + 0.5, y: maze.finish.y + 0.5 });
  /** Куда смотрит пёсик (радианы, непрерывный угол для луча). */
  const dogAngleRef = useRef(0);
  /** Текущая цель патруля (клетка) и таймеры режимов. */
  const dogPatrolTargetRef = useRef<Cell | null>(null);
  const dogSuspicionRef = useRef(0);
  const dogLostRef = useRef(0);
  /** Звук «заметил» проигрывается один раз за вспышку подозрения. */
  const dogHintRef = useRef(false);
  /** Пауза «устал» после потери кота - маленькая награда игроку. */
  const dogRestRef = useRef(0);
  /** Сколько длится текущая погоня: после лимита пёс выдыхается. */
  const dogChaseMsRef = useRef(0);
  /** Брошенная кость: позиция, таймер «ест» и флаг использования. */
  const [bonePos, setBonePos] = useState<Point | null>(null);
  const bonePosRef = useRef<Point | null>(null);
  const boneEatLeftRef = useRef(0);
  const [boneUsed, setBoneUsed] = useState(false);
  const boneUsedRef = useRef(false);
  /** Прыжок кота: доступен 1 раз за раунд. */
  const [jumpUsed, setJumpUsed] = useState(false);
  const jumpUsedRef = useRef(false);
  const jumpRef = useRef<{ dx: number; dy: number; left: number; duration: number } | null>(null);
  /** Итоги раунда для рейтинга ★ (utils/rating.ts): поимки и «Путь».
      Считаются через мягкие рестарты после поимки; обнуляются только на
      новом уровне и в «Ещё раз». Прыжок/кость на рейтинг не влияют. */
  const catchesRef = useRef(0);
  const pathHintUsedRef = useRef(false);
  const pathHintCountRef = useRef(0);
  /** Старт «золотой» попытки: 4-я звезда за время, без жёсткого таймера. */
  const runStartedAtRef = useRef(0);
  /** Рейтинг текущей победы - показывается в карточке «Победа». */
  const [winStars, setWinStars] = useState<1 | 2 | 3 | 4>(3);
  const [winSeconds, setWinSeconds] = useState(0);
  /** Что повлияло на рейтинг: поимки и подсказка пути на момент победы. */
  const [winCatches, setWinCatches] = useState(0);
  const [winHintUsed, setWinHintUsed] = useState(false);
  /** «Ворота-картинка»: три варианта у звезды и уже нажатые неверные. */
  const [wrongGate, setWrongGate] = useState<string[]>([]);
  const gateOptions = useMemo<LevelInfo[]>(() => {
    if (!gateOn) return [];
    const others = [
      LEVELS[(level.number + 4) % LEVELS.length]!,
      LEVELS[(level.number + 12) % LEVELS.length]!,
    ].filter((l) => l.slug !== level.slug);
    const base = [level, ...others].slice(0, 3);
    const shift = level.number % base.length;
    return [...base.slice(shift), ...base.slice(0, shift)];
  }, [gateOn, level]);
  /** Указатель «ведения»: координаты в пикселях поля, null - цели нет. */
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const lastStepAtRef = useRef(0);
  const lastBonkRef = useRef(0);
  const lastStarHintRef = useRef(0);
  /** Пёсик уже выбегал с последнего (ре)старта/поимки - ждёт следующую букву. */
  const dogSpawnedRef = useRef(false);
  /** DOM-узел поля на вебе - чтобы вести кота за курсором без нажатия. */
  const boardRef = useRef<View | null>(null);

  const [dogActive, setDogActive] = useState(false);
  const dogActiveRef = useRef(false);
  const setDogActiveBoth = useCallback((on: boolean) => {
    dogActiveRef.current = on;
    setDogActive(on);
  }, []);

  /** Пёсик отдыхает после погони (😴, без луча) - ребёнку проще уйти. */
  const [dogResting, setDogResting] = useState(false);
  const dogRestingRef = useRef(false);
  const setDogRestingBoth = useCallback((on: boolean) => {
    if (dogRestingRef.current === on) return;
    dogRestingRef.current = on;
    setDogResting(on);
  }, []);

  /** Патруль (луч) или погоня; ref - для кадров без ожидания рендера. */
  const [dogMode, setDogMode] = useState<'patrol' | 'chase'>('patrol');
  const dogModeRef = useRef<'patrol' | 'chase'>('patrol');
  const setDogModeBoth = useCallback((mode: 'patrol' | 'chase') => {
    dogModeRef.current = mode;
    setDogMode(mode);
  }, []);

  const catAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const catFacing = useRef(new Animated.Value(1)).current;
  const catWinScale = useRef(new Animated.Value(1)).current;
  const dogAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  /** Луч пёсика: квадрат вокруг него, поворот вокруг центра. */
  const dogBeamAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const dogBeamRot = useRef(new Animated.Value(0)).current;
  const dogBeamOpacity = useRef(new Animated.Value(0.7)).current;
  const dogHintOpacity = useRef(new Animated.Value(0)).current;

  /** Буква в полёте «клетка → слот слова» (экранные координаты). */
  const [flyLetter, setFlyLetter] = useState<FlyLetterItem | null>(null);
  /** Узлы шапки для замера точки финиша полёта. */
  const slotsWrapRef = useRef<View | null>(null);
  const slotsRowRef = useRef<View | null>(null);
  const [collectBurst, setCollectBurst] = useState<{ x: number; y: number; key: number; color: string } | null>(null);
  const hintOpacity = useRef(new Animated.Value(0)).current;
  const targetPulse = useRef(new Animated.Value(0)).current;
  const [hintVisible, setHintVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const guideOpacity = useRef(new Animated.Value(0)).current;
  const [hintPath, setHintPath] = useState<Cell[] | null>(null);
  /** Золотая дорожка к звезде после последней собранной буквы. */
  const [goalPath, setGoalPath] = useState<Cell[] | null>(null);
  const [trail, setTrail] = useState<Point[]>([]);
  const trailRef = useRef<Point[]>([]);
  const lastTrailRef = useRef(0);
  const [bonusTaken, setBonusTaken] = useState<Record<string, boolean>>({});
  const bonusTakenRef = useRef<Record<string, boolean>>({});
  /** Найденные секретики в тупиках (не возвращаются после поимки). */
  const [secretTaken, setSecretTaken] = useState<Record<string, boolean>>({});
  const secretTakenRef = useRef<Record<string, boolean>>({});
  /** Нажатые буквы-обманки «Двух маршрутов». */
  const [decoyTouched, setDecoyTouched] = useState<Record<string, boolean>>({});
  const decoyTouchedRef = useRef<Record<string, boolean>>({});
  /** Зажжённые фонарики ночного режима (клетка → да). */
  const [litLamps, setLitLamps] = useState<Record<string, boolean>>({});
  const litLampsRef = useRef<Record<string, boolean>>({});
  /** Фонарики, которые сейчас освещает фонарик кота (иначе их не видно). */
  const [lampVisible, setLampVisible] = useState<Record<string, boolean>>({});
  const lampVisibleRef = useRef<Record<string, boolean>>({});
  const [shieldOn, setShieldOn] = useState(false);
  const shieldRef = useRef(false);
  const speedBoostUntilRef = useRef(0);
  const [speedBoostOn, setSpeedBoostOn] = useState(false);
  const speedBoostOnRef = useRef(false);
  const freezeUntilRef = useRef(0);
  const [freezeOn, setFreezeOn] = useState(false);
  const freezeOnRef = useRef(false);
  const slowUntilRef = useRef(0);
  const [slowOn, setSlowOn] = useState(false);
  const slowOnRef = useRef(false);
  const [rewardToast, setRewardToast] = useState<{ icon: string; title: string; sub: string } | null>(null);
  const rewardAnim = useRef(new Animated.Value(0)).current;
  /** Токен тоста: старый колбэк не гасит новый тост. */
  const toastKeyRef = useRef(0);

  // ─── Волна A: нюх, комбо, скин, наклейка стадии ─────────
  /** Следы 🐾 «нюха»: 1–2 клетки по BFS-пути к текущей цели. */
  const [sniffHints, setSniffHints] = useState<Cell[] | null>(null);
  /** Вспышка комбо «x2 🔥» после быстрого сбора букв. */
  const [comboFlash, setComboFlash] = useState<{ value: number; key: number } | null>(null);
  const comboRef = useRef(0);
  const lastLetterAtRef = useRef(0);
  const comboAnim = useRef(new Animated.Value(0)).current;
  /** «Пружинка» кота при сборе буквы. */
  const catPop = useRef(new Animated.Value(1)).current;
  /** Портал: пауза перед следующим телепортом (не прыгать туда-обратно). */
  const portalCooldownRef = useRef(0);
  /** Когда показан оверлей поимки - это время не идёт в норматив ★. */
  const caughtStartedAtRef = useRef(0);
  /** Тряска доски при поимке. */
  const boardShake = useRef(new Animated.Value(0)).current;
  /** Стадия, которую ребёнок закрыл именно этим забегом. */
  const [stageJustCompleted, setStageJustCompleted] = useState<StageInfo | null>(null);

  // ─── Геометрия поля ─────────────────────────────────────
  const isTouch = useMemo(() => {
    if (Platform.OS !== 'web') return true;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(pointer: coarse)').matches;
  }, []);

  const topBarH = r.s(r.isSmall ? 40 : 48);
  // На узких экранах слоты слова переезжают во вторую строку: в одну
  // строку с сердцами и кнопками длинное слово («Черепаха», 8 слотов)
  // не влезает - кнопки занимают ~300 px, слоты ещё ~270 px.
  const slotsInline = r.width >= 640;
  const slotsRowH = slotsInline ? 0 : r.s(34);
  const padH = difficulty === 'easy' ? SIZES.paddingSm : SIZES.paddingLg;
  const widthAvail = r.width - padH * 2;
  // Подсказки клавиатуры под полем больше нет - резерв 22 px убран (доска
  // на десктопе использует всю доступную высоту).
  const heightAvail = r.height - topBarH - slotsRowH - SIZES.paddingMd * 2 - SIZES.paddingSm;
  const boardSide = Math.max(200, Math.min(700, Math.floor(Math.min(widthAvail, heightAvail))));
  const cell = boardSide / maze.size;
  /** Стены отрезками: столкновения свободного движения котёнка. */
  const segments = useMemo(() => wallSegments(maze), [maze]);

  /** Смещение (левый верх) фишки по её центру в координатах клеток. */
  const centerPx = useCallback(
    (pos: Point) => ({ x: (pos.x - 0.5) * cell, y: (pos.y - 0.5) * cell }),
    [cell],
  );
  /** Левый верх квадрата луча: центр пёсика минус дальность. */
  const beamPx = useCallback(
    (pos: Point) => ({
      x: (pos.x - DOG_BEAM_RANGE) * cell,
      y: (pos.y - DOG_BEAM_RANGE) * cell,
    }),
    [cell],
  );

  // ─── Сброс раунда (старт, «ещё раз», новая буква) ────────
  const resetRound = useCallback(
    (toPhase: Phase, opts?: { keepProgress?: boolean; respawn?: Cell }) => {
      // keepProgress - мягкий рестарт после поимки: собранные буквы,
      // найденные бонусы/секретики и тайм-старт остаются (README и оверлей
      // обещают ребёнку «слово уже собранное - на месте»). respawn - костёр
      // у последней собранной буквы: после поимки кот возвращается туда,
      // а не в начало лабиринта.
      const keep = opts?.keepProgress === true;
      clearAll();
      setPaused(false);
      portalCooldownRef.current = 0;
      setDogRestingBoth(false);
      // Время, проведённое в оверлее поимки, не идёт в норматив 4-й звезды.
      if (keep && caughtStartedAtRef.current > 0 && runStartedAtRef.current > 0) {
        runStartedAtRef.current += Date.now() - caughtStartedAtRef.current;
      }
      caughtStartedAtRef.current = 0;
      if (!keep) {
        collectedCountRef.current = 0;
        setCollectedCount(0);
        collectedFlagsRef.current = maze.letterCells.map(() => false);
        setCollectedFlags(collectedFlagsRef.current);
        boneUsedRef.current = false;
        setBoneUsed(false);
        jumpUsedRef.current = false;
        setJumpUsed(false);
        bonusTakenRef.current = {};
        setBonusTaken({});
        secretTakenRef.current = {};
        setSecretTaken({});
        decoyTouchedRef.current = {};
        setDecoyTouched({});
        litLampsRef.current = {};
        setLitLamps({});
        lampVisibleRef.current = {};
        setLampVisible({});
        setGoalPath(null);
        comboRef.current = 0;
        lastLetterAtRef.current = 0;
        setComboFlash(null);
        comboAnim.setValue(0);
        setWrongGate([]);
        gateStartedAtRef.current = 0;
        runStartedAtRef.current = toPhase === 'playing' ? Date.now() : 0;
        setWinSeconds(0);
      }
      const spawn = keep && opts?.respawn ? opts.respawn : maze.start;
      catRef.current = { ...spawn };
      const startPos: Point = { x: spawn.x + 0.5, y: spawn.y + 0.5 };
      catPosRef.current = startPos;
      catAnim.setValue(centerPx(startPos));
      catWinScale.setValue(1);
      dogRef.current = { ...maze.finish };
      const dogStart: Point = { x: maze.finish.x + 0.5, y: maze.finish.y + 0.5 };
      dogPosRef.current = dogStart;
      dogAnim.setValue(centerPx(dogStart));
      dogAngleRef.current = 0;
      dogPatrolTargetRef.current = null;
      dogSuspicionRef.current = 0;
      dogLostRef.current = 0;
      dogHintRef.current = false;
      dogRestRef.current = 0;
      dogChaseMsRef.current = 0;
      dogBeamAnim.setValue(beamPx(dogStart));
      dogBeamRot.setValue(0);
      dogBeamOpacity.setValue(0.7);
      dogHintOpacity.setValue(0);
      bonePosRef.current = null;
      setBonePos(null);
      boneEatLeftRef.current = 0;
      jumpRef.current = null;
      pointerRef.current = null;
      lastStepAtRef.current = 0;
      dogSpawnedRef.current = false;
      setDogActiveBoth(false);
      setDogModeBoth('patrol');
      setFlyLetter(null);
      setCollectBurst(null);
      setHintVisible(false);
      hintOpacity.setValue(0);
      setShowGuide(false);
      trailRef.current = [];
      setTrail([]);
      lastTrailRef.current = 0;
      shieldRef.current = false;
      setShieldOn(false);
      speedBoostUntilRef.current = 0;
      speedBoostOnRef.current = false;
      setSpeedBoostOn(false);
      freezeUntilRef.current = 0;
      freezeOnRef.current = false;
      setFreezeOn(false);
      slowUntilRef.current = 0;
      slowOnRef.current = false;
      setSlowOn(false);
      catPop.setValue(1);
      boardShake.setValue(0);
      setSniffHints(null);
      setStageJustCompleted(null);
      setPhaseBoth(toPhase);
    },
    [
      beamPx,
      boardShake,
      catAnim,
      catPop,
      catWinScale,
      centerPx,
      clearAll,
      comboAnim,
      dogAnim,
      dogBeamAnim,
      dogBeamOpacity,
      dogBeamRot,
      dogHintOpacity,
      hintOpacity,
      maze,
      setDogActiveBoth,
      setDogModeBoth,
      setDogRestingBoth,
      setPhaseBoth,
    ],
  );

  // Новая буква (в т.ч. «Дальше» после победы - тот же экран с новым slug):
  // раунд сбрасывается СИНХРОННО в рендере (render-phase update - идиома
  // корневого _layout: React доуточняет состояние до коммита), чтобы
  // первый кадр нового уровня уже был чистым - без мелькания старого.
  // Первый монтаж сброса не требует: начальный стейт и есть свежий раунд.
  const [prevSlug, setPrevSlug] = useState(level.slug);
  if (prevSlug !== level.slug) {
    setPrevSlug(level.slug);
    catchesRef.current = 0;
    pathHintUsedRef.current = false;
    pathHintCountRef.current = 0;
    // Новый уровень - свежие сердечки. Раньше жизни переезжали с уровня
    // на уровень: проиграв две на «А», ребёнок начинал «Б» с одной.
    livesRef.current = 3;
    setLives(3);
    resetRound('ready');
  }

  /** Общий тост наград и бонусов: старый колбэк не гасит новый тост. */
  const showToast = useCallback((icon: string, title: string, sub: string) => {
    const key = ++toastKeyRef.current;
    setRewardToast({ icon, title, sub });
    rewardAnim.setValue(0);
    Animated.sequence([
      Animated.spring(rewardAnim, { toValue: 1, speed: 16, bounciness: 8, useNativeDriver: true }),
      Animated.delay(1700),
      Animated.timing(rewardAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      if (toastKeyRef.current === key) setRewardToast(null);
    });
  }, [rewardAnim]);

  // ─── Сбор буквы (по порядку) ─────────────────────────────
  const collectAt = useCallback(
    (c: Cell) => {
      const idx = letterAt.get(cellKey(c));
      if (idx === undefined) return;
      // Строгий порядок: только текущая буква. Свободный (малышам):
      // любая ещё не собранная - уже собранная инертна.
      if (freeOrder ? collectedFlagsRef.current[idx] === true : idx !== collectedCountRef.current) return;
      collectedCountRef.current += 1;
      const count = collectedCountRef.current;
      setCollectedCount(count);
      if (freeOrder) {
        const flags = [...collectedFlagsRef.current];
        flags[idx] = true;
        collectedFlagsRef.current = flags;
        setCollectedFlags(flags);
      }
      // Последняя буква: зажигаем золотую дорожку к звезде - ребёнок
      // видит, куда идти, а не ищет финиш по всему лабиринту.
      if (count >= level.word.length) {
        const pts: Cell[] = [catRef.current];
        let cur = catRef.current;
        for (let i = 0; i < maze.size * maze.size; i++) {
          if (cur.x === maze.finish.x && cur.y === maze.finish.y) break;
          const step = chaseStep(maze, cur, maze.finish);
          if (!step || (step.x === cur.x && step.y === cur.y)) break;
          pts.push(step);
          cur = step;
        }
        setGoalPath(pts);
        playSfx('correct');
      }
      const ch = level.word[idx]!.toUpperCase();
      // Режим «Слоги»: последняя буква слога звучит всем слогом (если есть
      // запись) - ребёнок слышит «МА», а не «М». Иначе - прежняя запись буквы.
      const endSyllable = syllableMode ? syllableEnds.get(idx) : undefined;
      const voicedBySyllable = voiceEnabled && endSyllable !== undefined && playSyllableVoice(endSyllable);
      if (!voicedBySyllable) playSfx(isVowel(ch) ? 'letter_vowel' : 'letter_consonant');
      if (voiceEnabled && !voicedBySyllable) playLetterVoice(ch);
      haptic('light');
      // Гласная «греет»: тёплая буква возвращает сердечко (до 3).
      if (isVowel(ch) && livesRef.current < 3) {
        livesRef.current += 1;
        setLives(livesRef.current);
        showToast('❤️', 'Гласная греет!', '+1 сердечко');
      }
      // Комбо: буквы подряд без долгих пауз. На рейтинг не влияет -
      // это «искры», вспышка xN и короткий рывок скорости на 3-й подряд.
      const now = Date.now();
      const gap = lastLetterAtRef.current > 0 ? now - lastLetterAtRef.current : Infinity;
      lastLetterAtRef.current = now;
      const nextCombo = count === 1 || gap > 4500 ? 1 : comboRef.current + 1;
      comboRef.current = nextCombo;
      if (nextCombo >= 2) {
        const key = now;
        setComboFlash({ value: nextCombo, key });
        comboAnim.setValue(0);
        if (!reduceMotion) {
          Animated.sequence([
            Animated.spring(comboAnim, { toValue: 1, speed: 20, bounciness: 12, useNativeDriver: true }),
            Animated.delay(700),
            Animated.timing(comboAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
          ]).start(() => setComboFlash((cur) => (cur?.key === key ? null : cur)));
        } else {
          // «Уменьшить движение»: без пружинки, но чип всё равно виден.
          comboAnim.setValue(1);
          schedule(() => {
            comboAnim.setValue(0);
            setComboFlash((cur) => (cur?.key === key ? null : cur));
          }, 900);
        }
        if (nextCombo >= 3) {
          speedBoostUntilRef.current = Math.max(speedBoostUntilRef.current, now + 1300);
          speedBoostOnRef.current = true;
          setSpeedBoostOn(true);
          playSfx('star');
        }
      }
      if (!reduceMotion) {
        catPop.setValue(1);
        Animated.sequence([
          Animated.spring(catPop, { toValue: 1.16, speed: 30, bounciness: 14, useNativeDriver: true }),
          Animated.spring(catPop, { toValue: 1, speed: 24, bounciness: 8, useNativeDriver: true }),
        ]).start();
      }
      if (!reduceMotion) {
        // Буква летит к слову в шапке: обе точки в экранных пикселях
        // (measureInWindow), поэтому полёт не обрезается рамкой поля.
        const board = boardRef.current;
        const slots = slotsWrapRef.current ?? slotsRowRef.current;
        if (board && slots) {
          board.measureInWindow((bx, by) => {
            slots.measureInWindow((sx, sy, sw) => {
              setFlyLetter({
                char: ch,
                from: { x: bx + (c.x + 0.5) * cell, y: by + (c.y + 0.5) * cell },
                to: { x: sx + sw / 2, y: sy + 14 },
                key: Date.now(),
              });
            });
          });
        }
        setCollectBurst({ x: c.x, y: c.y, key: Date.now() + 1, color: APP_THEME.accentGold });
        schedule(() => setCollectBurst(null), 750);
      }
      // Пёсик выбегает на первой собранной букве (после поимки - снова
      // на первой следующей). Спавн - далеко и от кота, и от финиша, и
      // от букв: пёсик не появляется прямо на звезде или под лапой.
      if (dogOn && !dogSpawnedRef.current) {
        dogSpawnedRef.current = true;
        const avoid = new Set<string>([
          cellKey(maze.finish),
          cellKey(catRef.current),
          ...maze.letterCells.map(cellKey),
        ]);
        const spawn = farthestFreeCell(maze, catRef.current, avoid);
        dogRef.current = { ...spawn };
        const spawnPos: Point = { x: spawn.x + 0.5, y: spawn.y + 0.5 };
        dogPosRef.current = spawnPos;
        dogAnim.setValue(centerPx(spawnPos));
        const spawnAngle = Math.atan2(
          catPosRef.current.y - spawnPos.y,
          catPosRef.current.x - spawnPos.x,
        );
        dogAngleRef.current = spawnAngle;
        dogPatrolTargetRef.current = null;
        dogSuspicionRef.current = 0;
        dogLostRef.current = 0;
        dogHintRef.current = false;
        dogRestRef.current = 0;
        dogBeamAnim.setValue(beamPx(spawnPos));
        dogBeamRot.setValue(spawnAngle * (180 / Math.PI));
        dogBeamOpacity.setValue(0.7);
        setDogActiveBoth(true);
        setDogModeBoth('patrol');
        playSfx('magic');
      }
    },
    [
      beamPx,
      catPop,
      cell,
      centerPx,
      comboAnim,
      dogAnim,
      dogBeamAnim,
      dogBeamOpacity,
      dogBeamRot,
      dogOn,
      freeOrder,
      letterAt,
      level,
      maze,
      reduceMotion,
      schedule,
      setDogActiveBoth,
      setDogModeBoth,
      showToast,
      syllableEnds,
      syllableMode,
      voiceEnabled,
    ],
  );

  // ─── Победа / поимка ────────────────────────────────────
  
  const showReward = useCallback((id: AwardId) => {
    const meta = AWARD_META[id];
    showToast(meta.icon, meta.title, meta.sub);
  }, [showToast]);

  const checkAwards = useCallback(async () => {
    const completed = await loadCompleted();
    const fish = await loadBonusFishTotal();
    const shield = await loadBonusShieldTotal();
    const starMap = await loadStars();
    const streak = await loadDailyStreak();
    const secrets = await loadSecretTotal();
    const checks: [AwardId, boolean][] = [
      ['words_1', completed.length >= 1],
      ['words_5', completed.length >= 5],
      ['words_15', completed.length >= 15],
      ['words_30', completed.length >= 30],
      ['fish_10', fish >= 10],
      ['shield_10', shield >= 10],
      ['stars_4', Object.values(starMap).some((v) => v >= 4)],
      ['streak_7', streak.count >= 7],
      ['secrets_10', secrets >= 10],
    ];
    for (const [id, ok] of checks) {
      if (!ok) continue;
      const granted = await grantAward(id);
      if (granted) {
        showReward(id);
        break;
      }
    }
  }, [showReward]);

const winRound = useCallback(() => {
    setPhaseBoth('won');
    pointerRef.current = null; // финиш: кот больше не тянется к старой точке
    playSfx('win');
    haptic('success');
    const seconds = runStartedAtRef.current > 0 ? (Date.now() - runStartedAtRef.current) / 1000 : 0;
    const stars = ratingStarsWithTime(
      catchesRef.current,
      pathHintUsedRef.current,
      seconds,
      level.timeLimitSec ?? parTimeForSize(maze.size),
    );
    setWinStars(stars);
    setWinSeconds(seconds);
    setWinCatches(catchesRef.current);
    setWinHintUsed(pathHintUsedRef.current);
    void (async () => {
      const before = await loadCompleted();
      await markCompleted(level.slug);
      await saveStarBest(level.slug, stars); // лучший рейтинг не ухудшается
      // Сегодняшний «Лабиринт дня» засчитан (даже если играли из сетки),
      // и серия дней продлевается: вчера играл - сегодня +1, пропуск - заново.
      if (dailyLevel().slug === level.slug) {
        await markDailyDone(dateKey());
        await bumpDailyStreak(dateKey());
      }
      // Наклейка стадии: показываем только когда закрыт ПОСЛЕДНИЙ уровень
      // стадии именно этим забегом (повторное прохождение не спамит).
      const stageIndex = stageOfLevelNumber(level.number);
      const after = new Set(before);
      after.add(level.slug);
      if (!isStageComplete(new Set(before), stageIndex) && isStageComplete(after, stageIndex)) {
        setStageJustCompleted(STAGES[stageIndex] ?? null);
      }
      await checkAwards();
    })();
    catWinScale.setValue(1);
    Animated.sequence([
      Animated.spring(catWinScale, { toValue: 1.35, speed: 20, bounciness: 10, useNativeDriver: true }),
      Animated.spring(catWinScale, { toValue: 1, speed: 18, bounciness: 8, useNativeDriver: true }),
    ]).start();
    schedule(() => { if (voiceEnabled) playPraiseVoice(); }, 350);
    schedule(() => { if (voiceEnabled) playWordVoice(level.slug); }, 1600);
  }, [catWinScale, checkAwards, level.number, level.slug, maze.size, schedule, setPhaseBoth, voiceEnabled]);

  /**
   * «Ворота-картинка» перед звездой: слово уже собрано, но победа
   * открывается выбором картинки. Режим для старших (настройка «Задания»).
   */
  /** Когда показали ворота: время выбора не должно съедать 4-ю звезду. */
  const gateStartedAtRef = useRef(0);
  const openGate = useCallback(() => {
    setPhaseBoth('gate');
    setWrongGate([]);
    gateStartedAtRef.current = Date.now();
    playSfx('star');
    if (voiceEnabled) playWordVoice(level.slug);
  }, [level.slug, setPhaseBoth, voiceEnabled]);

  /** Выбор картинки у звезды: верная открывает победу, неверная гаснет. */
  const chooseGate = useCallback(
    (choice: LevelInfo) => {
      if (choice.slug === level.slug) {
        // Как и оверлей поимки, ворота не идут в норматив времени.
        if (gateStartedAtRef.current > 0 && runStartedAtRef.current > 0) {
          runStartedAtRef.current += Date.now() - gateStartedAtRef.current;
        }
        gateStartedAtRef.current = 0;
        playSfx('correct');
        winRound();
        return;
      }
      playSfx('wrong');
      setWrongGate((cur) => (cur.includes(choice.slug) ? cur : [...cur, choice.slug]));
    },
    [level.slug, winRound],
  );

  // «Оживление» слова и наклейки на победе: карточка слова пружинит,
  // новая наклейка выпрыгивает. Reduce-motion - просто без анимации.
  const winWordScale = useRef(new Animated.Value(1)).current;
  const winStickerScale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (phase !== 'won' || reduceMotion) {
      winWordScale.setValue(1);
      return;
    }
    winWordScale.setValue(1);
    const anim = Animated.sequence([
      Animated.delay(320),
      Animated.spring(winWordScale, { toValue: 1.06, speed: 18, bounciness: 12, useNativeDriver: true }),
      Animated.spring(winWordScale, { toValue: 1, speed: 14, bounciness: 6, useNativeDriver: true }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [phase, reduceMotion, winWordScale]);
  useEffect(() => {
    if (!stageJustCompleted || reduceMotion) return;
    winStickerScale.setValue(0.3);
    Animated.spring(winStickerScale, { toValue: 1, speed: 12, bounciness: 14, useNativeDriver: true }).start();
  }, [reduceMotion, stageJustCompleted, winStickerScale]);

  // Звёзды рейтинга в карточке победы: выпрыгивают по очереди.
  // «Уменьшить движение» — показываем сразу, без анимации.
  const winStarAnims = useRef([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;
  useEffect(() => {
    if (phase !== 'won') {
      winStarAnims.forEach((a) => a.setValue(0));
      return;
    }
    if (reduceMotion) {
      winStarAnims.forEach((a) => a.setValue(1));
      return;
    }
    const anims = winStarAnims.map((a, i) =>
      Animated.sequence([
        Animated.delay(180 + i * 240),
        Animated.spring(a, { toValue: 1, speed: 26, bounciness: 14, useNativeDriver: true }),
      ]),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [phase, reduceMotion, winStarAnims]);

  // Пульс следующей цели (буква/звезда). Раньше значение не анимировалось
  // и рамка стояла на месте; теперь дышит, но уважает reduce-motion.
  useEffect(() => {
    if (phase !== 'playing' || reduceMotion) {
      targetPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(targetPulse, { toValue: 1, duration: 850, useNativeDriver: true }),
        Animated.timing(targetPulse, { toValue: 0, duration: 850, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, reduceMotion, targetPulse]);

  const caught = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    if (shieldRef.current) {
      shieldRef.current = false;
      setShieldOn(false);
      playSfx('magic');
      haptic('light');
      dogSuspicionRef.current = 0;
      dogLostRef.current = 0;
      dogHintRef.current = false;
      dogRestRef.current = 1500;
      setDogRestingBoth(true);
      setDogModeBoth('patrol');
      return;
    }
    setPhaseBoth('caught');
    pointerRef.current = null;
    caughtStartedAtRef.current = Date.now(); // паузу оверлея не считаем в норматив
    catchesRef.current += 1; // поимка — в минус рейтингу ★
    playSfx('wrong');
    haptic('warning');
    if (!reduceMotion) {
      boardShake.setValue(0);
      Animated.sequence([
        Animated.timing(boardShake, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(boardShake, { toValue: -1, duration: 70, useNativeDriver: true }),
        Animated.timing(boardShake, { toValue: 0.6, duration: 60, useNativeDriver: true }),
        Animated.timing(boardShake, { toValue: -0.6, duration: 60, useNativeDriver: true }),
        Animated.timing(boardShake, { toValue: 0, duration: 70, useNativeDriver: true }),
      ]).start();
    }
    // Пёсик уходит со сцены; снова выбежит после следующей буквы.
    dogSpawnedRef.current = false;
    dogSuspicionRef.current = 0;
    dogLostRef.current = 0;
    dogHintRef.current = false;
    dogRestRef.current = 0;
    setDogRestingBoth(false);
    bonePosRef.current = null;
    setBonePos(null);
    boneEatLeftRef.current = 0;
    setDogActiveBoth(false);
    setDogModeBoth('patrol');

    const nextLives = Math.max(0, livesRef.current - 1);
    livesRef.current = nextLives;
    setLives(nextLives);

    // Короткая пауза — и раунд начинается заново. Если жизни кончились,
    // даём ребёнку спокойную паузу и явную кнопку, а не молчаливый сброс.
    if (nextLives > 0) {
      schedule(() => {
        // Мягкий рестарт: собранные буквы остаются - пёсик отнимает
        // сердечко и рейтинг, но не откатывает слово. Возвращаемся к
        // костру у последней собранной буквы, а не в самое начало.
        const lastIdx = collectedCountRef.current - 1;
        resetRound('playing', {
          keepProgress: true,
          respawn: lastIdx >= 0 ? maze.letterCells[lastIdx] : undefined,
        });
      }, 1100);
    }
  }, [boardShake, maze, reduceMotion, resetRound, schedule, setDogActiveBoth, setDogModeBoth, setDogRestingBoth, setPhaseBoth]);

  // ─── Подсказка «собери все буквы» ───────────────────────
  const showStarHint = useCallback(() => {
    const now = Date.now();
    if (now - lastStarHintRef.current < 1200) return;
    lastStarHintRef.current = now;
    playSfx('wrong');
    if (!hintsEnabled) return;
    setHintVisible(true);
    Animated.timing(hintOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    schedule(() => {
      Animated.timing(hintOpacity, { toValue: 0, duration: 260, useNativeDriver: true }).start(() =>
        setHintVisible(false),
      );
    }, 1600);
  }, [hintOpacity, hintsEnabled, schedule]);

  const throwBone = useCallback(() => {
    if (boneUsedRef.current || phaseRef.current !== 'playing' || !dogOn) return;
    if (!dogActiveRef.current) {
      // Кость можно приготовить заранее - просто положим у выхода.
      const pos = { x: maze.finish.x + 0.5, y: maze.finish.y + 0.5 };
      bonePosRef.current = pos;
      setBonePos(pos);
      boneEatLeftRef.current = DOG_DISTRACT_MS;
      boneUsedRef.current = true;
      setBoneUsed(true);
      playSfx('click');
      return;
    }
    const target = pickBoneTarget(maze, dogRef.current, catRef.current);
    const pos = { x: target.x + 0.5, y: target.y + 0.5 };
    bonePosRef.current = pos;
    setBonePos(pos);
    boneEatLeftRef.current = DOG_DISTRACT_MS;
    boneUsedRef.current = true;
    setBoneUsed(true);
    dogSuspicionRef.current = 0;
    dogLostRef.current = 0;
    dogHintRef.current = false;
    setDogModeBoth('patrol');
    playSfx('click');
  }, [dogOn, maze, setDogModeBoth]);

  const doJump = useCallback(() => {
    if (jumpUsedRef.current || phaseRef.current !== 'playing') return;
    const from = catPosRef.current;
    const ptr = pointerRef.current;
    let dx = 0;
    let dy = 0;
    if (ptr) {
      dx = ptr.x / cell - from.x;
      dy = ptr.y / cell - from.y;
    }
    if (Math.hypot(dx, dy) < 0.05) {
      dx = maze.finish.x + 0.5 - from.x;
      dy = maze.finish.y + 0.5 - from.y;
    }
    const len = Math.hypot(dx, dy) || 1;
    jumpUsedRef.current = true;
    setJumpUsed(true);
    jumpRef.current = {
      dx: (dx / len) * CAT_JUMP_DISTANCE,
      dy: (dy / len) * CAT_JUMP_DISTANCE,
      left: CAT_JUMP_MS,
      duration: CAT_JUMP_MS,
    };
    playSfx('star');
  }, [cell, maze]);

  /** Зажечь фонарик: свет остаётся до конца раунда. */
  const lightLamp = useCallback((c: Cell) => {
    const key = cellKey(c);
    if (litLampsRef.current[key]) return;
    litLampsRef.current = { ...litLampsRef.current, [key]: true };
    setLitLamps(litLampsRef.current);
    playSfx('magic');
    haptic('light');
  }, []);

  const showHintPath = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    // Первый «Путь» в раунде - бесплатный: ребёнку нужно освоиться.
    // Со второго использования подсказка ограничивает рейтинг 2★.
    if (pathHintCountRef.current > 0) pathHintUsedRef.current = true;
    pathHintCountRef.current += 1;
    const from = catRef.current;
    const target = currentIdx >= 0 ? maze.letterCells[currentIdx] : maze.finish;
    if (!target) return;
    const pts: Cell[] = [from];
    let cur = from;
    for (let i = 0; i < 260; i++) {
      if (cur.x === target.x && cur.y === target.y) break;
      const next = chaseStep(maze, cur, target);
      if (!next || (next.x === cur.x && next.y === cur.y)) break;
      pts.push(next);
      cur = next;
    }
    setHintPath(pts);
    schedule(() => setHintPath(null), 4500);
    playSfx('click');
  }, [currentIdx, maze, schedule]);

  /**
   * «Нюх»: 1–2 следа 🐾 по BFS-пути к текущей цели. Не показывает всю
   * дорогу (это делает «Путь»), а лишь направление - ребёнок думает сам.
   */
  const showSniff = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const from = catRef.current;
    const target = currentIdx >= 0 ? maze.letterCells[currentIdx] : maze.finish;
    if (!target) return;
    const path: Cell[] = [];
    let cur = from;
    for (let i = 0; i < 120; i++) {
      if (cur.x === target.x && cur.y === target.y) break;
      const next = chaseStep(maze, cur, target);
      if (!next || (next.x === cur.x && next.y === cur.y)) break;
      path.push(next);
      cur = next;
    }
    const isTarget = (c: Cell) => c.x === target.x && c.y === target.y;
    const picks = [path[1], path[3]].filter((c): c is Cell => !!c && !isTarget(c));
    setSniffHints(picks.length > 0 ? picks : path.filter((c) => !isTarget(c)).slice(0, 1));
    schedule(() => setSniffHints(null), 3200);
    playSfx('click');
  }, [currentIdx, maze, schedule]);

  // ─── Свободное движение котёнка (кадры, не клетки) ───────
  /**
   * Кадр ведения: цель - указатель (пиксели поля → координаты клеток),
   * шаг сглаженный и с учётом стен (followPointer). Затем - то, что
   * зависит от клетки под котом: сбор буквы, звезда, пёсик.
   */
  const advanceCat = useCallback(
    (dtMs: number) => {
      if (phaseRef.current !== 'playing') return;
      const from = catPosRef.current;

      // Прыжок: короткий рывок через препятствие, 1 раз за раунд.
      const jump = jumpRef.current;
      if (jump) {
        const dt = Math.min(dtMs, Math.max(0, jump.left));
        const k = jump.duration > 0 ? dt / jump.duration : 1;
        const nx = Math.max(0.35, Math.min(maze.size - 0.35, from.x + jump.dx * k));
        const ny = Math.max(0.35, Math.min(maze.size - 0.35, from.y + jump.dy * k));
        let landed: Point = { x: nx, y: ny };
        if (hitsWalls(segments, landed.x, landed.y, 0.24)) {
          const cx = Math.max(0, Math.min(maze.size - 1, Math.floor(landed.x))) + 0.5;
          const cy = Math.max(0, Math.min(maze.size - 1, Math.floor(landed.y))) + 0.5;
          landed = hitsWalls(segments, cx, cy, 0.24) ? from : { x: cx, y: cy };
        }
        const jumpDx = landed.x - from.x;
        if (Math.abs(jumpDx) > 0.01) catFacing.setValue(jumpDx < 0 ? -1 : 1);
        catPosRef.current = landed;
        catAnim.setValue(centerPx(landed));
        jump.left -= dtMs;
        if (jump.left <= 0) jumpRef.current = null;
        {
          const now = Date.now();
          if (now - lastTrailRef.current > 150) {
            lastTrailRef.current = now;
            const nextTrail = [...trailRef.current, { x: landed.x, y: landed.y }].slice(-18);
            trailRef.current = nextTrail;
            setTrail(nextTrail);
          }
        }
      } else {
        const target: Point | null = pointerRef.current
          ? {
              x: Math.max(0, Math.min(maze.size, pointerRef.current.x / cell)),
              y: Math.max(0, Math.min(maze.size, pointerRef.current.y / cell)),
            }
          : null;
        const boostedNow = Date.now() < speedBoostUntilRef.current;
        if (boostedNow !== speedBoostOnRef.current) {
          speedBoostOnRef.current = boostedNow;
          setSpeedBoostOn(boostedNow);
        }
        const freezeNow = Date.now() < freezeUntilRef.current;
        if (freezeNow !== freezeOnRef.current) {
          freezeOnRef.current = freezeNow;
          setFreezeOn(freezeNow);
        }
        const slowNow = !freezeNow && Date.now() < slowUntilRef.current;
        if (slowNow !== slowOnRef.current) {
          slowOnRef.current = slowNow;
          setSlowOn(slowNow);
        }
        const to = followPointer(segments, from, target, boostedNow ? dtMs * 1.7 : dtMs);
        const moved = Math.hypot(to.x - from.x, to.y - from.y);
        if (moved > 0.0001) {
          const moveDx = to.x - from.x;
          if (Math.abs(moveDx) > 0.01) catFacing.setValue(moveDx < 0 ? -1 : 1);
          catPosRef.current = to;
          catAnim.setValue(centerPx(to));
          // Фоновые «шорхи» шагов - по времени, а не по клеткам: движение
          // непрерывное, частота звука не зависит от скорости.
          const now = Date.now();
          if (now - lastStepAtRef.current > 170) {
            lastStepAtRef.current = now;
            playSfx('step');
          }
          if (now - lastTrailRef.current > 150) {
            lastTrailRef.current = now;
            const prev = trailRef.current[trailRef.current.length - 1];
            if (!prev || Math.hypot(prev.x - to.x, prev.y - to.y) > 0.18) {
              const nextTrail = [...trailRef.current, { x: to.x, y: to.y }].slice(-18);
              trailRef.current = nextTrail;
              setTrail(nextTrail);
            }
          }
        } else if (target && Math.hypot(target.x - from.x, target.y - from.y) > 0.45) {
          // Цель далеко, а кот не сдвинулся - упёрся в угол: редкий «тук».
          const now = Date.now();
          if (now - lastBonkRef.current > 900) {
            lastBonkRef.current = now;
            playSfx('bonk');
          }
        }
      }

      // Портал: зашёл в кружок - вылетел из парного. Кулдаун не даёт
      // сразу телепортироваться обратно: выход тоже портал.
      if (portals && Date.now() > portalCooldownRef.current) {
        const [pa, pb] = portals;
        const dA = Math.hypot(catPosRef.current.x - (pa.x + 0.5), catPosRef.current.y - (pa.y + 0.5));
        const dB = Math.hypot(catPosRef.current.x - (pb.x + 0.5), catPosRef.current.y - (pb.y + 0.5));
        if (Math.min(dA, dB) < 0.42) {
          const exit = dA <= dB ? pb : pa;
          const exitPos: Point = { x: exit.x + 0.5, y: exit.y + 0.5 };
          catPosRef.current = exitPos;
          catAnim.setValue(centerPx(exitPos));
          portalCooldownRef.current = Date.now() + 900;
          playSfx('magic');
          haptic('light');
        }
      }

      // Клетка под центром кота: буквы/звезда обновляются при её смене.
      const c: Cell = {
        x: Math.max(0, Math.min(maze.size - 1, Math.floor(catPosRef.current.x))),
        y: Math.max(0, Math.min(maze.size - 1, Math.floor(catPosRef.current.y))),
      };
      const prev = catRef.current;
      if (c.x !== prev.x || c.y !== prev.y) {
        catRef.current = c;
        // Ночью фонарик виден только там, куда достаёт его свет:
        // фонарики показываются, только когда кот их реально освещает.
        if (nightMode && lamps.length > 0) {
          const catP = catPosRef.current;
          let nextVis = lampVisibleRef.current;
          let visChanged = false;
          for (const l of lamps) {
            const k = cellKey(l);
            const vis = hasLineOfSight(segments, catP, { x: l.x + 0.5, y: l.y + 0.5 });
            if ((nextVis[k] === true) !== vis) {
              if (!visChanged) nextVis = { ...nextVis };
              visChanged = true;
              if (vis) nextVis[k] = true;
              else delete nextVis[k];
            }
          }
          if (visChanged) {
            lampVisibleRef.current = nextVis;
            setLampVisible(nextVis);
          }
        }
        collectAt(c);
        const bKey = `${c.x},${c.y}`;
        const bonus = bonuses.find((b) => !bonusTakenRef.current[bKey] && b.cell.x === c.x && b.cell.y === c.y);
        if (bonus) {
          bonusTakenRef.current = { ...bonusTakenRef.current, [bKey]: true };
          setBonusTaken({ ...bonusTakenRef.current });
          const burstColor =
            bonus.kind === 'fish'
              ? APP_THEME.accentBlue
              : bonus.kind === 'shield'
                ? APP_THEME.accentGreen
                : bonus.kind === 'freeze'
                  ? APP_THEME.accentCyan
                  : APP_THEME.accentViolet;
          if (!reduceMotion) {
            setCollectBurst({ x: c.x, y: c.y, key: Date.now() + 7, color: burstColor });
            schedule(() => setCollectBurst(null), 750);
          }
          if (bonus.kind === 'fish') {
            playSfx('star');
            speedBoostUntilRef.current = Date.now() + 2200;
            speedBoostOnRef.current = true;
            setSpeedBoostOn(true);
            showToast('🐟', 'Быстрее!', 'Котёнок плывёт как рыбка');
            void bumpBonusFishTotal().then(() => checkAwards());
          } else if (bonus.kind === 'shield') {
            playSfx('star');
            shieldRef.current = true;
            setShieldOn(true);
            showToast('🫧', 'Щит!', 'Пёсик не поймает один раз');
            void bumpBonusShieldTotal().then(() => checkAwards());
          } else if (bonus.kind === 'freeze') {
            playSfx('powerup_freeze');
            freezeUntilRef.current = Date.now() + 3200;
            freezeOnRef.current = true;
            setFreezeOn(true);
            showToast('❄️', 'Пёс заморожен!', 'Успей пробежать');
          } else {
            playSfx('powerup_slow');
            slowUntilRef.current = Date.now() + 4500;
            slowOnRef.current = true;
            setSlowOn(true);
            showToast('⏳', 'Пёс замедлен!', 'Время тянется медленнее');
          }
        }
        // Секретик в тупике: сердечко (или щит, если сердечки полны).
        const sKey = `${c.x},${c.y}`;
        if (!secretTakenRef.current[sKey] && secretCells.some((s) => s.x === c.x && s.y === c.y)) {
          secretTakenRef.current = { ...secretTakenRef.current, [sKey]: true };
          setSecretTaken({ ...secretTakenRef.current });
          // Каждые 3 секретика открывают слово на полке альбома - говорим
          // об этом тостом, чтобы находка не осталась просто счётчиком.
          void bumpSecretTotal().then((total) => {
            const opened = secretWordsUnlocked(total);
            if (opened > secretWordsUnlocked(total - 1)) {
              const w = SECRET_WORDS[opened - 1];
              if (w) schedule(() => showToast(w.emoji, 'Секретное слово!', w.word), 900);
            }
          });
          playSfx('secret_passage');
          if (livesRef.current < 3) {
            livesRef.current += 1;
            setLives(livesRef.current);
            showToast('❤️', 'Секретик!', '+1 сердечко');
          } else {
            shieldRef.current = true;
            setShieldOn(true);
            showToast('🫧', 'Секретик!', 'Щит от пёсика');
          }
          if (!reduceMotion) {
            setCollectBurst({ x: c.x, y: c.y, key: Date.now() + 11, color: APP_THEME.accentPink });
            schedule(() => setCollectBurst(null), 750);
          }
        }
        if (c.x === maze.finish.x && c.y === maze.finish.y) {
          if (collectedCountRef.current >= level.word.length) {
            if (gateOnRef.current) openGate();
            else winRound();
            return; // победа важнее случайной близости пёсика
          }
          showStarHint();
        }
      }

      // Буквы-обманки «Двух маршрутов»: касание рвёт комбо и мягко
      // объясняет, что буква не из слова, но жизнь не отнимает.
      for (const d of decoyCells) {
        const dKey = cellKey(d.cell);
        if (decoyTouchedRef.current[dKey]) continue;
        if (Math.hypot(catPosRef.current.x - (d.cell.x + 0.5), catPosRef.current.y - (d.cell.y + 0.5)) < 0.5) {
          decoyTouchedRef.current = { ...decoyTouchedRef.current, [dKey]: true };
          setDecoyTouched({ ...decoyTouchedRef.current });
          comboRef.current = 0;
          setComboFlash(null);
          comboAnim.setValue(0);
          playSfx('wrong');
          showToast('🙈', 'Не та буква', 'Собирай буквы слова по порядку');
        }
      }

      // Магнит (волна 2): цель (буква или звезда-финиш) подтягивается к
      // коту, если тот в радиусе магнитного захвата и «не за стеной» между
      // собой и целью - кот не нуждается в точном попадании в клетку.
      if (magnetOn) {
        // Свободный порядок: цель - первая несобранная буква (или звезда).
        const rawIdx = freeOrder
          ? collectedFlagsRef.current.findIndex((f) => !f)
          : collectedCountRef.current;
        const goalIdx = rawIdx < 0 ? level.word.length : rawIdx;
        const goal: Cell = goalIdx < level.word.length ? maze.letterCells[goalIdx]! : maze.finish;
        const goalPos: Point = { x: goal.x + 0.5, y: goal.y + 0.5 };
        const dist = Math.hypot(catPosRef.current.x - goalPos.x, catPosRef.current.y - goalPos.y);
        const goalRadius = goalIdx < level.word.length ? MAGNET_RANGE : MAGNET_GOAL_RANGE;
        if (dist <= goalRadius && hasLineOfSight(segments, catPosRef.current, goalPos)) {
          if (goalIdx < level.word.length) {
            collectAt(goal);
          } else if (gateOnRef.current) {
            openGate();
            return;
          } else {
            winRound();
            return;
          }
        }
      }

    },
    [
      bonuses,
      catAnim,
      catFacing,
      centerPx,
      cell,
      checkAwards,
      collectAt,
      comboAnim,
      decoyCells,
      lamps,
      level.word.length,
      magnetOn,
      maze,
      nightMode,
      openGate,
      portals,
      reduceMotion,
      schedule,
      secretCells,
      segments,
      showStarHint,
      showToast,
      winRound,
    ],
  );

  // ─── Пёсик: плавное движение и два режима ─────────────────
  /**
   * Патруль: медленно идёт по случайным клеткам, впереди светит луч.
   * Кот 2 с в луче - погоня. Погоня: BFS-маршрут к коту, но движение
   * непрерывное, как у котёнка; кот ушёл дальше 6 клеток на 4 с - снова
   * патруль. Поимка возможна только в погоне.
   */
  const advanceDog = useCallback(
    (dtMs: number) => {
      if (phaseRef.current !== 'playing' || !dogActiveRef.current) return;
      const dog = dogPosRef.current;
      const cat = catPosRef.current;
      const chasing = dogModeRef.current === 'chase';
      const bone = bonePosRef.current;
      const now = Date.now();
      const frozen = now < freezeUntilRef.current;
      const slowed = !frozen && now < slowUntilRef.current;
      if (frozen !== freezeOnRef.current) {
        freezeOnRef.current = frozen;
        setFreezeOn(frozen);
      }
      if (slowed !== slowOnRef.current) {
        slowOnRef.current = slowed;
        setSlowOn(slowed);
      }
      if (frozen) {
        dogBeamAnim.setValue(beamPx(dogPosRef.current));
        dogBeamOpacity.setValue(0.18);
        dogHintOpacity.setValue(0);
        return;
      }
      const dogDt = slowed ? dtMs * 0.45 : dtMs;
      // Мягкая адаптация: после двух поимок пёсик становится добрее -
      // медленнее, с более длинным «прицеливанием» и передышкой.
      const kindness = catchesRef.current >= 2;
      const alertWindow = kindness ? dogAlertMs * 1.35 : dogAlertMs;

      // Брошенная кость: пёсик бежит к ней и отвлекается.
      if (bone) {
        const toBone = Math.hypot(bone.x - dog.x, bone.y - dog.y);
        if (toBone < 0.35) {
          boneEatLeftRef.current -= dogDt;
          dogBeamAnim.setValue(beamPx(dogPosRef.current));
          dogBeamOpacity.setValue(0.35);
          dogHintOpacity.setValue(0);
          if (boneEatLeftRef.current <= 0) {
            bonePosRef.current = null;
            setBonePos(null);
            setDogModeBoth('patrol');
            dogSuspicionRef.current = 0;
            dogLostRef.current = 0;
            dogPatrolTargetRef.current = null;
          }
          return;
        }
        const next = chaseStep(maze, dogRef.current, { x: Math.floor(bone.x), y: Math.floor(bone.y) });
        const waypoint = next ? { x: next.x + 0.5, y: next.y + 0.5 } : bone;
        const to = followTarget(segments, dog, waypoint, dogDt, DOG_PATROL_SPEED * 1.1, DOG_FOLLOW_TAU_MS, DOG_BODY_RADIUS, 0.35);
        const moved = Math.hypot(to.x - dog.x, to.y - dog.y);
        if (moved > 0.0001) {
          dogPosRef.current = to;
          dogAnim.setValue(centerPx(to));
          const desired = Math.atan2(to.y - dog.y, to.x - dog.x);
          const turn = 1 - Math.exp(-dogDt / 110);
          dogAngleRef.current = dogAngleRef.current + normalizeAngle(desired - dogAngleRef.current) * turn;
          dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
        }
        dogBeamAnim.setValue(beamPx(dogPosRef.current));
        const cellNow: Cell = {
          x: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.x))),
          y: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.y))),
        };
        if (cellNow.x !== dogRef.current.x || cellNow.y !== dogRef.current.y) dogRef.current = cellNow;
        return;
      }

      // Короткая передышка после погони - ребёнку проще уйти.
      if (!chasing && dogRestRef.current > 0) {
        dogRestRef.current = Math.max(0, dogRestRef.current - dogDt);
        setDogRestingBoth(dogRestRef.current > 0);
        dogBeamAnim.setValue(beamPx(dogPosRef.current));
        dogBeamOpacity.setValue(0.45);
        dogHintOpacity.setValue(0);
        return;
      }

      // Погоня не бесконечна: пёс выдыхается и садится отдыхать даже если
      // кот всё ещё рядом - у ребёнка появляется честная передышка.
      if (chasing) {
        dogChaseMsRef.current += dogDt;
        if (dogChaseMsRef.current >= DOG_CHASE_STAMINA_MS) {
          dogChaseMsRef.current = 0;
          setDogModeBoth('patrol');
          dogSuspicionRef.current = 0;
          dogLostRef.current = 0;
          dogHintRef.current = false;
          dogPatrolTargetRef.current = null;
          dogRestRef.current = DOG_TIRED_REST_MS;
          setDogRestingBoth(true);
          dogHintOpacity.setValue(0);
          return;
        }
      } else {
        dogChaseMsRef.current = 0;
      }

      // Потеряли кота в погоне? Считаем по расстоянию: далеко и долго.
      if (chasing) {
        const dist = Math.hypot(cat.x - dog.x, cat.y - dog.y);
        if (dist <= dogChaseSense) dogLostRef.current = 0;
        else dogLostRef.current += dogDt;
        if (dogLostRef.current >= dogLoseMs) {
          setDogModeBoth('patrol');
          dogSuspicionRef.current = 0;
          dogLostRef.current = 0;
          dogHintRef.current = false;
          dogPatrolTargetRef.current = null;
          dogRestRef.current = 1500; // передохнёт - награда за уход
          setDogRestingBoth(true);
          dogHintOpacity.setValue(0);
          return;
        }
      }

      const dogCell = dogRef.current;
      const rawGoal = freeOrder
        ? collectedFlagsRef.current.findIndex((f) => !f)
        : collectedCountRef.current;
      const currentGoalCell =
        rawGoal >= 0 && rawGoal < level.word.length ? maze.letterCells[rawGoal]! : maze.finish;

      if (chasing) {
        const next = chaseStep(maze, dogCell, catRef.current);
        const waypoint: Point = next ? { x: next.x + 0.5, y: next.y + 0.5 } : cat;
        const speed = (1000 / level.dogStepMs) * dogChaseMult * (kindness ? 0.84 : 1);
        // В погоне луч ярче: пёсик «гонится» и тоже светит.
        dogBeamOpacity.setValue(0.8);
        const to = followTarget(
          segments,
          dog,
          waypoint,
          dogDt,
          speed,
          DOG_FOLLOW_TAU_MS,
          DOG_BODY_RADIUS,
          0.35,
        );
        const moved = Math.hypot(to.x - dog.x, to.y - dog.y);
        if (moved > 0.0001) {
          dogPosRef.current = to;
          dogAnim.setValue(centerPx(to));
          const desired = Math.atan2(to.y - dog.y, to.x - dog.x);
          const turn = 1 - Math.exp(-dogDt / 110);
          dogAngleRef.current = dogAngleRef.current + normalizeAngle(desired - dogAngleRef.current) * turn;
          dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
        }
        dogBeamAnim.setValue(beamPx(dogPosRef.current));

        const cellNow: Cell = {
          x: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.x))),
          y: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.y))),
        };
        if (cellNow.x !== dogCell.x || cellNow.y !== dogCell.y) dogRef.current = cellNow;

        dogHintOpacity.setValue(0);
        const d = Math.hypot(catPosRef.current.x - dogPosRef.current.x, catPosRef.current.y - dogPosRef.current.y);
        if (d < dogCatchDist) caught();
      } else {
        // Патруль: луч видит кота -> пёс останавливается, смотрит на кота и "сомневается".
        // Если кот убежал из луча до 1.5с — пёс продолжает патруль.
        // Если кот пробыл в луче 1.5с — начинается погоня.
        const sees = inVisionCone(
          segments,
          dogPosRef.current,
          dogAngleRef.current,
          catPosRef.current,
        );

        if (sees) {
          dogSuspicionRef.current += dogDt;
          const toCat = Math.atan2(
            catPosRef.current.y - dogPosRef.current.y,
            catPosRef.current.x - dogPosRef.current.x,
          );
          const turn = 1 - Math.exp(-dogDt / 140);
          dogAngleRef.current += normalizeAngle(toCat - dogAngleRef.current) * turn;
          dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
          dogBeamAnim.setValue(beamPx(dogPosRef.current));

          const alert = Math.min(1, dogSuspicionRef.current / alertWindow);
          dogBeamOpacity.setValue(0.55 + 0.45 * alert);
          dogHintOpacity.setValue(alert > 0.05 ? 1 : 0);
          if (alert >= 0.35 && !dogHintRef.current) {
            dogHintRef.current = true;
            playSfx('magic');
          }
          if (dogSuspicionRef.current >= alertWindow) {
            setDogModeBoth('chase');
            dogSuspicionRef.current = 0;
            dogLostRef.current = 0;
            dogHintRef.current = false;
            dogHintOpacity.setValue(0);
            playSfx('bonk');
          }
          // стоит на месте, пока проверяет
        } else {
          // Кот не в луче — подозрение сбрасывается, пёс продолжает патруль.
          dogSuspicionRef.current = 0;
          dogHintRef.current = false;
          dogHintOpacity.setValue(0);
          dogBeamOpacity.setValue(0.55);

          if (!dogPatrolTargetRef.current) {
            dogPatrolTargetRef.current = pickPatrolTarget(maze, dogCell, catRef.current, Math.random, currentGoalCell);
          }
          let target = dogPatrolTargetRef.current;
          let next = chaseStep(maze, dogCell, target);
          if (!next) {
            const center: Point = { x: target.x + 0.5, y: target.y + 0.5 };
            if (Math.hypot(center.x - dog.x, center.y - dog.y) < 0.18) {
              dogPatrolTargetRef.current = pickPatrolTarget(maze, dogCell, catRef.current, Math.random, currentGoalCell);
              target = dogPatrolTargetRef.current;
              next = chaseStep(maze, dogCell, target);
            }
          }
          const waypoint: Point = next
            ? { x: next.x + 0.5, y: next.y + 0.5 }
            : { x: target.x + 0.5, y: target.y + 0.5 };

          const to = followTarget(
            segments,
            dog,
            waypoint,
            dogDt,
            dogPatrolSpeed * (kindness ? 0.85 : 1),
            DOG_FOLLOW_TAU_MS,
            DOG_BODY_RADIUS,
            0.35,
          );
          const moved = Math.hypot(to.x - dog.x, to.y - dog.y);
          if (moved > 0.0001) {
            dogPosRef.current = to;
            dogAnim.setValue(centerPx(to));
            const desired = Math.atan2(to.y - dog.y, to.x - dog.x);
            const turn = 1 - Math.exp(-dogDt / 110);
            dogAngleRef.current = dogAngleRef.current + normalizeAngle(desired - dogAngleRef.current) * turn;
            dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
          }
          dogBeamAnim.setValue(beamPx(dogPosRef.current));

          const cellNow: Cell = {
            x: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.x))),
            y: Math.max(0, Math.min(maze.size - 1, Math.floor(dogPosRef.current.y))),
          };
          if (cellNow.x !== dogCell.x || cellNow.y !== dogCell.y) dogRef.current = cellNow;
        }
      }    },
    [
      beamPx,
      caught,
      centerPx,
      dogAlertMs,
      dogAnim,
      dogBeamAnim,
      dogBeamOpacity,
      dogBeamRot,
      dogCatchDist,
      dogChaseMult,
      dogChaseSense,
      dogHintOpacity,
      dogLoseMs,
      dogPatrolSpeed,
      freeOrder,
      setDogRestingBoth,
      level.dogStepMs,
      level.word.length,
      maze,
      segments,
      setDogModeBoth,
    ],
  );

  // Первый кадр ночи: какие фонарики уже освещены из стартовой клетки
  // (иначе до первого движения котёнка на поле не видно ни одного).
  useEffect(() => {
    if (!nightMode || lamps.length === 0) return;
    const catP = catPosRef.current;
    const next: Record<string, boolean> = {};
    for (const l of lamps) {
      if (hasLineOfSight(segments, catP, { x: l.x + 0.5, y: l.y + 0.5 })) next[cellKey(l)] = true;
    }
    lampVisibleRef.current = next;
    setLampVisible(next);
  }, [lamps, nightMode, segments]);

  // Цикл кадров только в фазе playing: rAF вместо интервала - движение
  // котёнка и пёсика непрерывное и не зависит от частоты кадров.
  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // В фоновой вкладке rAF замирает: большой dt не должен телепортировать
      // таймеры луча (2 с) и потери (4 с) одним кадром.
      const dt = Math.min(64, now - last);
      last = now;
      advanceCat(dt);
      advanceDog(dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advanceCat, advanceDog, paused, phase]);

  // ─── Ввод ───────────────────────────────────────────────
  // «Ведение котёнка»: палец/ЛКМ зажат - указатель обновляется каждым
  // движением, кот непрерывно тянется к нему (см. advanceCat). После
  // отпускания цель остаётся последней точкой: кот догоняет её и встаёт,
  // а не обрывается на полпути из-за задержки. Точка отпускания тоже
  // обновляет цель: последний touchmove перед touchend браузер может
  // не доставить, и без этого кот замирал бы на пару пикселей раньше.
  const pan = useMemo(() => {
    const setTarget = (evt: { nativeEvent: { locationX?: number; locationY?: number } }) => {
      const ne = evt.nativeEvent;
      // На terminate/release координат может не быть - оставляем прежнюю
      // цель, а не прыгаем в (0,0).
      if (!Number.isFinite(ne.locationX) || !Number.isFinite(ne.locationY)) return;
      pointerRef.current = { x: ne.locationX!, y: ne.locationY! };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: setTarget,
      onPanResponderMove: setTarget,
      onPanResponderRelease: setTarget,
      onPanResponderTerminate: setTarget,
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  // Веб с мышью (desktop): кот следует за курсором при зажатой ЛКМ -
  // кнопку держат всё движение, после отпускания кот останавливается
  // (pointerRef = null → followPointer без цели). Координаты - от
  // прямоугольника поля, поэтому работают и при скролле, и внутри iframe.
  // На телефоне/планшете работает палец через PanResponder.
  useEffect(() => {
    if (isTouch || !r.isWeb || typeof window === 'undefined') return;
    const isBoardEvent = (e: PointerEvent) => {
      const board = boardRef.current as unknown as HTMLElement | null;
      const target = e.target as Node | null;
      // Если есть DOM contains — используем его, чтобы клики по кнопкам UI не двигали кота.
      if (board?.contains && target) return board.contains(target);
      // Fallback: принимаем только события внутри прямоугольника поля.
      return !!getPos(e);
    };
    const getPos = (e: PointerEvent) => {
      const rect = boardRef.current?.getBoundingClientRect?.();
      if (!rect) return null;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null;
      return { x, y };
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (!isBoardEvent(e)) return; // не двигаем кота при клике по кнопкам UI
      const pos = getPos(e);
      if (pos) pointerRef.current = pos;
    };
    const onMove = (e: PointerEvent) => {
      if ((e.buttons & 1) !== 1) {
        pointerRef.current = null;
        return;
      }
      if (!isBoardEvent(e)) return; // зажатая ЛКМ над кнопкой не уводит кота
      const pos = getPos(e);
      pointerRef.current = pos; // null если вне поля — кот останавливается
    };
    const onUp = () => {
      pointerRef.current = null;
    };
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('blur', onUp);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onUp);
    };
  }, [isTouch, r.isWeb]);

  // Клавиатура (web): стрелки и WASD/ЦФЫВ - бонус к ведению. Каждое
  // нажатие ставит цель в центр соседней открытой клетки.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (paused || e.metaKey || e.ctrlKey || e.altKey) return;
      const map: Record<string, Dir> = {
        arrowup: 'up',
        arrowdown: 'down',
        arrowleft: 'left',
        arrowright: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
        ц: 'up',
        ы: 'down',
        ф: 'left',
        в: 'right',
      };
      const dir = map[e.key.toLowerCase()];
      if (!dir) return;
      e.preventDefault();
      const c = catRef.current;
      if (!isOpen(maze, c, dir)) return;
      const to = neighbor(c, dir);
      pointerRef.current = { x: (to.x + 0.5) * cell, y: (to.y + 0.5) * cell };
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cell, maze, paused]);

  // Уход с экрана - стоп коротким эффектам (интервалы чистятся выше).
  useEffect(() => {
    return () => {
      stopAllSounds();
      stopVoicePlayback();
    };
  }, []);

  // ─── Рендер ─────────────────────────────────────────────
  if (!unlocked) return null;

  const lettersLeft = level.word.length - collectedCount;
  const letterChipSize = r.s(r.isSmall ? 38 : 44);
  const next = nextLevel(level.slug);
  const currentCell = currentIdx >= 0 ? maze.letterCells[currentIdx] : null;
  // Стены темы: та же палитра, что и фон/брама (MAZE_THEMES в theme.ts).
  const wallStops = themePalette.wallStops;
  // Радиус «листа» в клетках = радиус карточки в пикселях (углы совпадают).
  const sheetRx = SIZES.radiusLg / cell;
  // Радиус внешней стены чуть меньше, чтобы углы были концентричны листу.
  const wallRx = Math.max(0.2, sheetRx - 0.045);
  const wm = maze.size * 0.12;
  // Мини-карта: только на больших полях (10×10/12×12), где легко потеряться.
  const miniSide = Math.max(44, Math.min(72, boardSide * 0.19));

  return (
    <GradientBackground colors={themePalette.bg}>
      <SafeAreaView style={styles.safe}>
        {/* Шапка: назад + буква + сердца + пауза + музыка (+ слоты на широком) */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: SIZES.paddingSm }]}>
          <BackButton size={r.s(r.isSmall ? 40 : 46)} />
          <Pressable
            onPress={() => { playSfx('click'); if (voiceEnabled) playLetterVoice(level.letter); }}
            accessibilityRole="button"
            accessibilityLabel={`Буква ${level.letter}. Нажми, чтобы услышать`}
            style={[
              styles.letterChip,
              {
                width: letterChipSize,
                height: letterChipSize,
                backgroundColor: LETTER_TINT[level.letter] ?? APP_THEME.surfaceLight,
                borderColor: APP_THEME.accentGold,
              },
            ]}
          >
            <Text
              style={[
                styles.letterChipText,
                {
                  fontSize: letterChipSize * 0.55,
                  color: LETTER_INK[level.letter] ?? APP_THEME.sloganWarm,
                },
              ]}
            >
              {level.letter}
            </Text>
          </Pressable>
          <View style={styles.livesRow} accessibilityLabel={`Жизни: ${lives} из 3`}>
            {[0,1,2].map((i) => (
              <Text key={i} style={styles.lifeHeart}>{i < lives ? '❤️' : '🤍'}</Text>
            ))}
            {shieldOn && <Text style={styles.bonusBadge}>🫧</Text>}
            {speedBoostOn && <Text style={styles.bonusBadge}>🐟</Text>}
            {freezeOn && <Text style={styles.bonusBadge}>❄️</Text>}
            {slowOn && <Text style={styles.bonusBadge}>⏳</Text>}
          </View>
          <Pressable
            onPress={() => {
              playSfx('click');
              if (paused) {
                pointerRef.current = null;
                setPaused(false);
              } else {
                pointerRef.current = null;
                setPaused(true);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={paused ? 'Продолжить игру' : 'Пауза'}
            style={styles.pauseBtn}
          >
            <Text style={styles.pauseBtnText}>{paused ? '▶' : '⏸'}</Text>
          </Pressable>
          <MusicButton size={r.s(r.isSmall ? 40 : 44)} />
          {slotsInline && (
            <Pressable
              ref={slotsWrapRef}
              onPress={() => { playSfx('click'); if (voiceEnabled) playWordVoice(level.slug); }}
              accessibilityRole="button"
              accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать`}
              style={styles.slotsWrap}
            >
              <WordSlots
                word={level.word}
                collected={collected}
                currentIdx={currentIdx}
                slotSize={r.s(r.isSmall ? 24 : 30)}
              />
            </Pressable>
          )}
        </View>
        {!slotsInline && (
          <Pressable
            ref={slotsRowRef}
            onPress={() => { playSfx('click'); if (voiceEnabled) playWordVoice(level.slug); }}
            accessibilityRole="button"
            accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать`}
            style={styles.slotsRow}
          >
            <WordSlots
              word={level.word}
              collected={collected}
              currentIdx={currentIdx}
              slotSize={r.s(r.isSmall ? 22 : 26)}
            />
          </Pressable>
        )}
        {/* Для экранных читалок: какая буква собрана и сколько осталось. */}
        <Text accessibilityLiveRegion="polite" style={styles.srOnly}>
          {collectedCount === 0 ? '' : `Собрано ${collectedCount} из ${level.word.length}`}
        </Text>

        {/* Подсказка «сначала собери все буквы» */}
        {hintVisible && (
          <Animated.View style={[styles.hintChip, { opacity: hintOpacity }]}>
            <Text style={styles.hintText}>
              Сначала собери все буквы!{lettersLeft > 0 ? ` Осталось: ${lettersLeft}` : ''}
            </Text>
          </Animated.View>
        )}

        {/* Поле */}
        <View style={styles.boardRow}>
          <Animated.View
            style={{
              width: boardSide,
              height: boardSide,
              transform: [
                {
                  translateX: boardShake.interpolate({
                    inputRange: [-1, 1],
                    outputRange: [-9, 9],
                  }),
                },
              ],
            }}
          >
            {/* Слой «ведения»: сам лабиринт. Оверлеи - соседи, не дети:
                PanResponder не должен отбирать тапы у больших кнопок. */}
            <View
              ref={boardRef}
              {...pan.panHandlers}
              style={[styles.boardBox, { width: '100%', height: '100%', backgroundColor: themePalette.paper, borderColor: themePalette.border }, SIZES.shadowLg]}
              accessibilityLabel={`Лабиринт: собери буквы слова ${level.word} по порядку и дойди до звезды. Веди котёнка пальцем или мышкой. Собрано ${collectedCount} из ${level.word.length}. Цель: ${currentIdx >= 0 ? `буква ${level.word[currentIdx]}` : 'звезда'}. Пёсик: ${dogActive ? (dogMode === 'chase' ? 'гонится' : 'рядом') : 'нет'}.`}
            >
              <Svg width={boardSide} height={boardSide} viewBox={`0 0 ${maze.size} ${maze.size}`}>
                <MazeBoardArt
                  maze={maze}
                  interior={interior}
                  wallStops={wallStops}
                  wallRx={wallRx}
                  sheetRx={sheetRx}
                  wm={wm}
                  paper={themePalette.paper}
                  wallShadow={themePalette.wallShadow}
                  wallHighlight={themePalette.wallHighlight}
                  watermarkOpacity={themePalette.watermarkOpacity}
                  treeOpacity={themePalette.treeOpacity}
                  decor={decor}
                  art={art}
                  reduceMotion={reduceMotion}
                />

                {/* Лёгкий след котёнка (зимой - снежные следы) */}
                {trail.map((p, i) => (
                  <Circle
                    key={`tr-${i}-${Math.round(p.x * 10)}-${Math.round(p.y * 10)}`}
                    cx={p.x}
                    cy={p.y}
                    r={0.08 + (i / Math.max(1, trail.length)) * (isEasy ? 0.06 : 0.04)}
                    fill={winterMode ? APP_THEME.snowflake : APP_THEME.accentGold}
                    opacity={(isEasy ? 0.10 : 0.07) + (i / Math.max(1, trail.length)) * (isEasy ? 0.24 : 0.14)}
                  />
                ))}

                {/* Подсказка пути к следующей букве/звезде */}
                {hintPath?.map((p, i) => (
                  i % 2 === 0 ? (
                    <Rect
                      key={`hp-${i}`}
                      x={p.x + 0.35}
                      y={p.y + 0.35}
                      width={0.3}
                      height={0.3}
                      rx={0.08}
                      fill={APP_THEME.accentGold}
                      opacity={0.55}
                    />
                  ) : null
                ))}

                {/* Золотая дорожка к звезде после последней буквы */}
                {goalPath?.map((p, i) => (
                  <Circle
                    key={`gp-${i}`}
                    cx={p.x + 0.5}
                    cy={p.y + 0.5}
                    r={i % 2 === 0 ? 0.13 : 0.08}
                    fill={APP_THEME.accentGold}
                    opacity={0.8}
                  />
                ))}

                {/* Буквы на дорожке: гласные тёплые, согласные холодные,
                    текущая - золотая. Шрифт - системный, как в шапке. */}
                {maze.letterCells.map((c, i) => {
                  if (collected[i]) return null;
                  const ch = level.word[i]!.toUpperCase();
                  const current = i === currentIdx;
                  const warm = isVowel(ch);
                  return (
                    <G key={i}>
                      <Rect
                        x={c.x + 0.16}
                        y={c.y + 0.16}
                        width={0.68}
                        height={0.68}
                        rx={warm ? 0.34 : 0.16}
                        fill={current ? APP_THEME.mazeCurrentBg : warm ? APP_THEME.mazeVowelBg : APP_THEME.mazeConsonantBg}
                        stroke={current ? APP_THEME.mazeCurrentBorder : warm ? APP_THEME.mazeVowelBorder : APP_THEME.mazeConsonantBorder}
                        strokeWidth={0.04}
                      />
                      <SvgText
                        x={c.x + 0.5}
                        y={c.y + 0.68}
                        fontSize={0.5}
                        fontWeight="bold"
                        fontFamily={FONT_FAMILY_SYSTEM}
                        textAnchor="middle"
                        fill={current ? APP_THEME.mazeCurrentText : warm ? APP_THEME.mazeVowelText : APP_THEME.mazeConsonantText}
                      >
                        {ch}
                      </SvgText>
                    </G>
                  );
                })}

                {/* Буквы-обманки «Двух маршрутов»: серые, после касания - «?» */}
                {decoyCells.map((d) => {
                  const key = cellKey(d.cell);
                  const hit = decoyTouched[key] === true;
                  return (
                    <G key={`decoy-${key}`} opacity={hit ? 0.3 : 0.9}>
                      <Rect
                        x={d.cell.x + 0.18}
                        y={d.cell.y + 0.18}
                        width={0.64}
                        height={0.64}
                        rx={0.16}
                        fill={APP_THEME.surfaceMuted}
                        stroke={APP_THEME.borderWarm}
                        strokeWidth={0.04}
                      />
                      <SvgText
                        x={d.cell.x + 0.5}
                        y={d.cell.y + 0.68}
                        fontSize={0.46}
                        fontWeight="bold"
                        fontFamily={FONT_FAMILY_SYSTEM}
                        textAnchor="middle"
                        fill={APP_THEME.textMuted}
                      >
                        {hit ? '?' : d.letter}
                      </SvgText>
                    </G>
                  );
                })}
              </Svg>

              {collectBurst && (
                <CollectBurst key={collectBurst.key} x={collectBurst.x} y={collectBurst.y} cell={cell} color={collectBurst.color} />
              )}

              {/* Бонусы */}
              {bonuses.map((b) => {
                const key = cellKey(b.cell);
                if (bonusTaken[key]) return null;
                return <BonusPickup key={`${b.kind}-${key}`} x={b.cell.x} y={b.cell.y} cell={cell} kind={b.kind} reduceMotion={reduceMotion} />;
              })}

              {/* Портал стадии: войдёшь в один кружок - выйдешь из парного */}
              {portals?.map((p, i) => (
                <PortalCell
                  key={`portal-${i}`}
                  pos={p}
                  px={cell}
                  emoji={themePalette.portalEmoji}
                  reduceMotion={reduceMotion}
                />
              ))}

              {/* Костёр-чекпойнт: после поимки кот вернётся к последней
                  собранной букве, а не в начало лабиринта. */}
              {phase === 'playing' && collectedCount > 0 && (() => {
                const cp = maze.letterCells[collectedCount - 1];
                if (!cp) return null;
                return (
                  <Text
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: cp.x * cell,
                      top: cp.y * cell,
                      width: cell,
                      height: cell,
                      lineHeight: cell,
                      fontSize: cell * 0.5,
                      textAlign: 'center',
                    }}
                  >
                    🔥
                  </Text>
                );
              })()}

              {/* Секретики в тупиках: слабый блеск - награда за смелость */}
              {secretCells.map((c) => {
                const key = cellKey(c);
                if (secretTaken[key]) return null;
                return (
                  <Text
                    key={`secret-${key}`}
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: c.x * cell,
                      top: c.y * cell,
                      width: cell,
                      height: cell,
                      lineHeight: cell,
                      fontSize: cell * 0.42,
                      textAlign: 'center',
                      opacity: 0.55,
                    }}
                  >
                    ✨
                  </Text>
                );
              })}

              {/* Кость-отвлекалка для пёсика */}
              {bonePos && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: (bonePos.x - 0.5) * cell,
                    top: (bonePos.y - 0.5) * cell,
                    width: cell,
                    height: cell,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: cell * 0.52 }}>🦴</Text>
                </View>
              )}

              {/* Звезда-финиш (в ночи видна только через свет) */}
              <StarCell pos={maze.finish} px={cell} reduceMotion={reduceMotion} />

              {/* Золотая подсветка текущей буквы */}
              {currentCell && (
                <GoldGlow cell={currentCell} px={cell} reduceMotion={reduceMotion} />
              )}

              {/* Пульс цели (следующая буква / звезда) */}
              {(() => {
                const tc = currentIdx >= 0 ? maze.letterCells[currentIdx] : maze.finish;
                if (!tc) return null;
                const size = cell * 0.92;
                return (
                  <Animated.View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: tc.x * cell + cell * 0.04,
                      top: tc.y * cell + cell * 0.04,
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      borderWidth: 3,
                      borderColor: APP_THEME.accentGold,
                      opacity: targetPulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.55] }),
                      transform: [{ scale: targetPulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) }],
                    }}
                  />
                );
              })()}

              {/* Темнота ночного режима: всё выше (буквы, бонусы, порталы,
                  секретики, кость, звезда, пульс цели) видно только там,
                  куда достаёт свет. */}
              {nightMode && (
                <NightLayer
                  grid={maze}
                  boardSide={boardSide}
                  catAnim={catAnim}
                  litLamps={lamps.filter((l) => litLamps[cellKey(l)])}
                  goalCell={currentIdx < 0 ? maze.finish : null}
                  dogAnim={dogAnim}
                  dogRotate={dogBeamRot}
                  dogActive={dogActive && !dogResting}
                />
              )}

              {/* «Нюх»: 1–2 следа 🐾 по направлению к текущей цели.
                  В ночном режиме следы золотистые - их видно в темноте. */}
              {sniffHints?.map((c, i) => (
                <View
                  key={`sniff-${i}-${c.x}-${c.y}`}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: c.x * cell,
                    top: c.y * cell,
                    width: cell,
                    height: cell,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View
                    style={{
                      position: 'absolute',
                      width: cell * 0.62,
                      height: cell * 0.62,
                      borderRadius: cell * 0.31,
                      backgroundColor: APP_THEME.mazeStarGlow,
                    }}
                  />
                  <Text style={{ fontSize: cell * 0.46 }}>🐾</Text>
                </View>
              ))}

              {/* Луч пёсика: конус обрезается стенами (в патруле и погоне, не спит) */}
              {dogActive && !dogResting && (
                <DogBeam
                  anim={dogBeamAnim}
                  rotate={dogBeamRot}
                  opacity={dogBeamOpacity}
                  cell={cell}
                  grid={maze}
                  boardSide={boardSide}
                />
              )}

              {/* Пёсик - персонаж, виден и в темноте (его луч тоже) */}
              {dogActive && (
                <DogView
                  anim={dogAnim}
                  cell={cell}
                  reduceMotion={reduceMotion}
                  chase={dogMode === 'chase'}
                  resting={dogResting}
                  frozen={freezeOn}
                  bone={!!bonePos}
                  hintOpacity={dogHintOpacity}
                />
              )}

              <CatAura
                anim={catAnim}
                cell={cell}
                reduceMotion={reduceMotion}
                boost={Math.min(1, (comboFlash?.value ?? 0) / 5)}
              />

              {/* Котёнок: фирменный маскот Буквоша (не системный эмодзи).
                  pointerEvents none - касание всегда считается от поля, а не
                  от фишки: locationX остаётся координатой лабиринта. */}
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: cell,
                  height: cell,
                  transform: [
                    { translateX: catAnim.x },
                    { translateY: catAnim.y },
                    { scaleX: catFacing },
                  ],
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Animated.View style={{ transform: [{ scale: catPop }] }}>
                  <Animated.View style={{ transform: [{ scale: catWinScale }] }}>
                    <Image
                      source={GAME_ART.cat}
                      style={{ width: cell * (difficulty === 'easy' ? 0.96 : 0.92), height: cell * (difficulty === 'easy' ? 0.96 : 0.92) }}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                    />
                  </Animated.View>
                </Animated.View>
                {catSkin.emoji ? (
                  <Text
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: -cell * 0.2,
                      fontSize: cell * 0.4,
                      textAlign: 'center',
                    }}
                  >
                    {catSkin.emoji}
                  </Text>
                ) : null}
              </Animated.View>

              {/* Снегопад зимы - поверх всего в поле, но сквозь него всё видно */}
              {winterMode ? (
                <Snowfall boardSide={boardSide} reduceMotion={reduceMotion} />
              ) : (
                <ThemeMotes theme={mazeTheme} boardSide={boardSide} reduceMotion={reduceMotion} />
              )}
            </View>

            {/* Фонарики ночи: тап зажигает свет навсегда. Соседи доски, а не
                дети PanResponder-слоя - тап не путается с ведением кота. */}
            {nightMode &&
              lamps.map((l) => {
                const key = cellKey(l);
                const on = litLamps[key] === true;
                // Не зажжённый и не освещённый фонарик не видно и не нажать.
                if (!on && lampVisible[key] !== true) return null;
                return (
                  <Pressable
                    key={`lamp-${key}`}
                    onPress={() => lightLamp(l)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={on ? 'Фонарик горит' : 'Зажечь фонарик'}
                    accessibilityState={{ disabled: on }}
                    style={{
                      position: 'absolute',
                      left: l.x * cell,
                      top: l.y * cell,
                      width: cell,
                      height: cell,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {on && (
                      <View
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          width: cell * 0.92,
                          height: cell * 0.92,
                          borderRadius: cell * 0.46,
                          backgroundColor: APP_THEME.nightLampGlow,
                        }}
                      />
                    )}
                    <Text style={{ fontSize: cell * 0.5, opacity: on ? 1 : 0.6 }}>{on ? '🏮' : '🕯️'}</Text>
                  </Pressable>
                );
              })}

            {/* Золотая рамка доски - поверх поля, не влияет на раскладку */}
            <View pointerEvents="none" style={[styles.boardFrame, { borderColor: themePalette.border }]} />

            {/* Мини-карта больших лабиринтов: весь путь, кот и пёсик разом */}
            {phase === 'playing' && maze.size >= 10 && (
              <MiniMap
                maze={maze}
                side={miniSide}
                boardSide={boardSide}
                catAnim={catAnim}
                dogAnim={dogAnim}
                dogActive={dogActive}
                paper={themePalette.paper}
                border={themePalette.border}
                wall={themePalette.wallShadow}
              />
            )}

            {/* Комбо: быстрый сбор букв подряд - «искры» и рывок скорости */}
            {comboFlash && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.comboChip,
                  {
                    opacity: comboAnim,
                    transform: [
                      { scale: comboAnim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
                    ],
                  },
                ]}
              >
                <Text style={styles.comboText}>🔥 x{comboFlash.value}</Text>
              </Animated.View>
            )}

            {/* Задание перед стартом: картинка-миссия вместо текстовой стены */}
            {phase === 'ready' && (
              <View style={[styles.overlayBox, { borderRadius: SIZES.radiusLg }]}>
                <View style={[CARD_STYLES.base, styles.overlayCard, { padding: SIZES.paddingLg }]}>
                  <View style={styles.readyStage}>
                    <Text style={styles.readyStageText}>
                      {stage.icon} {stage.name} · уровень {level.number} из {LEVELS.length}
                    </Text>
                    {level.slug === dailyLevel().slug && (
                      <Text style={styles.readyDaily} accessibilityLabel="Это лабиринт дня">
                        🎁 Лабиринт дня
                      </Text>
                    )}
                  </View>
                  <Pressable
                    onPress={() => { playSfx('click'); if (voiceEnabled) playWordVoice(level.slug); }}
                    accessibilityRole="button"
                    accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать`}
                    style={styles.readyWordRow}
                  >
                    {art.image ? (
                      <Image
                        source={art.image}
                        style={styles.readyWordImage}
                        resizeMode="contain"
                        accessibilityIgnoresInvertColors
                      />
                    ) : (
                      <Text style={styles.readyWordEmoji}>{art.emoji ?? '✨'}</Text>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.overlayTitle}>Собери слово «{level.word}»</Text>
                      <Text style={styles.readySyllables} accessibilityLabel={`Слово по слогам: ${syllablesLabel}`}>
                        {syllablesLabel}
                      </Text>
                      {riddleFor(level.slug) ? (
                        <Text style={styles.readyRiddle}>💭 {riddleFor(level.slug)}</Text>
                      ) : null}
                      <Text style={styles.readyHint}>Нажми на картинку - услышишь слово</Text>
                    </View>
                  </Pressable>
                  <View style={styles.missionRow}>
                    <View style={styles.missionStep}>
                      <Text style={styles.missionIcon}>🔤</Text>
                      <Text style={styles.missionText}>Буквы по порядку</Text>
                    </View>
                    <View style={styles.missionStep}>
                      <Text style={styles.missionIcon}>⭐</Text>
                      <Text style={styles.missionText}>Дойди до звезды</Text>
                    </View>
                    {dogOn && (
                      <View style={styles.missionStep}>
                        <Text style={styles.missionIcon}>🐶</Text>
                        <Text style={styles.missionText}>Не попадайся псу</Text>
                      </View>
                    )}
                    {nightMode && (
                      <View style={styles.missionStep}>
                        <Text style={styles.missionIcon}>🌙</Text>
                        <Text style={styles.missionText}>Зажигай фонарики</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.readyBonus}>
                    {dogOn ? '🐟 быстрее · 🫧 щит · ❄️ заморозить · ⏳ замедлить' : '🐟 быстрее · 🫧 щит'}
                  </Text>
                  {portals && (
                    <Text style={styles.readyBonus}>
                      {themePalette.portalEmoji} Портал перенесёт в другой конец лабиринта!
                    </Text>
                  )}
                  <BigButton
                    label="▶ Погнали!"
                    a11y="Погнали, начать игру"
                    onPress={() => {
                      playSfx('click');
                      runStartedAtRef.current = Date.now();
                      setWinSeconds(0);
                      setPhaseBoth('playing');
                      if (hintsEnabled) {
                        setShowGuide(true);
                        guideOpacity.setValue(1);
                        Animated.timing(guideOpacity, { toValue: 0, duration: 3500, delay: 2200, useNativeDriver: true }).start(() => setShowGuide(false));
                      }
                    }}
                  />
                </View>
              </View>
            )}

            {/* Поимка: минус жизнь и перезапуск раунда */}
            {phase === 'caught' && (
              <View style={[styles.overlayBox, { borderRadius: SIZES.radiusLg }]}>
                <View style={[CARD_STYLES.base, styles.overlayCard, { padding: SIZES.paddingXl }]}>
                  <Text style={styles.caughtDogEmoji} accessibilityLabel="Пёсик">
                    🐶
                  </Text>
                  <Text style={styles.overlayTitle}>
                    {lives <= 0 ? 'Пёсик быстрый! Передохнём?' : 'Ой! Пёсик догнал'}
                  </Text>
                  <Text style={styles.caughtText}>
                    {lives <= 0
                      ? 'Сердечки закончились, но слово уже собранное — на месте. Попробуем ещё раз?'
                      : 'Минус сердечко! Осталось: ' + '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, 3 - lives))}
                  </Text>
                  {/* Подсказка-навык: чему учит этот поймок */}
                  <Text style={styles.caughtTip}>
                    {
                      [
                        '💡 Спрячься за стеной — пёсик не видит сквозь стены',
                        '🦴 Брось кость — пёсик отвлечётся',
                        '🐾 Прыжок перенесёт через стенку',
                        '⭐ Собери слово — звезда зажжётся',
                      ][catchesRef.current % 4]
                    }
                  </Text>
                  {lives <= 0 ? (
                    <BigButton
                      label="↻ Попробовать снова"
                      a11y="Попробовать снова"
                      onPress={() => {
                        playSfx('click');
                        livesRef.current = 3;
                        setLives(3);
                        // Слово не откатываем: обещание оверлея «слово на месте».
                        resetRound('playing', { keepProgress: true });
                      }}
                    />
                  ) : (
                    <Text style={styles.restartHint}>Сейчас попробуем ещё раз…</Text>
                  )}
                </View>
              </View>
            )}

            {/* Пауза для родителя: кадры стоят, прогресс не теряется */}
            {paused && phase === 'playing' && (
              <View style={[styles.overlayBox, { borderRadius: SIZES.radiusLg }]}>
                <View style={[CARD_STYLES.base, styles.overlayCard, { padding: SIZES.paddingXl }]}>
                  <Text style={styles.pauseEmoji}>⏸</Text>
                  <Text style={styles.overlayTitle}>Пауза</Text>
                  <Text style={styles.caughtText}>Котик отдыхает. Продолжим?</Text>
                  <BigButton
                    label="▶ Продолжить"
                    a11y="Продолжить игру"
                    onPress={() => { playSfx('click'); pointerRef.current = null; setPaused(false); }}
                  />
                  <HowToPlay mode="maze" dog={dogOn} />
                  <View style={styles.winSecondaryRow}>
                    <SecondaryButton
                      label="🔁 Заново"
                      a11y="Начать уровень заново"
                      onPress={() => {
                        playSfx('click');
                        setPaused(false);
                        resetRound('playing');
                      }}
                    />
                    <SecondaryButton
                      label="🏠 В меню"
                      a11y="Вернуться в меню"
                      onPress={() => {
                        playSfx('click');
                        if (router.canGoBack()) router.back();
                        else router.replace('/menu');
                      }}
                    />
                  </View>
                </View>
              </View>
            )}

          </Animated.View>
        </View>

        {showGuide && phase === 'playing' && (
          <Animated.View style={[styles.guideChip, { opacity: guideOpacity }]}>
            <Text style={styles.guideText}>👆 Веди котика пальцем или мышкой к золотой букве</Text>
          </Animated.View>
        )}

        {phase === 'playing' && (
          <View style={styles.actionsRow}>
            <ToolButton
              icon="💡"
              label="Путь"
              a11y="Показать подсказку пути"
              onPress={showHintPath}
              tone={APP_THEME.accentGreen}
            />
            {sniffEnabled && (
              <ToolButton
                icon="🐽"
                label={sniffHints ? 'Нюх…' : 'Нюх'}
                a11y="Нюх: показать следы к цели"
                onPress={showSniff}
                disabled={!!sniffHints}
                tone={APP_THEME.accentPink}
              />
            )}
            {dogOn && (
              <ToolButton
                icon="🦴"
                label={boneUsed ? '✓' : 'Кость'}
                a11y="Бросить кость пёсику"
                onPress={throwBone}
                disabled={boneUsed}
                tone={APP_THEME.accentOrange}
              />
            )}
            <ToolButton
              icon="🐾"
              label={jumpUsed ? '✓' : 'Прыжок'}
              a11y="Прыгнуть через стенку"
              onPress={doJump}
              disabled={jumpUsed}
              tone={APP_THEME.accentBlue}
            />
          </View>
        )}

        {/* «Ворота-картинка»: слово собрано, выбираем картинку к нему */}
        <Modal visible={phase === 'gate'} transparent animationType="fade" onRequestClose={() => {}}>
          <View style={styles.modalRoot}>
            <View style={[CARD_STYLES.base, styles.wordGateCard]}>
              <Text style={styles.wordGateTitle}>Какое слово ты собрал?</Text>
              <Pressable
                onPress={() => { if (voiceEnabled) playWordVoice(level.slug); }}
                accessibilityRole="button"
                accessibilityLabel={`Услышать слово ${level.word}`}
                style={styles.wordGateWordBtn}
              >
                <Text style={styles.wordGateWord}>{level.word.toUpperCase()}</Text>
                <Text style={styles.wordGateSpeaker}>🔊</Text>
              </Pressable>
              <View style={styles.wordGateOptions}>
                {gateOptions.map((option) => {
                  const optionArt = WORD_ART[option.slug] ?? {};
                  const wrong = wrongGate.includes(option.slug);
                  return (
                    <Pressable
                      key={option.slug}
                      disabled={wrong}
                      onPress={() => chooseGate(option)}
                      accessibilityRole="button"
                      accessibilityLabel={`Картинка: ${option.word}${wrong ? ', неверно' : ''}`}
                      accessibilityState={{ disabled: wrong }}
                      style={({ pressed }) => [
                        styles.wordGateOption,
                        wrong && styles.wordGateOptionWrong,
                        { transform: [{ scale: pressed && !wrong ? 0.96 : 1 }] },
                      ]}
                    >
                      {optionArt.image ? (
                        <Image
                          source={optionArt.image}
                          style={styles.wordGateImg}
                          resizeMode="contain"
                          accessibilityIgnoresInvertColors
                        />
                      ) : (
                        <Text style={styles.wordGateEmoji}>{optionArt.emoji ?? '🌟'}</Text>
                      )}
                      <Text style={styles.wordGateOptionWord}>{option.word}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.wordGateHint}>Послушай слово и выбери картинку</Text>
            </View>
          </View>
        </Modal>

        {/* Победа */}
        <Modal
          visible={phase === 'won'}
          transparent
          animationType="fade"
          onRequestClose={() => {
            /* Кнопки обязательны: выбор «дальше/заново/буквы» не делегируем системному «назад» */
          }}
        >
          <View style={styles.modalRoot}>
            <Confetti />
            <WinBurst />
            <View style={[CARD_STYLES.base, styles.winCard, { padding: SIZES.paddingXl }]}>
              <Text style={styles.winEmoji}>🎉</Text>
              <Text style={styles.winTitle}>{["Ура! Котик молодец!","Супер! Так держать!","Отлично! Ты умница!","Браво! Слово собрано!"][level.number % 4]}</Text>
              <Animated.View style={{ alignSelf: 'stretch', transform: [{ scale: winWordScale }] }}>
                <Pressable
                  onPress={() => { playSfx('click'); if (voiceEnabled) playWordVoice(level.slug); }}
                  accessibilityRole="button"
                  accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать ещё раз`}
                  style={styles.winWordCard}
                >
                  {art.image ? (
                    <Image
                      source={art.image}
                      style={styles.winWordImage}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                    />
                  ) : (
                    <Text style={styles.winWordEmoji}>{art.emoji ?? '🌟'}</Text>
                  )}
                  <View style={styles.winWordTexts}>
                    <Text style={styles.winWord}>{level.word.toUpperCase()}</Text>
                    <Text style={styles.winWordSyllables}>{syllablesLabel}</Text>
                    <Text style={styles.winWordHint}>нажми, чтобы услышать слово</Text>
                  </View>
                </Pressable>
              </Animated.View>
              <View
                style={styles.winRating}
                accessibilityRole="text"
                accessibilityLabel={`Рейтинг уровня: ${winStars} из 4`}
              >
                {[0, 1, 2, 3].map((i) => {
                  const a = winStarAnims[i]!;
                  const earned = i < winStars;
                  return (
                    <Animated.Text
                      key={i}
                      style={[
                        styles.winRatingStar,
                        {
                          opacity: a.interpolate({
                            inputRange: [0, 1],
                            outputRange: earned ? [0, 1] : [0, 0.25],
                          }),
                          transform: [{ scale: a }],
                        },
                      ]}
                    >
                      {i === 3 ? '🌟' : '⭐'}
                    </Animated.Text>
                  );
                })}
              </View>
              <Text style={styles.winTime}>
                ⏱ {formatClock(winSeconds)} · норматив {formatClock(level.timeLimitSec ?? parTimeForSize(maze.size))}
              </Text>
              {winStars === 4 ? (
                <Text style={styles.winGoal}>🌟 Золотая звезда - быстро и без поимок!</Text>
              ) : (
                <Text style={styles.winStarsHint}>
                  {winCatches > 0 ? `🐶 Пойман: ${winCatches}. ` : '🐶 Ни разу не пойман. '}
                  {winHintUsed ? '💡 Была подсказка. ' : ''}
                  🌟 Золотая звезда - быстрее норматива без поимок
                </Text>
              )}
              {/* Стих: если для слова уровня есть запись - читаем её,
                  иначе стих про букву (у остальных слов). */}
              {(() => {
                const hasWordRhyme = hasWordRhymeVoice(level.slug);
                return (
                  <Pressable
                    onPress={() => {
                      playSfx('click');
                      if (!voiceEnabled) return;
                      if (hasWordRhyme) playWordRhymeVoice(level.slug);
                      else playRhymeVoice(level.letter);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={hasWordRhyme ? `Стих про ${level.word}` : `Стих про букву ${level.letter}`}
                    style={styles.rhymeBtn}
                  >
                    <Text style={styles.rhymeBtnText}>
                      {hasWordRhyme ? `🎵 Стих про ${level.word.toLowerCase()}` : `🎵 Стих про букву ${level.letter}`}
                    </Text>
                  </Pressable>
                );
              })()}
              <Text style={styles.winStars}>
                Уровень {level.number} пройден! · {stage.icon} {stage.name}
              </Text>
              {stageJustCompleted && (
                <View style={styles.stageWinBanner} accessibilityRole="text" accessibilityLabel={`Стадия ${stageJustCompleted.name} пройдена. Наклейка ${stageJustCompleted.sticker}`}>
                  <Animated.Text style={[styles.stageWinSticker, { transform: [{ scale: winStickerScale }] }]}>
                    {stageJustCompleted.sticker}
                  </Animated.Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stageWinTitle}>Стадия «{stageJustCompleted.name}» пройдена!</Text>
                    <Text style={styles.stageWinSub}>Наклейка добавлена в альбом 🏆</Text>
                  </View>
                </View>
              )}
              {bonuses.length > 0 && bonuses.every((b) => bonusTaken[cellKey(b.cell)]) && (
                <Text style={styles.winGoal}>🎁 Все бонусы найдены!</Text>
              )}
              {secretCells.length > 0 && (
                <Text style={styles.winGoal}>
                  ✨ Секретики: {secretCells.filter((c) => secretTaken[cellKey(c)]).length} из {secretCells.length}
                </Text>
              )}
              {nightMode && lamps.length > 0 && (
                <Text style={styles.winGoal}>
                  🏮 Фонариков: {lamps.filter((l) => litLamps[cellKey(l)]).length} из {lamps.length}
                </Text>
              )}
              <BigButton
                label={`▶ Дальше: ${next.letter}`}
                a11y={`Следующий уровень ${next.letter}, слово ${next.word}`}
                onPress={() => {
                  playSfx('click');
                  router.replace({ pathname: '/maze', params: { slug: next.slug, difficulty, dog: dogEnabled ? '1' : '0', voice: voiceEnabled ? '1' : '0', hints: hintsEnabled ? '1' : '0', magnet: magnetOn ? '1' : '0', theme: themeSetting, sniff: sniffEnabled ? '1' : '0', skin: catSkin.id, free: freeOrder ? '1' : '0', night: nightMode ? '1' : '0', winter: winterMode ? '1' : '0', gate: gateOn ? '1' : '0', vibration: params.vibration ?? '1', syllable: syllableMode ? '1' : '0' } });
                }}
              />
              <Pressable
                onPress={() => { playSfx('click'); openExternal(printSheetUrl(level.slug)); }}
                accessibilityRole="link"
                accessibilityLabel="Напечатать этот лабиринт на сайте Буквоша"
                style={styles.printLink}
              >
                <Text style={styles.printLinkText}>🖨️ Напечатать этот лабиринт</Text>
              </Pressable>
              <View style={styles.winSecondaryRow}>
                <SecondaryButton
                  label="🔁 Ещё раз"
                  a11y="Пройти уровень ещё раз"
                  onPress={() => {
                    playSfx('click');
                    catchesRef.current = 0; // свежая попытка - рейтинг заново
                    pathHintUsedRef.current = false;
                    pathHintCountRef.current = 0;
                    // «Ещё раз» - тоже свежие сердечки, как и новый уровень.
                    livesRef.current = 3;
                    setLives(3);
                    resetRound('playing');
                  }}
                />
                <SecondaryButton
                  label="🔤 Все буквы"
                  a11y="Вернуться к выбору буквы"
                  onPress={() => {
                    playSfx('click');
                    if (router.canGoBack()) router.back();
                    else router.replace('/menu');
                  }}
                />
              </View>
            </View>
          </View>
        </Modal>
              {rewardToast && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rewardToast,
              {
                opacity: rewardAnim,
                transform: [
                  { translateY: rewardAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) },
                  { scale: rewardAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
                ],
              },
            ]}
          >
            <Text style={styles.rewardToastIcon}>{rewardToast.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.rewardToastTitle}>{rewardToast.title}</Text>
              <Text style={styles.rewardToastSub}>{rewardToast.sub}</Text>
            </View>
          </Animated.View>
        )}
        {/* Полёт собранной буквы к слову - поверх всего, в экранных координатах */}
        {flyLetter && <FlyLetter key={flyLetter.key} item={flyLetter} onDone={() => setFlyLetter(null)} />}
</SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  livesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 2,
    marginRight: 2,
    flexShrink: 0,
  },
  lifeHeart: {
    fontSize: 16,
  },
  bonusBadge: {
    fontSize: 15,
    marginLeft: 1,
  },
  letterChip: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  letterChipText: {
    ...TEXT_STYLES.title,
    color: APP_THEME.sloganWarm,
  },
  slotsWrap: {
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
  },
  hintChip: {
    alignSelf: 'center',
    backgroundColor: APP_THEME.accentOrange,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    marginBottom: SIZES.paddingXs,
    ...SIZES.shadowMd,
  },
  hintText: {
    color: APP_THEME.textOnColor,
    fontWeight: 'bold',
    fontSize: 14,
  },
  guideChip: {
    alignSelf: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    marginBottom: SIZES.paddingXs,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowMd,
  },
  guideText: {
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
  boardRow: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingSm,
  },
  boardBox: {
    position: 'relative',
    borderRadius: SIZES.radiusLg,
    overflow: 'hidden',
  },
  boardFrame: {
    position: 'absolute',
    left: -3,
    top: -3,
    right: -3,
    bottom: -3,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusLg + 3,
  },
  comboChip: {
    position: 'absolute',
    left: 8,
    top: 8,
    backgroundColor: APP_THEME.accentOrange,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.surface,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: 6,
    ...SIZES.shadowMd,
  },
  comboText: {
    color: APP_THEME.textOnColor,
    fontWeight: '800',
    fontSize: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    paddingBottom: SIZES.paddingXs,
  },
  toolBtn: {
    width: 64,
    minHeight: 56,
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    ...SIZES.shadowSm,
  },
  toolBtnUsed: {
    opacity: 0.45,
    borderColor: APP_THEME.textMuted,
  },
  toolIcon: {
    fontSize: 20,
    lineHeight: 24,
  },
  toolLabel: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 11,
    marginTop: 1,
  },
  slotsRow: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingSm,
    paddingBottom: SIZES.paddingXs,
    minHeight: 34,
    justifyContent: 'center',
  },
  pauseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    flexShrink: 0,
  },
  pauseBtnText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 15,
  },
  pauseEmoji: {
    fontSize: 44,
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
  overlayBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.overlaySoft,
    padding: SIZES.paddingMd,
  },
  overlayCard: {
    alignItems: 'center',
    maxWidth: 340,
    width: '100%',
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  readyStage: {
    marginTop: SIZES.paddingSm,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  readyStageText: {
    color: APP_THEME.goldTextDark,
    fontWeight: '800',
    fontSize: 12,
    textAlign: 'center',
  },
  readyDaily: {
    color: APP_THEME.accentBlueDark,
    fontWeight: '800',
    fontSize: 12,
  },
  readyWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    marginTop: SIZES.paddingSm,
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.paddingSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  readyWordImage: {
    width: 64,
    height: 64,
  },
  readyWordEmoji: {
    fontSize: 48,
    width: 64,
    textAlign: 'center',
  },
  readyHint: {
    color: APP_THEME.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  readyRiddle: {
    color: APP_THEME.textMuted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  readySyllables: {
    color: APP_THEME.accentBlueDark,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 2,
  },
  overlayTitle: {
    ...TEXT_STYLES.title,
    fontSize: 17,
    textAlign: 'center',
    marginTop: SIZES.paddingSm,
  },
  missionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
    marginBottom: SIZES.paddingSm,
  },
  missionStep: {
    alignItems: 'center',
    minWidth: 78,
    maxWidth: 110,
  },
  missionIcon: {
    fontSize: 24,
  },
  missionText: {
    color: APP_THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
  },
  readyBonus: {
    color: APP_THEME.accentBlueDark,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: SIZES.paddingMd,
    fontWeight: '700',
  },
  caughtDogEmoji: {
    fontSize: 64,
    lineHeight: 72,
    textAlign: 'center',
  },
  caughtText: {
    color: APP_THEME.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: SIZES.paddingSm,
    marginBottom: SIZES.paddingSm,
  },
  caughtTip: {
    color: APP_THEME.accentBlueDark,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: SIZES.paddingMd,
  },
  restartHint: {
    color: APP_THEME.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  winCard: {
    alignItems: 'center',
    maxWidth: 380,
    width: '100%',
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  winEmoji: {
    fontSize: 44,
  },
  winTitle: {
    ...TEXT_STYLES.title,
    fontSize: 24,
    marginTop: SIZES.paddingXs,
  },
  winWordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    alignSelf: 'stretch',
    marginTop: SIZES.paddingMd,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingMd,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    // Лёгкий «полароид»: карточка слова чуть повёрнута, как фотография.
    transform: [{ rotate: '-2deg' }],
    ...SIZES.shadowMd,
  },
  winWordImage: {
    width: 72,
    height: 72,
  },
  winWordEmoji: {
    fontSize: 52,
    width: 72,
    textAlign: 'center',
  },
  winWordTexts: {
    flex: 1,
  },
  winWord: {
    ...TEXT_STYLES.title,
    fontSize: 30,
    color: APP_THEME.accentBlueDark,
  },
  winWordHint: {
    color: APP_THEME.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  winWordSyllables: {
    color: APP_THEME.accentBlueDark,
    fontWeight: '800',
    fontSize: 15,
    marginTop: 2,
    letterSpacing: 1,
  },
  winStars: {
    color: APP_THEME.goldTextDark,
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: SIZES.paddingSm,
    marginBottom: SIZES.paddingLg,
  },
  stageWinBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    padding: SIZES.paddingMd,
    marginTop: -SIZES.paddingSm,
    marginBottom: SIZES.paddingMd,
  },
  stageWinSticker: {
    fontSize: 38,
  },
  stageWinTitle: {
    color: APP_THEME.goldTextDark,
    fontWeight: '800',
    fontSize: 14,
  },
  stageWinSub: {
    color: APP_THEME.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  winRating: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
    marginTop: SIZES.paddingMd,
  },
  winRatingStar: {
    fontSize: 26,
  },
  winTime: {
    color: APP_THEME.goldTextDark,
    fontSize: 14,
    fontWeight: '700',
    marginTop: SIZES.paddingXs,
  },
  winGoal: {
    // Тёмно-синий на белом (4.88:1): зелёный accentGreen по карточке не проходил.
    color: APP_THEME.accentBlueDark,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  winStarsHint: {
    color: APP_THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    maxWidth: 320,
    marginTop: 2,
  },
  wordGateCard: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    padding: SIZES.paddingXl,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  wordGateTitle: {
    ...TEXT_STYLES.title,
    fontSize: 20,
    textAlign: 'center',
    color: APP_THEME.textPrimary,
  },
  wordGateWordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    minHeight: 44,
    paddingHorizontal: SIZES.paddingLg,
    marginTop: SIZES.paddingSm,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  wordGateWord: {
    fontSize: 22,
    fontWeight: '800',
    color: APP_THEME.accentBlueDark,
    letterSpacing: 1,
  },
  wordGateSpeaker: {
    fontSize: 18,
  },
  wordGateOptions: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  wordGateOption: {
    width: 112,
    minHeight: 132,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingSm,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  wordGateOptionWrong: {
    opacity: 0.35,
  },
  wordGateImg: {
    width: 78,
    height: 78,
  },
  wordGateEmoji: {
    fontSize: 58,
  },
  wordGateOptionWord: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  wordGateHint: {
    marginTop: SIZES.paddingMd,
    fontSize: 12,
    fontWeight: '700',
    color: APP_THEME.textMuted,
    textAlign: 'center',
  },
  winSecondaryRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingSm,
    alignSelf: 'stretch',
  },
  rhymeBtn: {
    minHeight: 44,
    marginTop: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentViolet,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhymeBtnText: {
    color: APP_THEME.accentViolet,
    fontWeight: '800',
    fontSize: 14,
  },
  printLink: {
    minHeight: 44,
    paddingHorizontal: SIZES.paddingMd,
    alignItems: 'center',
    justifyContent: 'center',
  },
  printLinkText: {
    color: APP_THEME.accentBlueDark,
    fontWeight: '800',
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  rewardToast: {
    position: 'absolute',
    top: 18,
    left: 16,
    right: 16,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    ...SIZES.shadowLg,
  },
  rewardToastIcon: { fontSize: 34 },
  rewardToastTitle: { color: APP_THEME.textPrimary, fontWeight: 'bold', fontSize: 16 },
  rewardToastSub: { color: APP_THEME.textSecondary, fontSize: 12, marginTop: 2 },
});

