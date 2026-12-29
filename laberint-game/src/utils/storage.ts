import { lightParams, type NightChoice, nightChoice } from './night';
import { BAY_STARS } from '../data/islands';
import { DAILY_PAWS_KEY, earnDailyPaw } from './dailyPaws';
import { PRACTICE_KEY } from './practice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CAT_SKINS, type CatSkinId } from '../data/catSkins';
import { restoreHouse, type House } from '../data/house';
import { resetCatCoat } from './catCoat';
import type { MazeThemeSetting } from './theme';

const COMPLETED_KEY = '@laberint_completed';
const DIFFICULTY_KEY = '@laberint_difficulty';
const DOG_ENABLED_KEY = '@laberint_dog_enabled';
const VOICE_ENABLED_KEY = '@laberint_voice_enabled';
const HINTS_ENABLED_KEY = '@laberint_hints_enabled';
const VIBRATION_KEY = '@laberint_vibration';
const SYLLABLE_MODE_KEY = '@laberint_syllable_mode';
const MAZE_THEME_KEY = '@laberint_maze_theme';
const BONUS_FISH_KEY = '@laberint_bonus_fish';
const BONUS_SHIELD_KEY = '@laberint_bonus_shield';
const AWARDS_KEY = '@laberint_awards';
const STARS_KEY = '@laberint_stars';
const SNIFF_KEY = '@laberint_sniff';
const SKIN_KEY = '@laberint_skin';
const HOUSE_KEY = '@laberint_house';
// ─── «Словарный лабиринт» (второй режим) ─────────────────
const RUN_COMPLETED_KEY = '@laberint_run_completed';
const RUN_STARS_KEY = '@laberint_run_stars';

export type Difficulty = 'easy' | 'medium';
export type AwardId = 'words_1' | 'words_5' | 'words_15' | 'words_30' | 'fish_10' | 'shield_10' | 'stars_4' | 'streak_7' | 'secrets_10';

export async function loadCompleted(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(COMPLETED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === 'string');
  } catch {
    return [];
  }
}

export async function markCompleted(slug: string): Promise<void> {
  try {
    const current = await loadCompleted();
    if (current.includes(slug)) return;
    await AsyncStorage.setItem(COMPLETED_KEY, JSON.stringify([...current, slug]));
  } catch {}
}

/** Лучшее время уровня в секундах: `{ [slug]: секунды }`. */
const BEST_TIME_KEY = '@laberint_best_time';
export async function loadBestTimes(): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(BEST_TIME_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [slug, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) out[slug] = v;
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Сохраняет время, если оно лучше прежнего. Возвращает true, когда это
 * новый рекорд (карточка победы празднует), и прошлый лучший результат.
 */
export async function saveBestTime(slug: string, seconds: number): Promise<{ isNew: boolean; best: number }> {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 10) / 10 : 0;
  const all = await loadBestTimes();
  const prev = all[slug];
  if (safe <= 0) return { isNew: false, best: prev ?? 0 };
  if (prev !== undefined && prev <= safe) return { isNew: false, best: prev };
  try {
    await AsyncStorage.setItem(BEST_TIME_KEY, JSON.stringify({ ...all, [slug]: safe }));
    return { isNew: true, best: safe };
  } catch {
    // Хранилище отказало: рекорд не записан - не празднуем его как новый.
    return { isNew: false, best: prev ?? safe };
  }
}

/** Рейтинг уровней ★1–4: `{ [slug]: звёзды }` (см. utils/rating.ts). */
export async function loadStars(): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(STARS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [slug, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= 4) out[slug] = Math.round(v);
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Сохраняет рейтинг уровня, оставляя ЛУЧШИЙ результат: повторное
 * прохождение (в т.ч. «Ещё раз») звёзд не отнимает. Диапазон 1–4★.
 */
export async function saveStarBest(slug: string, stars: number): Promise<void> {
  try {
    const best = Math.max(1, Math.min(4, Math.round(stars)));
    const current = await loadStars();
    if ((current[slug] ?? 0) >= best) return;
    await AsyncStorage.setItem(STARS_KEY, JSON.stringify({ ...current, [slug]: best }));
  } catch {}
}

export async function loadDifficulty(): Promise<Difficulty> { try { const raw = await AsyncStorage.getItem(DIFFICULTY_KEY); return raw === 'easy' ? 'easy' : 'medium'; } catch { return 'medium'; } }
export async function saveDifficulty(difficulty: Difficulty): Promise<void> { try { await AsyncStorage.setItem(DIFFICULTY_KEY, difficulty); } catch {} }

export async function loadDogEnabled(): Promise<boolean> { try { const raw = await AsyncStorage.getItem(DOG_ENABLED_KEY); if (raw === null) return true; return raw === '1'; } catch { return true; } }
export async function saveDogEnabled(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(DOG_ENABLED_KEY, enabled ? '1' : '0'); } catch {} }

