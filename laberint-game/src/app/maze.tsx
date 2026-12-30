import { createPawTrail, waterContact } from '../utils/footprints';
import ControlPicker, { directions } from '../components/maze/ControlPicker';
import DrawnPath, { type InkHandle } from '../components/maze/DrawnPath';
import { useMazeControls } from '../hooks/useMazeControls';
import { BadgeIcon, BadgeLabel, TipLabel } from '../components/BadgeIcon';
import { Puddles } from '../components/maze/RoundWeather';
import { puddleSpots, roundWeather } from '../utils/roundWeather';
import LightButton from '../components/maze/LightButton';
import { lightParams, nearLamp, nightChoice, rememberLight } from '../utils/night';
import { recordJourneyWin } from '../utils/journey';
import ContinueModal from '../components/ContinueModal';
import { ymGameStart, ymGameWin, ymReachGoal } from '../utils/metrikaGame';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ThumbStick, { StickToggle } from '../components/maze/ThumbStick';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { haptic, setHapticsEnabled } from '../utils/haptics';
import Svg, {
  Circle,
  G,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import GradientBackground from '../components/GradientBackground';
import MazeCat, { PawTrail } from '../components/maze/MazeCat';
import CatAura from '../components/maze/CatAura';
import ToyIcon, { type ToyKind } from '../components/maze/ToyIcon';
import { worldField, worldSecrets, WORLD_HINT, tunnelExit, terrainSpeed, type Tile } from '../utils/worldPlay';
import WorldTiles, { WorldIcon } from '../components/maze/WorldTiles';
import MechanismGate from '../components/maze/MechanismGate';
import { prepareMechanism, passageGuide, passageMessages, type Mechanism } from '../utils/mazeMechanism';
import MazeBoardArt from '../components/maze/MazeBoardArt';
import AdventureSprite from '../components/maze/AdventureSprite';
import CollectBurst from '../components/maze/CollectBurst';
import WordSlots from '../components/maze/WordSlots';
import { BigButton } from '../components/maze/MazeButtons';
import FlyLetter, { type FlyLetterItem } from '../components/maze/FlyLetter';
import GoldGlow from '../components/maze/GoldGlow';
import BonusPickup, { type BonusKind } from '../components/maze/BonusPickup';
import StarCell from '../components/maze/StarCell';
import DogBeam from '../components/maze/DogBeam';
import DogView, { DogSignal } from '../components/maze/DogView';
import ThrownBone from '../components/maze/ThrownBone';
import HideBox from '../components/maze/HideBox';
import { pickHideBox, puppyRest, type PuppyRest } from '../utils/puppyRest';
import { JumpTargets, JumpControls } from '../components/maze/JumpTargets';
import MazeViewport, { MapToggle } from '../components/maze/MazeViewport';
import { cameraLead, mazeLayout } from '../utils/mazeLayout';
import MiniMap from '../components/maze/MiniMap';
import PortalCell from '../components/maze/PortalCell';
import NightLayer from '../components/maze/NightLayer';
import Snowfall from '../components/maze/Snowfall';
import ThemeMotes from '../components/maze/ThemeMotes';
import WordGateModal from '../components/maze/WordGateModal';
import PauseOverlay from '../components/maze/PauseOverlay';
import WinCard from '../components/maze/WinCard';
import PlayIcon from '../components/maze/PlayIcon';
import WorldFinale, { FINALE_TITLES } from '../components/maze/WorldFinale';
import { ListeningStop } from '../components/maze/ListeningStop';
import { PRACTICE_KEY, PRACTICE_SWITCH, readPractice, type Practice } from '../utils/practice';
import MazeHud from '../components/maze/MazeHud';
import { LEVELS, dailyLevel, dateKey, levelBySlug, nextLevel, STAGES, isStageComplete, stageOfLevelNumber, stageTheme, FIRST_DOG_LEVEL_NUMBER, type LevelInfo, type StageInfo } from '../data/levels';
import { catSkinById } from '../data/catSkins';
import { AWARD_META } from '../data/awards';
import { riddleFor } from '../data/riddles';
import { SECRET_WORDS, secretWordsUnlocked } from '../data/secretWords';
import { WORD_ART } from '../data/wordImages';
import { WORD_DECOR } from '../data/levelDecor';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import {
  buildLevel,
  CAT_BODY_RADIUS,
  jumpOptions,
  CAT_JUMP_MS,
  gridWidth,
  deadEnds,
  decorCells,
  DOG_ALERT_MS,
  DOG_BEAM_RANGE,
  DOG_CATCH_DISTANCE,
  DOG_CHASE_SENSE,
  DOG_CHASE_SPEED_MULT,
  DOG_DISTRACT_MS,
  DOG_LOSE_MS,
  DOG_PATROL_SPEED,
  DOG_TIRED_REST_MS,
  farthestFreeCell,
  followPointer,
  hasLineOfSight,
  inVisionCone,
  interiorWallsPath,
  isVowel,
  normalizeAngle,
  pickLampCells,
  pickPatrolTarget,
  stepChaseStamina,
  wallSegments,
  CAT_ICE_SPEED_MULT,
  CAT_ICE_TAU_MS,
  MAGNET_GOAL_RANGE,
  MAGNET_RANGE,
  type Cell,
  type Dir,
  type MazeLevel,
  type Point,
} from '../utils/mazeEngine';
import { afterStep, boardPoint, cornerTap, handling, rampSpeed, steeringTarget, swipeTurn, tracePath, pointControl, pressDirection, releaseDirection, type BoardDrag, type CatControl } from '../utils/catControl';
import { ChoosePower, PowerButton, PowerIcon } from '../components/maze/PowerKit';
import { BAY_STARS, CROSSINGS, GEMS, readBayStars } from '../data/islands';
import { echoCell, hearJump, powers, type Cast, type Power } from '../utils/roundPower';
import { dogAssist, pickDiversion, dogNature, canTagCat, pursueDogTrail, sniffPrint, stepDogRoute, type DogRoute } from '../utils/dogBrain';
import { useTimers } from '../hooks/useTimers';
import { playSfx } from '../utils/sounds';
import { playChase, playRoundMusic } from '../utils/musicPlayer';
import { softenMusic, stopAllSounds } from '../utils/audioEngine';
import { playLetterVoice, playWordVoice, playVictoryVoice, playMission, playHintVoice, playIncompleteVoice, playSyllableVoice, stopVoicePlayback } from '../utils/voice';
import { splitSyllables } from '../utils/wordMazeEngine';
import { markCompleted, markDailyDone, bumpDailyStreak, bumpBonusFishTotal, bumpBonusShieldTotal, bumpSecretTotal, grantAward, loadCompleted, loadStars, loadDailyStreak, loadSecretTotal, loadBonusFishTotal, loadBonusShieldTotal, saveBestTime, saveStarBest, type Difficulty, type AwardId } from '../utils/storage';
import { ratingStarsWithTime, parTimeForSize } from '../utils/rating';
import { lightDecorNeeded, useReduceMotion } from '../utils/motion';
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
// при зажатой кнопке, палец - пока ведёт (PanResponder). Движение свободное,
// не по клеткам: небольшое отставание и плавное скольжение вдоль стен,
// сквозь стены кот не проходит. Стрелки/WASD остаются бонусом клавиатуры.
//
// Оформление: стены - диагональный градиент «переливания»; рамка поля
// скруглена (единый радиус с карточкой - без «разнобоя углов»); на фоне
// поля - полупрозрачная картинка слова из азбуки (ватермарка) и
// деревья-декор в клетках вне дорожки.
//
// Пёсик (с буквы Е) выбегает при первой собранной букве. Два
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

type Phase = 'ready' | 'playing' | 'won' | 'caught' | 'gate' | 'finale';

const STICK_KEY = '@laberint_joystick';
const worldEmblem = { meadow: 'butterfly', forest: 'firefly', space: 'asteroid', castle: 'lever', winter: 'drift', candy: 'spring' } satisfies Record<string, Tile>;
const cellKey = (c: Cell) => `${c.x},${c.y}`;

// Метаданные наград живут в data/awards.ts - та же полка показывается в альбоме.

// Вибрация - общая настройка из utils/haptics (на вебе тихий no-op).

/** Мягкая кнопка-инструмент под полем: иконка + короткая подпись. */
function ToolButton({
  icon,
  label,
  count,
  a11y,
  onPress,
  disabled = false,
  tone,
}: {
  icon: ToyKind;
  label: string;
  count?: number;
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
      accessibilityLabel={count ? a11y + ", осталось " + count : a11y}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.toolBtn,
        { borderColor: tone },
        disabled && styles.toolBtnUsed,
        { transform: [{ scale: pressed && !disabled ? 0.92 : 1 }] },
      ]}
    >
      <ToyIcon kind={icon} size={27} />
      <Text style={styles.toolLabel} numberOfLines={1}>{label}</Text>
      {!!count && <View style={styles.counter}><Text style={styles.countText}>{count}</Text></View>}
    </Pressable>
  );
}

