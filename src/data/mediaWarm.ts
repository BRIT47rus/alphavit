import type { VoiceChannelName, WarmAssetSource } from '../utils/audioEngine';
import { LETTER_AUDIO, WORD_AUDIO } from '../utils/letterAudio';
import { SYLLABLE_AUDIO } from '../utils/syllableAudio';
import { SENTENCE_AUDIO } from '../utils/sentenceAudio';
import { ACTION_AUDIO } from '../utils/actionAudio';

import { LETTER_VARIANTS } from './alphabet';
import { LETTER_WORDS } from './bubbles';
import { LETTER_TILES } from './match3';
import { MOSAIC_IMAGES } from './mosaicData';
import { SNAKE_WORDS } from './snakeWords';
import { BUILD_WORDS, BUILD_WORDS_EASY } from './buildWords';
import { BASE_SENTENCE_WORDS, SENTENCES } from './buildSentences';
import { DISTRACTOR_SYLLABLES, ZAITSEV_WORDS, ZAITSEV_WORDS_EASY } from './zaitsevData';

/**
 * РќР°Р±РѕСЂС‹ РїСЂРѕРіСЂРµРІР° РјРµРґРёР° РїРѕ СЌРєСЂР°РЅР°Рј (СЃР»РѕРёСЃС‚Р°СЏ РїСЂРµРґР·Р°РіСЂСѓР·РєР° Tier 1вЂ“3).
 *
 * Р§РРЎРўР«Р™(data) РјРѕРґСѓР»СЊ: С‚РѕР»СЊРєРѕ СЃРїРёСЃРєРё РёСЃС‚РѕС‡РЅРёРєРѕРІ, РЅРёРєР°РєРёС… fetch'РµР№ вЂ” РёСЃРїРѕР»РЅРµРЅРёРµ
 * РІ `utils/mediaPreloader.ts`. РњРµС…Р°РЅРёРєР° РЅРµ Р·РЅР°РµС‚, С‡С‚Рѕ РєР°С‡Р°С‚СЊ; РґР°РЅРЅС‹Рµ РЅРµ Р·РЅР°СЋС‚
 * РЅРё РїСЂРѕ СЃРµС‚СЊ, РЅРё РїСЂРѕ LRU.
 *
 * РќР• РїСЂРѕРіСЂРµРІР°РµРј РѕСЃРѕР·РЅР°РЅРЅРѕ (СЃРј. mediaPreloader): СЃС‚РёС…Рё styhi/styhi_words
 * (60+ РњР‘ PCM, РѕС‚РєСЂС‹РІР°СЋС‚СЃСЏ СЏРІРЅС‹Рј С‚Р°РїРѕРј), actions (96 С„СЂР°Р·, on-demand decode
 * ~20 РјСЃ), РјСѓР·С‹РєР° (lazy-СЃС‚СЂРёРј).
 */

// в”Ђв”Ђв”Ђ РҐРµР»РїРµСЂС‹: СЃР»РѕРІРѕ/СЃР»РѕРі в†’ asset-РјРѕРґСѓР»Рё РёР· РіРѕР»РѕСЃРѕРІС‹С… РєР°СЂС‚ в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
// вљ  Р’ Р±Р°РЅРґР»Рµ require() Р°СЃСЃРµС‚Р° РќР• РІСЃРµРіРґР° С‡РёСЃР»Рѕ: РЅР° web Metro РѕС‚РґР°С‘С‚ СЃС‚СЂРѕРєСѓ-URI
// (Р° РєР°СЂС‚РёРЅРєСѓ вЂ” РґРµСЃРєСЂРёРїС‚РѕСЂ-РѕР±СЉРµРєС‚ {uri}), РЅР° native вЂ” С‡РёСЃР»Рѕ-РјРѕРґСѓР»СЊ. РџРѕСЌС‚РѕРјСѓ
// С„РёР»СЊС‚СЂ С‚РѕР»СЊРєРѕ В«РµСЃС‚СЊ Р·РЅР°С‡РµРЅРёРµВ», РЅРёРєР°РєРёС… typeof === 'number' (bug РІРѕР»РЅС‹
// 2026-11-09: РѕС‚С„РёР»СЊС‚СЂРѕРІС‹РІР°Р»Рё Р’РЎРЃ РЅР° web в†’ РїСЂРѕРіСЂРµРІ СЃР»РѕРІ РЅРµ РєР°С‡Р°Р»СЃСЏ РІРѕРѕР±С‰Рµ).