export async function loadVoiceEnabled(): Promise<boolean> { try { const raw = await AsyncStorage.getItem(VOICE_ENABLED_KEY); if (raw === null) return true; return raw === '1'; } catch { return true; } }
export async function saveVoiceEnabled(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(VOICE_ENABLED_KEY, enabled ? '1' : '0'); } catch {} }

export async function loadHintsEnabled(): Promise<boolean> { try { const raw = await AsyncStorage.getItem(HINTS_ENABLED_KEY); if (raw === null) return true; return raw === '1'; } catch { return true; } }
export async function saveHintsEnabled(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(HINTS_ENABLED_KEY, enabled ? '1' : '0'); } catch {} }

/** Вибрация (на телефонах): по умолчанию включена. */
export async function loadVibration(): Promise<boolean> { try { const raw = await AsyncStorage.getItem(VIBRATION_KEY); if (raw === null) return true; return raw === '1'; } catch { return true; } }
export async function saveVibration(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(VIBRATION_KEY, enabled ? '1' : '0'); } catch {} }

/** Чтение по слогам: собранный слог звучит записью целиком. По умолчанию выкл. */
export async function loadSyllableMode(): Promise<boolean> { try { return (await AsyncStorage.getItem(SYLLABLE_MODE_KEY)) === '1'; } catch { return false; } }
export async function saveSyllableMode(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(SYLLABLE_MODE_KEY, enabled ? '1' : '0'); } catch {} }

const MAGNET_KEY = '@laberint_magnet';

/** Магнит (волна 2): цель подтягивается к коту - включён по умолчанию. */
export async function loadMagnetEnabled(): Promise<boolean> { try { const raw = await AsyncStorage.getItem(MAGNET_KEY); if (raw === null) return true; return raw === '1'; } catch { return true; } }
export async function saveMagnetEnabled(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(MAGNET_KEY, enabled ? '1' : '0'); } catch {} }

/** Тема поля: `auto` (по стадии) по умолчанию; конкретная - ручной выбор. */
export async function loadMazeTheme(): Promise<MazeThemeSetting> {
  try {
    const raw = await AsyncStorage.getItem(MAZE_THEME_KEY);
    // Зима входит в тип MazeThemeSetting: загрузчик обязан её принимать,
    // иначе сохранённая winter-тема молча превращалась бы в 'auto'.
    if (raw === 'space' || raw === 'forest' || raw === 'candy' || raw === 'castle' || raw === 'winter' || raw === 'auto') return raw;
    return 'auto';
  } catch { return 'auto'; }
}
export async function saveMazeTheme(theme: MazeThemeSetting): Promise<void> { try { await AsyncStorage.setItem(MAZE_THEME_KEY, theme); } catch {} }

/** «Нюх»: подсказка следами 🐾 по BFS-пути к текущей цели. По умолчанию включён. */
export async function loadSniffEnabled(): Promise<boolean> { try { const raw = await AsyncStorage.getItem(SNIFF_KEY); if (raw === null) return true; return raw === '1'; } catch { return true; } }
export async function saveSniffEnabled(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(SNIFF_KEY, enabled ? '1' : '0'); } catch {} }

/** Выбранный аксессуар кота. Неизвестное значение - обычный котёнок. */
export async function loadCatSkin(): Promise<CatSkinId> {
  try {
    const raw = await AsyncStorage.getItem(SKIN_KEY);
    return CAT_SKINS.some((s) => s.id === raw) ? (raw as CatSkinId) : 'none';
  } catch { return 'none'; }
}
export async function saveCatSkin(id: CatSkinId): Promise<void> { try { await AsyncStorage.setItem(SKIN_KEY, id); } catch {} }

export async function loadHouse(completed: ReadonlySet<string>, secrets: number): Promise<House> {
  try {
    const raw = await AsyncStorage.getItem(HOUSE_KEY);
    return restoreHouse(raw ? JSON.parse(raw) : null, completed, secrets);
  } catch {
    return restoreHouse(null, completed, secrets);
  }
}

export async function saveHouse(house: House): Promise<void> {
  try { await AsyncStorage.setItem(HOUSE_KEY, JSON.stringify(house)); } catch {}
}

// ─── «Словарный лабиринт»: прогресс предложений ──────────

/** Пройденные предложения второго режима (id из RUN_SENTENCES). */
export async function loadRunCompleted(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RUN_COMPLETED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === 'string');
  } catch { return []; }
}