export default function MazeScreen() {
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const lightDecor = reduceMotion || lightDecorNeeded();
  const { schedule, clearAll } = useTimers();

  // ─── Уровень ────────────────────────────────────────────
  const params = useLocalSearchParams<{ slug?: string; bay?: string; difficulty?: string; dog?: string; voice?: string; hints?: string; magnet?: string; theme?: string; sniff?: string; skin?: string; free?: string; night?: string; cycle?: string; winter?: string; gate?: string; vibration?: string; syllable?: string }>();
  const difficulty: Difficulty = params.difficulty === 'easy' ? 'easy' : 'medium';
  const isEasy = difficulty === 'easy';
  const dogEnabled = params.dog !== '0';
  const voiceEnabled = params.voice !== '0';
  const vibrationEnabled = params.vibration !== '0';
  // Настройка применяется эффектом, а не в теле рендера: setState-подобный
  // вызов при рендере - побочный эффект (и источник «потерянных» настроек).
  useEffect(() => {
    setHapticsEnabled(vibrationEnabled);
  }, [vibrationEnabled]);
  const hintsEnabled = params.hints !== '0';
  const magnetOn = params.magnet !== '0';
  const sniffEnabled = params.sniff !== '0';
  /** Свободный порядок (для малышей): любая не собранная буква принимается. */
  const freeOrder = params.free === '1';
  /** Ночной режим: темнота, фонарик у кота и зажигаемые фонарики. */
  const [selectedLight, setSelectedLight] = useState<boolean | null>(null);
  const nightMode = selectedLight ?? (params.night === '1');
  /** Зимнее событие: снегопад, ледяная тема и снежные следы. */
  const winterMode = params.winter === '1';
  /** Чтение по слогам: собранный слог звучит записью целиком. */
  const syllableMode = params.syllable === '1';
  /** «Ворота-картинка»: у звезды выбираем картинку к собранному слову. */
  const [practice, setPractice] = useState<Practice | null>(null);
  const [listening, setListening] = useState(false);
  const practised = useRef(false);
  const finaleStart = useRef(0);
  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet([PRACTICE_KEY, PRACTICE_SWITCH]).then(rows => {
      if (active && rows[1]?.[1] !== '0') setPractice(readPractice(rows[0]?.[1] ?? null));
    }).catch(() => {});
    return () => { active = false; };
  }, []);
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
  const secret = params.bay === '1' && CROSSINGS[stage.index]?.slug === level.slug;
  const bayName = secret ? GEMS[stage.index] : undefined;
  const hasFinale = !secret && level.number % 6 === 0;
  const dogOn = level.hasDog && dogEnabled;
  // Палитра темы поля - токены из theme.ts (MAZE_THEMES), hex в экране нет.
  const meadow = themeSetting === 'auto' && !winterMode && stage.index === 0;
  const themePalette = MAZE_THEMES[meadow ? 'forest' : mazeTheme];
  // Выбор только при входе на уровень, поворот экрана не меняет стены.
  const portraitNow = r.isMobilePhone && r.height > r.width;
  const [portrait, setPortrait] = useState(portraitNow);
  const [phoneWide, setPhoneWide] = useState(r.isMobilePhone && !portraitNow);
  const baseMaze: MazeLevel = useMemo(
    () => buildLevel(level.letter, level.word, { difficulty, portrait, phoneWide, secret }),
    [level, difficulty, portrait, phoneWide, secret],
  );
  const columns = gridWidth(baseMaze);
  const landscape = meadow ? 'meadow' : mazeTheme;
  const nature = dogNature(landscape);
  const dogAlertMs = (isEasy ? 1800 : DOG_ALERT_MS) * nature.warning;
  const dogLoseMs = (isEasy ? 2600 : DOG_LOSE_MS) * nature.memory;
  const dogChaseSense = isEasy ? 5.0 : DOG_CHASE_SENSE;
  const dogCatchDist = isEasy ? 0.48 : DOG_CATCH_DISTANCE;
  const dogChaseMult = isEasy ? 1.45 : DOG_CHASE_SPEED_MULT;
  const dogPatrolSpeed = (isEasy ? 1.0 : DOG_PATROL_SPEED) * nature.pace;
  // Предметы и тупики привязаны к исходному полю. Меняется только проходимость.
  const { mechanism, terrain, shelter } = useMemo(() => {
    const field = prepareMechanism(baseMaze, worldField(baseMaze, landscape, level.number), landscape);
    // В узкой сетке декор и фонарики могут занять все оставшиеся клетки.
    const box = dogOn ? pickHideBox(baseMaze, field.terrain.reserved) : null;
    if (box) field.terrain.reserved.add(cellKey(box));
    return { ...field, shelter: box };
  }, [baseMaze, landscape, level.number, dogOn]);
  const shelterKey = shelter && cellKey(shelter);
  const [unlocked, setUnlocked] = useState<Mechanism | null>(null);
  const passageOpen = !!mechanism && mechanism === unlocked;
  const maze = passageOpen ? mechanism.opened : baseMaze;
  const interior = useMemo(() => interiorWallsPath(maze.size, maze.vw, maze.hw), [maze]);
  const portals = terrain.gates;
  const iceLanes = terrain.ice;
  const [discovered, setDiscovered] = useState<Set<string>>(() => new Set());
  const discoveries = useRef(discovered);
  const [hidden, setHidden] = useState<'box' | 'grass' | false>(false);
  const initialJumps = landscape === 'space' ? 2 : 1;
  const decor = useMemo(
    () => decorCells(baseMaze, level.letter, level.word, meadow ? 'forest' : mazeTheme, WORD_DECOR[level.slug]).filter(d => !terrain.reserved.has(cellKey(d.cell))),
    [baseMaze, level, mazeTheme, meadow, terrain],
  );
  const art = WORD_ART[level.slug] ?? {};
  const bonuses = useMemo(() => {
    const occupied = new Set<string>([
      ...terrain.reserved,
      cellKey(baseMaze.start),
      cellKey(baseMaze.finish),
      ...baseMaze.letterCells.map(cellKey),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    const free: Cell[] = [];
    for (let y = 1; y < baseMaze.size - 1; y++) {
      for (let x = 1; x < columns - 1; x++) {
        const k = cellKey({ x, y });
        if (!occupied.has(k)) free.push({ x, y });
      }
    }
    // deterministic pick, четыре разных вида бонусов
    const kinds: BonusKind[] = dogOn ? ['fish', 'shield', 'freeze', 'slow'] : ['fish', 'jump'];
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
  }, [columns, decor, dogOn, level.number, baseMaze, terrain]);

  /**
   * Секретики: 1–2 тупика вне дорожки, букв и бонусов. Награда за
   * исследование - ребёнок учится заглядывать в тупики, а не бояться их.
   */
  const secretCells = useMemo(() => {
    const occupied = new Set<string>([
      ...terrain.reserved,
      cellKey(baseMaze.start),
      cellKey(baseMaze.finish),
      ...baseMaze.letterCells.map(cellKey),
      ...bonuses.map((b) => cellKey(b.cell)),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    const ends = deadEnds(baseMaze).filter((c) => !occupied.has(cellKey(c)));
    const count = Math.min(2, 1 + (level.number % 2), ends.length);
    const out: Cell[] = [];
    for (let i = 0; i < count; i++) {
      const c = ends[Math.floor(((i + 0.5) * ends.length) / count)];
      if (c && !out.some((o) => o.x === c.x && o.y === c.y)) out.push(c);
    }
    return out;
  }, [bonuses, decor, level.number, baseMaze, terrain]);

  /**
   * Фонарики ночного режима: зажжённые тапом светят постоянно и
   * открывают часть лабиринта. Расстановка детерминирована уровнем.
   */
  const lamps = useMemo(() => {
    // Смена света на карточке задания не меняет позиции фонарей.
    const avoid = new Set<string>([
      ...terrain.reserved,
      cellKey(baseMaze.start),
      cellKey(baseMaze.finish),
      ...baseMaze.letterCells.map(cellKey),
      ...bonuses.map((b) => cellKey(b.cell)),
      ...secretCells.map(cellKey),
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    let seed = level.number * 104729 + 7;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return pickLampCells(baseMaze, avoid, Math.max(3, Math.round(baseMaze.size * 0.6)), rng);
  }, [bonuses, decor, level.number, baseMaze, secretCells, terrain]);

  /** Клетки льда одной сеткой: кадр спрашивает «под котом лёд?» за O(1). */
  const iceCells = useMemo(() => {
    const set = new Set<string>();
    for (const lane of iceLanes) for (const c of lane) set.add(cellKey(c));
    return set;
  }, [iceLanes]);

  /**
   * «Два маршрута»: буквы-обманки в тупиках (режим «Задания»). Они не из
   * слова - ребёнок учится не хватать всё блестящее. Касание обманки рвёт
   * комбо и показывает мягкую подсказку, но не отнимает жизнь.
   */
  const decoyCells = useMemo<{ cell: Cell; letter: string }[]>(() => {
    if (!gateOn) return [];
    const occupied = new Set<string>([
      ...terrain.reserved,
      cellKey(baseMaze.start),
      cellKey(baseMaze.finish),
      ...baseMaze.letterCells.map(cellKey),
      ...bonuses.map((b) => cellKey(b.cell)),
      ...secretCells.map(cellKey),
      ...lamps.map(cellKey),
      ...iceCells,
      ...decor.map((d) => cellKey(d.cell)),
    ]);
    const ends = deadEnds(baseMaze).filter((c) => !occupied.has(cellKey(c)));
    const pool = ['Ж', 'Ш', 'Ф', 'Ц', 'Ч', 'Щ', 'Ы', 'Э'];
    const out: { cell: Cell; letter: string }[] = [];
    for (let i = 0; i < Math.min(2, ends.length); i++) {
      const c = ends[Math.floor(((i + 0.5) * ends.length) / 2)]!;
      if (out.some((o) => o.cell.x === c.x && o.cell.y === c.y)) continue;
      out.push({ cell: c, letter: pool[(level.number * 3 + i * 5) % pool.length]! });
    }
    return out;
  }, [bonuses, decor, gateOn, iceCells, lamps, level.number, baseMaze, secretCells, terrain]);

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
  const weather = roundWeather(landscape, level.number, nightMode, collectedCount * 2 >= level.word.length);
  const puddles = useMemo(() => {
    if (roundWeather(landscape, level.number, nightMode, false) !== 'rain') return [];
    return puddleSpots(baseMaze.path, new Set([
      ...baseMaze.letterCells.map(cellKey), ...terrain.reserved, ...lamps.map(cellKey), ...secretCells.map(cellKey),
      ...decor.map(d => cellKey(d.cell)), ...decoyCells.map(d => cellKey(d.cell)), ...bonuses.map(b => cellKey(b.cell)),
    ]), columns, baseMaze.size);
  }, [landscape, level.number, nightMode, baseMaze, terrain, lamps, secretCells, decor, decoyCells, bonuses, columns]);
  const [lives, setLives] = useState(3);
  const livesRef = useRef(3);
  const collectedCountRef = useRef(0);
  /** Свободный порядок: какие именно буквы уже собраны. */
  const [collectedFlags, setCollectedFlags] = useState<boolean[]>(() =>
    level.word.split('').map(() => false),
  );
  const lastLetter = useRef<Cell | undefined>(undefined);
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
  const dogLastSeenRef = useRef<Point>({ x: 0.5, y: 0.5 });
  const dogRouteRef = useRef<DogRoute | null>(null);
  /** Звук «заметил» проигрывается один раз за вспышку подозрения. */
  const dogHintRef = useRef(false);
  /** Пауза «устал» после потери кота - маленькая награда игроку. */
  const dogRestRef = useRef(0);
  const napIn = useRef(11000);
  const interest = useRef<{ at: Point; ms: number; kind: 'sound' | 'paw' } | null>(null);
  const sniffCooldown = useRef(0);
  const [investigating, setInvestigating] = useState<'sound' | 'paw' | false>(false);
  const [power, setPower] = useState<Power>('magnet');
  const cast = useRef<Cast | null>(null);
  const [powerSpent, setPowerSpent] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const footsteps = useRef<Cell[]>([]);
  const [doubleAt, setDoubleAt] = useState<Cell | null>(null);
  const doubleRef = useRef<Cell | null>(null);
  const activePower = secondsLeft > 0 ? power : null;
  /** Сколько длится текущая погоня: после лимита пёс выдыхается. */
  const dogChaseMsRef = useRef(0);
  /** Брошенная кость: позиция, таймер «ест» и флаг использования. */
  const [bonePos, setBonePos] = useState<(Point & { from: Point }) | null>(null);
  const [flight] = useState(() => ({ elapsed: 0, progress: new Animated.Value(0) }));
  const bonePosRef = useRef<Point | null>(null);
  const boneEatLeftRef = useRef(0);
  const [boneUsed, setBoneUsed] = useState(false);
  const boneUsedRef = useRef(false);
  /** Прыжок кота: один заряд на старте, ещё можно найти на поле. */
  const [jumps, setJumps] = useState<number>(initialJumps);
  const jumpsRef = useRef<number>(initialJumps);
  const earnJump = useCallback(() => {
    jumpsRef.current++;
    setJumps(jumpsRef.current);
  }, []);
  const [aim, setAim] = useState<Cell | null>(null);
  const jumpRef = useRef<{ from: Point; to: Cell; elapsed: number } | null>(null);
  const jumpLift = useRef(new Animated.Value(0)).current;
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
  /** Лучшее время уровня: рекорд (новый или прежний) для карточки победы. */
  const [winBest, setWinBest] = useState<{ seconds: number; isNew: boolean } | null>(null);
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
  /** Ближайшие повороты в клетках. Тап хранится отдельно от движения камеры. */
  const pointerRef = useRef<CatControl | null>(null);
  const dragRef = useRef<BoardDrag | null>(null);
  const { controls, chooseControls } = useMazeControls();
  const drawing = controls.mode === 'draw';
  const swiping = controls.mode === 'swipe';
  const ink = useRef<InkHandle>(null);
  const inMotionMs = useRef(0);
  const lastStepAtRef = useRef(0);
  const splashAt = useRef(0);
  const lastBonkRef = useRef(0);
  const lastStarHintRef = useRef(0);
  /** Пёсик уже выбегал с последнего (ре)старта/поимки - ждёт следующую букву. */
  const dogSpawnedRef = useRef(false);
  /** Весь лабиринт, включая скрытую часть при движении камеры. */
  const boardRef = useRef<View | null>(null);
  // Смена стены не должна сбрасывать удерживаемый джойстик или жест на поле.
  const inputGrid = useRef(maze);
  useEffect(() => { inputGrid.current = maze; }, [maze]);
  const acceptSample = useCallback((drag: BoardDrag, sample: Point) => {
    const grid = inputGrid.current;
    const prev = drag.lastSample;
    if (sample.x === prev?.x && sample.y === prev.y) return;
    drag.lastSample = sample;
    const at = catPosRef.current;
    if (drawing) {
      if (prev && Math.floor(sample.x) === Math.floor(prev.x) && Math.floor(sample.y) === Math.floor(prev.y)) return;
      pointerRef.current = null;
      drag.trace = tracePath(grid, at, drag.trace, sample);
      ink.current?.update(drag.trace);
      return;
    }
    const previous = pointerRef.current;
    // Быстрый диагональный жест иногда пропускает клетку на повороте.
    const simple = !drag.dragging || !previous || previous.points.length < 2;
    pointerRef.current = (simple ? cornerTap(grid, at, sample, drag.dragging) : null)
      ?? pointControl(previous, at, sample, grid.size, drag.dragging, columns);
  }, [columns, drawing]);
  const readDrag = useCallback((drag: BoardDrag) => {
    if (swiping) return;
    const grid = inputGrid.current;
    const rect = boardRef.current?.getBoundingClientRect?.();
    const sample = rect && boardPoint(drag.screen, rect, grid.size, columns);
    if (!sample) {
      drag.lastSample = undefined;
      pointerRef.current = null;
      return;
    }
    acceptSample(drag, sample);
  }, [acceptSample, columns, swiping]);

  const [dogActive, setDogActive] = useState(false);
  const dogActiveRef = useRef(false);
  const setDogActiveBoth = useCallback((on: boolean) => {
    dogActiveRef.current = on;
    setDogActive(on);
  }, []);

  /** Пёсик отдыхает после погони (😴, без луча) - ребёнку проще уйти. */
  const [restMode, setRestMode] = useState<PuppyRest>('awake');
  const dogResting = restMode !== 'awake';
  const dogRestingRef = useRef<PuppyRest>('awake');
  const setDogRestingBoth = useCallback((on: boolean) => {
    const mode = !on ? 'awake' : bonePosRef.current ? 'asleep' : puppyRest(dogRestRef.current);
    if (dogRestingRef.current === mode) return;
    dogRestingRef.current = mode;
    setRestMode(mode);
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
  const showPickup = useCallback((at: Cell, color: string) => {
    const burst = { x: at.x, y: at.y, key: Date.now(), color };
    setCollectBurst(burst);
    // В быстрой серии предыдущая искорка не гасит следующую улыбку.
    schedule(() => setCollectBurst(current => current === burst ? null : current), 750);
  }, [schedule]);
  const hintOpacity = useRef(new Animated.Value(0)).current;
  const targetPulse = useRef(new Animated.Value(0)).current;
  const [hintVisible, setHintVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [guideFrom, setGuideFrom] = useState<Cell | null>(null);
  const targetCell = currentIdx >= 0 ? maze.letterCells[currentIdx] : maze.finish;
  const routeTo = useCallback((from: Cell, to: Cell) => passageGuide(maze, from, to, portals), [maze, portals]);
  const hintPath = useMemo(() => guideFrom && targetCell ? routeTo(guideFrom, targetCell) : null,
    [guideFrom, routeTo, targetCell]);
  const [walking, setWalking] = useState(false);
  const walkingRef = useRef(false);
  const heading = useRef({ x: 0, y: 0 });
  /** Золотая дорожка к звезде после последней собранной буквы. */
  const [goalPath, setGoalPath] = useState<Cell[] | null>(null);
  const [trail] = useState(createPawTrail);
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
  const segments = useMemo(() => wallSegments(maze), [maze]);
  const lampsAt = useCallback((pos: Point) => {
    const visible: Record<string, boolean> = {};
    for (const l of lamps) {
      if (nearLamp(pos, l) && hasLineOfSight(segments, pos, { x: l.x + 0.5, y: l.y + 0.5 })) visible[cellKey(l)] = true;
    }
    return visible;
  }, [lamps, segments]);
  const [lampVisible, setLampVisible] = useState(() => lampsAt(catPosRef.current));
  const lampVisibleRef = useRef(lampVisible);
  useEffect(() => {
    dogRouteRef.current = null;
    if (nightMode) {
      lampVisibleRef.current = lampsAt(catPosRef.current);
      setLampVisible(lampVisibleRef.current);
    }
    if (passageOpen) {
      const current = catRef.current;
      setGoalPath(old => old ? routeTo(current, maze.finish) : null);
    }
  }, [lampsAt, maze, nightMode, passageOpen, routeTo]);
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
  // Заряд «Нюха» расходуется на шагах, не по таймеру.
  const [sniff, setSniff] = useState<{ from: Cell; steps: number } | null>(null);
  const sniffHints = useMemo(() => {
    if (!sniff || !targetCell) return [];
    return routeTo(sniff.from, targetCell).slice(1, 4)
      .filter(c => c.x !== targetCell.x || c.y !== targetCell.y);
  }, [routeTo, sniff, targetCell]);
  /** Вспышка комбо «x2 🔥» после быстрого сбора букв. */
  const [comboFlash, setComboFlash] = useState<{ value: number; key: number } | null>(null);
  const comboRef = useRef(0);
  const lastLetterAtRef = useRef(0);
  const comboAnim = useRef(new Animated.Value(0)).current;
  /** «Пружинка» кота при сборе буквы. */
  const catPop = useRef(new Animated.Value(1)).current;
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

  const low = r.height <= 480 && r.width >= 500;
  const [stick, setStick] = useState(false);
  const preferenceChanged = useRef(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STICK_KEY).then(value => {
      if (active && !preferenceChanged.current) setStick(value === '1');
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const withStick = stick && r.isMobilePhone;
  const pauseStart = useRef(0);
  const joystickDir = useRef<Dir | null>(null);
  const steer = useCallback((dir: Dir | null) => {
    const old = joystickDir.current;
    joystickDir.current = dir;
    if (phaseRef.current !== 'playing' || jumpRef.current || pauseStart.current) return;
    if (old) pointerRef.current = releaseDirection(pointerRef.current, catPosRef.current, old);
    if (!dir) return;
    dragRef.current = null;
    ink.current?.update(null);
    pointerRef.current = pressDirection(inputGrid.current, pointerRef.current, catPosRef.current, dir);
  }, []);
  const updateSwipe = useCallback((drag: BoardDrag, screen: Point) => {
    const next = swipeTurn(drag, screen, controls.sensitivity);
    if (drag.dir === next) return;
    const old = drag.dir;
    drag.dir = next;
    if (old) pointerRef.current = releaseDirection(pointerRef.current, catPosRef.current, old);
    joystickDir.current = next;
    if (next) pointerRef.current = pressDirection(inputGrid.current, pointerRef.current, catPosRef.current, next);
  }, [controls.sensitivity]);

  const finishGesture = useCallback(() => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (drag.dir) {
      joystickDir.current = null;
      pointerRef.current = releaseDirection(pointerRef.current, catPosRef.current, drag.dir);
    }
    if (drag.trace) {
      const points = drag.trace.slice(1);
      pointerRef.current = points.length ? { source: 'path', points } : null;
      if (!points.length) ink.current?.update(null);
    }
  }, []);
  const clearInput = useCallback(() => {
    dragRef.current = null;
    pointerRef.current = null;
    joystickDir.current = null;
    inMotionMs.current = 0;
  }, []);
  const camera = useRef(new Animated.ValueXY()).current;
  const lead = useRef({ x: 0, y: 0 });
  const [overview, setOverview] = useState(false);
  const enterCard = useCallback((view: View | null) => {
    if (!view || Platform.OS !== 'web' || reduceMotion) return;
    (view as unknown as HTMLElement).animate?.([
      { opacity: 0.35, transform: 'translateY(16px) scale(.96)' },
      { opacity: 1, transform: 'translateY(0px) scale(1)' },
    ], { duration: 300, easing: 'cubic-bezier(.15,.83,.3,1)' });
  }, [reduceMotion]);
  const topBarH = Math.max(50, r.s(48));
  // На узких экранах слоты слова переезжают во вторую строку: в одну
  // строку с сердцами и кнопками длинное слово («Черепаха», 8 слотов)
  // не влезает - кнопки занимают ~300 px, слоты ещё ~270 px.
  const slotsInline = r.width >= 675 || low;
  const slotsRowH = slotsInline ? 0 : 44;
  const widthAvail = r.width - (low ? (withStick ? 208 : 162) : 24);
  // Сохраняем геометрию во время появления и исчезновения подсказки.
  const heightAvail = r.height - topBarH - slotsRowH - (low ? 16 : withStick ? 172 : 124);
  const frame = mazeLayout(maze.size, widthAvail, heightAvail, r.isMobilePhone, overview, columns);
  const { side: boardSide, boardWidth, cell } = frame;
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

  // При повороте сохраняем положение в клетках, а не в старых пикселях.
  useEffect(() => {
    clearInput();
    lead.current = { x: 0, y: 0 };
    camera.setValue(lead.current);
    catAnim.setValue(centerPx(catPosRef.current));
    dogAnim.setValue(centerPx(dogPosRef.current));
    dogBeamAnim.setValue(beamPx(dogPosRef.current));
  }, [beamPx, camera, catAnim, centerPx, clearInput, dogAnim, dogBeamAnim, reduceMotion, frame.zoom]);

  const pauseGame = useCallback(() => {
    setAim(null);
    if (phaseRef.current !== 'playing' || pauseStart.current) return;
    pauseStart.current = Date.now();
    pointerRef.current = null;
    setPaused(true);
  }, []);
  const resumeGame = useCallback(() => {
    setAim(null);
    if (!pauseStart.current) return;
    const elapsed = Date.now() - pauseStart.current;
    for (const timer of [runStartedAtRef, speedBoostUntilRef, freezeUntilRef, slowUntilRef, lastLetterAtRef]) {
      if (timer.current) timer.current += elapsed;
    }
    pauseStart.current = 0;
    pointerRef.current = null;
    setPaused(false);
  }, []);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => { if (document.hidden) pauseGame(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [pauseGame]);

  // Пауза останавливает и преследование, и все таймеры бонусов.
  // В первом лабиринте ребёнок успевает освоиться с управлением.
  useEffect(() => {
    if (!practice || practised.current || level.number === 1 || phase !== 'playing' ||
        paused || pauseStart.current || jumpRef.current || collectedCount < Math.ceil(level.word.length / 2) ||
        collectedCount === level.word.length) return;
    practised.current = true;
    pauseGame();
    ymReachGoal('listening_open');
    setListening(true);
  }, [collectedCount, level.number, level.word.length, pauseGame, paused, phase, practice]);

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
      setHidden(false);
      setDogRestingBoth(false);
      // Время, проведённое в оверлее поимки, не идёт в норматив 4-й звезды.
      if (keep && caughtStartedAtRef.current > 0 && runStartedAtRef.current > 0) {
        runStartedAtRef.current += Date.now() - caughtStartedAtRef.current;
      }
      caughtStartedAtRef.current = 0;
      if (!keep) {
        setUnlocked(null);
        collectedCountRef.current = 0;
        lastLetter.current = undefined;
        setCollectedCount(0);
        collectedFlagsRef.current = maze.letterCells.map(() => false);
        setCollectedFlags(collectedFlagsRef.current);
        boneUsedRef.current = false;
        setBoneUsed(false);
        cast.current = null;
        setPowerSpent(false);
        setSecondsLeft(0);
        doubleRef.current = null;
        setDoubleAt(null);
        practised.current = false;
        setListening(false);
        finaleStart.current = 0;
        jumpsRef.current = initialJumps;
        setJumps(initialJumps);
        discoveries.current = new Set();
        setDiscovered(discoveries.current);
        bonusTakenRef.current = {};
        setBonusTaken({});
        secretTakenRef.current = {};
        setSecretTaken({});
        decoyTouchedRef.current = {};
        setDecoyTouched({});
        litLampsRef.current = {};
        setLitLamps({});
        setGoalPath(null);
        comboRef.current = 0;
        lastLetterAtRef.current = 0;
        setComboFlash(null);
        comboAnim.setValue(0);
        setWrongGate([]);
        gateStartedAtRef.current = 0;
        runStartedAtRef.current = toPhase === 'playing' ? Date.now() : 0;
        setWinSeconds(0);
        setWinBest(null);
      }
      const spawn = keep && opts?.respawn ? opts.respawn : maze.start;
      catRef.current = { ...spawn };
      const startPos: Point = { x: spawn.x + 0.5, y: spawn.y + 0.5 };
      catPosRef.current = startPos;
      lampVisibleRef.current = lampsAt(startPos);
      setLampVisible(lampVisibleRef.current);
      if (keep && collectedCountRef.current === level.word.length) {
        setGoalPath(routeTo(spawn, maze.finish));
      }
      lead.current = { x: 0, y: 0 };
      camera.setValue(lead.current);
      catAnim.setValue(centerPx(startPos));
      catWinScale.setValue(1);
      dogRef.current = { ...maze.finish };
      const dogStart: Point = { x: maze.finish.x + 0.5, y: maze.finish.y + 0.5 };
      dogPosRef.current = dogStart;
      dogRouteRef.current = null;
      dogLastSeenRef.current = startPos;
      footsteps.current = [];
      sniffCooldown.current = 0;
      interest.current = null;
      napIn.current = 11000;
      setInvestigating(false);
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
      jumpLift.setValue(0);
      setAim(null);
      pauseStart.current = 0;
      pointerRef.current = null;
      dragRef.current = null;
      lastStepAtRef.current = 0;
      dogSpawnedRef.current = false;
      setDogActiveBoth(false);
      setDogModeBoth('patrol');
      setFlyLetter(null);
      setCollectBurst(null);
      setHintVisible(false);
      hintOpacity.setValue(0);
      setShowGuide(false);
      trail.reset();
      shieldRef.current = false;
      setShieldOn(false);
      // Знакомство с пёсиком: на первом «собачьем» уровне (Е) раунд
      // начинается с одним щитом - первая в жизни погоня не отнимает
      // сердечко, ребёнок осваивается без страха ошибки.
      if (dogOn && level.number === FIRST_DOG_LEVEL_NUMBER) {
        shieldRef.current = true;
        setShieldOn(true);
      }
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
      setGuideFrom(null);
      setSniff(null);
      setStageJustCompleted(null);
      setPhaseBoth(toPhase);
    },
    [
      beamPx,
      boardShake,
      camera,
      catAnim,
      catPop,
      trail,
      jumpLift,
      catWinScale,
      centerPx,
      clearAll,
      comboAnim,
      dogAnim,
      dogBeamAnim,
      dogBeamOpacity,
      dogBeamRot,
      dogHintOpacity,
      dogOn,
      hintOpacity,
      initialJumps,
      lampsAt,
      level.word.length,
      level.number,
      maze,
      routeTo,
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
    setSelectedLight(null);
    setPower('magnet');
    setPortrait(portraitNow);
    setPhoneWide(r.isMobilePhone && !portraitNow);
    setOverview(false);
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

  const activatePower = () => {
    if (phaseRef.current !== 'playing' || pauseStart.current || jumpRef.current || cast.current) return;
    if ((power === 'echo' || power === 'cloak' || power === 'clock') && !dogActiveRef.current) {
      showToast('🐶', 'Пёсик ещё спит', 'Собери первую букву');
      return;
    }
    const track = [catRef.current, ...footsteps.current.slice().reverse()];
    if (track.length === 1 && cellKey(catRef.current) !== cellKey(maze.start)) track.push(maze.start);
    cast.current = { id: power, left: powers[power].ms, track };
    ymReachGoal('power_use', { power, level: level.number });
    setPowerSpent(true);
    setSecondsLeft(Math.ceil(powers[power].ms / 1000));
    if (power === 'wings') { earnJump(); earnJump(); }
    if (power === 'cloak' || power === 'echo') {
      dogSuspicionRef.current = 0;
      dogHintOpacity.setValue(0);
      dogRouteRef.current = null;
      dogPatrolTargetRef.current = null;
      interest.current = null;
      setInvestigating(false);
      setDogModeBoth('patrol');
    }
    playSfx(power === 'clock' ? 'powerup_slow' : power === 'wings' ? 'jump' : 'magic');
    haptic('light');
    if (!r.isMobilePhone) showToast('✨', powers[power].label, powers[power].hint);
  };

  // ─── Сбор буквы (по порядку) ─────────────────────────────
  const collectAt = useCallback(
    (c: Cell) => {
      const idx = letterAt.get(cellKey(c));
      if (idx === undefined) return;
      // Строгий порядок: только текущая буква. Свободный (малышам):
      // любая ещё не собранная - уже собранная инертна.
      if (freeOrder ? collectedFlagsRef.current[idx] === true : idx !== collectedCountRef.current) return;
      collectedCountRef.current += 1;
      lastLetter.current = c;
      const count = collectedCountRef.current;
      setCollectedCount(count);
      setGuideFrom(null);
      setSniff(null);
      if (freeOrder) {
        const flags = [...collectedFlagsRef.current];
        flags[idx] = true;
        collectedFlagsRef.current = flags;
        setCollectedFlags(flags);
      }
      // Последняя буква: зажигаем золотую дорожку к звезде - ребёнок
      // видит, куда идти, а не ищет финиш по всему лабиринту.
      if (count >= level.word.length) {
        setGoalPath(routeTo(catRef.current, maze.finish));
        playSfx('correct');
      }
      const ch = level.word[idx]!.toUpperCase();
      // Режим «Слоги»: последняя буква слога звучит всем слогом (если есть
      // запись) - ребёнок слышит «МА», а не «М». Иначе - прежняя запись буквы.
      const endSyllable = syllableMode && !freeOrder ? syllableEnds.get(idx) : undefined;
      const voicedBySyllable = voiceEnabled && endSyllable !== undefined && playSyllableVoice(
        endSyllable, count === level.word.length ? level.slug : undefined,
      );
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
        showPickup(c, APP_THEME.accentGold);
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
          ...(shelterKey ? [shelterKey] : []),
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
        // После появления щенок сначала дремлет. Отсчёт идёт по игровому времени.
        dogRestRef.current = nature.napMs;
        napIn.current = 11000;
        setDogRestingBoth(true);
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
      routeTo,
      reduceMotion,
      schedule,
      showPickup,
      setDogActiveBoth,
      setDogModeBoth,
      setDogRestingBoth,
      nature.napMs,
      shelterKey,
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
    // Бонусный «шлейф» раунда гасим сразу: бейджи 🫧🐟❄️⏳ в шапке не должны
    // висеть за карточкой победы - кадры встали, гасить их больше некому.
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
    playSfx('win');
    haptic('success');
    const seconds = runStartedAtRef.current > 0 ? (Date.now() - runStartedAtRef.current) / 1000 : 0;
    const stars = ratingStarsWithTime(
      catchesRef.current,
      pathHintUsedRef.current,
      seconds,
      level.timeLimitSec ?? parTimeForSize(maze.size),
    );
    if (!secret) void recordJourneyWin(level.number);
    ymGameWin({ night: nightMode, level: level.number, mode: secret ? 'bay' : 'maze', stars });
    setWinStars(stars);
    setWinSeconds(seconds);
    setWinCatches(catchesRef.current);
    setWinHintUsed(pathHintUsedRef.current);
    setWinBest(null);
    // Рекорд скорости: сохраняем только лучшее время, карточка празднует новое.
    void saveBestTime(secret ? 'bay-' + level.slug : level.slug, seconds).then((res) => {
      if (res.best > 0) setWinBest({ seconds: res.best, isNew: res.isNew });
    });
    void (async () => {
      if (secret) {
        const medals = readBayStars(await AsyncStorage.getItem(BAY_STARS).catch(() => null));
        medals[level.stage] = Math.max(medals[level.stage] ?? 0, stars);
        await AsyncStorage.setItem(BAY_STARS, JSON.stringify(medals)).catch(() => {});
        return;
      }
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
        schedule(() => playSfx('bonus'), 900);
      }
      await checkAwards();
    })();
    catWinScale.setValue(1);
    Animated.sequence([
      Animated.spring(catWinScale, { toValue: 1.35, speed: 20, bounciness: 10, useNativeDriver: true }),
      Animated.spring(catWinScale, { toValue: 1, speed: 18, bounciness: 8, useNativeDriver: true }),
    ]).start();
    if (voiceEnabled) playVictoryVoice(level.slug, level.number);
  }, [secret, nightMode, level.stage, catWinScale, checkAwards, level.number, level.slug, level.timeLimitSec, maze.size, schedule, setPhaseBoth, voiceEnabled]);

  /**
   * «Ворота-картинка» перед звездой: слово уже собрано, но победа
   * открывается выбором картинки. Режим для старших (настройка «Задания»).
   */
  // Закрытие мира происходит только после завершения мини-игры.
  const atFinish = useCallback(() => {
    if (phaseRef.current !== 'gate' && phaseRef.current !== 'playing') return;
    if (!hasFinale) { winRound(); return; }
    finaleStart.current = Date.now();
    pointerRef.current = null;
    dragRef.current = null;
    stopVoicePlayback();
    setPhaseBoth('finale');
    playSfx('star');
  }, [hasFinale, setPhaseBoth, winRound]);

  const finishFinale = useCallback(() => {
    if (phaseRef.current !== 'finale') return;
    if (finaleStart.current && runStartedAtRef.current) {
      runStartedAtRef.current += Date.now() - finaleStart.current;
    }
    finaleStart.current = 0;
    winRound();
  }, [winRound]);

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
      if (phaseRef.current !== 'gate') return;
      if (choice.slug === level.slug) {
        // Как и оверлей поимки, ворота не идут в норматив времени.
        if (gateStartedAtRef.current > 0 && runStartedAtRef.current > 0) {
          runStartedAtRef.current += Date.now() - gateStartedAtRef.current;
        }
        gateStartedAtRef.current = 0;
        playSfx('correct');
        atFinish();
        return;
      }
      playSfx('wrong');
      setWrongGate((cur) => (cur.includes(choice.slug) ? cur : [...cur, choice.slug]));
    },
    [atFinish, level.slug],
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
  // На паузе пульс стоит: «кадры стоят» обещает оверлей паузы.
  useEffect(() => {
    if (phase !== 'playing' || paused || reduceMotion) {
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
  }, [paused, phase, reduceMotion, targetPulse]);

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
        resetRound('playing', {
          keepProgress: true,
          respawn: lastLetter.current,
        });
      }, 1100);
    }
  }, [boardShake, reduceMotion, resetRound, schedule, setDogActiveBoth, setDogModeBoth, setDogRestingBoth, setPhaseBoth]);

  // ─── Подсказка «собери все буквы» ───────────────────────
  const showStarHint = useCallback(() => {
    const now = Date.now();
    if (now - lastStarHintRef.current < 1200) return;
    lastStarHintRef.current = now;
    playSfx('wrong');
    if (!hintsEnabled) return;
    if (voiceEnabled) playIncompleteVoice();
    setHintVisible(true);
    Animated.timing(hintOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    schedule(() => {
      Animated.timing(hintOpacity, { toValue: 0, duration: 260, useNativeDriver: true }).start(() =>
        setHintVisible(false),
      );
    }, 1600);
  }, [hintOpacity, hintsEnabled, schedule, voiceEnabled]);

  const throwBone = useCallback(() => {
    if (boneUsedRef.current || phaseRef.current !== 'playing' || pauseStart.current || !dogOn) return;
    interest.current = null;
    setInvestigating(false);
    // Заранее приготовленную приманку тоже уводим от букв и звезды.
    const target = pickDiversion(maze, dogActiveRef.current ? dogRef.current : maze.finish, catRef.current);
    const pos = { x: target.x + 0.5, y: target.y + 0.5 };
    bonePosRef.current = pos;
    flight.elapsed = 0;
    flight.progress.setValue(reduceMotion ? 1 : 0);
    setBonePos({ ...pos, from: catPosRef.current });
    boneEatLeftRef.current = DOG_DISTRACT_MS;
    boneUsedRef.current = true;
    setBoneUsed(true);
    dogSuspicionRef.current = 0;
    dogLostRef.current = 0;
    dogHintRef.current = false;
    setDogModeBoth('patrol');
    playSfx('bone');
  }, [dogOn, flight, maze, reduceMotion, setDogModeBoth]);

  const doJump = useCallback(() => {
    if (jumpRef.current || jumpsRef.current < 1 || phaseRef.current !== 'playing' || pauseStart.current) return;
    pauseGame();
    setAim(catRef.current);
    playSfx('click');
  }, [pauseGame]);

  const options = aim ? jumpOptions(maze, aim) : [];
  const chooseJump = useCallback((dir: Dir) => {
    if (!aim || jumpsRef.current < 1 || !pauseStart.current || phaseRef.current !== 'playing') return;
    const target = jumpOptions(maze, aim).find(option => option.dir === dir);
    if (!target) return;
    jumpsRef.current--;
    setJumps(jumpsRef.current);
    jumpRef.current = { from: catPosRef.current, to: target.to, elapsed: 0 };
    if (dir === 'left' || dir === 'right') catFacing.setValue(dir === 'left' ? -1 : 1);
    resumeGame();
    playSfx('jump');
  }, [aim, catFacing, maze, resumeGame]);

  /** Зажечь фонарик: свет остаётся до конца раунда. */
  const lightLamp = useCallback((c: Cell) => {
    const key = cellKey(c);
    if (phaseRef.current !== 'playing' || pauseStart.current || litLampsRef.current[key]) return;
    litLampsRef.current = { ...litLampsRef.current, [key]: true };
    setLitLamps(litLampsRef.current);
    const count = Object.keys(litLampsRef.current).length;
    if (count === lamps.length) {
      ymReachGoal('night_lamps', { level: level.number });
      earnJump();
      showToast('🌙', 'Все фонарики горят!', 'Ещё один прыжок');
    }
    playSfx('magic');
    haptic('light');
  }, [earnJump, lamps.length, level.number, showToast]);

  const showHintPath = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    // Первый «Путь» в раунде - бесплатный: ребёнку нужно освоиться.
    // Со второго использования подсказка ограничивает рейтинг 2★.
    if (pathHintCountRef.current > 0) pathHintUsedRef.current = true;
    pathHintCountRef.current += 1;
    setSniff(null);
    setGuideFrom(catRef.current);
    playSfx('magic');
    if (voiceEnabled && currentIdx >= 0) playHintVoice(level.word[currentIdx]!);
  }, [currentIdx, level.word, voiceEnabled]);

  const showSniff = useCallback(() => {
    if (phaseRef.current !== 'playing' || pauseStart.current) return;
    setSniff({ from: catRef.current, steps: 5 });
    playSfx('sniff');
    if (voiceEnabled && currentIdx >= 0) playHintVoice(level.word[currentIdx]!);
  }, [currentIdx, level.word, voiceEnabled]);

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

      // Пока кот в воздухе, двигаем только спрайт. Буквы, порталы и
      // столкновения проверяются один раз, уже в точке приземления.
      const jump = jumpRef.current;
      if (jump) {
        jump.elapsed += dtMs;
        const orbit = landscape === 'space';
        const k = reduceMotion ? 1 : Math.min(1, jump.elapsed / (orbit ? 435 : CAT_JUMP_MS));
        const landing = { x: jump.to.x + 0.5, y: jump.to.y + 0.5 };
        const position = {
          x: jump.from.x + (landing.x - jump.from.x) * k,
          y: jump.from.y + (landing.y - jump.from.y) * k,
        };
        catAnim.setValue(centerPx(position));
        jumpLift.setValue(-cell * Math.min((orbit ? 2.95 : 1.6) * k * (1 - k), Math.max(0, position.y - 0.43)));
        if (k < 1) return;
        jumpRef.current = null;
        catPosRef.current = landing;
        trail.reset();
      } else {
        if (pauseStart.current || dtMs <= 0) return;
        // Палец у края экрана может стоять, пока под ним движется доска.
        // Тап и уже отпущенный жест сохраняют координаты именно на поле.
        const drag = dragRef.current;
        if (drag?.dragging && controls.mode === 'point' && Platform.OS === 'web') readDrag(drag);
        const command = pointerRef.current;
        const target = command ? steeringTarget(command, from) : null;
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
        // Зимний лёд под лапами: разгон быстрее, остановка/поворот с
        // запаздыванием - «скользко», но стены по-прежнему не пропускают.
        const catCellNow: Cell = {
          x: Math.max(0, Math.min(columns - 1, Math.floor(from.x))),
          y: Math.max(0, Math.min(maze.size - 1, Math.floor(from.y))),
        };
        const onIce = iceCells.size > 0 && iceCells.has(cellKey(catCellNow));
        inMotionMs.current = target ? Math.min(110, inMotionMs.current + dtMs) : 0;
        const speed = rampSpeed(inMotionMs.current, controls.sensitivity);
        const to = followPointer(
          segments,
          from,
          target,
          boostedNow ? dtMs * 1.7 : dtMs,
          CAT_BODY_RADIUS,
          onIce ? { speedMult: CAT_ICE_SPEED_MULT, tauMs: CAT_ICE_TAU_MS } :
            { tauMs: handling[controls.sensitivity].tau, speedMult: speed * terrainSpeed(terrain.tiles.get(cellKey(catCellNow)), false) },
        );
        if (command) {
          const next = afterStep(maze, command, from, to);
          if (command.source === 'path' && next !== command) {
            ink.current?.update(next ? [command.points[0]!, ...next.points] : null);
          }
          // Если ребёнок повернул джойстик чуть раньше перекрёстка, применяем
          // новое направление по завершении шага без повторного нажатия.
          pointerRef.current = !next && command.source === 'keys' && joystickDir.current &&
            joystickDir.current !== command.held ? pressDirection(maze, null, to, joystickDir.current) : next;
        }
        const moved = Math.hypot(to.x - from.x, to.y - from.y);
        trail.tick(dtMs, from, moved > .0001 ? to : from);
        if (moved > 0.0001) {
          const moveDx = to.x - from.x;
          heading.current.x = moveDx / moved;
          heading.current.y = (to.y - from.y) / moved;
          // При движении вдоль стены мелкая коррекция не разворачивает кота.
          if (Math.abs(heading.current.x) > .45) catFacing.setValue(moveDx < 0 ? -1 : 1);
          catPosRef.current = to;
          catAnim.setValue(centerPx(to));
          // Фоновые «шорхи» шагов - по времени, а не по клеткам: движение
          // непрерывное, частота звука не зависит от скорости.
          const now = Date.now();
          const splash = now - splashAt.current > 460 && puddles.some(spot =>
            !waterContact(from, from, spot) && waterContact(from, to, spot));
          if (splash) {
            splashAt.current = lastStepAtRef.current = now;
            playSfx('letter_vowel'); // короткий всплеск из bubble.mp3
          } else if (now - lastStepAtRef.current > 170) {
            lastStepAtRef.current = now;
            const ground = terrain.tiles.get(cellKey(catCellNow));
            playSfx(ground === 'grass' ? 'rustle' : landscape === 'winter' && !onIce ? 'snowStep' : 'step');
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

      if (portals && (landscape !== 'castle' || discoveries.current.has('lever'))) {
        const pos = catPosRef.current;
        const exit = tunnelExit(portals, { x: Math.floor(pos.x), y: Math.floor(pos.y) }, catRef.current);
        if (exit) {
          pointerRef.current = null;
          dragRef.current = null;
          joystickDir.current = null;
          ink.current?.update(null);
          catPosRef.current = { x: exit.x + 0.5, y: exit.y + 0.5 };
          catAnim.setValue(centerPx(catPosRef.current));
          trail.reset();
          playSfx(landscape === 'forest' ? 'secret_passage' : 'whoosh');
          haptic('light');
        }
      }

      // Клетка под центром кота: буквы/звезда обновляются при её смене.
      const c: Cell = {
        x: Math.max(0, Math.min(columns - 1, Math.floor(catPosRef.current.x))),
        y: Math.max(0, Math.min(maze.size - 1, Math.floor(catPosRef.current.y))),
      };
      const prev = catRef.current;
      if (c.x !== prev.x || c.y !== prev.y) {
        const inBox = cellKey(c) === shelterKey;
        if (jump && !inBox && dogActiveRef.current && dogModeRef.current === 'patrol' && !bonePosRef.current &&
            hearJump(c, dogRef.current, nature.hearing, terrain.tiles.get(cellKey(c)) === 'grass' || (!!cast.current?.left && (cast.current.id === 'cloak' || cast.current.id === 'echo')))) {
          interest.current = { at: { x: c.x + 0.5, y: c.y + 0.5 }, ms: 2300, kind: 'sound' };
          setInvestigating('sound');
          dogRestRef.current = 0;
          setDogRestingBoth(false);
        }
        footsteps.current = [...footsteps.current.slice(-10), prev];
        catRef.current = c;
        setGuideFrom(old => old ? c : null);
        setSniff(old => old && old.steps > 1 ? { from: c, steps: old.steps - 1 } : null);
        setGoalPath(old => old ? routeTo(c, maze.finish) : null);
        // Ночью фонарик виден только там, куда достаёт его свет:
        // фонарики показываются, только когда кот их реально освещает.
        if (nightMode && lamps.length > 0) {
          const catP = catPosRef.current;
          let nextVis = lampVisibleRef.current;
          let visChanged = false;
          for (const l of lamps) {
            const k = cellKey(l);
            if (l.x === c.x && l.y === c.y) lightLamp(l);
            const vis = nearLamp(catP, l) && hasLineOfSight(segments, catP, { x: l.x + 0.5, y: l.y + 0.5 });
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
        const tile = terrain.tiles.get(bKey);
        const found = discoveries.current;
        setHidden(inBox ? 'box' : tile === 'grass' ? 'grass' : false);
        if (mechanism && !passageOpen && cellKey(mechanism.trigger) === bKey) {
          setUnlocked(mechanism);
          ymReachGoal('passage_open', { level: level.number, world: mechanism.kind });
          if (tile !== 'key') {
            playSfx('secret_passage');
            showToast(...passageMessages[mechanism.kind]);
          }
        }
        let treasure = false;
        const markFound = (...ids: string[]) => {
          discoveries.current = new Set([...found, ...ids]);
          setDiscovered(discoveries.current);
        };
        if (inBox && !found.has('box')) {
          markFound('box');
          playSfx('pet');
          showToast('📦', 'В коробке!', 'Здесь пёсик тебя не видит');
          ymReachGoal('hide_in_box', { level: level.number });
        }
        if (tile && !found.has(bKey)) {
          if (tile === 'butterfly' || tile === 'firefly') {
            markFound(bKey);
            if (sniffEnabled) setSniff({ from: c, steps: 5 });
            playSfx('bonus');
            showToast(tile === 'butterfly' ? '🦋' : '✨', tile === 'butterfly' ? 'Бабочка!' : 'Светлячок!', sniffEnabled ? 'Иди по следам' : 'Вперёд к звезде');
          } else if (tile === 'lever') {
            markFound('lever', bKey);
            playSfx('secret_passage');
            showToast('🗝️', 'Тайный ход открыт!', 'Ищи две арки');
          } else if (tile === 'key') {
            markFound('key', bKey);
            playSfx('bonus');
            if (mechanism?.kind === 'castle') showToast(...passageMessages.castle);
            else showToast('🔑', 'Ключ у тебя!', 'Дверца тайника открыта');
          } else if (tile === 'door' && !found.has('key')) {
            showToast('🔒', 'Здесь тайник', 'Найди золотой ключ');
          } else if (tile === 'spring') {
            markFound(bKey);
            earnJump();
            playSfx('jump');
            showToast('🐾', 'Пружинка!', 'Ещё один прыжок через стену');
          } else if (tile === 'hollow') {
            if (!found.has('tunnel')) {
              markFound('tunnel');
              treasure = true;
            }
          } else if (tile === 'drift' || tile === 'door') {
            markFound(bKey);
            treasure = true;
          } else if (tile === 'grass' && landscape === 'meadow' && !dogOn && !found.has('meadow')) {
            markFound('meadow');
            treasure = true;
          }
        }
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
            showPickup(c, burstColor);
          }
          if (bonus.kind === 'fish') {
            playSfx('star');
            speedBoostUntilRef.current = Date.now() + 2200;
            speedBoostOnRef.current = true;
            setSpeedBoostOn(true);
            showToast('🐟', 'Быстрее!', 'Котёнок плывёт как рыбка');
            void bumpBonusFishTotal().then(() => checkAwards());
          } else if (bonus.kind === 'jump') {
            playSfx('bonus');
            earnJump();
            showToast('🐾', 'Ещё прыжок!', 'Можно перепрыгнуть стенку');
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
        if (treasure || (!secretTakenRef.current[sKey] && secretCells.some((s) => s.x === c.x && s.y === c.y))) {
          secretTakenRef.current = { ...secretTakenRef.current, [sKey]: true };
          setSecretTaken({ ...secretTakenRef.current });
          // Каждые 3 секретика открывают слово на полке альбома - говорим
          // об этом тостом, чтобы находка не осталась просто счётчиком.
          void bumpSecretTotal().then((total) => {
            const opened = secretWordsUnlocked(total);
            if (opened > secretWordsUnlocked(total - 1)) {
              const w = SECRET_WORDS[opened - 1];
              if (w) {
                schedule(() => {
                  playSfx('bonus');
                  showToast(w.emoji, 'Секретное слово!', w.word);
                }, 900);
              }
            }
          });
          if (tile !== 'hollow') playSfx('secret_passage');
          if (livesRef.current < 3) {
            livesRef.current += 1;
            setLives(livesRef.current);
            showToast('❤️', 'Секретик!', '+1 сердечко');
          } else if (!dogOn || shieldRef.current) {
            earnJump();
            showToast('🐾', 'Секретик!', '+1 прыжок');
          } else {
            shieldRef.current = true;
            setShieldOn(true);
            showToast('🫧', 'Секретик!', 'Щит от пёсика');
          }
          if (!reduceMotion) {
            showPickup(c, APP_THEME.accentPink);
          }
        }
        if (c.x === maze.finish.x && c.y === maze.finish.y) {
          if (collectedCountRef.current >= level.word.length) {
            if (gateOnRef.current) openGate();
            else atFinish();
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
      const pulling = cast.current?.id === 'magnet' && cast.current.left > 0;
      if (pulling || (magnetOn && (pointerRef.current || jump || collectedCountRef.current > 0))) {
        // Свободный порядок: цель - первая несобранная буква (или звезда).
        const rawIdx = freeOrder
          ? collectedFlagsRef.current.findIndex((f) => !f)
          : collectedCountRef.current;
        const goalIdx = rawIdx < 0 ? level.word.length : rawIdx;
        const goal: Cell = goalIdx < level.word.length ? maze.letterCells[goalIdx]! : maze.finish;
        const goalPos: Point = { x: goal.x + 0.5, y: goal.y + 0.5 };
        const dist = Math.hypot(catPosRef.current.x - goalPos.x, catPosRef.current.y - goalPos.y);
        const goalRadius = goalIdx < level.word.length ? (pulling ? 2.45 : MAGNET_RANGE) : (magnetOn ? MAGNET_GOAL_RANGE : 0);
        if (dist <= goalRadius && hasLineOfSight(segments, catPosRef.current, goalPos)) {
          if (goalIdx < level.word.length) {
            collectAt(goal);
          } else if (gateOnRef.current) {
            openGate();
            return;
          } else {
            atFinish();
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
      columns,
      decoyCells,
      dogOn,
      earnJump,
      freeOrder,
      iceCells,
      jumpLift,
      landscape,
      mechanism,
      passageOpen,
      routeTo,
      terrain,
      lamps, lightLamp,
      level.word.length,
      magnetOn, nature.hearing, setDogRestingBoth, sniffEnabled, level.number,
      shelterKey,
      maze,
      nightMode,
      openGate,
      portals,
      readDrag,
      trail,
      puddles,
      controls,
      reduceMotion,
      schedule,
      showPickup,
      secretCells,
      segments,
      showStarHint,
      showToast,
      atFinish,
    ],
  );

  // ─── Пёсик: плавное движение и два режима ─────────────────
  // Патруль → предупреждение → погоня. За углом пёс ищет по памяти,
  // у последнего следа оглядывается, затем отдыхает.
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
      const dogTile = cellKey(dogRef.current);
      const skill = cast.current?.left ? cast.current.id : null;
      const catTile = cellKey(catRef.current);
      const inBox = catTile === shelterKey;
      const cover = inBox || skill === 'cloak' || terrain.tiles.get(catTile) === 'grass';
      const floor = discoveries.current.has(dogTile) ? undefined : terrain.tiles.get(dogTile);
      const dogDt = dtMs * (skill === 'clock' ? 0.28 : slowed ? 0.45 : 1);
      const kindness = catchesRef.current >= 2;
      const help = dogAssist(catchesRef.current, nightMode);
      const alertWindow = dogAlertMs * help.warning;

      const clearAlert = () => {
        dogSuspicionRef.current = 0;
        dogHintRef.current = false;
        dogHintOpacity.setValue(0);
      };
      const returnToPatrol = (restMs: number) => {
        clearAlert();
        dogLostRef.current = 0;
        dogChaseMsRef.current = 0;
        dogPatrolTargetRef.current = null;
        dogRestRef.current = restMs;
        setDogRestingBoth(restMs > 0);
        if (chasing) setDogModeBoth('patrol');
      };
      const face = (angle: number) => {
        dogAngleRef.current += normalizeAngle(angle - dogAngleRef.current) * (1 - Math.exp(-dogDt / 110));
        dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
      };
      const move = (target: Point, speed: number) => {
        const { point, route } = stepDogRoute(maze, segments, dog, target, speed * terrainSpeed(floor, true), dogDt, dogRouteRef.current);
        dogRouteRef.current = route;
        if (point === dog) return;
        dogPosRef.current = point;
        dogRef.current = { x: Math.floor(point.x), y: Math.floor(point.y) };
        dogAnim.setValue(centerPx(point));
        dogBeamAnim.setValue(beamPx(point));
        face(Math.atan2(point.y - dog.y, point.x - dog.x));
      };

      // Коробка сразу обрывает след. После выхода пёс снова должен
      // заметить котёнка и показать предупреждение целиком.
      if (inBox && (chasing || dogSuspicionRef.current > 0 || interest.current)) {
        interest.current = null;
        setInvestigating(false);
        returnToPatrol(nature.napMs);
        return;
      }
      // После заморозки сначала снова показываем предупреждение.
      if (frozen) {
        if (chasing || dogSuspicionRef.current > 0) returnToPatrol(0);
        dogBeamOpacity.setValue(0.18);
        return;
      }
      if (bone) {
        // Кость имеет приоритет даже во время передышки. Отсчёт начинается
        // только у самой кости. По пути пёс не замечает котёнка.
        dogHintOpacity.setValue(0);
        dogBeamOpacity.setValue(0.18);
        if (Math.hypot(bone.x - dog.x, bone.y - dog.y) <= 0.18) {
          setDogRestingBoth(true);
          boneEatLeftRef.current -= dogDt;
          if (boneEatLeftRef.current <= 0) {
            bonePosRef.current = null;
            setBonePos(null);
            returnToPatrol(0);
          }
        } else {
          setDogRestingBoth(false);
          move(bone, dogPatrolSpeed * 2.15);
        }
        return;
      }
      if (doubleRef.current) {
        const image = doubleRef.current;
        dogBeamOpacity.setValue(0.23);
        dogRestRef.current = 0;
        setDogRestingBoth(false);
        move({ x: image.x + 0.5, y: image.y + 0.5 }, dogPatrolSpeed * 1.7);
        return;
      }
      if (!chasing && dogRestRef.current > 0) {
        dogRestRef.current = Math.max(0, dogRestRef.current - dogDt);
        setDogRestingBoth(dogRestRef.current > 0);
        dogBeamOpacity.setValue(0.45);
        dogHintOpacity.setValue(0);
        return;
      }

      if (chasing) {
        const stamina = stepChaseStamina(dogChaseMsRef.current, dogDt);
        dogChaseMsRef.current = stamina.ms;
        if (stamina.tired) {
          returnToPatrol(DOG_TIRED_REST_MS);
          return;
        }
        const visible = !cover && !jumpRef.current && inVisionCone(segments, dog, dogAngleRef.current, cat, dogChaseSense);
        const trail = pursueDogTrail(
          dogLastSeenRef.current, dogLostRef.current, visible ? cat : null,
          dogDt, dogLoseMs * help.memory, dog,
        );
        dogLostRef.current = trail.lostMs;
        dogLastSeenRef.current = trail.target;
        if (trail.mode === 'rest' || trail.mode === 'warn') {
          returnToPatrol(trail.mode === 'warn' ? 0 : kindness ? 2200 : 1500);
          return;
        }
        if (trail.mode === 'search') {
          dogBeamOpacity.setValue(0.52);
          dogHintOpacity.setValue(1);
          if (Math.hypot(trail.target.x - dog.x, trail.target.y - dog.y) > 0.22) {
            move(trail.target, dogPatrolSpeed * 1.5);
          } else {
            // Угол меняется с игровым временем. Пауза не ускоряет поиск.
            dogAngleRef.current += Math.cos(trail.lostMs / 380) * dogDt * 0.0035;
            dogBeamRot.setValue(dogAngleRef.current * (180 / Math.PI));
          }
          return;
        }
        dogBeamOpacity.setValue(0.8);
        dogHintOpacity.setValue(0);
        move(trail.target, (1000 / level.dogStepMs) * dogChaseMult * help.chase);
        if (canTagCat(segments, dogPosRef.current, cat, dogCatchDist, stamina.ms, !!jumpRef.current, help.graceMs)) caught();
        return;
      }

      if (!cover && !jumpRef.current && inVisionCone(segments, dog, dogAngleRef.current, cat)) {
        if (interest.current) { interest.current = null; setInvestigating(false); }
        dogSuspicionRef.current += dogDt;
        face(Math.atan2(cat.y - dog.y, cat.x - dog.x));
        const alert = Math.min(1, dogSuspicionRef.current / alertWindow);
        dogBeamOpacity.setValue(0.55 + 0.45 * alert);
        dogHintOpacity.setValue(alert);
        if (alert >= 0.35 && !dogHintRef.current) {
          dogHintRef.current = true;
          playSfx('sniff');
        }
        if (alert >= 1) {
          clearAlert();
          dogLastSeenRef.current = cat;
          dogChaseMsRef.current = 0;
          dogLostRef.current = 0;
          setDogModeBoth('chase');
          playSfx('dogAlert');
        }
        return;
      }

      clearAlert();
      sniffCooldown.current = Math.max(0, sniffCooldown.current - dogDt);
      if (!interest.current && !sniffCooldown.current && !cover && !jumpRef.current) {
        const history = trail.snapshot();
        const print = sniffPrint(segments, dog, history.points, history.now);
        if (print) {
          interest.current = { at: print, ms: 920, kind: 'paw' };
          sniffCooldown.current = 5200;
          setInvestigating('paw');
        }
      }
      if (interest.current) {
        const found = interest.current;
        const paw = found.kind === 'paw';
        found.ms -= dogDt;
        if (found.ms <= 0 || (!paw && Math.hypot(found.at.x - dog.x, found.at.y - dog.y) < 0.25)) {
          interest.current = null;
          setInvestigating(false);
          if (!paw) returnToPatrol(600);
        } else if (paw) {
          dogBeamOpacity.setValue(.27);
          face(Math.atan2(found.at.y - dog.y, found.at.x - dog.x) + .36 * Math.sin(found.ms / 120));
        } else {
          dogBeamOpacity.setValue(0.42);
          move(found.at, dogPatrolSpeed * 1.22);
        }
        return;
      }
      napIn.current -= dogDt;
      if (napIn.current <= 0) {
        napIn.current = 15500;
        returnToPatrol(nature.napMs);
        return;
      }
      dogBeamOpacity.setValue(0.55);
      const rawGoal = freeOrder
        ? collectedFlagsRef.current.findIndex((f) => !f)
        : collectedCountRef.current;
      const goal = rawGoal >= 0 && rawGoal < level.word.length ? maze.letterCells[rawGoal]! : maze.finish;
      let target = dogPatrolTargetRef.current;
      if (!target || Math.hypot(target.x + 0.5 - dog.x, target.y + 0.5 - dog.y) < 0.18 ||
          (target.x === goal.x && target.y === goal.y)) {
        target = pickPatrolTarget(maze, dogRef.current, catRef.current, Math.random, goal);
        dogPatrolTargetRef.current = target;
      }
      move({ x: target.x + 0.5, y: target.y + 0.5 }, dogPatrolSpeed * help.patrol);
    },
    [
      beamPx, caught, centerPx, dogAlertMs, dogAnim, dogBeamAnim, dogBeamOpacity,
      dogBeamRot, dogCatchDist, dogChaseMult, dogChaseSense, dogHintOpacity,
      dogLoseMs, dogPatrolSpeed, nature.napMs, nightMode, freeOrder, setDogRestingBoth, level.dogStepMs,
      level.word.length, maze, segments, setDogModeBoth, terrain, shelterKey, trail,
    ],
  );

  // Цикл кадров только в фазе playing: rAF вместо интервала - движение
  // котёнка и пёсика непрерывное и не зависит от частоты кадров.
  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // В фоновой вкладке rAF замирает: большой dt не должен телепортировать
      // таймеры луча (2 с) и потери (4 с) одним кадром.
      const dt = Math.max(0, Math.min(64, now - last));
      last = now;
      if (pauseStart.current || phaseRef.current !== 'playing') { raf = requestAnimationFrame(tick); return; }
      if (bonePosRef.current && flight.elapsed < 540) {
        flight.elapsed = reduceMotion ? 540 : Math.min(540, flight.elapsed + dt);
        flight.progress.setValue(flight.elapsed / 540);
      }
      const active = cast.current;
      if (active && active.left > 0) {
        const left = Math.max(0, active.left - dt);
        if (Math.ceil(left / 1000) !== Math.ceil(active.left / 1000)) setSecondsLeft(Math.ceil(left / 1000));
        active.left = left;
        const echo = echoCell(active);
        if (echo !== doubleRef.current) {
          doubleRef.current = echo;
          setDoubleAt(echo);
        }
      }
      const before = catPosRef.current;
      advanceCat(dt);
      const after = catPosRef.current;
      const moving = Math.hypot(after.x - before.x, after.y - before.y) > 0.001;
      if (frame.zoom && !reduceMotion && (moving || lead.current.x || lead.current.y)) {
        const jumpView = Math.hypot(after.x - before.x, after.y - before.y) >= 1;
        const x = jumpView ? 0 : cameraLead(lead.current.x, after.x - before.x, dt);
        const y = jumpView ? 0 : cameraLead(lead.current.y, after.y - before.y, dt);
        lead.current = { x, y };
        camera.setValue({ x: x * cell, y: y * cell });
      }
      if (moving !== walkingRef.current) {
        walkingRef.current = moving;
        setWalking(moving);
      }
      advanceDog(dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advanceCat, advanceDog, camera, cell, flight, frame.zoom, paused, phase, reduceMotion]);

  // ─── Ввод ───────────────────────────────────────────────
  // Только один источник на платформу. На вебе дублирование событий
  // мыши через PanResponder раньше стирало короткий тап на pointerup.
  const pan = useMemo(() => {
    const active = () => Platform.OS !== 'web' && phaseRef.current === 'playing'
      && !pauseStart.current && !jumpRef.current;
    type Touch = { nativeEvent: { locationX: number; locationY: number; pageX: number; pageY: number } };
    const position = (e: Touch['nativeEvent']) => swiping
      ? { x: e.pageX, y: e.pageY } : { x: e.locationX, y: e.locationY };
    const move = ({ nativeEvent: e }: Touch) => {
      const drag = dragRef.current;
      if (!drag || !active()) return;
      const point = position(e);
      if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
      if (swiping) { updateSwipe(drag, point); return; }
      if (Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > 5) drag.dragging = true;
      if (drag.dragging || !drag.lastSample) acceptSample(drag, { x: point.x / cell, y: point.y / cell });
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: active,
      onPanResponderGrant: evt => {
        if (!active()) return;
        const start = position(evt.nativeEvent);
        dragRef.current = { id: 0, start, screen: start, dragging: false };
        move(evt);
      },
      onPanResponderMove: move,
      onPanResponderRelease: evt => { move(evt); finishGesture(); },
      onPanResponderTerminate: () => { clearInput(); ink.current?.update(null); },
    });
  }, [acceptSample, cell, clearInput, finishGesture, swiping, updateSwipe]);

  const surfaceRef = useRef<View>(null);
  useEffect(() => {
    clearInput();
    if (!r.isWeb || typeof window === 'undefined' || phase !== 'playing' || paused) return;
    const active = () => phaseRef.current === 'playing' && !pauseStart.current && !jumpRef.current;
    const resetGesture = () => {
      clearInput();
      ink.current?.update(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!active() || e.button !== 0 || !e.isPrimary || dragRef.current) return;
      const surface = (swiping ? surfaceRef : boardRef).current as unknown as HTMLElement | null;
      if (!(e.target instanceof Element) || !surface?.contains(e.target)) return;
      if (e.target.closest('[role="button"],[role="switch"],[role="adjustable"],[role="slider"],button,a,input')) return;
      const start = { x: e.clientX, y: e.clientY };
      const drag: BoardDrag = { id: e.pointerId, start, screen: start, dragging: false };
      dragRef.current = drag;
      readDrag(drag);
    };
    const update = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.id !== e.pointerId || !active()) return;
      const point = { x: e.clientX, y: e.clientY };
      if (swiping) { updateSwipe(drag, point); return; }
      const threshold = isTouch || e.pointerType === 'touch' ? Math.min(7, cell * 0.22) : 3;
      if (Math.hypot(e.clientX - drag.start.x, e.clientY - drag.start.y) > threshold) drag.dragging = true;
      if (!drag.dragging) return;
      drag.screen = point;
      readDrag(drag);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== dragRef.current?.id) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) resetGesture();
      else {
        // На телефоне браузер может объединить весь угол в одно событие.
        // Для рисования важны и промежуточные точки пальца.
        if (drawing) for (const sample of e.getCoalescedEvents?.() ?? []) update(sample);
        update(e);
      }
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== dragRef.current?.id) return;
      update(e);
      finishGesture();
    };
    const cancel = (e: PointerEvent) => { if (dragRef.current?.id === e.pointerId) resetGesture(); };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', resetGesture);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', resetGesture);
    };
  }, [cell, clearInput, drawing, finishGesture, isTouch, paused, phase, r.isWeb, readDrag, swiping, updateSwipe]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const keys = new Map<string, Dir>([
      ['arrowup', 'up'], ['arrowdown', 'down'], ['arrowleft', 'left'], ['arrowright', 'right'],
      ['w', 'up'], ['s', 'down'], ['a', 'left'], ['d', 'right'],
      ['ц', 'up'], ['ы', 'down'], ['ф', 'left'], ['в', 'right'],
    ]);
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing' || jumpRef.current || e.metaKey || e.ctrlKey || e.altKey) return;
      if (aim && e.key === 'Escape') {
        e.preventDefault();
        resumeGame();
        return;
      }
      const dir = keys.get(e.key.toLowerCase());
      if (!dir || (!aim && (paused || pauseStart.current))) return;
      e.preventDefault();
      if (e.repeat) return;
      if (aim) {
        chooseJump(dir);
        return;
      }
      dragRef.current = null;
      joystickDir.current = null;
      ink.current?.update(null);
      pointerRef.current = pressDirection(maze, pointerRef.current, catPosRef.current, dir);
    };
    const onRelease = (e: KeyboardEvent) => {
      const dir = keys.get(e.key.toLowerCase());
      if (dir) pointerRef.current = releaseDirection(pointerRef.current, catPosRef.current, dir);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onRelease);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onRelease);
    };
  }, [aim, chooseJump, maze, paused, resumeGame]);

  useEffect(() => {
    softenMusic(paused || phase === 'finale');
    if (paused && !aim) stopAllSounds();
    return () => softenMusic(false);
  }, [paused, aim, phase]);

  const pursued = phase === 'playing' && !paused && dogActive && dogMode === 'chase'
    && !freezeOn && !dogResting && !bonePos && !doubleAt;
  useEffect(() => {
    if (!pursued) return;
    // Если щенок тут же потерял след, достаточно сигнала тревоги.
    const timer = setTimeout(() => { void playChase(true).catch(() => {}); }, 480);
    return () => {
      clearTimeout(timer);
      void playChase(false);
    };
  }, [pursued]);

  // Уход с экрана - стоп коротким эффектам (интервалы чистятся выше).
  useEffect(() => {
    return () => {
      stopAllSounds();
      stopVoicePlayback();
    };
  }, []);

  // ─── Рендер ─────────────────────────────────────────────

  const lettersLeft = level.word.length - collectedCount;
  const letterChipSize = Math.max(44, r.s(42));
  const next = nextLevel(level.slug);
  const currentCell = currentIdx >= 0 ? maze.letterCells[currentIdx] : null;
  // Стены темы: та же палитра, что и фон/брама (MAZE_THEMES в theme.ts).
  const material = APP_THEME.boardMaterials[landscape];
  const announceRound = () => {
    rememberLight(nightMode);
    ymGameStart({ night: nightMode, level: level.number, mode: secret ? 'bay' : 'maze', dog: dogOn, freeOrder });
    setOverview(drawing);
    void playRoundMusic(nightMode ? 'night' : landscape, level.number);
    if (voiceEnabled) playMission(level.slug);
  };
  // Мини-карта: только на больших полях (10×10/12×12), где легко потеряться.
  const mapToggle = phase === 'playing' && frame.canZoom && !paused && (
    <MapToggle frame={frame} cat={catAnim} dog={dogActive && !nightMode ? dogAnim : undefined} target={targetCell ?? maze.finish} low={low} onPress={() => {
      if (jumpRef.current) return;
      playSfx('click');
      setOverview(value => !value);
    }} />
  );
  const toggleStick = phase === 'playing' && !paused && r.isMobilePhone && (
    <StickToggle enabled={stick} onPress={() => {
      if (jumpRef.current) return;
      playSfx('click');
      preferenceChanged.current = true;
      setStick(!stick);
      void AsyncStorage.setItem(STICK_KEY, stick ? '0' : '1').catch(() => {});
    }} />
  );
  const stickControl = withStick && !paused && <ThumbStick onChange={steer} size={low ? 94 : 108} />;
  const puppy = {
    anim: dogAnim, cell, angle: dogBeamRot, hintOpacity: dogHintOpacity, world: landscape,
    night: nightMode, reduceMotion: reduceMotion || paused, chase: dogMode === 'chase',
    resting: dogResting, waking: restMode === 'waking', frozen: freezeOn, bone: !!bonePos,
    distracted: !!doubleAt, investigating: investigating === 'sound', scenting: investigating === 'paw',
  } as const;
  const miniSide = Math.max(44, Math.min(72, boardSide * 0.19));

  return (
    <GradientBackground colors={themePalette.bg} landscape={landscape} night={nightMode} scenery weather={weather} still={lightDecor || paused || phase !== 'playing'}>
      <SafeAreaView ref={surfaceRef} style={[styles.safe, swiping && { touchAction: 'none' }]}
        {...(swiping ? pan.panHandlers : {})}>
        {/* Шапка: назад + буква + сердца + пауза + музыка (+ слоты на широком) */}
        <MazeHud
          height={topBarH}
          power={phase === 'playing' && <PowerButton selected={power} activate={activatePower}
            seconds={secondsLeft} spent={powerSpent} disabled={paused || !!aim} />}
          hearts={lives}
          badges={[
            ...(shieldOn ? ['🫧'] : []),
            ...(speedBoostOn ? ['🐟'] : []),
            ...(freezeOn ? ['❄️'] : []),
            ...(slowOn ? ['⏳'] : []),
          ]}
          paused={paused}
          canPause={phase === 'playing' && !aim}
          onPause={() => {
            playSfx('click');
            if (paused) resumeGame();
            else pauseGame();
          }}
          identity={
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
          }
          extra={
            slotsInline ? (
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
                  slotSize={low ? Math.min(20, Math.max(14, (r.width - 381) / level.word.length - 4)) : r.s(30)}
                />
              </Pressable>
            ) : null
          }
        />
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

        {/* Поле */}
        <View style={styles.boardRow}>
          <MazeViewport frame={frame} cat={catAnim} lead={camera}>
          <Animated.View
            style={{
              width: boardWidth,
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
              {...(swiping ? {} : pan.panHandlers)}
              style={[styles.boardBox, { width: '100%', height: '100%', backgroundColor: material[0], borderColor: material[2] }, SIZES.shadowLg]}
              accessibilityLabel={`Лабиринт: собери буквы слова ${level.word} по порядку и дойди до звезды. ${directions[controls.mode]}. Собрано ${collectedCount} из ${level.word.length}. Цель: ${currentIdx >= 0 ? `буква ${level.word[currentIdx]}` : 'звезда'}. Пёсик: ${!dogActive ? 'нет' : freezeOn ? 'заморожен' : bonePos ? 'занят косточкой' : dogResting ? (restMode === 'waking' ? 'просыпается' : 'спит') : dogMode === 'chase' ? 'гонится' : 'рядом'}.${hidden === 'box' ? ' Котёнок спрятался в коробке.' : ''}`}
            >
              <Svg width={boardWidth} height={boardSide} viewBox={`0 0 ${columns} ${maze.size}`}>
                <MazeBoardArt size={maze.size} columns={columns} walls={segments} interior={interior}
                  weather={weather} night={nightMode} light={lightDecor}
                  landscape={landscape} radius={SIZES.radiusLg / cell} decor={decor} />

                {puddles.length > 0 && <Puddles spots={puddles} trail={trail} light={lightDecor} />}
                {/* Ледяные дорожки зимы: плитки льда с искристыми бликами.
                    Под лапами кот скользит (CAT_ICE_* в advanceCat). */}
                {iceLanes.map((lane, li) =>
                  lane.map((c) => (
                    <G key={`ice-${li}-${c.x}-${c.y}`}>
                      <Rect
                        x={c.x + 0.08}
                        y={c.y + 0.08}
                        width={0.84}
                        height={0.84}
                        rx={0.14}
                        fill={APP_THEME.iceBlue}
                      />
                      <Circle cx={c.x + 0.32} cy={c.y + 0.36} r={0.05} fill={APP_THEME.snowflake} opacity={0.9} />
                      <Circle cx={c.x + 0.64} cy={c.y + 0.6} r={0.04} fill={APP_THEME.snowflake} opacity={0.7} />
                    </G>
                  )),
                )}

              </Svg>
              <WorldTiles cell={cell} field={terrain} taken={discovered} reduceMotion={reduceMotion || paused || phase !== 'playing'} />
              {mechanism && <MechanismGate plan={mechanism} open={passageOpen} cell={cell}
                still={reduceMotion || paused || phase !== 'playing'} />}
              {shelter && hidden !== 'box' && (
                <View pointerEvents="none" style={{ position: 'absolute', left: shelter.x * cell, top: shelter.y * cell }}>
                  <HideBox size={cell} />
                </View>
              )}
              <Svg width={boardWidth} height={boardSide} viewBox={`0 0 ${columns} ${maze.size}`} style={StyleSheet.absoluteFill}>
                {/* Лёгкий след котёнка (зимой - снежные следы) */}
                <PawTrail trail={trail} easy={isEasy} winter={winterMode} puddles={puddles}
                  light={lightDecor} space={landscape === 'space'} />

                {drawing && !paused && phase === 'playing' && (
                  <DrawnPath ref={ink} key={`${columns}-${cell}-${level.slug}`} />
                )}
                {/* Подсказка пути к следующей букве/звезде */}
                {hintPath && hintPath.length > 1 && (
                  <Path d={hintPath.map((p, i) => `${i ? 'L' : 'M'}${p.x + 0.5} ${p.y + 0.5}`).join(' ')}
                    fill="none" stroke={landscape === 'space' ? material[6] : APP_THEME.lagoon} strokeWidth={0.105}
                    strokeLinecap="round" strokeDasharray="0.08 0.2" />
                )}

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
                      <Rect x={c.x + 0.145} y={c.y + 0.21} width={0.71} height={0.7}
                        rx={warm ? 0.35 : 0.16} fill={current ? APP_THEME.toffee : warm ? APP_THEME.mazeVowelBorder : APP_THEME.mazeConsonantBorder} />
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
                      <Path d={`M${c.x + 0.34} ${c.y + 0.28} q0.15 -0.08 0.32 -0.03`}
                        stroke={APP_THEME.surface} strokeWidth={0.045} fill="none" opacity={0.8} strokeLinecap="round" />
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
              {landscape === 'space' && portals?.map((p, i) => (
                <PortalCell
                  key={`portal-${i}`}
                  pos={p}
                  px={cell}
                  emoji={themePalette.portalEmoji}
                  reduceMotion={reduceMotion || paused}
                />
              ))}

              {/* Костёр-чекпойнт: после поимки кот вернётся к последней
                  собранной букве, а не в начало лабиринта. */}
              {phase === 'playing' && collectedCount > 0 && (() => {
                const cp = maze.letterCells[collectedCount - 1];
                if (!cp) return null;
                return (
                  <View pointerEvents="none" style={{
                    position: 'absolute', left: cp.x * cell, top: cp.y * cell, width: cell, height: cell,
                    alignItems: 'center', justifyContent: 'center',
                  }}><PlayIcon kind="camp" size={cell * 0.62} /></View>
                );
              })()}

              {/* Секретики в тупиках: слабый блеск - награда за смелость */}
              {secretCells.map((c) => {
                const key = cellKey(c);
                if (secretTaken[key]) return null;
                return (
                  <View key={`secret-${key}`} pointerEvents="none" style={{
                    position: 'absolute', left: c.x * cell, top: c.y * cell, width: cell, height: cell,
                    opacity: 0.78, alignItems: 'center', justifyContent: 'center',
                  }}><PlayIcon kind="spark" size={cell * 0.42} /></View>
                );
              })}

              {/* Кость-отвлекалка для пёсика */}
              {bonePos && !(dogResting && !freezeOn) && (
                <ThrownBone from={bonePos.from} to={bonePos} cell={cell} progress={flight.progress} />
              )}

              {/* Звезда-финиш (в ночи видна только через свет) */}
              <StarCell pos={maze.finish} px={cell} ready={currentIdx < 0} reduceMotion={reduceMotion || paused} />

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
                <NightLayer key={level.slug}
                  grid={maze}
                  boardSide={boardSide}
                  catAnim={catAnim}
                  catPosition={catPosRef}
                  dogPosition={dogPosRef}
                  dogAngle={dogAngleRef}
                  nextLetter={targetCell}
                  litLamps={lamps.filter((l) => litLamps[cellKey(l)])}
                  goalCell={currentIdx < 0 ? maze.finish : null}
                  dogAnim={dogAnim}
                  dogRotate={dogBeamRot}
                  dogActive={dogActive && !dogResting}
                />
              )}

              {hintPath && hintPath.length > 2 && (
                <View pointerEvents="none" style={{ position: 'absolute', left: (hintPath[1]!.x + 0.15) * cell,
                  top: (hintPath[1]!.y + 0.15) * cell }}>
                  <AdventureSprite kind="ghost" state="float" size={cell * 0.7} reduceMotion={reduceMotion || paused} />
                </View>
              )}

              {/* «Нюх»: до трёх следов 🐾 по направлению к текущей цели.
                  Фон и отпечаток в одном SVG, чтобы фон не перекрывал лапку на вебе. */}
              {sniffHints.map((c, i) => (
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
                  <Svg width={cell * 0.62} height={cell * 0.62} viewBox="-2 -2 36 36">
                    <Circle cx={16} cy={16} r={17} fill={APP_THEME.surfaceLight} stroke={APP_THEME.accentGold} strokeWidth={1.5} />
                    <G fill={APP_THEME.lagoon} opacity={1 - 0.16 * i}>
                      <Path d="M7 23Q16 4 25 23C29 32 20 27 16 28C12 27 3 32 7 23Z" />
                      <Circle cx={5} cy={15} r={3.1} /><Circle cx={12} cy={8} r={3.5} />
                      <Circle cx={20} cy={8} r={3.5} /><Circle cx={27} cy={15} r={3.1} />
                    </G>
                  </Svg>
                </View>
              ))}

              {/* Луч пёсика: конус обрезается стенами (в патруле и погоне, не спит) */}
              {dogActive && !dogResting && (
                <DogBeam night={nightMode} origin={dogPosRef.current} direction={dogAngleRef.current}
                  anim={dogBeamAnim}
                  rotate={dogBeamRot}
                  opacity={dogBeamOpacity}
                  cell={cell}
                  grid={maze}
                  boardSide={boardSide}
                />
              )}

              {doubleAt && <View pointerEvents="none" style={{ position: 'absolute', top: doubleAt.y * cell, left: doubleAt.x * cell, opacity: 0.66 }}>
                <AdventureSprite kind="cat" size={cell} coat="pearl" reduceMotion={reduceMotion || paused} state="walk" />
                <View style={{ position: 'absolute', right: 0, top: 0 }}><PowerIcon id="echo" size={cell * 0.45} /></View>
              </View>}

              {/* Пёсик - персонаж, виден и в темноте (его луч тоже) */}
              {dogActive && (
                <DogView {...puppy} />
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
                  opacity: activePower === 'cloak' ? 0.49 : hidden === 'grass' && dogOn ? 0.58 : 1,
                }}
              >
                <Animated.View style={{ transform: [{ translateY: jumpLift }, { scale: catPop }] }}>
                  <Animated.View style={{ transform: [{ scale: catWinScale }] }}>
                    <MazeCat night={nightMode} alert={!bonePos && !doubleAt && (!!investigating || dogMode === 'chase')}
                      anim={catAnim} dog={dogActive && !dogResting && !freezeOn && !bonePos ? dogAnim : undefined} chasing={dogMode === 'chase'}
                      facing={catFacing} lift={jumpLift} target={targetCell ?? maze.finish} size={cell} skin={catSkin.id}
                      heading={heading} delighted={!!collectBurst && phase === 'playing' && !paused}
                      state={phase === 'won' ? 'happy' : phase === 'caught' ? 'sad' :
                        phase === 'playing' && !paused && walking ? (speedBoostOn ? 'run' : 'walk') : 'idle'}
                      reduceMotion={reduceMotion || paused} />
                  </Animated.View>
                </Animated.View>
              </Animated.View>

              {dogActive && <DogSignal {...puppy} />}
              {hidden === 'box' && shelter && (
                <View pointerEvents="none" style={{ position: 'absolute', left: shelter.x * cell, top: shelter.y * cell }}>
                  <HideBox size={cell} occupied />
                </View>
              )}
              {/* Снегопад зимы - поверх всего в поле, но сквозь него всё видно */}
              {winterMode ? (
                <Snowfall boardSide={boardSide} boardWidth={boardWidth} reduceMotion={lightDecor || paused || phase !== 'playing'} />
              ) : (
                <ThemeMotes theme={meadow ? 'forest' : mazeTheme} boardSide={boardSide} boardWidth={boardWidth} rainy={weather === 'rain'} reduceMotion={lightDecor || paused || phase !== 'playing'} />
              )}
            </View>

            {/* Фонарики ночи: тап зажигает свет навсегда. Соседи доски, а не
                дети PanResponder-слоя - тап не путается с ведением кота. */}
            {nightMode && phase === 'playing' &&
              lamps.map((l) => {
                const key = cellKey(l);
                const on = litLamps[key] === true;
                // Не зажжённый и не освещённый фонарик не видно и не нажать.
                if (!on && lampVisible[key] !== true) return null;
                return (
                  <Pressable
                    key={`lamp-${key}`}
                    onPress={() => lightLamp(l)}
                    disabled={on || paused}
                    pointerEvents={on ? 'none' : 'auto'}
                    hitSlop={Math.min(6, Math.max(0, (44 - cell) / 2))}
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
                          borderRadius: SIZES.radiusRound,
                          backgroundColor: APP_THEME.nightLampGlow,
                        }}
                      />
                    )}
                    <View style={{ opacity: on ? 1 : 0.94 }}><ToyIcon kind="lamp" size={cell * 0.75} /></View>
                  </Pressable>
                );
              })}

            {/* Золотая рамка доски - поверх поля, не влияет на раскладку */}
            <View pointerEvents="none" style={[styles.boardFrame, { borderColor: material[2] }]} />

            {aim && <JumpTargets origin={aim} cell={cell} options={options} onChoose={chooseJump} onCancel={resumeGame} />}

            {/* Мини-карта больших лабиринтов: весь путь, кот и пёсик разом */}
            {phase === 'playing' && !portrait && !frame.canZoom && !nightMode && maze.size >= 10 && r.width >= boardSide + 2 * miniSide + 42 && (
              <MiniMap
                maze={maze}
                side={miniSide}
                boardSide={boardSide}
                catAnim={catAnim}
                dogAnim={dogAnim}
                dogActive={dogActive}
                paper={themePalette.paper}
                border={themePalette.border}
                wall={material[2]}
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
                <BadgeLabel symbol="🔥" size={18} style={styles.comboText}>x{comboFlash.value}</BadgeLabel>
              </Animated.View>
            )}

            {/* Пауза для родителя: кадры стоят, прогресс не теряется */}
            {paused && !aim && !listening && phase === 'playing' && (
              <PauseOverlay
                mode="maze"
                controls={{ value: controls, onChange: value => {
                  chooseControls(value);
                  if (value.mode !== controls.mode) setOverview(value.mode === 'draw');
                } }}
                dog={dogOn}
                magnet={magnetOn}
                hints={hintsEnabled}
                sniff={sniffEnabled}
                onResume={() => { playSfx('click'); resumeGame(); }}
                onRestart={() => { playSfx('click'); pauseStart.current = 0; setPaused(false);
                  livesRef.current = 3; setLives(3);
                  catchesRef.current = 0; pathHintCountRef.current = 0; pathHintUsedRef.current = false;
                  resetRound('playing'); announceRound(); }}
                onMenu={() => {
                  playSfx('click');
                  if (router.canGoBack()) router.back();
                  else router.replace('/menu');
                }}
              />
            )}

          </Animated.View>
          </MazeViewport>
        </View>

        {low && phase === 'playing' && <View style={[styles.mapRail, withStick && styles.wideRail]}>
          {mapToggle}
          {toggleStick}
          {stickControl}
        </View>}
        {phase === 'playing' && !low && (
          <View style={styles.status}>
            {mapToggle}
            <Animated.View pointerEvents="none" style={[styles.guideChip, !aim && hintVisible && { opacity: hintOpacity }]}>
              <TipLabel style={styles.guideText} numberOfLines={1}>
                {aim ? 'Куда прыгнем?' : activePower && !hintVisible ? powers[activePower].label + ' · ' + secondsLeft + ' с' : hidden === 'box' ? '📦 Ты в укрытии!' : hidden && dogOn ? '🌿 Ты в укрытии!' : hintVisible ? `Осталось букв: ${lettersLeft}` : currentIdx < 0 ? '⭐ К звезде!' :
                  guideFrom ? 'Иди за привидением!' : sniff ? 'Иди по лапкам!' :
                  !collectedCount && (drawing || swiping) ? (r.width < 480
                    ? drawing ? 'Рисуй от котика' : 'Веди пальцем' : directions[controls.mode]) :
                  showGuide && !collectedCount ? (frame.canZoom ? 'К золотой букве!' : 'Веди котика к золотой букве') :
                  `Найди ${level.word[currentIdx]?.toUpperCase()}  ·  ${collectedCount} из ${level.word.length}`}
              </TipLabel>
            </Animated.View>
            {toggleStick}
          </View>
        )}

        {phase === 'playing' && (
          <View style={low ? styles.sideTools : withStick ? styles.stickDock : styles.dock}>
          {!low && stickControl}
          <View style={[styles.actionsRow, low && styles.sideKeys, !low && withStick && !aim && styles.stickKeys]}>
            {aim ? (
              <JumpControls options={options} onChoose={chooseJump} onCancel={resumeGame} />
            ) : (
              <>
                {hintsEnabled && <ToolButton
                  icon="guide"
                  label={guideFrom ? "Веди!" : "Путь"}
                  a11y="Показать подсказку пути"
                  onPress={showHintPath}
                  disabled={paused || !!guideFrom || currentIdx < 0}
                  tone={APP_THEME.accentGreen}
                />}
                {sniffEnabled && (
                  <ToolButton
                    icon="sniff"
                    label={sniff ? `Нюх · ${sniff.steps}` : 'Нюх'}
                    a11y="Нюх: показать следы к цели"
                    onPress={showSniff}
                    disabled={paused || !!sniff || !!guideFrom || currentIdx < 0}
                    tone={APP_THEME.accentPink}
                  />
                )}
                {dogOn && (
                  <ToolButton
                    icon="bone"
                    label={boneUsed ? '✓' : 'Кость'}
                    a11y="Бросить кость пёсику"
                    onPress={throwBone}
                    disabled={paused || boneUsed}
                    tone={APP_THEME.accentOrange}
                  />
                )}
                <ToolButton
                  icon="jump"
                  label={jumps === 0 ? '✓' : 'Прыжок'}
                  count={jumps > 1 ? jumps : undefined}
                  a11y="Прыгнуть через стенку"
                  onPress={doJump}
                  disabled={paused || !jumps}
                  tone={APP_THEME.accentBlue}
                />
              </>
            )}
          </View>
          </View>
        )}

        {/* Задание перед стартом: картинка-миссия вместо текстовой стены */}
        {phase === 'ready' && (
          <ScrollView style={[styles.overlayBox, { top: topBarH }]} contentContainerStyle={styles.overlayContent}>
            <View ref={enterCard} style={[CARD_STYLES.base, styles.overlayCard, { padding: low ? 6 : r.width <= 340 ? 10 : SIZES.paddingLg }]}>
              {!low && <View style={styles.readyStage}>
                <BadgeLabel symbol={bayName ? undefined : stage.icon} size={17} style={styles.readyStageText}>
                  {bayName ? 'Тайная бухта · ' + bayName : `${stage.name} · уровень ${level.number} из ${LEVELS.length}`}
                </BadgeLabel>
                {!secret && level.slug === dailyLevel().slug && (
                  <BadgeLabel symbol="🎁" size={16} style={styles.readyDaily} accessibilityLabel="Это лабиринт дня">Лабиринт дня</BadgeLabel>
                )}
              </View>}
              <Pressable
                onPress={() => { playSfx('click'); if (voiceEnabled) playWordVoice(level.slug); }}
                accessibilityRole="button"
                accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать`}
                style={[styles.readyWordRow, nightMode && { backgroundColor: APP_THEME.shell, borderColor: APP_THEME.moonSky }, low && { marginBottom: 8 }]}
              >
                {art.image ? (
                  <Image
                    source={art.image}
                    style={[styles.readyWordImage, low && { width: 58, height: 58 }]}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <BadgeIcon symbol={art.emoji ?? '✨'} size={low ? 48 : 64} />
                )}
                <View style={{ flex: 1 }}>
                  <BadgeLabel symbol={nightMode ? '🌙' : undefined} size={17} style={styles.readyLabel}>{nightMode ? 'Ночное задание' : 'Собери слово'}</BadgeLabel>
                  <Text style={[styles.readySyllables, level.word.length >= 7 && { fontSize: 17 }]} accessibilityLabel={`Слово по слогам: ${syllablesLabel}`}>
                    {syllablesLabel}
                  </Text>
                  {!low && riddleFor(level.slug) ? (
                    <BadgeLabel symbol="💭" size={18} style={styles.readyRiddle}>{riddleFor(level.slug)}</BadgeLabel>
                  ) : null}
                  {voiceEnabled && !low && <Text style={styles.readyHint}>Нажми и послушай</Text>}
                </View>
              </Pressable>
              {!low && <>
              <View style={styles.missionRow}>
                <View style={styles.missionStep}>
                  <AdventureSprite kind="cat" skin={catSkin.id} size={38} state="idle" reduceMotion={reduceMotion} />
                  <Text style={styles.missionText}>{freeOrder ? 'Собери буквы' : 'Буквы по порядку'}</Text>
                </View>
                <View style={styles.missionStep}>
                  <PlayIcon kind="star" size={36} />
                  <Text style={styles.missionText}>{hasFinale ? FINALE_TITLES[stage.index] : 'Дойди до звезды'}</Text>
                </View>
                {dogOn && (
                  <View style={styles.missionStep}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <AdventureSprite kind="dog" world={landscape} size={38} state="rest" reduceMotion={reduceMotion} />
                      {shelter && <HideBox size={32} />}
                    </View>
                    <Text style={styles.missionText}>{shelter ? 'Прячься в коробке' : `Пёсик ${nature.name}`}</Text>
                  </View>
                )}
                {nightMode && (
                  <View style={styles.missionStep}>
                    <ToyIcon kind="lamp" size={36} />
                    <Text style={styles.missionText}>Зажигай фонарики</Text>
                  </View>
                )}
                {iceLanes.length > 0 && (
                  <View style={styles.missionStep}>
                    <ToyIcon kind="freeze" size={36} />
                    <Text style={styles.missionText}>На льду скользко!</Text>
                  </View>
                )}
              </View>
              </>}
              <ChoosePower dog={dogOn} selected={power} low={low} pick={id => { playSfx('click'); setPower(id); }} />
              {!low && <View style={styles.worldHint}>
                <Svg width={34} height={34} viewBox="0 0 40 40">
                  <WorldIcon tile={worldEmblem[landscape]} />
                </Svg>
                <Text style={styles.readyBonus}>{bayName ? 'Тайная бухта · ' + bayName + ' · Иди к звезде' : WORLD_HINT[landscape]}</Text>
              </View>}
              <View style={styles.startRow}>
                <ControlPicker value={controls} onChange={chooseControls}/>
                <LightButton day={nightMode} size={48} onPress={() => {
                  playSfx('click');
                  setSelectedLight(!nightMode);
                  ymReachGoal('night_switch', { night: !nightMode, level: level.number });
                }} />
                <View style={{ flex: 1 }}>
                  <BigButton
                    label="▶ Погнали!"
                    a11y="Погнали, начать игру"
                    onPress={() => {
                      playSfx('click');
                      pointerRef.current = null;
                      runStartedAtRef.current = Date.now();
                      announceRound();
                      setWinSeconds(0);
                      setPhaseBoth('playing');
                      if (hintsEnabled) {
                        setShowGuide(true);
                        schedule(() => setShowGuide(false), 5200);
                      }
                    }}
                  />
                </View>
              </View>
            </View>
          </ScrollView>
        )}

        {/* Поимка: минус жизнь и перезапуск раунда */}
        {phase === 'caught' && lives <= 0 && (
          <ContinueModal mode="maze" canReward={level.number !== FIRST_DOG_LEVEL_NUMBER}
            onContinue={bonus => {
              playSfx('click');
              livesRef.current = 3;
              setLives(3);
              resetRound('playing', { keepProgress: true, respawn: lastLetter.current });
              if (bonus) {
                shieldRef.current = true;
                setShieldOn(true);
              }
            }}
            onRestart={() => {
              playSfx('click');
              livesRef.current = 3;
              setLives(3);
              resetRound('playing');
              announceRound();
            }}
            onExit={() => router.replace('/menu')} />
        )}
        {phase === 'caught' && lives > 0 && (
          <ScrollView style={[styles.overlayBox, { top: topBarH }]} contentContainerStyle={styles.overlayContent}>
            <View style={[CARD_STYLES.base, styles.overlayCard, { padding: SIZES.paddingXl }]}>
              <AdventureSprite kind="dog" world={landscape} size={66} reduceMotion={reduceMotion} />
              <Text style={styles.overlayTitle}>
                Ой! Пёсик догнал
              </Text>
              <View style={styles.caughtLives} accessibilityRole="text" accessibilityLabel={`Минус сердечко! Осталось: ${lives} из 3`}>
                <Text style={styles.caughtText}>Минус сердечко! Осталось:</Text>
                {[0, 1, 2].map(i => <BadgeIcon key={i} size={17} symbol={i < lives ? '❤️' : '🤍'} />)}
              </View>
              {/* Подсказка-навык: чему учит этот поймок */}
              <TipLabel style={styles.caughtTip}>
                {(() => {
                  // Совет меняется с каждой поимкой: чему учит игра.
                  const tips = [
                    '💡 Спрячься за стеной — пёсик не видит сквозь стены',
                    '🦴 Брось кость — пёсик отвлечётся',
                    '🐾 Прыжок перенесёт через стенку',
                    '⭐ Собери слово — звезда зажжётся',
                    '🔥 Костёр у последней буквы - твой чекпойнт',
                    ...(magnetOn ? ['🧲 Магнит подтянет цель поближе'] : []),
                    ...(sniffEnabled ? ['🐽 «Нюх» оставит след к цели'] : []),
                    ...(portals ? [`${themePalette.portalEmoji} Портал перенесёт в другой конец лабиринта`] : []),
                  ];
                  return tips[catchesRef.current % tips.length]!;
                })()}
              </TipLabel>
              <Text style={styles.restartHint}>Сейчас попробуем ещё раз…</Text>
            </View>
          </ScrollView>
        )}

        {/* «Ворота-картинка»: слово собрано, выбираем картинку к нему */}
        {listening && practice && (
          <ListeningStop stats={practice} level={level.number} word={level.word}
            chunks={splitSyllables(level.word)} easy={isEasy} syllables={syllableMode}
            voice={voiceEnabled} onStats={setPractice} onReturn={help => {
              if (help && sniffEnabled && !guideFrom) setSniff({ from: catRef.current, steps: 5 });
              ymReachGoal('listening_return');
              setListening(false);
              resumeGame();
            }} />
        )}
        {phase === 'finale' && (
          <WorldFinale stage={stage.index} reduceMotion={reduceMotion} onComplete={finishFinale}
            onMenu={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/menu');
            }} />
        )}
        <WordGateModal
          visible={phase === 'gate'}
          level={level}
          options={gateOptions}
          wrong={wrongGate}
          voiceEnabled={voiceEnabled}
          onHear={() => { if (voiceEnabled) playWordVoice(level.slug); }}
          onChoose={chooseGate}
          onExit={() => router.canGoBack() ? router.back() : router.replace('/menu')}
        />

        {/* Победа */}
        <WinCard
          visible={phase === 'won'}
          world={landscape}
          bayName={bayName}
          level={level}
          art={art}
          stage={stage}
          next={next}
          syllablesLabel={syllablesLabel}
          summary={{
            stars: winStars,
            starAnims: winStarAnims,
            seconds: winSeconds,
            parSeconds: level.timeLimitSec ?? parTimeForSize(maze.size),
            catches: winCatches,
            hintUsed: winHintUsed,
            bestSeconds: winBest?.seconds,
            newRecord: winBest?.isNew,
          }}
          progress={{
            bonusesFound: bonuses.filter((b) => bonusTaken[cellKey(b.cell)]).length,
            bonusesTotal: bonuses.length,
            secretsFound: Object.keys(secretTaken).length,
            secretsTotal: secretCells.length + worldSecrets(terrain, dogOn),
            lampsFound: nightMode ? lamps.filter((l) => litLamps[cellKey(l)]).length : 0,
            lampsTotal: nightMode ? lamps.length : 0,
          }}
          stageJustCompleted={stageJustCompleted}
          stickerScale={winStickerScale}
          wordScale={winWordScale}
          onHearWord={() => { if (voiceEnabled) playWordVoice(level.slug); }}
          onRhyme={() => {
            if (!voiceEnabled) return;
            // Стих слова, если записан; иначе стих про букву.
            if (hasWordRhymeVoice(level.slug)) playWordRhymeVoice(level.slug);
            else playRhymeVoice(level.letter);
          }}
          onHouse={() => { playSfx('click'); router.replace('/house'); }}
          onNext={() => {
            playSfx('click');
            if (secret) { if (router.canGoBack()) router.back(); else router.replace('/menu'); return; }
            router.replace({ pathname: '/maze', params: { slug: next.slug, difficulty, dog: dogEnabled ? '1' : '0', voice: voiceEnabled ? '1' : '0', hints: hintsEnabled ? '1' : '0', magnet: magnetOn ? '1' : '0', theme: themeSetting, sniff: sniffEnabled ? '1' : '0', skin: catSkin.id, free: freeOrder ? '1' : '0', ...lightParams(nightChoice(params.cycle)), winter: winterMode ? '1' : '0', gate: gateOn ? '1' : '0', vibration: params.vibration ?? '1', syllable: syllableMode ? '1' : '0' } });
          }}
          onPrint={() => openExternal(printSheetUrl(level.slug))}
          onAgain={() => {
            playSfx('click');
            catchesRef.current = 0; // свежая попытка - рейтинг заново
            pathHintUsedRef.current = false;
            pathHintCountRef.current = 0;
            // «Ещё раз» - тоже свежие сердечки, как и новый уровень.
            livesRef.current = 3;
            setLives(3);
            resetRound('playing');
            announceRound();
          }}
          onAllLetters={() => {
            playSfx('click');
            if (router.canGoBack()) router.back();
            else router.replace('/menu');
          }}
        />
        {rewardToast && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rewardToast,
              r.isMobilePhone && styles.mobileToast,
              r.isMobilePhone && (low ? { left: 325, right: 5 } : { top: topBarH }),
              {
                opacity: rewardAnim,
                transform: [
                  { translateY: rewardAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) },
                  { scale: rewardAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
                ],
              },
            ]}
          >
            <BadgeIcon symbol={rewardToast.icon} size={r.isMobilePhone ? 26 : 36} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[styles.rewardToastTitle, r.isMobilePhone && { fontSize: 14 }]}>{rewardToast.title}</Text>
              <Text numberOfLines={1} style={styles.rewardToastSub}>{rewardToast.sub}</Text>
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
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 0,
  },
  status: { height: 48, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6, paddingHorizontal: 6 },
  mapRail: { position: 'absolute', top: 52, left: 8, bottom: 0, justifyContent: 'center', alignItems: 'center', gap: 8 },
  wideRail: { left: 3 },
  dock: { minHeight: 62 },
  stickDock: { minHeight: 116, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: 4 },
  stickKeys: { width: 144, gap: 6, paddingHorizontal: 2, paddingBottom: 0 },
  sideTools: { position: 'absolute', right: 4, top: 52, bottom: 0, width: 76, justifyContent: 'center' },
  sideKeys: { flexDirection: 'column', alignItems: 'center', paddingHorizontal: 0, gap: 4, paddingBottom: 0 },
  guideChip: {
    flexShrink: 1,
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
    touchAction: 'none',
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
    minHeight: 58,
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    paddingBottom: SIZES.paddingXs,
  },
  toolBtn: {
    width: 64,
    minHeight: 52,
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
    borderBottomWidth: 4,
    ...SIZES.shadowSm,
  },
  toolBtnUsed: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderColor: APP_THEME.textMuted,
  },
  counter: { position: 'absolute', top: -3, right: -3, minWidth: 22, height: 22,
    alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound,
    borderWidth: 2, borderColor: APP_THEME.surface, backgroundColor: APP_THEME.lagoon },
  countText: { color: APP_THEME.surface, fontSize: 12, fontWeight: '900' },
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
    minHeight: 44,
    justifyContent: 'center',
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
  overlayBox: { ...StyleSheet.absoluteFill, backgroundColor: APP_THEME.overlaySoft },
  overlayContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: SIZES.paddingSm },
  overlayCard: {
    alignItems: 'center',
    maxWidth: 438,
    width: '100%',
    borderWidth: 0,
    borderRadius: SIZES.radiusXl,
  },
  readyStage: {
    borderRadius: SIZES.radiusRound,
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
  startRow: { width: '100%', maxWidth: 345, flexDirection: 'row', alignItems: 'center', gap: 8 },
  readyWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    marginTop: SIZES.paddingSm,
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.paddingSm,
  },
  readyLabel: {
    color: APP_THEME.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  readyWordImage: {
    width: 78,
    height: 78,
    borderRadius: SIZES.radiusMd,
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
    color: APP_THEME.sloganWarm,
    fontSize: 22,
    fontWeight: '900',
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
  missionIcon: { fontSize: 28, lineHeight: 38 },
  bonusList: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    gap: SIZES.paddingXs, marginVertical: SIZES.paddingSm,
  },
  bonusTag: {
    flexDirection: 'row', gap: 3, alignItems: 'center', borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surfaceMuted, paddingHorizontal: 6, paddingVertical: 3,
  },
  bonusText: { fontSize: 12, color: APP_THEME.textPrimary, fontWeight: '700' },
  missionText: {
    color: APP_THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
  },
  worldHint: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    backgroundColor: APP_THEME.shell, paddingHorizontal: 10, paddingVertical: 3, borderRadius: SIZES.radiusMd,
  },
  readyBonus: {
    flexShrink: 1,
    color: APP_THEME.lagoonEdge,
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
  caughtLives: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'center' },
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
  mobileToast: { top: 2, left: '12%', right: '12%', height: 46, paddingVertical: 2, gap: 7, paddingHorizontal: 10 },
  rewardToastTitle: { color: APP_THEME.textPrimary, fontWeight: 'bold', fontSize: 16 },
  rewardToastSub: { color: APP_THEME.textSecondary, fontSize: 12, marginTop: 2 },
});

