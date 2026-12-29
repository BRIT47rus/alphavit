/** Время и скорость реакции не влияют на урожай. Один тап — одна стадия. */
export const GARDEN_KEY = '@laberint_garden';
export const YARD_AREAS = [
  { id: 'garden', title: 'Сад' },
  { id: 'pond', title: 'Пруд' },
  { id: 'kitchen', title: 'Кухня' },
  { id: 'bedroom', title: 'Спальня' },
  { id: 'playroom', title: 'Игровая' },
] as const;
export type YardArea = typeof YARD_AREAS[number]['id'];
export type Loft = 'bedroom' | 'playroom';
export const CROPS = ['Морковь', 'Тыква', 'Помидор'] as const;
export const MEALS = [
  { title: 'Рагу', fish: 0, veg: 1 },
  { title: 'Рыбка', fish: 1, veg: 0 },
  { title: 'Уха', fish: 1, veg: 1 },
] as const;
export const LOFT_ITEMS = {
  bedroom: ['Кровать', 'Шкаф', 'Ночник'],
  playroom: ['Горка', 'Кубики', 'Вигвам'],
} as const;
export type Garden = {
  beds: number[];
  veg: number;
  fish: number;
  pan: null | { recipe: number; stirred: number };
  fed: number;
  bedroom: number[];
  playroom: number[];
};
export const FRESH_GARDEN: Garden = {
  beds: [0, 0, 0], veg: 0, fish: 0, pan: null, fed: 0,
  bedroom: [3, 2, 0], playroom: [0, 5, 2],
};

function inRange(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;
}

function arrangement(value: unknown, defaultPositions: number[]): number[] {
  if (!Array.isArray(value) || value.length !== defaultPositions.length ||
    new Set(value).size !== value.length || !value.every(slot => inRange(slot, 5))) return defaultPositions;
  return value;
}

export function canCook(garden: Garden, index: number) {
  const dish = MEALS[index];
  return !!dish && dish.veg <= garden.veg && dish.fish <= garden.fish;
}

export function restoreGarden(data: unknown): Garden {
  const raw = (data && typeof data === 'object' ? data : {}) as Partial<Garden>;
  const result: Garden = {
    beds: CROPS.map((_, i) => {
      const stage = Array.isArray(raw.beds) ? raw.beds[i] : null;
      return inRange(stage, 3) ? stage : 0;
    }),
    veg: inRange(raw.veg, 99) ? raw.veg : 0,
    fish: inRange(raw.fish, 99) ? raw.fish : 0,
    fed: inRange(raw.fed, 9999) ? raw.fed : 0,
    pan: null,
    bedroom: arrangement(raw.bedroom, FRESH_GARDEN.bedroom),
    playroom: arrangement(raw.playroom, FRESH_GARDEN.playroom),
  };
  if (raw.pan && inRange(raw.pan.recipe, MEALS.length - 1) &&
      inRange(raw.pan.stirred, 2) && canCook(result, raw.pan.recipe)) {
    result.pan = { recipe: raw.pan.recipe, stirred: raw.pan.stirred };
  }
  return result;
}

export type GardenAction =
  | { kind: 'tend'; bed: number }
  | { kind: 'catch' }
  | { kind: 'recipe'; recipe: number }
  | { kind: 'stir' | 'serve' | 'cancel' }
  | { kind: 'move'; room: Loft; item: number; slot: number }
  | { kind: 'reset'; room: Loft };

export function gardenStep(g: Garden, action: GardenAction): Garden {
  switch (action.kind) {
    case 'tend': {
      const stage = g.beds[action.bed];
      if (stage === undefined || (stage === 3 && g.veg >= 99)) return g;
      const beds = g.beds.slice();
      beds[action.bed] = (stage + 1) % 4;
      return { ...g, beds, veg: g.veg + (stage === 3 ? 1 : 0) };
    }
    case 'catch': return g.fish >= 99 ? g : { ...g, fish: g.fish + 1 };
    case 'recipe': return !g.pan && canCook(g, action.recipe)
      ? { ...g, pan: { recipe: action.recipe, stirred: 0 } } : g;
    case 'stir': return g.pan && g.pan.stirred < 2
      ? { ...g, pan: { ...g.pan, stirred: g.pan.stirred + 1 } } : g;
    case 'cancel': return g.pan ? { ...g, pan: null } : g;
    case 'serve': {
      if (g.pan?.stirred !== 2 || !canCook(g, g.pan.recipe)) return g;
      const dish = MEALS[g.pan.recipe]!;
      return { ...g, pan: null, veg: g.veg - dish.veg, fish: g.fish - dish.fish, fed: Math.min(9999, g.fed + 1) };
    }
    case 'move': {
      const { room, slot, item } = action;
      const from = g[room][item];
      if (!inRange(slot, 5) || from === undefined || slot === from) return g;
      // Занятое место тоже можно выбрать. Меняем предметы местами.
      const next = g[room].map(old => old === from ? slot : old === slot ? from : old);
      return { ...g, [room]: next };
    }
    case 'reset': return { ...g, [action.room]: FRESH_GARDEN[action.room] };
  }
}