export async function markRunCompleted(id: string): Promise<void> {
  try {
    const current = await loadRunCompleted();
    if (current.includes(id)) return;
    await AsyncStorage.setItem(RUN_COMPLETED_KEY, JSON.stringify([...current, id]));
  } catch {}
}

/** Звёзды второго режима (1–3 за уровень): `{ [id]: звёзды }`. */
export async function loadRunStars(): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(RUN_STARS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [id, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= 3) out[id] = Math.round(v);
    }
    return out;
  } catch { return {}; }
}

/** Лучший результат не ухудшается: «Ещё раз» звёзд не отнимает. */
export async function saveRunStarBest(id: string, stars: number): Promise<void> {
  try {
    const best = Math.max(1, Math.min(3, Math.round(stars)));
    const current = await loadRunStars();
    if ((current[id] ?? 0) >= best) return;
    await AsyncStorage.setItem(RUN_STARS_KEY, JSON.stringify({ ...current, [id]: best }));
  } catch {}
}

async function loadNumber(key: string): Promise<number> {
  try { const raw = await AsyncStorage.getItem(key); const n = raw ? Number(raw) : 0; return Number.isFinite(n) && n > 0 ? n : 0; } catch { return 0; }
}
async function bumpNumber(key: string): Promise<number> {
  try { const n = (await loadNumber(key)) + 1; await AsyncStorage.setItem(key, String(n)); return n; } catch { return 0; }
}

export async function loadBonusFishTotal(): Promise<number> { return loadNumber(BONUS_FISH_KEY); }
export async function loadBonusShieldTotal(): Promise<number> { return loadNumber(BONUS_SHIELD_KEY); }
export async function bumpBonusFishTotal(): Promise<number> { return bumpNumber(BONUS_FISH_KEY); }
export async function bumpBonusShieldTotal(): Promise<number> { return bumpNumber(BONUS_SHIELD_KEY); }

/** Секретики, найденные в тупиках (счётчик для альбома). */
const SECRET_TOTAL_KEY = '@laberint_secrets';
export async function loadSecretTotal(): Promise<number> { return loadNumber(SECRET_TOTAL_KEY); }
export async function bumpSecretTotal(): Promise<number> { return bumpNumber(SECRET_TOTAL_KEY); }

/** Зимнее событие: снегопад и ледяная тема поля. */
const WINTER_KEY = '@laberint_winter';
export async function loadWinterEnabled(): Promise<boolean> { try { return (await AsyncStorage.getItem(WINTER_KEY)) === '1'; } catch { return false; } }
export async function saveWinterEnabled(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(WINTER_KEY, enabled ? '1' : '0'); } catch {} }

/** Ночной режим: темнота, фонарик у кота, зажигаемые фонарики. */
const NIGHT_KEY = '@laberint_night';
export async function loadNightChoice(): Promise<NightChoice> {
  try { return nightChoice(await AsyncStorage.getItem(NIGHT_KEY)); } catch { return 'auto'; }
}
export async function saveNightChoice(value: NightChoice) {
  try { await AsyncStorage.setItem(NIGHT_KEY, value); } catch {}
}

/**
 * «Ворота-картинка»: после собранного слова звезда просит выбрать картинку
 * к слову. Режим для старших детей - по умолчанию выключен.
 */
const WORD_GATE_KEY = '@laberint_word_gate';
export async function loadWordGate(): Promise<boolean> { try { return (await AsyncStorage.getItem(WORD_GATE_KEY)) === '1'; } catch { return false; } }
export async function saveWordGate(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(WORD_GATE_KEY, enabled ? '1' : '0'); } catch {} }

/** Свободный порядок букв (для малышей): можно собирать любую. */
const FREE_ORDER_KEY = '@laberint_free_order';
export async function loadFreeOrder(): Promise<boolean> { try { return (await AsyncStorage.getItem(FREE_ORDER_KEY)) === '1'; } catch { return false; } }
export async function saveFreeOrder(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(FREE_ORDER_KEY, enabled ? '1' : '0'); } catch {} }

/** Все настройки раунда разом - один загрузчик вместо десятка вызовов. */
export async function loadMazeParams(): Promise<{
  difficulty: Difficulty;
  dog: boolean;
  voice: boolean;
  hints: boolean;
  magnet: boolean;
  theme: MazeThemeSetting;
  sniff: boolean;
  skin: CatSkinId;
  free: boolean;
  night: NightChoice;
  winter: boolean;
  gate: boolean;
  vibration: boolean;
  syllable: boolean;
}> {
  const [difficulty, dog, voice, hints, magnet, theme, sniff, skin, free, night, winter, gate, vibration, syllable] = await Promise.all([
    loadDifficulty(),
    loadDogEnabled(),
    loadVoiceEnabled(),
    loadHintsEnabled(),
    loadMagnetEnabled(),
    loadMazeTheme(),
    loadSniffEnabled(),
    loadCatSkin(),
    loadFreeOrder(),
    loadNightChoice(),
    loadWinterEnabled(),
    loadWordGate(),
    loadVibration(),
    loadSyllableMode(),
  ]);
  return { difficulty, dog, voice, hints, magnet, theme, sniff, skin, free, night, winter, gate, vibration, syllable };
}

