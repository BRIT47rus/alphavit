import type { VoiceChannelName, WarmAssetSource } from '../utils/audioEngine';
import { LETTER_AUDIO, WORD_AUDIO } from '../utils/letterAudio';
import { SYLLABLE_AUDIO } from '../utils/syllableAudio';
import { ACTION_AUDIO } from '../utils/actionAudio';

import { LETTER_VARIANTS } from './alphabet';
import { LETTER_WORDS } from './bubbles';
import { SPOT_WORDS } from './spotItData';
import { LETTER_TILES } from './match3';
import { MOSAIC_IMAGES } from './mosaicData';
import { SNAKE_WORDS } from './snakeWords';

/**
 * Наборы прогрева медиа по экранам (слоистая предзагрузка Tier 1–3).
 *
 * ЧИСТЫЙ(data) модуль: только списки источников, никаких fetch'ей - исполнение
 * в `utils/mediaPreloader.ts`. Механика не знает, что качать; данные не знают
 * ни про сеть, ни про LRU.
 *
 * НЕ прогреваем осознанно (см. mediaPreloader): actions (96 фраз, on-demand
 * decode ~20 мс), музыка (lazy-стрим).
 */

// ─── Хелперы: слово/слог → asset-модули из голосовых карт ───────────
// ⚠ В бандле require() ассета НЕ всегда число: на web Metro отдаёт строку-URI
// (а картинку - дескриптор-объект {uri}), на native - число-модуль. Поэтому
// фильтр только «есть значение», никаких typeof === 'number' (bug волны
// 2026-11-09: отфильтровывали ВСЁ на web → прогрев слов не качался вообще).

export const lower = (s: string): string => s.trim().toLowerCase();

/** Модули слов, у которых есть запись в WORD_AUDIO (дедуп). */
export function wordSources(words: Iterable<string>): WarmAssetSource[] {
  const set = new Set<WarmAssetSource>();
  for (const w of words) {
    const mod = WORD_AUDIO[lower(w)];
    if (mod !== undefined) set.add(mod as number);
  }
  return [...set];
}

/** Модули слогов из SYLLABLE_AUDIO (ключ = слог строчными). */
export function syllableSources(syllables: Iterable<string>): WarmAssetSource[] {
  const set = new Set<WarmAssetSource>();
  for (const s of syllables) {
    const mod = SYLLABLE_AUDIO[lower(s)];
    if (mod !== undefined) set.add(mod as number);
  }
  return [...set];
}

// ─── Дефолтные множества (Tier 1) ────────────────────────────────────

/** Слово ПЕРВОГО варианта каждой буквы - то, что звучит при первом тапе
 * по букве в «Азбуке» (и это же слово у большинства других игр-пулов).
 * Прогревается в Tier 1 вместе с буквами: к моменту тапа мгновенно. */
export function defaultWordSources(): WarmAssetSource[] {
  return wordSources(Object.values(LETTER_VARIANTS).flatMap((variants) => (variants[0] ? [variants[0].word] : [])));
}

/**
 * Первые фразы-действия стартового минимума splash (блокирующая загрузка
 * 2026-11-09): самые частые в первые ~30 с сессии - задания двух самых
 * популярных игр и две универсальные похвалы. Файлы маленькие (~40 КБ mp3),
 * PCM после декода - единицы МБ. Остальные 92 фразы - on-demand decode
 * (задержка скрыта расписанием «похвала → следующий звук»).
 */
const STARTUP_ACTION_KEYS = ['naidybukvu', 'molodec', 'otlichno'] as const;

export function startupActionSources(): WarmAssetSource[] {
  return STARTUP_ACTION_KEYS.map((key) => ACTION_AUDIO[key]).filter((m): m is number => m !== undefined);
}

/** Картинки ПЕРВОГО варианта каждой буквы (require-модули) - карточка слева
 * в «Азбуке»/большинство пулов рисует именно их; греются в Tier 1.
 * emoji может быть числом-модулем (native), строкой-URI или дескриптором
 * {uri} (web) - берём всё, что не эмодзи-строка. */
