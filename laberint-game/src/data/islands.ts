import { LEVELS, STAGES, stageLevels } from './levels';

export const BAY_STARS = '@laberint_bay_stars';
export function readBayStars(raw: string | null): number[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]');
    return GEMS.map((_, i) => Array.isArray(data) && [1, 2, 3, 4].includes(data[i]) ? data[i] as number : 0);
  } catch { return GEMS.map(() => 0); }
}

export const GEM_KEY = '@laberint_island_gems';
export const GEMS = ['Янтарь', 'Изумруд', 'Рубин', 'Сапфир', 'Аметист'] as const;

// От трёх букв к шести. Все задания озвучены и изображены в коллекции игры.
export const CROSSINGS = ['d', 'k', 'r', 'kh', 'ya'].map(slug => LEVELS.find(level => level.slug === slug)!);

export function readGems(raw: string | null): number[] {
  try {
    const saved: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(saved) ? GEMS.map((_, i) => i).filter(i => saved.includes(i)) : [];
  } catch {
    return [];
  }
}

/** Звенья мостика появляются попарно или по три. Нужная буква ровно одна. */
export function crossingSteps(stage: number, version: number) {
  const word = CROSSINGS[stage]!.word.toUpperCase();
  const amount = stage < 2 ? 2 : 3;
  const pool = stageLevels(stage).map(l => l.letter);
  return [...word].map((letter, i) => {
    const choices = new Set([letter]);
    for (let j = 0; choices.size < amount; j++) choices.add(pool[(j + i + version) % pool.length]!);
    const row = Array.from(choices);
    const pos = (stage + i + version + 1) % amount;
    row[0] = row[pos]!;
    row[pos] = letter;
    return row;
  });
}

/** Острова следуют змейкой, бухта замыкает путь по пунктирной тропе. */
export function atlasLayout(width: number, height: number) {
  const wide = width >= 530 && width > height;
  const cols = wide ? 3 : 2;
  const rows = wide ? 2 : 3;
  const w = width / cols;
  const h = height / rows;
  const islands = Array.from({ length: STAGES.length + 1 }, (_, index) => {
    const row = Math.floor(index / cols);
    const col = row % 2 ? cols - 1 - index % cols : index % cols;
    return { x: (col + 0.5) * w, y: (row + 0.5) * h };
  });
  return { w, h, islands };
}
