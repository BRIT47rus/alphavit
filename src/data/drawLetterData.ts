/**
 * «Нарисуй букву» (draw-letter): кураторская подборка 18 букв - решение владельца 2026-11-13
 * (Б убрана владельцем 2026-11-13; LETTER_VARIANTS «Б» не трогаем - study/mosaic/snake).
 *
 * Геометрия авторская, в координатах 0..100 (буква вписана в квадрат 15..85 - ~70% холста).
 * Каждый штрих - полилиния; кривые (О, С, Ю) семплированы функцией arc(), поэтому
 * расстояние до дорожки считается по тем же точкам, что рисуются.
 * Нормализация в 0..1 - при загрузке модуля; экран умножает на размер холста.
 *
 * Исключены осознанно (14): Ё, Й, Ъ, Ы, Ь, В, Я, Ф, И, Д, У, Ц, Щ, Э -
 * сложные составные пути / диакритика / риск «кривой» буквы для 2–7 лет.
 *
 * Картинка и слово НЕ дублируются: берутся из LETTER_VARIANTS (data/alphabet.ts).
 */

import type { Lang } from '../i18n/language';
import * as EN from './drawLetterDataEn';

export type DrawLetter = {
  letter: string;
  /** Штрихи, нормализованные 0..1 (x, y). */
  strokes: number[][][];
};

type Pt = [number, number];

/** Точки дуги эллипса от угла a0 до a1 (градусы; 0 - вправо, 90 - вниз). */
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
  }
  return pts;
}

/** Квадратичная кривая Безье p0 → p2 с контрольной точкой p1, n сегментов. */
function quad(p0: Pt, p1: Pt, p2: Pt, n: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    pts.push([x, y]);
  }
  return pts;
}

/** Кубическая кривая Безье p0 → p3 с контрольными точками p1, p2, n сегментов. */
function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const u2 = u * u;
    const u3 = u2 * u;
    const t2 = t * t;
    const t3 = t2 * t;
    const x = u3 * p0[0] + 3 * u2 * t * p1[0] + 3 * u * t2 * p2[0] + t3 * p3[0];
    const y = u3 * p0[1] + 3 * u2 * t * p1[1] + 3 * u * t2 * p2[1] + t3 * p3[1];
    pts.push([x, y]);
  }
  return pts;
}

/** Соединяет несколько кривых-полилиний в один штрих, убирая дубли конечных точек. */
function join(...parts: Pt[][]): Pt[] {
  const out: Pt[] = [];
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) {
      if (i === 0 && out.length > 0) {
        const last = out[out.length - 1];
        if (Math.abs(last[0] - part[0][0]) < 1e-6 && Math.abs(last[1] - part[0][1]) < 1e-6) {
          continue;
        }
      }
      out.push(part[i]);
    }
  }
  return out;
}

// Сырые штрихи в координатах 0..100
const RAW: Record<string, Pt[][]> = {
  А: [
    [[15, 85], [50, 15], [85, 85]],
    [[30, 60], [70, 60]],
  ],
  Г: [[[25, 85], [25, 15], [80, 15]]],
  Е: [
    [[80, 15], [20, 15], [20, 85], [80, 85]],
    [[20, 50], [72, 50]],
  ],
  Ж: [
    [[50, 15], [50, 85]],
    [[15, 15], [50, 50], [85, 15]],
    [[15, 85], [50, 50], [85, 85]],
  ],
  З: [
    join(
      cubic([25, 22], [20, 5], [80, 5], [75, 22], 14),
      cubic([75, 22], [70, 38], [35, 42], [30, 48], 12),
      cubic([30, 48], [35, 54], [70, 58], [75, 74], 12),
      cubic([75, 74], [80, 91], [20, 91], [25, 78], 14),
    ),
  ],
  К: [
    [[25, 15], [25, 85]],
    [[78, 15], [25, 50]],
    [[25, 50], [78, 85]],
  ],
  Л: [[[18, 85], [50, 15], [82, 85]]],
  М: [
    [[15, 85], [15, 15], [50, 60], [85, 15], [85, 85]],
  ],
  Н: [
    [[20, 15], [20, 85]],
    [[80, 15], [80, 85]],
    [[20, 50], [80, 50]],
  ],
  О: [arc(50, 50, 35, 35, 0, 360, 40)],
  П: [[[20, 85], [20, 15], [80, 15], [80, 85]]],
  Р: [
    [[25, 85], [25, 15]],
    cubic([25, 15], [82, 15], [82, 55], [25, 55], 20),
  ],
  С: [arc(50, 50, 34, 35, -40, -320, 32)],
  Т: [
    [[15, 15], [85, 15]],
    [[50, 15], [50, 85]],
  ],
  Х: [
    [[18, 15], [82, 85]],
    [[82, 15], [18, 85]],
  ],
  Ч: [
    join(
      [[22, 15], [22, 40]],
      quad([22, 40], [22, 58], [78, 52], 14),
    ),
    [[78, 15], [78, 85]],
  ],
  Ш: [
    [[18, 15], [18, 85], [82, 85], [82, 15]],
    [[50, 15], [50, 85]],
  ],
  Ю: [
    [[22, 15], [22, 85]],
    [[22, 50], [41, 50]],
    arc(63, 50, 22, 22, 180, 540, 40),
  ],
};

const norm = (strokes: Pt[][]): number[][][] =>
  strokes.map((s) => s.map(([x, y]) => [x / 100, y / 100]));

export const DRAW_LETTERS: DrawLetter[] = Object.entries(RAW).map(([letter, strokes]) => ({
  letter,
  strokes: norm(strokes),
}));

/** Случайная буква подборки; не повторяет предыдущую подряд. */
export function pickDrawLetterFor(lang: Lang, prevLetter?: string): DrawLetter {
  return lang === 'en' ? EN.pickDrawLetter(prevLetter) : pickDrawLetter(prevLetter);
}

export function findDrawLetterFor(lang: Lang, letter: string): DrawLetter | undefined {
  return (lang === 'en' ? EN.DRAW_LETTERS : DRAW_LETTERS).find((d) => d.letter === letter);
}

export function pickDrawLetter(prevLetter?: string): DrawLetter {
  const pool = prevLetter ? DRAW_LETTERS.filter((d) => d.letter !== prevLetter) : DRAW_LETTERS;
  return pool[Math.floor(Math.random() * pool.length)];
}