export const lower = (s: string): string => s.trim().toLowerCase();

/** РњРѕРґСѓР»Рё СЃР»РѕРІ, Сѓ РєРѕС‚РѕСЂС‹С… РµСЃС‚СЊ Р·Р°РїРёСЃСЊ РІ WORD_AUDIO (РґРµРґСѓРї). */
export function wordSources(words: Iterable<string>): WarmAssetSource[] {
  const set = new Set<WarmAssetSource>();
  for (const w of words) {
    const mod = WORD_AUDIO[lower(w)];
    if (mod !== undefined) set.add(mod as number);
  }
  return [...set];
}

/** РњРѕРґСѓР»Рё СЃР»РѕРіРѕРІ РёР· SYLLABLE_AUDIO (РєР»СЋС‡ = СЃР»РѕРі СЃС‚СЂРѕС‡РЅС‹РјРё). */
export function syllableSources(syllables: Iterable<string>): WarmAssetSource[] {
  const set = new Set<WarmAssetSource>();
  for (const s of syllables) {
    const mod = SYLLABLE_AUDIO[lower(s)];
    if (mod !== undefined) set.add(mod as number);
  }
  return [...set];
}

// в”Ђв”Ђв”Ђ Р”РµС„РѕР»С‚РЅС‹Рµ РјРЅРѕР¶РµСЃС‚РІР° (Tier 1) в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

/** РЎР»РѕРІРѕ РџР•Р Р’РћР“Рћ РІР°СЂРёР°РЅС‚Р° РєР°Р¶РґРѕР№ Р±СѓРєРІС‹ вЂ” С‚Рѕ, С‡С‚Рѕ Р·РІСѓС‡РёС‚ РїСЂРё РїРµСЂРІРѕРј С‚Р°РїРµ
 * РїРѕ Р±СѓРєРІРµ РІ В«РђР·Р±СѓРєРµВ» (Рё СЌС‚Рѕ Р¶Рµ СЃР»РѕРІРѕ Сѓ Р±РѕР»СЊС€РёРЅСЃС‚РІР° РґСЂСѓРіРёС… РёРіСЂ-РїСѓР»РѕРІ).
 * РџСЂРѕРіСЂРµРІР°РµС‚СЃСЏ РІ Tier 1 РІРјРµСЃС‚Рµ СЃ Р±СѓРєРІР°РјРё: Рє РјРѕРјРµРЅС‚Сѓ С‚Р°РїР° РјРіРЅРѕРІРµРЅРЅРѕ. */
export function defaultWordSources(): WarmAssetSource[] {
  return wordSources(Object.values(LETTER_VARIANTS).flatMap((variants) => (variants[0] ? [variants[0].word] : [])));
}

/**
 * Первые фразы-действия стартового минимума splash (блокирующая загрузка
 * 2026-11-09): самые частые в первые ~30 с сессии — задания двух самых
 * популярных игр и две универсальные похвалы. Файлы маленькие (~40 КБ mp3),
 * PCM после декода — единицы МБ. Остальные 92 фразы — on-demand decode
 * (задержка скрыта расписанием «похвала → следующий звук»).
 */
const STARTUP_ACTION_KEYS = ['soberislovo', 'naidybukvu', 'molodec', 'otlichno'] as const;

export function startupActionSources(): WarmAssetSource[] {
  return STARTUP_ACTION_KEYS.map((key) => ACTION_AUDIO[key]).filter((m): m is number => m !== undefined);
}

