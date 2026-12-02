import type { VoiceChannelName, WarmAssetSource } from '../utils/audioEngine';
import { LETTER_AUDIO, WORD_AUDIO } from '../utils/letterAudio';
import { SYLLABLE_AUDIO } from '../utils/syllableAudio';
import { SENTENCE_AUDIO } from '../utils/sentenceAudio';
import { ACTION_AUDIO } from '../utils/actionAudio';

import { LETTER_VARIANTS } from './alphabet';
import { LETTER_WORDS } from './bubbles';
import { SPOT_WORDS } from './spotItData';
import { LETTER_TILES } from './match3';
import { MOSAIC_IMAGES } from './mosaicData';
import { SNAKE_WORDS } from './snakeWords';
import { BUILD_WORDS, BUILD_WORDS_EASY } from './buildWords';
import { BASE_SENTENCE_WORDS, SENTENCES } from './buildSentences';
import { SENTENCE_VIDEOS } from './sentenceVideos';
import { DISTRACTOR_SYLLABLES, ZAITSEV_WORDS, ZAITSEV_WORDS_EASY } from './zaitsevData';

/**
 * Наборы прогрева медиа по экранам (слоистая предзагрузка Tier 1–3).
 *
 * ЧИСТЫЙ(data) модуль: только списки источников, никаких fetch'ей - исполнение
 * в `utils/mediaPreloader.ts`. Механика не знает, что качать; данные не знают
 * ни про сеть, ни про LRU.
 *
 * НЕ прогреваем осознанно (см. mediaPreloader): стихи styhi/styhi_words
 * (60+ МБ PCM, открываются явным тапом), actions (96 фраз, on-demand decode
 * ~20 мс), музыка (lazy-стрим).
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
const STARTUP_ACTION_KEYS = ['soberislovo', 'naidybukvu', 'molodec', 'otlichno'] as const;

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

/** memory.tsx - 48 карточек, режим «Слог»/«Слово». Слоги НЕ дублируем: разбор
 * слова не алгоритмический (МЫШ|КА), ошибка копии сделает кэш бесполезным;
 * их оставляем on-demand. */
const MEMORY_WORDS = [
  'КОТ', 'ПЁС', 'МЫШКА', 'ЗАЯЦ', 'МИШКА', 'ПАНДА', 'ЛИСА', 'ТИГР', 'ЛЕВ',
  'ЖАБА', 'СВИНКА', 'КОРОВА', 'МАРТЫШКА', 'КУРИЦА', 'СОВА', 'ПИНГВИН',
  'РЫБА', 'ЧЕРЕПАХА', 'БАБОЧКА', 'СЛОН',
  'АРБУЗ', 'БАНАН', 'ЯБЛОКО', 'ВИНОГРАД', 'КЛУБНИКА', 'АПЕЛЬСИН', 'ЛИМОН',
  'ВИШНЯ', 'ПЕРСИК', 'КИВИ',
  'ЛУНА', 'СОЛНЦЕ', 'ЁЛКА', 'ЦВЕТОК', 'ТЮЛЬПАН', 'ГРИБ', 'РАДУГА',
  'ЗВЕЗДА', 'ОБЛАКО',
  'МАШИНА', 'АВТОБУС', 'ТАКСИ', 'САМОЛЁТ', 'РАКЕТА', 'ПАРОВОЗ',
  'ПАРУСНИК', 'ВЕРТОЛЁТ', 'МОТОЦИКЛ',
];

/** missing-letter.tsx - PUZZLES (слова пазлов; буквы уже прогреты Tier 1). */
const MISSING_LETTER_WORDS = [
  'КОТ', 'ЛИСА', 'ВОЛК', 'ЗАЯЦ', 'МЕДВЕДЬ', 'ТИГР', 'СЛОН', 'ЖИРАФ',
  'ЗЕБРА', 'ПАНДА', 'ОБЕЗЬЯНА', 'СЫР', 'ХЛЕБ', 'ТОРТ', 'ПИЦЦА', 'ЯБЛОКО',
  'БАНАН', 'МОРКОВЬ', 'АРБУЗ', 'ЛЕС', 'ГОРА', 'РЕКА', 'СОЛНЦЕ', 'ЛУНА',
  'ЗВЕЗДА', 'ОБЛАКО', 'СНЕГ', 'МАШИНА', 'ПОЕЗД', 'САМОЛЁТ', 'РАКЕТА',
  'РОБОТ', 'ТЕЛЕФОН', 'ДОМ', 'СТУЛ', 'КРОВАТЬ', 'ОКНО', 'ДВЕРЬ', 'ЕЛЬ',
  'РЫБА', 'КОРОВА', 'МОЛОКО', 'КУРИЦА', 'СОБАКА', 'КАРТИНА', 'МОРЕ', 'КОЗА',
];

