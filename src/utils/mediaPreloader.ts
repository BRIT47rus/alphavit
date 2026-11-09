import { Asset } from 'expo-asset';
import { Image } from 'expo-image';

import { warmVoiceAssets, type VoiceChannelName } from './audioEngine';
import { LETTER_AUDIO, WORD_AUDIO } from './letterAudio';
import { SYLLABLE_AUDIO } from './syllableAudio';
import { SENTENCE_AUDIO } from './sentenceAudio';
import { preloadMenuImages, preloadVideoPosters } from './imagePrefetch';

import { LETTER_VARIANTS } from '../data/alphabet';
import { LETTER_WORDS } from '../data/bubbles';
import { LETTER_TILES } from '../data/match3';
import { MOSAIC_IMAGES } from '../data/mosaicData';
import { SNAKE_WORDS } from '../data/snakeWords';
import { BUILD_WORDS, BUILD_WORDS_EASY } from '../data/buildWords';
import { BASE_SENTENCE_WORDS, SENTENCES } from '../data/buildSentences';
import { DISTRACTOR_SYLLABLES, ZAITSEV_WORDS, ZAITSEV_WORDS_EASY } from '../data/zaitsevData';

/**
 * Слоистая предзагрузка медиа (Task «Слоистая предзагрузка медика Tier 0–3»).
 *
 * «Всё на старте» невозможно: ~45 МБ файлов + ×10 при декодировании в PCM не
 * влезают ни в лимит Game Ready, ни в память. Здесь единая карта «что и когда»:
 *
 * • **Tier 0 — блокирующий (≤ ~1 МБ):** логотипы 12 игр + 4 категории + шапка
 *   (`preloadMenuImages`). Game Ready ждёт его с потолком (см. _layout) —
 *   ребёнок видит меню сразу с картинками.
 * • **Tier 1 — фон сразу после Game Ready:** буферы 33 mp3 букв + постеры
 *   всех 38 видео (591 КБ, кэш expo-image). Сеть/декоды не мешают boot.
 * • **Tier 2 — при входе на экран (`preloadForRoute`), не блокируя рендер:**
 *   mp3 слов/слогов, нужные ИМЕННО этому экрану (списки ниже, из data/).
 * • **Tier 3 — idle (requestIdleCallback / таймер ~5 с):** картинки слов
 *   (те самые 15 МБ jpg) в HTTP-кэш браузера — без декодирования, только кэш.
 *
 * Стихи (styhi/styhi_words, ~15 МБ mp3 → 60+ МБ PCM) и actions (96 файлов)
 * НЕ прогреваются: декод их файлов на порядок дороже кэша остальных тап-фидов,
 * а вымещение из LRU моментально выкинуло бы всё нужное. Их ход — on-demand
 * decode (~20 мс decode + ~50–300 мс fetch на CDN).
 *
 * Экраны НЕ знают, что качать — карта всех наборов живёт здесь.
 */

// ─── Хелперы: слово/слог → asset-модули, которые есть в картах ──────────

const lower = (s: string): string => s.trim().toLowerCase();

/** Модули слов, у которых есть запись в WORD_AUDIO (без дублей, порядок не важен). */
function wordSources(words: Iterable<string>): number[] {
  const set = new Set<number>();
  for (const w of words) {
    const mod = WORD_AUDIO[lower(w)];
    if (typeof mod === 'number') set.add(mod);
  }
  return [...set];
}

/** Модули слогов из SYLLABLE_AUDIO (ключ = слог строчными). */
function syllableSources(syllables: Iterable<string>): number[] {
  const set = new Set<number>();
  for (const s of syllables) {
    const mod = SYLLABLE_AUDIO[lower(s)];
    if (typeof mod === 'number') set.add(mod);
  }
  return [...set];
}

// ─── Пулы слов для экранов, чьи данные живут внутри app-файла ──────────
// Экспортировать их из файла маршрута нельзя (Expo Router запрещает лишние
// named exports у экранов), поэтому списки слов дублируются здесь ТОЛЬКО
// строчными именами (не картинки/файлы). Стареют безопасно: слово, которого
// нет в WORD_AUDIO, просто не греется — play декодирует по требованию.
// TODO (по согласию владельца): вынести пулы в src/data/, тогда заменить
// ручные списки на импорты.

/** memory.tsx — 48 карточек, режим «Слог»/«Слово». Слоги НЕ дублируем: они
 * берутся из этого же экрана, разбор слова не алгоритмический (МЫШ|КА), ошибка
 * дублирования сделает кэш бесполезным; их оставляем on-demand. */
const MEMORY_WORDS = [
  'КОТ', 'ПЁС', 'МЫШКА', 'ЗАЯЦ', 'МИШКА', 'ПАНДА', 'ЛИСА', 'ТИГР', 'ЛЕВ',
  'ЖАБА', 'СВИНКА', 'КОРОВА', 'МАРТЫШКА', 'КУРИЦА', 'СОВА', 'ПИНГВИН',
  'РЫБА', 'ЧЕРЕПАХА', 'БАБОЧКА', 'СЛОН',
  'АРБУЗ', 'БАНАН', 'ЯБЛОКО', 'ВИНОГРАД', 'КЛУБНИКА', 'АПЕЛЬСИН', 'ЛИМОН',
  'ВИШНЯ', 'ПЕРСИК', 'КИВИ',
  'ЛУНА', 'СОЛНЦЕ', 'ЁЛКА', 'ЦВЕТОК', 'ТЮЛЬПАН', 'ГРИБ', 'РАДУГА',
  'ЗВЕЗДА', 'ОБЛАКО',
  'МАШИНА', 'АВТОБУС', 'ТАКСИ', 'САМОЛЁТ', 'РАКЕТА', 'ПАРАВОЗ',
  'ПАРУСНИК', 'ВЕРТОЛЁТ', 'МОТОЦИКЛ',
];