/** РљР°СЂС‚РёРЅРєРё РџР•Р Р’РћР“Рћ РІР°СЂРёР°РЅС‚Р° РєР°Р¶РґРѕР№ Р±СѓРєРІС‹ (require-РјРѕРґСѓР»Рё) вЂ” РєР°СЂС‚РѕС‡РєР° СЃР»РµРІР°
 * РІ В«РђР·Р±СѓРєРµВ»/Р±РѕР»СЊС€РёРЅСЃС‚РІРѕ РїСѓР»РѕРІ СЂРёСЃСѓРµС‚ РёРјРµРЅРЅРѕ РёС…; РіСЂРµСЋС‚СЃСЏ РІ Tier 1.
 * emoji РјРѕР¶РµС‚ Р±С‹С‚СЊ С‡РёСЃР»РѕРј-РјРѕРґСѓР»РµРј (native), СЃС‚СЂРѕРєРѕР№-URI РёР»Рё РґРµСЃРєСЂРёРїС‚РѕСЂРѕРј
 * {uri} (web) вЂ” Р±РµСЂС‘Рј РІСЃС‘, С‡С‚Рѕ РЅРµ СЌРјРѕРґР·Рё-СЃС‚СЂРѕРєР°. */
export function defaultStudyImageModules(): WarmAssetSource[] {
  const set = new Set<WarmAssetSource>();
  for (const variants of Object.values(LETTER_VARIANTS)) {
    const first = variants[0];
    if (first && typeof first.emoji !== 'string') set.add(first.emoji as number);
  }
  return [...set];
}

/** Р’СЃРµ РІР°СЂРёР°РЅС‚С‹ СЃР»РѕРІ study (85) вЂ” Tier 2 РјР°СЂС€СЂСѓС‚Р° study. */
export function studyWordSources(): WarmAssetSource[] {
  return wordSources(Object.values(LETTER_VARIANTS).flatMap((variants) => variants.map((v) => v.word)));
}

// в”Ђв”Ђв”Ђ РџСѓР»С‹ СЃР»РѕРІ РґР»СЏ СЌРєСЂР°РЅРѕРІ, С‡СЊРё РґР°РЅРЅС‹Рµ Р¶РёРІСѓС‚ РІРЅСѓС‚СЂРё app-С„Р°Р№Р»Р° в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
// Р­РєСЃРїРѕСЂС‚РёСЂРѕРІР°С‚СЊ РёС… РёР· С„Р°Р№Р»Р° РјР°СЂС€СЂСѓС‚Р° РЅРµР»СЊР·СЏ (Expo Router Р·Р°РїСЂРµС‰Р°РµС‚ Р»РёС€РЅРёРµ
// named exports Сѓ СЌРєСЂР°РЅРѕРІ), РїРѕСЌС‚РѕРјСѓ СЃРїРёСЃРєРё СЃР»РѕРІ РґСѓР±Р»РёСЂСѓСЋС‚СЃСЏ Р·РґРµСЃСЊ РўРћР›Р¬РљРћ
// СЃС‚СЂРѕС‡РЅС‹РјРё РёРјРµРЅР°РјРё (РЅРµ РєР°СЂС‚РёРЅРєРё/С„Р°Р№Р»С‹). РЎС‚Р°СЂРµСЋС‚ Р±РµР·РѕРїР°СЃРЅРѕ: СЃР»РѕРІРѕ, РєРѕС‚РѕСЂРѕРіРѕ
// РЅРµС‚ РІ WORD_AUDIO, РїСЂРѕСЃС‚Рѕ РЅРµ РіСЂРµРµС‚СЃСЏ вЂ” play РґРµРєРѕРґРёСЂСѓРµС‚ РїРѕ С‚СЂРµР±РѕРІР°РЅРёСЋ.
// TODO (РїРѕ СЃРѕРіР»Р°СЃРёСЋ РІР»Р°РґРµР»СЊС†Р°): РІС‹РЅРµСЃС‚Рё РїСѓР»С‹ РІ src/data/, С‚РѕРіРґР° Р·Р°РјРµРЅРёС‚СЊ
// СЂСѓС‡РЅС‹Рµ СЃРїРёСЃРєРё РЅР° РёРјРїРѕСЂС‚С‹.

