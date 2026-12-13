/**
 * Рисунки Котёнка — набор нормализованных штрихов (0..1).
 * Используются в режимах «Котёнок рисует», «Угадай по 3 деталям»
 * и «Дорисуй за Котёнком».
 *
 * Координаты: x и y в диапазоне 0..1 (y направлен вниз).
 */

import type { NormalizedStroke, Point } from '../types';
import type { WordCategory } from './words';

export interface Drawing {
  id: string;
  word: string;
  syllables: string;
  category: WordCategory;
  difficulty: 1 | 2 | 3;
  strokes: NormalizedStroke[];
}

export interface BaseShape {
  id: string;
  /** Подсказка ребёнку: «Преврати овал в РЫБУ!» */
  prompt: string;
  /** Целевое слово. */
  word: string;
  strokes: NormalizedStroke[];
}

// ─── Помощники ──────────────────────────────────────────────

const p = (x: number, y: number): Point => ({ x, y });

function line(x1: number, y1: number, x2: number, y2: number): Point[] {
  return [p(x1, y1), p(x2, y2)];
}

/** Ломаная по парам координат. */
function poly(...coords: number[]): Point[] {
  const points: Point[] = [];
  for (let i = 0; i + 1 < coords.length; i += 2) {
    points.push(p(coords[i]!, coords[i + 1]!));
  }
  return points;
}

function circle(cx: number, cy: number, r: number, steps = 40, start = 0, end = Math.PI * 2): Point[] {
  return ellipse(cx, cy, r, r, steps, 0, start, end);
}

function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  steps = 40,
  rotation = 0,
  start = 0,
  end = Math.PI * 2
): Point[] {
  const closed = Math.abs(end - start) >= Math.PI * 2 - 0.001;
  const count = closed ? steps : steps + 1;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const points: Point[] = [];

  for (let i = 0; i < count; i++) {
    const angle = start + ((end - start) * i) / (count - 1);
    const x = Math.cos(angle) * rx;
    const y = Math.sin(angle) * ry;
    points.push(p(cx + x * cos - y * sin, cy + x * sin + y * cos));
  }

  return points;
}

/** Многоугольник (замкнутый). */
function polygon(...coords: number[]): Point[] {
  const points = poly(...coords);
  const first = points[0];
  if (first) points.push({ ...first });
  return points;
}

/** Звезда с заданным числом лучей. */
function star(cx: number, cy: number, outer: number, inner: number, rays = 5): Point[] {
  const points: Point[] = [];
  const step = Math.PI / rays;
  for (let i = 0; i < rays * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + step * i;
    points.push(p(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r));
  }
  const first = points[0];
  if (first) points.push({ ...first });
  return points;
}

/** Плавная волна. */
function wave(x1: number, x2: number, y: number, amplitude: number, cycles: number): Point[] {
  const points: Point[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    points.push(p(x, y + Math.sin(t * Math.PI * 2 * cycles) * amplitude));
  }
  return points;
}

// ─── Рисунки ────────────────────────────────────────────────

