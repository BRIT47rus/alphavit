import AsyncStorage from '@react-native-async-storage/async-storage';
import { CAT_SKINS, type CatSkinId } from '../data/catSkins';

const COMPLETED_KEY = '@laberint_completed';
const DIFFICULTY_KEY = '@laberint_difficulty';
const DOG_ENABLED_KEY = '@laberint_dog_enabled';
const VOICE_ENABLED_KEY = '@laberint_voice_enabled';
const HINTS_ENABLED_KEY = '@laberint_hints_enabled';
const MAZE_THEME_KEY = '@laberint_maze_theme';
const BONUS_FISH_KEY = '@laberint_bonus_fish';
const BONUS_SHIELD_KEY = '@laberint_bonus_shield';
const AWARDS_KEY = '@laberint_awards';
const STARS_KEY = '@laberint_stars';
const SNIFF_KEY = '@laberint_sniff';
const SKIN_KEY = '@laberint_skin';

export type Difficulty = 'easy' | 'medium';
export type MazeThemeId = 'candy' | 'space' | 'forest';
export type AwardId = 'words_1' | 'words_5' | 'words_15' | 'words_30' | 'fish_10' | 'shield_10';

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

const MAGNET_KEY = '@laberint_magnet';

/** Магнит (волна 2): цель подтягивается к коту - включён по умолчанию. */
export async function loadMagnetEnabled(): Promise<boolean> { try { const raw = await AsyncStorage.getItem(MAGNET_KEY); if (raw === null) return true; return raw === '1'; } catch { return true; } }
export async function saveMagnetEnabled(enabled: boolean): Promise<void> { try { await AsyncStorage.setItem(MAGNET_KEY, enabled ? '1' : '0'); } catch {} }

export async function loadMazeTheme(): Promise<MazeThemeId> { try { const raw = await AsyncStorage.getItem(MAZE_THEME_KEY); if (raw === 'space' || raw === 'forest' || raw === 'candy') return raw; return 'candy'; } catch { return 'candy'; } }
export async function saveMazeTheme(theme: MazeThemeId): Promise<void> { try { await AsyncStorage.setItem(MAZE_THEME_KEY, theme); } catch {} }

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
