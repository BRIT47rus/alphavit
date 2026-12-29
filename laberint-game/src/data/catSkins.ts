// ─────────────────────────────────────────────────────────
// Гардероб котёнка: косметические «аксессуары» за звёзды.
//
// Скины ничего не меняют в геймплее - это награда за старание и повод
// вернуться. Открываются суммой ЛУЧШИХ звёзд по всем уровням (максимум
// 30 уровней × 4★ = 120). Выбор хранится в `@laberint_skin`.
//
// Наряд и окрас независимы. В любой игре аксессуары рисует AdventureSprite.
// ─────────────────────────────────────────────────────────

export type CatPickupKind = 'gem' | 'wand' | 'parrot' | 'star' | 'coin' | 'heart' | 'snowflake';

export type CatSkinId = 'none' | 'sailor' | 'crown' | 'wizard' | 'pilot' | 'pirate' |
  'gardener' | 'astro' | 'tophat' | 'bow' | 'scarf';

export const CAT_COATS = [
  { id: 'ginger', label: 'Рыжий' },
  { id: 'pearl', label: 'Снежный' },
  { id: 'smoke', label: 'Дымчатый' },
  { id: 'calico', label: 'Трёхцветный' },
  { id: 'cocoa', label: 'Шоколадный' },
] as const;
export type CatCoatId = typeof CAT_COATS[number]['id'];

export type CatSkin = {
  id: CatSkinId;
  /** Эмодзи-аксессуар над котом; пусто - обычный котёнок. */
  emoji: string;
  label: string;
  /** Сколько суммарных звёзд нужно, чтобы открыть. */
  needStars: number;
};

export const CAT_SKINS: readonly CatSkin[] = [
  { id: 'none', emoji: '', label: 'Котёнок', needStars: 0 },
  { id: 'sailor', emoji: '⚓', label: 'Моряк', needStars: 0 },
  { id: 'crown', emoji: '👑', label: 'Принц', needStars: 10 },
  { id: 'wizard', emoji: '🪄', label: 'Волшебник', needStars: 25 },
  { id: 'pilot', emoji: '🛩️', label: 'Лётчик', needStars: 35 },
  { id: 'pirate', emoji: '🦜', label: 'Пират', needStars: 45 },
  { id: 'gardener', emoji: '🌻', label: 'Садовник', needStars: 55 },
  { id: 'astro', emoji: '🪐', label: 'Космонавт', needStars: 70 },
  { id: 'tophat', emoji: '🎩', label: 'Джентльмен', needStars: 90 },
  { id: 'bow', emoji: '🎀', label: 'Нарядный', needStars: 105 },
  { id: 'scarf', emoji: '🧣', label: 'Тёплый', needStars: 120 },
] as const;

/** Сумма лучших звёзд по всем уровням. */
export function totalStars(stars: Readonly<Record<string, number>>): number {
  let sum = 0;
  for (const value of Object.values(stars)) {
    if (Number.isFinite(value)) sum += Math.max(0, Math.min(4, Math.round(value)));
  }
  return sum;
}

export function isSkinUnlocked(skin: CatSkin, starsTotal: number): boolean {
  return starsTotal >= skin.needStars;
}

/** Скин по id из настроек; неизвестный/пустой - обычный котёнок. */
export function catSkinById(id: string | undefined): CatSkin {
  return CAT_SKINS.find((s) => s.id === id) ?? CAT_SKINS[0]!;
}

/** Следующий закрытый скин - подсказка «что открыть дальше». */
export function nextLockedSkin(starsTotal: number): CatSkin | null {
  return CAT_SKINS.find((s) => starsTotal < s.needStars) ?? null;
}