/** trace-letter.tsx - TASKS (слово в именительном - им и играет). */
const TRACE_LETTER_WORDS = [
  'Слон', 'Кот', 'Собака', 'Заяц', 'Медведь', 'Лиса', 'Ёжик', 'Тигр',
  'Лев', 'Панда', 'Жираф', 'Зебра', 'Сова', 'Пингвин',
  'Дом', 'Цветок', 'Гриб', 'Яблоко',
];

// ─── Карта «экран → наборы прогрева» (Tier 2) ──────────────────────

export type WarmSet = { channel: VoiceChannelName; sources: WarmAssetSource[] };

const poolWords = (): string[] =>
  Object.values(LETTER_WORDS).flatMap((entries) => entries.map((e) => e.word));

const buildWordSounds = (): string[] => {
  const all = [...BUILD_WORDS, ...BUILD_WORDS_EASY];
  return [...all.flatMap((w) => w.syllables.map((s) => s.sound)), ...all.map((w) => w.text)];
};

const buildSentenceWords = (): string[] => [
  ...BASE_SENTENCE_WORDS,
  ...SENTENCES.flatMap((s) => s.words.map((w) => w.text)),
];

const zaitsevSyllables = (): string[] => [
  ...ZAITSEV_WORDS.flatMap((w) => w.syllables.map((s) => s.text)),
  ...ZAITSEV_WORDS_EASY.flatMap((w) => w.syllables.map((s) => s.text)),
  ...DISTRACTOR_SYLLABLES.map((s) => s.text),
];

/** match3 (волна B, 2026-11-09): тап по плитке играет её слоги через
 * playSyllableSound - греем слоги ВСЕХ плиток LETTER_TILES (34 слова,
 * ~70 слогов) рядом со словами плиток. */
const match3Syllables = (): string[] =>
  Object.values(LETTER_TILES).flatMap((t) => t.syllables);

/** Route name → наборы прогрева. Экраны зовут `preloadForRoute(route)`. */
export const ROUTE_WARM_SETS: Record<string, WarmSet[]> = {
  study: [
    // Дефолтные слова и буквы уже в Tier 1 - на входе догреваем остальные
    // варианты. Стихи styhi/ не греем (см. шапку).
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
  'build-word': [{ channel: 'syllable', sources: syllableSources(buildWordSounds()) }],
  'build-sentence': [
    { channel: 'word', sources: wordSources(buildSentenceWords()) },
    { channel: 'sentence', sources: Object.values(SENTENCE_AUDIO) },
  ],
  'zaitsev-cubes': [{ channel: 'syllable', sources: syllableSources(zaitsevSyllables()) }],
  // «Альбом слов»: сетка собранных слов змейки - тот же пул, что у snake;
  // вход в альбом напрямую (без игры в змейку) тоже обслужен из памяти.
  'word-album': [{ channel: 'word', sources: wordSources(SNAKE_WORDS.map((w) => w.word)) }],
  // «Найди и покажи»: озвучка найденных объектов - пул слов сцен.
  'spot-it': [{ channel: 'word', sources: wordSources(SPOT_WORDS) }],
  // «Пианино»: 8 слогов (МА, ПА, БА, ДА, КА, ТА, НА, ЛА) - ноты синтез, не греем.
  'letter-piano': [{ channel: 'syllable', sources: syllableSources(['МА', 'ПА', 'БА', 'ДА', 'КА', 'ТА', 'НА', 'ЛА']) }],
};

/**
 * Видео-петли по маршрутам (волна 2026-11-18: build-sentence). В ROUTE_WARM_SETS
 * их включить нельзя - тот обслуживает только голосовые каналы (mp3). Исполнение
 * - `preloadVideoAssets` в `utils/imagePrefetch.ts`, вызывается из
 * `preloadRouteBlocking` параллельно с голосовыми наборами под тем же гейтом.
 */
export const ROUTE_VIDEO_WARM: Record<string, WarmAssetSource[]> = {
  'build-sentence': Object.values(SENTENCE_VIDEOS),
};

/** Буквы - Tier 1 (уровень app, одинаковый для всех экранов). */
export function letterSources(): WarmAssetSource[] {
  return Object.values(LETTER_AUDIO);
}

// ─── Логотип игры для экрана загрузки (GameLoadingOverlay) ──────────
// Пока пакет медиа маршрута грузится, оверлей показывает логотип ИМЕННО
// этой игры - файл маленький (17-80 КБ webp) и уже в кэше: карточку с ним
// ребёнок только что тапнул в меню. Копия require'ов из data/menuGames.ts:
// по конвенции проекта списки меню не импортируются (как imagePrefetch.ts
// и premium.ts держат свои копии).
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
  'build-word': require('../../assets/images/logos/build-word.webp'),
  'build-sentence': require('../../assets/images/logos/build-sentence.webp'),
  'zaitsev-cubes': require('../../assets/images/logos/zaitsev.webp'),
  'spot-it': require('../../assets/images/logos/spot.webp'),
  'letter-piano': require('../../assets/images/logos/piano.webp'),
};