export const DRAWINGS: Drawing[] = [
  {
    id: 'cat',
    word: 'КОТ',
    syllables: 'КОТ',
    category: 'animals',
    difficulty: 1,
    strokes: [
      circle(0.5, 0.46, 0.21),
      polygon(0.35, 0.33, 0.29, 0.13, 0.46, 0.28),
      polygon(0.65, 0.33, 0.71, 0.13, 0.54, 0.28),
      circle(0.43, 0.44, 0.02, 12),
      circle(0.57, 0.44, 0.02, 12),
      polygon(0.47, 0.52, 0.53, 0.52, 0.5, 0.56, 0.47, 0.52),
      circle(0.465, 0.585, 0.03, 12, 0, Math.PI),
      circle(0.535, 0.585, 0.03, 12, 0, Math.PI),
      line(0.34, 0.5, 0.19, 0.46),
      line(0.34, 0.55, 0.18, 0.57),
      line(0.66, 0.5, 0.81, 0.46),
      line(0.66, 0.55, 0.82, 0.57),
      line(0.38, 0.66, 0.34, 0.85),
      line(0.62, 0.66, 0.66, 0.85),
      circle(0.5, 0.85, 0.16, 24, 0, Math.PI),
    ],
  },
  {
    id: 'house',
    word: 'ДОМ',
    syllables: 'ДОМ',
    category: 'home',
    difficulty: 1,
    strokes: [
      polygon(0.3, 0.44, 0.7, 0.44, 0.7, 0.82, 0.3, 0.82, 0.3, 0.44),
      poly(0.24, 0.44, 0.5, 0.2, 0.76, 0.44),
      polygon(0.44, 0.64, 0.56, 0.64, 0.56, 0.82, 0.44, 0.82, 0.44, 0.64),
      polygon(0.34, 0.5, 0.44, 0.5, 0.44, 0.6, 0.34, 0.6, 0.34, 0.5),
      poly(0.6, 0.36, 0.6, 0.22, 0.68, 0.22, 0.68, 0.4),
    ],
  },
  {
    id: 'sun',
    word: 'СОЛНЦЕ',
    syllables: 'СОЛН-ЦЕ',
    category: 'nature',
    difficulty: 1,
    strokes: [
      circle(0.5, 0.5, 0.17, 32),
      ...Array.from({ length: 8 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 8;
        return line(
          0.5 + Math.cos(angle) * 0.25,
          0.5 + Math.sin(angle) * 0.25,
          0.5 + Math.cos(angle) * 0.37,
          0.5 + Math.sin(angle) * 0.37
        );
      }),
    ],
  },
  {
    id: 'fish',
    word: 'РЫБА',
    syllables: 'РЫ-БА',
    category: 'animals',
    difficulty: 1,
    strokes: [
      ellipse(0.53, 0.5, 0.24, 0.15, 40),
      polygon(0.3, 0.5, 0.12, 0.35, 0.12, 0.65, 0.3, 0.5),
      circle(0.61, 0.45, 0.018, 10),
      poly(0.48, 0.62, 0.52, 0.7, 0.58, 0.62),
      circle(0.45, 0.5, 0.09, 20, -Math.PI / 2, Math.PI / 2),
    ],
  },
  {
    id: 'ball',
    word: 'МЯЧ',
    syllables: 'МЯЧ',
    category: 'toys',
    difficulty: 1,
    strokes: [
      circle(0.5, 0.5, 0.25, 44),
      ellipse(0.5, 0.5, 0.1, 0.25, 40),
      ellipse(0.5, 0.5, 0.25, 0.1, 40),
    ],
  },
  {
    id: 'tree',
    word: 'ЁЛКА',
    syllables: 'ЁЛ-КА',
    category: 'nature',
    difficulty: 1,
    strokes: [
      polygon(0.5, 0.12, 0.35, 0.35, 0.65, 0.35, 0.5, 0.12),
      polygon(0.5, 0.27, 0.29, 0.53, 0.71, 0.53, 0.5, 0.27),
      polygon(0.5, 0.43, 0.23, 0.73, 0.77, 0.73, 0.5, 0.43),
      poly(0.45, 0.73, 0.45, 0.87, 0.55, 0.87, 0.55, 0.73),
    ],
  },
  {
    id: 'rocket',
    word: 'РАКЕТА',
    syllables: 'РА-КЕ-ТА',
    category: 'transport',
    difficulty: 3,
    strokes: [
      line(0.42, 0.3, 0.42, 0.72),
      line(0.58, 0.3, 0.58, 0.72),
      circle(0.5, 0.3, 0.08, 20, Math.PI, Math.PI * 2),
      circle(0.5, 0.72, 0.08, 20, 0, Math.PI),
      circle(0.5, 0.44, 0.045, 16),
      polygon(0.42, 0.58, 0.31, 0.74, 0.42, 0.7, 0.42, 0.58),
      polygon(0.58, 0.58, 0.69, 0.74, 0.58, 0.7, 0.58, 0.58),
      poly(0.44, 0.8, 0.5, 0.93, 0.56, 0.8),
      poly(0.47, 0.8, 0.5, 0.87, 0.53, 0.8),
    ],
  },
  {
    id: 'mushroom',
    word: 'ГРИБ',
    syllables: 'ГРИБ',
    category: 'nature',
    difficulty: 2,
    strokes: [
      circle(0.5, 0.46, 0.24, 28, Math.PI, Math.PI * 2),
      line(0.26, 0.46, 0.74, 0.46),
      poly(0.42, 0.46, 0.4, 0.79, 0.6, 0.79, 0.58, 0.46),
      circle(0.4, 0.36, 0.028, 12),
      circle(0.58, 0.33, 0.022, 12),
    ],
  },
  {
    id: 'ship',
    word: 'КОРАБЛЬ',
    syllables: 'КО-РАБЛЬ',
    category: 'transport',
    difficulty: 2,
    strokes: [
      polygon(0.24, 0.65, 0.76, 0.65, 0.66, 0.8, 0.34, 0.8, 0.24, 0.65),
      line(0.5, 0.65, 0.5, 0.23),
      polygon(0.52, 0.27, 0.52, 0.58, 0.73, 0.58, 0.52, 0.27),
      polygon(0.48, 0.23, 0.35, 0.29, 0.48, 0.35),
      wave(0.14, 0.5, 0.87, 0.025, 1),
      wave(0.5, 0.86, 0.87, 0.025, 1),
    ],
  },
  {
    id: 'car',
    word: 'МАШИНА',
    syllables: 'МА-ШИ-НА',
    category: 'transport',
    difficulty: 1,
    strokes: [
      polygon(0.2, 0.62, 0.24, 0.48, 0.4, 0.48, 0.47, 0.36, 0.64, 0.36, 0.72, 0.48, 0.8, 0.5, 0.8, 0.62, 0.2, 0.62),
      circle(0.34, 0.66, 0.075, 20),
      circle(0.66, 0.66, 0.075, 20),
      polygon(0.42, 0.46, 0.48, 0.39, 0.61, 0.39, 0.66, 0.46, 0.42, 0.46),
      line(0.55, 0.46, 0.55, 0.62),
    ],
  },
  {
    id: 'butterfly',
    word: 'БАБОЧКА',
    syllables: 'БА-БОЧ-КА',
    category: 'animals',
    difficulty: 3,
    strokes: [
      ellipse(0.5, 0.53, 0.028, 0.16, 24),
      line(0.49, 0.38, 0.4, 0.28),
      line(0.51, 0.38, 0.6, 0.28),
      circle(0.39, 0.27, 0.012, 8),
      circle(0.61, 0.27, 0.012, 8),
      ellipse(0.35, 0.44, 0.14, 0.09, 32, -0.5),
      ellipse(0.65, 0.44, 0.14, 0.09, 32, 0.5),
      ellipse(0.38, 0.64, 0.1, 0.07, 28, -0.35),
      ellipse(0.62, 0.64, 0.1, 0.07, 28, 0.35),
    ],
  },
  {
    id: 'flower',
    word: 'ЦВЕТОК',
    syllables: 'ЦВЕ-ТОК',
    category: 'nature',
    difficulty: 2,
    strokes: [
      ...Array.from({ length: 5 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        return ellipse(
          0.5 + Math.cos(angle) * 0.12,
          0.42 + Math.sin(angle) * 0.12,
          0.085,
          0.05,
          24,
          angle
        );
      }),
      circle(0.5, 0.42, 0.055, 20),
      line(0.5, 0.47, 0.5, 0.85),
      ellipse(0.57, 0.67, 0.085, 0.04, 20, 0.6),
    ],
  },
  {
    id: 'cup',
    word: 'ЧАШКА',
    syllables: 'ЧАШ-КА',
    category: 'home',
    difficulty: 2,
    strokes: [
      polygon(0.3, 0.42, 0.7, 0.42, 0.64, 0.74, 0.36, 0.74, 0.3, 0.42),
      circle(0.72, 0.55, 0.1, 24, -Math.PI / 2, Math.PI / 2),
      line(0.3, 0.42, 0.7, 0.42),
      poly(0.43, 0.34, 0.4, 0.28, 0.45, 0.23),
      poly(0.55, 0.34, 0.52, 0.28, 0.57, 0.23),
      line(0.26, 0.79, 0.74, 0.79),
    ],
  },
  {
    id: 'star',
    word: 'ЗВЕЗДА',
    syllables: 'ЗВЕЗ-ДА',
    category: 'nature',
    difficulty: 2,
    strokes: [star(0.5, 0.5, 0.3, 0.13, 5)],
  },
  {
    id: 'cloud',
    word: 'ОБЛАКО',
    syllables: 'ОБ-ЛА-КО',
    category: 'nature',
    difficulty: 2,
    strokes: [
      circle(0.35, 0.52, 0.11, 20, Math.PI, Math.PI * 2),
      circle(0.5, 0.45, 0.14, 24, Math.PI * 1.1, Math.PI * 1.9),
      circle(0.65, 0.52, 0.11, 20, Math.PI * 1.05, Math.PI * 1.95),
      line(0.24, 0.52, 0.76, 0.52),
    ],
  },
  {
    id: 'watermelon',
    word: 'АРБУЗ',
    syllables: 'АР-БУЗ',
    category: 'food',
    difficulty: 2,
    strokes: [
      circle(0.5, 0.6, 0.3, 32, Math.PI, Math.PI * 2),
      line(0.2, 0.6, 0.8, 0.6),
      circle(0.5, 0.6, 0.24, 28, Math.PI, Math.PI * 2),
      circle(0.42, 0.5, 0.016, 8),
      circle(0.55, 0.46, 0.016, 8),
      circle(0.64, 0.54, 0.016, 8),
    ],
  },
];

