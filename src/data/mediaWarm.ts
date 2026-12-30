import { Platform } from 'react-native';
import type { VoiceChannelName, WarmAssetSource } from '../utils/audioEngine';
import { LETTER_AUDIO, WORD_AUDIO } from '../utils/letterAudio';
import { LETTER_AUDIO_EN, WORD_AUDIO_EN } from '../utils/letterAudioEn';
import { SYLLABLE_AUDIO } from '../utils/syllableAudio';
import { SENTENCE_AUDIO } from '../utils/sentenceAudio';
import { ACTION_AUDIO } from '../utils/actionAudio';
import type { Lang } from '../i18n/language';

import { LETTER_VARIANTS } from './alphabet';
import { WEB_STUDY_VARIANTS } from './studyVariants';
import { LETTER_VARIANTS as LETTER_VARIANTS_EN } from './alphabetEn';
import { LETTER_WORDS } from './bubbles';
import { LETTER_WORDS as LETTER_WORDS_EN } from './bubblesEn';
import { SPOT_WORDS } from './spotItData';
import { SPOT_WORDS as SPOT_WORDS_EN } from './spotItDataEn';
import { LETTER_TILES } from './match3';
import { LETTER_TILES as LETTER_TILES_EN } from './match3En';
import { MOSAIC_IMAGES } from './mosaicData';
import { MOSAIC_IMAGES as MOSAIC_IMAGES_EN } from './mosaicDataEn';
import { SNAKE_WORDS } from './snakeWords';
import { SNAKE_WORDS as SNAKE_WORDS_EN } from './snakeWordsEn';
import { PUZZLES as PUZZLES_EN } from './missingLetterPuzzlesEn';
import { EMOJI_POOL as EMOJI_POOL_EN } from './memoryPoolsEn';
import { TASKS as TASKS_EN } from './traceLetterEn';
import { BUILD_WORDS, BUILD_WORDS_EASY } from './buildWords';
import { DOROZHKA_WARM_SYLLABLES } from './dorozhka';
import { PAROVOZIK_WARM_SOUNDS, PAROVOZIK_WARM_WORDS } from './parovozik';
import { REBUS_WARM_SYLLABLES, REBUS_WARM_WORDS } from './rebuses';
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

/** Модули слов, у которых есть запись в WORD_AUDIO / WORD_AUDIO_EN (дедуп).
 *  EN-слова с пробелами нормализуются как в letterAudio («Ice cream» →
 *  'ice-cream'); ключи RU и EN не пересекаются (кириллица против латиницы). */
