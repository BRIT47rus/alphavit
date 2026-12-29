/**
 * Подбор раскладки сетки игр в категории (чистая функция, без React Native).
 *
 * Перебираем число колонок 1..N, для каждого считаем размер плитки по измеренной
 * площади и выбираем лучший по score: ограничивающее измерение при целевой
 * пропорции (горизонтальная плитка) минус штраф за уход от пропорции.
 *
 * Два правила раскладки (волна «Меню», 2026-11-16):
 * - неровный ряд: последний ряд из одной плитки («сирота») или разница длин
 *   рядов больше 1 - score уменьшается вдвое (вычитанием |score|·0.5, чтобы
 *   отрицательный score не «улучшался» умножением);
 * - на телефоне колонок не больше MOBILE_MAX_COLS (3): 5 плиток → 3+2, а не
 *   одна узкая строка из 5.
 */

export const GAME_GRID_TARGET_ASPECT = 1.25;
export const GAME_GRID_MIN_W = 64;
export const GAME_GRID_MIN_H = 56;
// Запас на округления flexbox (RNW): расчёт «впритык» дал перенос последней
// плитки и обрезку второго ряда на 790×392 - отводим по 4 px на всю сетку.
export const GAME_GRID_SLACK = 4;
export const MOBILE_MAX_COLS = 3;

/** В ленте телефона помещается целое число игр. Поля каждой плитки
 * входят в шаг, поэтому стрелка листает ровно на одну видимую страницу. */
export function phoneGameTile(area: { w: number; h: number }, landscape: boolean, margin: number) {
  const gap = 2 * margin;
  if (landscape) {
    const columns = Math.max(2, Math.round(area.w / 285));
    return { w: area.w / columns - gap, h: area.h - gap };
  }
  const rows = Math.max(2, Math.round(area.h / 160));
  const h = area.h / rows - gap;
  return { w: Math.min(area.w - gap, Math.round(h * 2), 340), h };
}

export type GridPick = {
  cols: number;
  buttonW: number;
  buttonH: number;
  /** Хотя бы один вариант проходит детские минимумы (иначе - лучший из всех). */
  fits: boolean;
};

export type GridOptions = {
  /** Margin одной плитки с каждой стороны. */
  margin: number;
  /** Телефонная роль: потолок колонок MOBILE_MAX_COLS. */
  isMobile: boolean;
};

/** Ряды ровные: один ряд, либо все полные, а последний не сирота и не короче чем на 1 плитку. */
export function isEvenRows(count: number, cols: number): boolean {
  if (cols <= 1) return true;
  const rows = Math.ceil(count / cols);
  if (rows === 1) return true;
  const lastRow = count - (rows - 1) * cols;
  return lastRow >= 2 && cols - lastRow <= 1;
}

export function pickColumns(
  count: number,
  areaW: number,
  areaH: number,
  opts: GridOptions,
): GridPick | null {
  if (count <= 0 || areaW <= 0 || areaH <= 0) return null;

  const maxCols = opts.isMobile ? Math.min(count, MOBILE_MAX_COLS) : count;
  const m2 = opts.margin * 2;

  type Candidate = GridPick & { ok: boolean; score: number };
  const candidates: Candidate[] = [];
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const bw = (areaW - cols * m2 - GAME_GRID_SLACK) / cols;
    const bh = (areaH - rows * m2 - GAME_GRID_SLACK) / rows;
    const ok = bw >= GAME_GRID_MIN_W && bh >= GAME_GRID_MIN_H;
    let score = -Infinity;
    if (bw > 0 && bh > 0) {
      const aspect = bw / bh;
      score =
        Math.min(bw / GAME_GRID_TARGET_ASPECT, bh) -
        Math.abs(Math.log2(aspect / GAME_GRID_TARGET_ASPECT)) * 8;
      if (!isEvenRows(count, cols)) score -= Math.abs(score) * 0.5;
    }
    candidates.push({
      cols,
      buttonW: Math.round(Math.max(0, bw)),
      buttonH: Math.round(Math.max(0, bh)),
      fits: ok,
      ok,
      score,
    });
  }

  // Потолок колонок - предпочтение, а не жёсткий запрет: если в пределах потолка
  // ни один вариант не проходит детские минимумы (узкий телефон, 568×320 - 5
  // плиток по высоте не влезают в 2 ряда), берём проходящий из всех колонок.
  // Иначе сетка ушла бы в горизонтальную ленту вместо текущих плиток в ряд.
  // Каскад предпочтений (первый непустой список побеждает): проходящие минимумы →
  // в пределах потолка → ровные ряды (без сирот) → лучший score. Ровность - жёсткое
  // предпочтение, а не только штраф в score: иначе неровный вариант мог выиграть у
  // ровного, если тот заметно меньше.
  const fitting = candidates.filter((c) => c.ok);
  const capped = fitting.filter((c) => c.cols <= maxCols);
  const pools = [
    capped.filter((c) => isEvenRows(count, c.cols)),
    capped,
    fitting.filter((c) => isEvenRows(count, c.cols)),
    fitting,
    candidates,
  ];
  const pool = pools.find((list) => list.length > 0) ?? candidates;
  const best = pool.reduce((a, b) => (b.score > a.score ? b : a));
  return {
    cols: best.cols,
    buttonW: best.buttonW,
    buttonH: best.buttonH,
    fits: fitting.length > 0,
  };
}