// ─── Заготовки для «Дорисуй за Котёнком» ────────────────────

export const BASE_SHAPES: BaseShape[] = [
  {
    id: 'oval',
    prompt: 'Преврати овал в РЫБУ!',
    word: 'РЫБА',
    strokes: [ellipse(0.5, 0.5, 0.26, 0.16, 40)],
  },
  {
    id: 'circle',
    prompt: 'Преврати круг в МЯЧ!',
    word: 'МЯЧ',
    strokes: [circle(0.5, 0.5, 0.24, 44)],
  },
  {
    id: 'triangle',
    prompt: 'Преврати треугольник в ЁЛКУ!',
    word: 'ЁЛКА',
    strokes: [polygon(0.5, 0.24, 0.27, 0.62, 0.73, 0.62, 0.5, 0.24)],
  },
  {
    id: 'rectangle',
    prompt: 'Преврати прямоугольник в ДОМ!',
    word: 'ДОМ',
    strokes: [polygon(0.32, 0.42, 0.68, 0.42, 0.68, 0.76, 0.32, 0.76, 0.32, 0.42)],
  },
  {
    id: 'wave',
    prompt: 'Преврати волну в ЗМЕЮ!',
    word: 'ЗМЕЯ',
    strokes: [wave(0.16, 0.84, 0.5, 0.08, 2)],
  },
  {
    id: 'semicircle',
    prompt: 'Преврати полукруг в ГРИБ!',
    word: 'ГРИБ',
    strokes: [circle(0.5, 0.55, 0.26, 28, Math.PI, Math.PI * 2), line(0.24, 0.55, 0.76, 0.55)],
  },
];