/** memory.tsx вЂ” 48 РєР°СЂС‚РѕС‡РµРє, СЂРµР¶РёРј В«РЎР»РѕРіВ»/В«РЎР»РѕРІРѕВ». РЎР»РѕРіРё РќР• РґСѓР±Р»РёСЂСѓРµРј: СЂР°Р·Р±РѕСЂ
 * СЃР»РѕРІР° РЅРµ Р°Р»РіРѕСЂРёС‚РјРёС‡РµСЃРєРёР№ (РњР«РЁ|РљРђ), РѕС€РёР±РєР° РєРѕРїРёРё СЃРґРµР»Р°РµС‚ РєСЌС€ Р±РµСЃРїРѕР»РµР·РЅС‹Рј;
 * РёС… РѕСЃС‚Р°РІР»СЏРµРј on-demand. */
const MEMORY_WORDS = [
  'РљРћРў', 'РџРЃРЎ', 'РњР«РЁРљРђ', 'Р—РђРЇР¦', 'РњРРЁРљРђ', 'РџРђРќР”Рђ', 'Р›РРЎРђ', 'РўРР“Р ', 'Р›Р•Р’',
  'Р–РђР‘Рђ', 'РЎР’РРќРљРђ', 'РљРћР РћР’Рђ', 'РњРђР РўР«РЁРљРђ', 'РљРЈР РР¦Рђ', 'РЎРћР’Рђ', 'РџРРќР“Р’РРќ',
  'Р Р«Р‘Рђ', 'Р§Р•Р Р•РџРђРҐРђ', 'Р‘РђР‘РћР§РљРђ', 'РЎР›РћРќ',
  'РђР Р‘РЈР—', 'Р‘РђРќРђРќ', 'РЇР‘Р›РћРљРћ', 'Р’РРќРћР“Р РђР”', 'РљР›РЈР‘РќРРљРђ', 'РђРџР•Р›Р¬РЎРРќ', 'Р›РРњРћРќ',
  'Р’РРЁРќРЇ', 'РџР•Р РЎРРљ', 'РљРР’Р',
  'Р›РЈРќРђ', 'РЎРћР›РќР¦Р•', 'РЃР›РљРђ', 'Р¦Р’Р•РўРћРљ', 'РўР®Р›Р¬РџРђРќ', 'Р“Р РР‘', 'Р РђР”РЈР“Рђ',
  'Р—Р’Р•Р—Р”Рђ', 'РћР‘Р›РђРљРћ',
  'РњРђРЁРРќРђ', 'РђР’РўРћР‘РЈРЎ', 'РўРђРљРЎР', 'РЎРђРњРћР›РЃРў', 'Р РђРљР•РўРђ', 'РџРђР РђР’РћР—',
  'РџРђР РЈРЎРќРРљ', 'Р’Р•Р РўРћР›РЃРў', 'РњРћРўРћР¦РРљР›',
];

/** missing-letter.tsx вЂ” PUZZLES (СЃР»РѕРІР° РїР°Р·Р»РѕРІ; Р±СѓРєРІС‹ СѓР¶Рµ РїСЂРѕРіСЂРµС‚С‹ Tier 1). */
const MISSING_LETTER_WORDS = [
  'РљРћРў', 'Р›РРЎРђ', 'Р’РћР›Рљ', 'Р—РђРЇР¦', 'РњР•Р”Р’Р•Р”Р¬', 'РўРР“Р ', 'РЎР›РћРќ', 'Р–РР РђР¤',
  'Р—Р•Р‘Р Рђ', 'РџРђРќР”Рђ', 'РћР‘Р•Р—Р¬РЇРќРђ', 'РЎР«Р ', 'РҐР›Р•Р‘', 'РўРћР Рў', 'РџРР¦Р¦Рђ', 'РЇР‘Р›РћРљРћ',
  'Р‘РђРќРђРќ', 'РњРћР РљРћР’Р¬', 'РђР Р‘РЈР—', 'Р›Р•РЎ', 'Р“РћР Рђ', 'Р Р•РљРђ', 'РЎРћР›РќР¦Р•', 'Р›РЈРќРђ',
  'Р—Р’Р•Р—Р”Рђ', 'РћР‘Р›РђРљРћ', 'РЎРќР•Р“', 'РњРђРЁРРќРђ', 'РџРћР•Р—Р”', 'РЎРђРњРћР›РЃРў', 'Р РђРљР•РўРђ',
  'Р РћР‘РћРў', 'РўР•Р›Р•Р¤РћРќ', 'Р”РћРњ', 'РЎРўРЈР›', 'РљР РћР’РђРўР¬', 'РћРљРќРћ', 'Р”Р’Р•Р Р¬', 'Р•Р›Р¬',
  'Р Р«Р‘Рђ', 'РљРћР РћР’Рђ', 'РњРћР›РћРљРћ', 'РљРЈР РР¦Рђ', 'РЎРћР‘РђРљРђ', 'РљРђР РўРРќРђ', 'РњРћР Р•', 'РљРћР—Рђ',
];