export function defaultStudyImageModules(): WarmAssetSource[] {
  const set = new Set<WarmAssetSource>();
  for (const variants of Object.values(LETTER_VARIANTS)) {
    const first = variants[0];
    if (first && typeof first.emoji !== 'string') set.add(first.emoji as number);
  }
  return [...set];
}

/** Все варианты слов study (85) - Tier 2 маршрута study. */
export function studyWordSources(): WarmAssetSource[] {
  return wordSources(Object.values(LETTER_VARIANTS).flatMap((variants) => variants.map((v) => v.word)));
}

// ─── Пулы слов для экранов, чьи данные живут внутри app-файла ────────
// Экспортировать их из файла маршрута нельзя (Expo Router запрещает лишние
// named exports у экранов), поэтому списки слов дублируются здесь ТОЛЬКО
// строчными именами (не картинки/файлы). Стареют безопасно: слово, которого
// нет в WORD_AUDIO, просто не греется - play декодирует по требованию.
// TODO (по согласию владельца): вынести пулы в src/data/, тогда заменить
// ручные списки на импорты.

/** memory.tsx - карточки режима «Слово». Записи слов есть (2026-11-23,
 * WORD_AUDIO) - Tier 2 прогревает их. Список держим синхронно с
 * data/memoryPools.ts (EMOJI_POOL). */
const MEMORY_WORDS = [
  'CAT', 'DOG', 'MOUSE', 'BEAR', 'PANDA', 'FOX', 'TIGER', 'LION',
  'FROG', 'PIG', 'COW', 'MONKEY', 'HEN', 'OWL', 'PENGUIN',
  'FISH', 'TURTLE', 'BUTTERFLY', 'ELEPHANT', 'UNICORN',
  'WATERMELON', 'BANANA', 'APPLE', 'GRAPES', 'STRAWBERRY', 'ORANGE', 'LEMON',
  'CHERRY', 'PEACH', 'KIWI',
  'MOON', 'SUN', 'TREE', 'FLOWER', 'TULIP', 'MUSHROOM', 'RAINBOW',
  'STAR', 'CLOUD',
  'CAR', 'BUS', 'TAXI', 'AIRPLANE', 'ROCKET', 'TRAIN',
  'BOAT', 'HELICOPTER', 'MOTORBIKE',
];

/** missing-letter.tsx - PUZZLES (слова пазлов; буквы уже прогреты Tier 1).
 * EN-версия: синхронно с data/missingLetterPuzzles.ts. */
const MISSING_LETTER_WORDS = [
  'CAT', 'DOG', 'FOX', 'WOLF', 'BEAR', 'TIGER', 'ELEPHANT', 'GIRAFFE',
  'ZEBRA', 'PANDA', 'MONKEY', 'RABBIT', 'BIRD', 'OWL', 'GOAT', 'HEN',
  'DUCK', 'FROG', 'MOUSE', 'SNAKE',
  'CHEESE', 'BREAD', 'CAKE', 'PIZZA', 'APPLE', 'BANANA', 'CARROT',
  'WATERMELON', 'MILK',
  'FOREST', 'RIVER', 'SUN', 'MOON', 'STAR', 'CLOUD', 'SNOW', 'RAINBOW',
  'CAR', 'TRAIN', 'AIRPLANE', 'ROCKET', 'ROBOT', 'PHONE',
  'HOUSE', 'CHAIR', 'BED', 'WINDOW', 'DOOR',
];

/** trace-letter.tsx - TASKS (слово на обороте карточки, запись en-US).
 * Синхронно с data/traceLetter.ts (поля word). */
const TRACE_LETTER_WORDS = [
  'Elephant', 'Cat', 'Dog', 'Rabbit', 'Bear', 'Fox', 'Hedgehog', 'Tiger',
  'Lion', 'Panda', 'Giraffe', 'Zebra', 'Owl', 'Penguin',
  'Wolf', 'Cow',
  'House', 'Flower', 'Mushroom', 'Apple',
  'Watermelon', 'Banana',
];

// ─── Карта «экран → наборы прогрева» (Tier 2) ──────────────────────

export type WarmSet = { channel: VoiceChannelName; sources: WarmAssetSource[] };

const poolWords = (): string[] =>
  Object.values(LETTER_WORDS).flatMap((entries) => entries.map((e) => e.word));