/** Случайный рисунок (можно ограничить сложностью). */
export function getRandomDrawing(difficulty?: 1 | 2 | 3, excludeId?: string): Drawing {
  let pool = DRAWINGS;
  if (difficulty) pool = pool.filter((d) => d.difficulty === difficulty);
  if (excludeId) pool = pool.filter((d) => d.id !== excludeId);
  if (pool.length === 0) pool = DRAWINGS;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

/** Варианты ответа: правильный + другие рисунки (уникальные слова). */
export function getDrawingOptions(correct: Drawing, count = 4): Drawing[] {
  const used = new Set<string>([correct.word]);
  const pool = DRAWINGS.filter((d) => {
    if (used.has(d.word)) return false;
    used.add(d.word);
    return true;
  });

  // Сначала — та же сложность и категория, затем любые.
  pool.sort((a, b) => {
    const score = (d: Drawing) =>
      (d.category === correct.category ? 0 : 2) + (d.difficulty === correct.difficulty ? 0 : 1);
    return score(a) - score(b) + (Math.random() - 0.5) * 0.4;
  });

  const options = [correct, ...pool.slice(0, count - 1)];
  return shuffle(options);
}

export function getRandomBaseShape(excludeId?: string): BaseShape {
  const pool = BASE_SHAPES.filter((s) => s.id !== excludeId);
  const source = pool.length > 0 ? pool : BASE_SHAPES;
  return source[Math.floor(Math.random() * source.length)]!;
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}