/** missing-letter.tsx — PUZZLES (слова пазлов; буквы уже повеяны Tier 1). */
const MISSING_LETTER_WORDS = [
  'КОТ', 'ЛИСА', 'ВОЛК', 'ЗАЯЦ', 'МЕДВЕДЬ', 'ТИГР', 'СЛОН', 'ЖИРАФ',
  'ЗЕБРА', 'ПАНДА', 'ОБЕЗЬЯНА', 'СЫР', 'ХЛЕБ', 'ТОРТ', 'ПИЦЦА', 'ЯБЛОКО',
  'БАНАН', 'МОРКОВЬ', 'АРБУЗ', 'ЛЕС', 'ГОРА', 'РЕКА', 'СОЛНЦЕ', 'ЛУНА',
  'ЗВЕЗДА', 'ОБЛАКО', 'СНЕГ', 'МАШИНА', 'ПОЕЗД', 'САМОЛЁТ', 'РАКЕТА',
  'РОБОТ', 'ТЕЛЕФОН', 'ДОМ', 'СТУЛ', 'КРОВАТЬ', 'ОКНО', 'ДВЕРЬ', 'ЕЛЬ',
  'РЫБА', 'КОРОВА', 'МОЛОКО', 'КУРИЦА', 'СОБАКА', 'КАРТИНА', 'МОРЕ', 'КОЗА',
];

/** trace-letter.tsx — TASKS (слово в именительном — им и играет). */
const TRACE_LETTER_WORDS = [
  'Слон', 'Кот', 'Собака', 'Заяц', 'Медведь', 'Лиса', 'Ёжик', 'Тигр',
  'Лев', 'Панда', 'Жираф', 'Зебра', 'Сова', 'Пингвин',
  'Дом', 'Цветок', 'Гриб', 'Яблоко',
];

// ─── Карта «экран → наборы прогрева» (Tier 2) ─────────────────────────

type WarmSet = { channel: VoiceChannelName; sources: number[] };

const allPoolWords = (): string[] =>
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

const studyVariantWords = (): string[] =>
  Object.values(LETTER_VARIANTS).flatMap((variants) => variants.map((v) => v.word));

const routeWarmSets: Record<string, WarmSet[]> = {
  study: [
    { channel: 'word', sources: wordSources(studyVariantWords()) },
    // Стихи из styhi/ НЕ греем (см. шапку) — «Стих» декодирует по тапу.
  ],
  bubbles: [{ channel: 'word', sources: wordSources(allPoolWords()) }],
  game: [{ channel: 'word', sources: wordSources(allPoolWords()) }],
  match3: [{ channel: 'word', sources: wordSources(Object.values(LETTER_TILES).map((t) => t.word)) }],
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
};

// ─── Tier 0 ───────────────────────────────────────────────────────────

/** Логотипы 12 игр + 4 категории + шапка (≤ ~1 МБ webp) — их ждёт Game Ready. */
export function preloadTier0(): Promise<void> {
  return preloadMenuImages();
}

/** Логотипы не дольше заданного лимита (Game Ready ждёт с потолком, см. _layout). */
export async function preloadTier0Capped(limitMs: number): Promise<void> {
  await new Promise<void>((resolve) => {
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      resolve();
    };
    let timer: ReturnType<typeof setTimeout> | null = setTimeout(settle, limitMs);
    void preloadTier0().then(settle, settle);
  });
}

// ─── Tier 1 ───────────────────────────────────────────────────────────

/** Буквы mp3 (≈0.5 МБ, ~4.6 МБ PCM) + постеры всех видео (591 КБ кэш expo-image). */
export function preloadTier1Background(): void {
  void Promise.all([
    warmVoiceAssets('letter', Object.values(LETTER_AUDIO)),
    preloadVideoPosters(),
  ]).catch(() => {});
}

// ─── Tier 2: вызывается каждый экран при монтировании ─────────────────

/** Прогрев наборов конкретного маршрута (карта — routeWarmSets выше).
 * Не бросается, ничего не ждёт/не блокирует, ошибки глотаются. */
export function preloadForRoute(route: string): void {
  const sets = routeWarmSets[route];
  if (!sets) return;
  for (const set of sets) {
    void warmVoiceAssets(set.channel, set.sources).catch(() => {});
  }
}

// ─── Tier 3: idle — картинки слов в HTTP-кэш ──────────────────────────

let idleScheduled = false;

/** Картинки слов study (85 вариантов, ~15 МБ jpg — только HTTP-кэш, без декода
 * в память) — когда вкладка простаивает. Никакого блокирования. */
export function scheduleIdlePreload(): void {
  if (idleScheduled) return;
  idleScheduled = true;

  const run = () => {
    void (async () => {
      try {
        const modules = [
          ...new Set(
            Object.values(LETTER_VARIANTS)
              .flatMap((variants) => variants.map((v) => v.emoji))
              .filter((m): m is number => typeof m === 'number'),
          ),
        ];
        const uris = (
          await Promise.all(
            modules.map(async (m) => {
              try {
                const asset = Asset.fromModule(m);
                if (!asset.downloaded) await asset.downloadAsync().catch(() => null);
                return asset.localUri ?? asset.uri ?? null;
              } catch {
                return null;
              }
            }),
          )
        ).filter((u): u is string => u !== null);
        if (uris.length === 0) return;
        await Image.prefetch(uris, 'disk').catch(() => false);
      } catch {
        // Tier 3 — приятный бонус, ошибки не важны
      }
    })();
  };

  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(() => run(), { timeout: 10_000 });
  } else {
    setTimeout(run, 5000);
  }
}
