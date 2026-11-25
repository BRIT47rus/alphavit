/**
 * Геометрия пазловых кусочков «Мозаики» (mosaic.tsx).
 *
 * Кусочек - не квадрат: на внутренних рёбрах сетки есть выступы (out) и
 * впадины (in). Выступ кусочка A всегда попадает во впадину соседа B, потому
 * что ребро описывается один раз на границу:
 *   - right(row, col)  = edgeV(row, col);
 *   - left(row, col)   = invert(edgeV(row, col - 1)) - та же граница с другой стороны;
 *   - bottom(row, col) = edgeH(row, col);
 *   - top(row, col)    = invert(edgeH(row - 1, col)).
 * Внешние рёбра картинки - flat.
 *
 * Форма детерминирована (только целочисленный хеш, без Math.random), поэтому
 * после resize/пересборки пути не «прыгают».
 */

/** Глубина выступа/впадины относительно стороны кусочка */
export const PUZZLE_TAB_DEPTH_RATIO = 0.2;
/** Ширина выступа/впадины относительно стороны кусочка */
export const PUZZLE_TAB_WIDTH_RATIO = 0.35;

export type PuzzleEdge = 'out' | 'in' | 'flat';

/** Насколько выступ выходит за сторону кусочка (в тех же px, что и size) */
export function tabDepthFor(size: number): number {
  return size * PUZZLE_TAB_DEPTH_RATIO;
}

/** Ширина выступа (в тех же px, что и size) */
export function tabWidthFor(size: number): number {
  return size * PUZZLE_TAB_WIDTH_RATIO;
}

function hash(row: number, col: number, axis: number): number {
  // ^ приводит к int32 - детерминированно на всех платформах
  let h = (row * 73856093) ^ (col * 19349663) ^ (axis * 83492791);
  h = h >>> 0;
  return h % 2;
}

/** Ребро ПОД ячейкой (row, col): 'out' - выступ вниз, 'in' - впадина вверх */
export function edgeH(row: number, col: number): 'out' | 'in' {
  return hash(row, col, 0) === 0 ? 'out' : 'in';
}

/** Ребро СПРАВА от ячейки (row, col): 'out' - выступ вправо, 'in' - впадина влево */
export function edgeV(row: number, col: number): 'out' | 'in' {
  return hash(row, col, 1) === 0 ? 'out' : 'in';
}

function invert(edge: 'out' | 'in'): 'out' | 'in' {
  return edge === 'out' ? 'in' : 'out';
}

const r2 = (v: number): number => Math.round(v * 100) / 100;

/**
 * SVG path кусочка (row, col) сетки level×level.
 *
 * Координаты - в системе ячейки: тело занимает (0, 0)…(size, size), выступы
 * выходят за эти пределы на ±tabDepth. Чтобы нарисовать кусочек целиком,
 * положите его в бокс size + 2·tabDepth со сдвигом (tabDepth, tabDepth)
 * (см. PieceFace в mosaic.tsx).
 */
export function generatePiecePath(
  row: number,
  col: number,
  level: number,
  size: number,
  tabDepth: number = tabDepthFor(size),
  tabWidth: number = tabWidthFor(size),
): string {
  const s = size;
  const w = Math.min(tabWidth, size * 0.5);
  const d = Math.min(tabDepth, size * 0.5);
  const mid = s / 2;
  const lo = mid - w / 2;
  const hi = mid + w / 2;
  // у кубической Безье с управляющими точками на одном уровне «горб» получается
  // 3/4 от их смещения - берём смещение с запасом 4/3, чтобы глубина была ровно d
  const c = d * (4 / 3);

  const top: PuzzleEdge = row === 0 ? 'flat' : invert(edgeH(row - 1, col));
  const right: PuzzleEdge = col === level - 1 ? 'flat' : edgeV(row, col);
  const bottom: PuzzleEdge = row === level - 1 ? 'flat' : edgeH(row, col);
  const left: PuzzleEdge = col === 0 ? 'flat' : invert(edgeV(row, col - 1));

  const parts: string[] = ['M 0 0'];

  // Верх: слева → справа, выступ наружу - вверх (−y)
  if (top === 'flat') {
    parts.push(`L ${r2(s)} 0`);
  } else {
    const dy = top === 'out' ? -c : c;
    parts.push(
      `L ${r2(lo)} 0`,
      `C ${r2(lo)} ${r2(dy)} ${r2(hi)} ${r2(dy)} ${r2(hi)} 0`,
      `L ${r2(s)} 0`,
    );
  }

  // Право: сверху → вниз, выступ наружу - вправо (+x)
  if (right === 'flat') {
    parts.push(`L ${r2(s)} ${r2(s)}`);
  } else {
    const dx = right === 'out' ? c : -c;
    parts.push(
      `L ${r2(s)} ${r2(lo)}`,
      `C ${r2(s + dx)} ${r2(lo)} ${r2(s + dx)} ${r2(hi)} ${r2(s)} ${r2(hi)}`,
      `L ${r2(s)} ${r2(s)}`,
    );
  }

  // Низ: справа → налево, выступ наружу - вниз (+y)
  if (bottom === 'flat') {
    parts.push(`L 0 ${r2(s)}`);
  } else {
    const dy = bottom === 'out' ? c : -c;
    parts.push(
      `L ${r2(hi)} ${r2(s)}`,
      `C ${r2(hi)} ${r2(s + dy)} ${r2(lo)} ${r2(s + dy)} ${r2(lo)} ${r2(s)}`,
      `L 0 ${r2(s)}`,
    );
  }

  // Лево: снизу → вверх, выступ наружу - влево (−x)
  if (left === 'flat') {
    parts.push('L 0 0');
  } else {
    const dx = left === 'out' ? -c : c;
    parts.push(
      `L 0 ${r2(hi)}`,
      `C ${r2(dx)} ${r2(hi)} ${r2(dx)} ${r2(lo)} 0 ${r2(lo)}`,
      'L 0 0',
    );
  }

  parts.push('Z');
  return parts.join(' ');
}