export function wordSources(words: Iterable<string>): WarmAssetSource[] {
  const set = new Set<WarmAssetSource>();
  for (const w of words) {
    const key = lower(w).replace(/\s+/g, '-');
    const mod = WORD_AUDIO[key] ?? WORD_AUDIO_EN[key];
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
export function defaultWordSources(lang: Lang): WarmAssetSource[] {
  const variants =
    lang === 'en' ? Object.values(LETTER_VARIANTS_EN) : Object.values(LETTER_VARIANTS);
  return wordSources(variants.flatMap((v) => (v[0] ? [v[0].word] : [])));
}

/**
 * Первые фразы-действия стартового минимума splash (блокирующая загрузка
 * 2026-11-09): самые частые в первые ~30 с сессии - задания двух самых
 * популярных игр и две универсальные похвалы. Файлы маленькие (~40 КБ mp3),
 * PCM после декода - единицы МБ. Остальные 92 фразы - on-demand decode
 * (задержка скрыта расписанием «похвала → следующий звук»).
 */
const STARTUP_ACTION_KEYS = ['soberislovo', 'naidybukvu', 'molodec', 'otlichno'] as const;

/** Фразы стартового минимума. EN-режим: отдельных EN-записей фраз нет
 *  (en/actions была байт-в-байт копией actions/ и удалена 2026-12-04) -
 *  греем одни и те же русские файлы для обоих языков. */
export function startupActionSources(): WarmAssetSource[] {
  return STARTUP_ACTION_KEYS.map((key) => ACTION_AUDIO[key]).filter((m): m is number => m !== undefined);
}

/** Картинки ПЕРВОГО варианта каждой буквы (require-модули) - карточка слева
 * в «Азбуке»/большинство пулов рисует именно их; греются в Tier 1.
 * emoji может быть числом-модулем (native), строкой-URI или дескриптором
 * {uri} (web) - берём всё, что не эмодзи-строка. */
export function defaultStudyImageModules(lang: Lang): WarmAssetSource[] {
  const map = lang === 'en' ? LETTER_VARIANTS_EN : LETTER_VARIANTS;
  const set = new Set<WarmAssetSource>();
  for (const variants of Object.values(map)) {
    const first = variants[0];
    if (first && typeof first.emoji !== 'string') set.add(first.emoji as number);
  }
  return [...set];
}

/** Прогреваем записи всех примеров, включая дополнительные слова веб-азбуки. */
export function studyWordSources(lang: Lang): WarmAssetSource[] {
  const ru = Platform.OS === 'web' ? WEB_STUDY_VARIANTS : LETTER_VARIANTS;
  const map = lang === 'en' ? LETTER_VARIANTS_EN : ru;
  return wordSources(Object.values(map).flatMap((variants) => variants.map((v) => v.word)));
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

/** Route name → наборы прогрева. Экраны зовут `preloadForRoute(route)`
 *  (исполнение выбирает язык через routeWarmSets ниже). */
export const ROUTE_WARM_SETS: Record<string, WarmSet[]> = {
  study: [
    // Дефолтные слова и буквы уже в Tier 1 - на входе догреваем остальные
    // варианты. Стихи styhi/ не греем (см. шапку).
    { channel: 'word', sources: studyWordSources('ru') },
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
  // «Поезд слов»: тот же пул слогов, что у «Собери слово» (скин).
  'word-train': [{ channel: 'syllable', sources: syllableSources(buildWordSounds()) }],
  // «Ребусы»: элементы-картинки и ВСЕ ответы (записи у всех, кроме
  // СЫРНИК - TTS до записи) + слоги-чипы шифра; буквы уже в Tier 1.
  rebus: [
    { channel: 'word', sources: wordSources(REBUS_WARM_WORDS) },
    { channel: 'syllable', sources: syllableSources(REBUS_WARM_SYLLABLES) },
  ],
  // «Тянем дорожку»: слоги сетки (17 согласных × записанные гласные);
  // лупы согласных не греются (их файлов пока нет, DOROZHKA_HUM_AUDIO)
  dorozhka: [{ channel: 'syllable', sources: syllableSources(DOROZHKA_WARM_SYLLABLES) }],
  // «Паровозик звуков»: слова всех грузов и звуки-буквы задания (записи карты)
  'parovozik-zvukov': [
    { channel: 'action', sources: Platform.OS === 'web' ? [
      ACTION_AUDIO['parovozik-start'], ACTION_AUDIO['gde-spryatalsya-zvuk'],
      ...PAROVOZIK_WARM_SOUNDS.map(s => ACTION_AUDIO[`parovozik-${s}`]),
    ] : [ACTION_AUDIO['logopediya-parovozik-title'], ACTION_AUDIO['logopediya-parovozik-intro']] },
    { channel: 'word', sources: wordSources(PAROVOZIK_WARM_WORDS) },
    {
      channel: 'letter',
      sources: Platform.OS === 'web' ? [] : PAROVOZIK_WARM_SOUNDS.map(s => LETTER_AUDIO[s]),
    },
  ],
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

/** Буквы - Tier 1 (уровень app, одинаковый для всех экранов): RU 33 / EN 26. */
export function letterSources(lang: Lang): WarmAssetSource[] {
  return Object.values(lang === 'en' ? LETTER_AUDIO_EN : LETTER_AUDIO);
}

// ─── EN: карта «экран → наборы прогрева» (порт en-game/src/data/mediaWarm) ──

const enPoolWords = (): string[] =>
  Object.values(LETTER_WORDS_EN).flatMap((entries) => entries.map((e) => e.word));

/**
 * EN-версия карты прогрева: те же маршруты, EN-пулы из src/data/*En.ts
 * (не дублируем списки словами - данные уже в src, см. TODO выше).
 * Слоги match3 в EN не греем: записей EN-слогов нет, «слог=слово» играет
 * записью слова (она уже в word-наборе), остальное - TTS по требованию.
 * Слоговые игры (build-word/build-sentence/zaitsev/letter-piano) в EN-меню
 * скрыты - их наборов здесь нет.
 */
const EN_ROUTE_WARM_SETS: Record<string, WarmSet[]> = {
  study: [{ channel: 'word', sources: studyWordSources('en') }],
  bubbles: [{ channel: 'word', sources: wordSources(enPoolWords()) }],
  game: [{ channel: 'word', sources: wordSources(enPoolWords()) }],
  match3: [
    { channel: 'word', sources: wordSources(Object.values(LETTER_TILES_EN).map((t) => t.word)) },
  ],
  snake: [{ channel: 'word', sources: wordSources(SNAKE_WORDS_EN.map((w) => w.word)) }],
  mosaic: [{ channel: 'word', sources: wordSources(MOSAIC_IMAGES_EN.map((i) => i.text)) }],
  'missing-letter': [{ channel: 'word', sources: wordSources(PUZZLES_EN.map((p) => p.word)) }],
  memory: [
    {
      channel: 'word',
      sources: wordSources(
        EMOJI_POOL_EN.map((e) => e.word).filter((w): w is string => typeof w === 'string'),
      ),
    },
  ],
  'trace-letter': [{ channel: 'word', sources: wordSources(TASKS_EN.map((t) => t.word)) }],
  // «Альбом слов»: сетка собранных слов змейки - тот же пул, что у snake.
  'word-album': [{ channel: 'word', sources: wordSources(SNAKE_WORDS_EN.map((w) => w.word)) }],
  // «Найди и покажи»: озвучка найденных объектов - пул слов сцен.
  'spot-it': [{ channel: 'word', sources: wordSources(SPOT_WORDS_EN) }],
};

/** Наборы прогрева маршрута по языку; нет маршрута в карте языка - пусто
 *  (исполнение - mediaPreloader, язык он читает сам через getLang()). */
export function routeWarmSets(route: string, lang: Lang): WarmSet[] {
  return (lang === 'en' ? EN_ROUTE_WARM_SETS[route] : ROUTE_WARM_SETS[route]) ?? [];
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
  'word-train': require('../../assets/images/logos/word-train.webp'),
  'parovozik-zvukov': require('../../assets/images/logos/parovozik-zvukov.webp'),
  'rebus': require('../../assets/images/logos/rebus.webp'),
  'dorozhka': require('../../assets/images/logos/dorozhka.webp'),
  'build-sentence': require('../../assets/images/logos/build-sentence.webp'),
  'zaitsev-cubes': require('../../assets/images/logos/zaitsev.webp'),
  'spot-it': require('../../assets/images/logos/spot.webp'),
  'letter-piano': require('../../assets/images/logos/piano.webp'),
};