/** Параметры маршрута /maze из настроек (переключатели - строками '1'/'0'). */
export function mazeRouteParams(p: Awaited<ReturnType<typeof loadMazeParams>>): Record<string, string> {
  return {
    difficulty: p.difficulty,
    dog: p.dog ? '1' : '0',
    voice: p.voice ? '1' : '0',
    hints: p.hints ? '1' : '0',
    magnet: p.magnet ? '1' : '0',
    theme: p.theme,
    sniff: p.sniff ? '1' : '0',
    skin: p.skin,
    free: p.free ? '1' : '0',
    ...lightParams(p.night),
    winter: p.winter ? '1' : '0',
    gate: p.gate ? '1' : '0',
    vibration: p.vibration ? '1' : '0',
    syllable: p.syllable ? '1' : '0',
  };
}

/** Дата последнего пройденного «Лабиринта дня» (`YYYY-MM-DD`). */
const DAILY_KEY = '@laberint_daily';
export async function loadDailyDone(): Promise<string> {
  try { return (await AsyncStorage.getItem(DAILY_KEY)) ?? ''; } catch { return ''; }
}
export async function markDailyDone(day: string): Promise<void> {
  try { await AsyncStorage.setItem(DAILY_KEY, day); } catch {}
}

/** Серия дней «Лабиринта дня»: сколько дней подряд и дата последнего. */
const DAILY_STREAK_KEY = '@laberint_daily_streak';
export type DailyStreak = { count: number; last: string };

function dayBefore(day: string): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() - 1);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dd}`;
}

export async function loadDailyStreak(): Promise<DailyStreak> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_STREAK_KEY);
    if (!raw) return { count: 0, last: '' };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { count: 0, last: '' };
    const p = parsed as Record<string, unknown>;
    return {
      count: typeof p.count === 'number' && Number.isFinite(p.count) && p.count > 0 ? Math.floor(p.count) : 0,
      last: typeof p.last === 'string' ? p.last : '',
    };
  } catch {
    return { count: 0, last: '' };
  }
}

/**
 * Отметить день серии. Вчерашний день продолжает серию, пропуск - начинает
 * заново с единицы. Повторное прохождение в тот же день счёт не меняет.
 */
export async function bumpDailyStreak(day: string): Promise<number> {
  try {
    const current = await loadDailyStreak();
    await earnDailyPaw(day, current);
    if (current.last === day) return current.count;
    const count = current.last === dayBefore(day) ? current.count + 1 : 1;
    await AsyncStorage.setItem(DAILY_STREAK_KEY, JSON.stringify({ count, last: day }));
    return count;
  } catch {
    return 0;
  }
}

/**
 * Сброс ПРОГРЕССА (для родительской зоны): слова, звёзды, награды,
 * рыбки/щиты, секретики, лабиринт дня, серия, забег и скин. Настройки
 * (сложность, тема, пёсик, ночь и т.д.) остаются как выбрали.
 */
export async function resetAllProgress(): Promise<void> {
  await resetCatCoat();
  try {
    await AsyncStorage.multiRemove([
      COMPLETED_KEY,
      STARS_KEY,
      AWARDS_KEY,
      BONUS_FISH_KEY,
      BONUS_SHIELD_KEY,
      SECRET_TOTAL_KEY,
      DAILY_KEY,
      DAILY_STREAK_KEY,
      RUN_COMPLETED_KEY,
      RUN_STARS_KEY,
      SKIN_KEY,
      HOUSE_KEY,
      PRACTICE_KEY, BAY_STARS, DAILY_PAWS_KEY,
      '@laberint_island_gems',
      '@laberint_expedition',
      '@laberint_expedition_draft',
      '@laberint_garden',
      '@laberint_journey',
      BEST_TIME_KEY,
    ]);
  } catch {}
}

export async function loadAwards(): Promise<AwardId[]> {
  try {
    const raw = await AsyncStorage.getItem(AWARDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is AwardId => typeof x === 'string') as AwardId[];
  } catch { return []; }
}

export async function grantAward(id: AwardId): Promise<boolean> {
  try {
    const current = await loadAwards();
    if (current.includes(id)) return false;
    await AsyncStorage.setItem(AWARDS_KEY, JSON.stringify([...current, id]));
    return true;
  } catch { return false; }
}