/** match3 (волна B, 2026-11-09): тап по плитке играет её слоги через
 * playSyllableSound - греем слоги ВСЕХ плиток LETTER_TILES (34 слова,
 * ~70 слогов) рядом со словами плиток. */
const match3Syllables = (): string[] =>
  Object.values(LETTER_TILES).flatMap((t) => t.syllables);

/** Route name → наборы прогрева. Экраны зовут `preloadForRoute(route)`. */
export const ROUTE_WARM_SETS: Record<string, WarmSet[]> = {
  study: [
    // Дефолтные слова и буквы уже в Tier 1 - на входе догреваем остальные
    // варианты слов.
    { channel: 'word', sources: studyWordSources() },
  ],
  bubbles: [{ channel: 'word', sources: wordSources(poolWords()) }],
  game: [{ channel: 'word', sources: wordSources(poolWords()) }],
  match3: [
    { channel: 'word', sources: wordSources(Object.values(LETTER_TILES).map((t) => t.word)) },
    { channel: 'syllable', sources: syllableSources(match3Syllables()) },
  ],
  snake: [{ channel: 'word', sources: wordSources(SNAKE_WORDS.map((w) => w.word)) }],
  mosaic: [{ channel: 'word', sources: wordSources(MOSAIC_IMAGES.map((i) => i.text)) }],
  'missing-letter': [{ channel: 'word', sources: wordSources(MISSING_LETTER_WORDS) }],
  memory: [{ channel: 'word', sources: wordSources(MEMORY_WORDS) }],
  'trace-letter': [{ channel: 'word', sources: wordSources(TRACE_LETTER_WORDS) }],
  // «Альбом слов»: сетка собранных слов змейки - тот же пул, что у snake;
  // вход в альбом напрямую (без игры в змейку) тоже обслужен из памяти.
  'word-album': [{ channel: 'word', sources: wordSources(SNAKE_WORDS.map((w) => w.word)) }],
  // «Найди и покажи»: озвучка найденных объектов - пул слов сцен.
  'spot-it': [{ channel: 'word', sources: wordSources(SPOT_WORDS) }],
};

/**
 * Видео-петли по маршрутам. В ROUTE_WARM_SETS их включить нельзя - тот
 * обслуживает только голосовые каналы (mp3). Исполнение - `preloadVideoAssets`
 * в `utils/imagePrefetch.ts`, вызывается из `preloadRouteBlocking` параллельно
 * с голосовыми наборами под тем же гейтом.
 * EN-версия: forLive-видео слов не греются по маршрутам (небольшой пул,
 * on-demand достаточно).
 */
export const ROUTE_VIDEO_WARM: Record<string, WarmAssetSource[]> = {};

/** Буквы - Tier 1 (уровень app, одинаковый для всех экранов). */
export function letterSources(): WarmAssetSource[] {
  return Object.values(LETTER_AUDIO);
}

// ─── Логотип игры для экрана загрузки (GameLoadingOverlay) ──────────
// Пока пакет медиа маршрута грузится, оверлей показывает логотип ИМЕННО
// этой игры - файл уже в кэше (карточку с ним ребёнок только что тапнул
// в меню). Копия require'ов из en-game/src/data/menuGames.ts: по конвенции
// проекта списки меню не импортируются (как imagePrefetch.ts и premium.ts).
export const ROUTE_LOGOS: Record<string, number> = {
  study: require('../../assets/images/logos/study.webp'),
  bubbles: require('../../assets/images/logos/bubbles-logo.webp'),
  game: require('../../assets/images/logos/game.webp'),
  match3: require('../../assets/images/logos/match3-logo.webp'),
  snake: require('../../assets/images/logos/snake.webp'),
  mosaic: require('../../assets/images/logos/mosaic.webp'),
  'missing-letter': require('../../assets/images/logos/missing-letter-logo.webp'),
  memory: require('../../assets/images/logos/memory-logo.webp'),
  'trace-letter': require('../../assets/images/logos/trace-letter.webp'),
  'spot-it': require('../../assets/images/logos/spot.webp'),
  'draw-letter': require('../../assets/images/logos/draw-letter.webp'),
};