/** trace-letter.tsx вЂ” TASKS (СЃР»РѕРІРѕ РІ РёРјРµРЅРёС‚РµР»СЊРЅРѕРј вЂ” РёРј Рё РёРіСЂР°РµС‚). */
const TRACE_LETTER_WORDS = [
  'РЎР»РѕРЅ', 'РљРѕС‚', 'РЎРѕР±Р°РєР°', 'Р—Р°СЏС†', 'РњРµРґРІРµРґСЊ', 'Р›РёСЃР°', 'РЃР¶РёРє', 'РўРёРіСЂ',
  'Р›РµРІ', 'РџР°РЅРґР°', 'Р–РёСЂР°С„', 'Р—РµР±СЂР°', 'РЎРѕРІР°', 'РџРёРЅРіРІРёРЅ',
  'Р”РѕРј', 'Р¦РІРµС‚РѕРє', 'Р“СЂРёР±', 'РЇР±Р»РѕРєРѕ',
];

// в”Ђв”Ђв”Ђ РљР°СЂС‚Р° В«СЌРєСЂР°РЅ в†’ РЅР°Р±РѕСЂС‹ РїСЂРѕРіСЂРµРІР°В» (Tier 2) в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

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
 * playSyllableSound — греем слоги ВСЕХ плиток LETTER_TILES (34 слова,
 * ~70 слогов) рядом со словами плиток. */
const match3Syllables = (): string[] =>
  Object.values(LETTER_TILES).flatMap((t) => t.syllables);

/** Route name в†’ РЅР°Р±РѕСЂС‹ РїСЂРѕРіСЂРµРІР°. Р­РєСЂР°РЅС‹ Р·РѕРІСѓС‚ `preloadForRoute(route)`. */
export const ROUTE_WARM_SETS: Record<string, WarmSet[]> = {
  study: [
    // Р”РµС„РѕР»С‚РЅС‹Рµ СЃР»РѕРІР° Рё Р±СѓРєРІС‹ СѓР¶Рµ РІ Tier 1 вЂ” РЅР° РІС…РѕРґРµ РґРѕРіСЂРµРІР°РµРј РѕСЃС‚Р°Р»СЊРЅС‹Рµ
    // РІР°СЂРёР°РЅС‚С‹. РЎС‚РёС…Рё styhi/ РЅРµ РіСЂРµРµРј (СЃРј. С€Р°РїРєСѓ).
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
  // «Альбом слов»: сетка собранных слов змейки — тот же пул, что у snake;
  // вход в альбом напрямую (без игры в змейку) тоже обслужен из памяти.
  'word-album': [{ channel: 'word', sources: wordSources(SNAKE_WORDS.map((w) => w.word)) }],
};

/** Р‘СѓРєРІС‹ вЂ” Tier 1 (СѓСЂРѕРІРµРЅСЊ app, РѕРґРёРЅР°РєРѕРІС‹Р№ РґР»СЏ РІСЃРµС… СЌРєСЂР°РЅРѕРІ). */
export function letterSources(): WarmAssetSource[] {
  return Object.values(LETTER_AUDIO);
}
