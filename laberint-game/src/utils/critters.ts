/** Порядок миров экспедиции. Зверёк не меняет ни стены поля, ни положение букв. */
export const CRITTERS = ['mouse', 'fox', 'hedgehog', 'puppy', 'owl'] as const;
export type CritterKind = typeof CRITTERS[number];
export const CRITTER_NAMES = ['Мышонок', 'Лиса', 'Ёжик', 'Щенок', 'Сова'] as const;
export const CRITTER_HINTS = [
  'Мышонок заберёт пузырёк. Обгони его!',
  'Лиса ждёт за поворотом. Пройди, когда она отойдёт.',
  'Ёжик свернулся? Сделай ещё шаг.',
  'Щенок покажет дорогу к нужной букве.',
  'Сова видит сверху и перелетает стены через ход.',
] as const;

export function hedgehogBlocks(turn: number) {
  return turn % 3 === 0;
}

/**
 * Номера клеток по строкам. Для мышки цель — пузырёк, для щенка — буква.
 * Никаких часов и случайных чисел. После рестарта ходы повторяются.
 */
export function nextEnemy(
  world: number, width: number, height: number, walls: ReadonlySet<number>,
  cat: number, enemy: number, turn: number, hidden: boolean, goal?: number,
): number {
  const kind = CRITTERS[world];
  const size = width * height;
  const open = (cell: number) => cell >= 0 && cell < size && !walls.has(cell);
  if (!kind || !open(cat) || !open(enemy)) return enemy;

  function around(cell: number, stride = 1) {
    const x = cell % width;
    return [cell - width * stride, x + stride < width ? cell + stride : -1,
      cell + width * stride, x >= stride ? cell - stride : -1].filter(open);
  }
  // Поля малы (до 48 клеток). Обход нужен только при решении, куда шагнуть.
  function distances(target: number) {
    const field = Array<number>(size).fill(Infinity);
    field[target] = 0;
    const queue = [target];
    for (let i = 0; i < queue.length; i++) {
      const current = queue[i]!;
      for (const cell of around(current)) {
        if (field[cell] !== Infinity) continue;
        field[cell] = field[current]! + 1;
        queue.push(cell);
      }
    }
    return field;
  }

  const adjacent = around(enemy);
  if (kind === 'puppy') {
    // Направление всегда вычисляется от кота, даже если он только что
    // перенёсся порталом. Щенок не загораживает ни саму букву, ни кота.
    if (goal !== undefined && open(goal)) {
      const route = distances(goal);
      if (Number.isFinite(route[cat]) && route[cat]! > 1) {
        return around(cat).find(cell => route[cell]! < route[cat]!) ?? enemy;
      }
    }
    if (enemy !== goal && enemy !== cat) return enemy;
    return around(cat).find(cell => cell !== goal) ?? enemy;
  }

  if (kind === 'mouse') {
    if (turn % 3 === 0) return enemy;
    const safe = adjacent.filter(cell => cell !== cat);
    if (goal !== undefined && open(goal) && goal !== enemy) {
      const route = distances(goal);
      const next = safe.find(cell => route[cell]! < route[enemy]!);
      if (next !== undefined) return next;
    }
    // Когда пузырьков не осталось, мышонок играет в стороне от кота.
    return safe.length ? safe[(turn + enemy) % safe.length]! : enemy;
  }

  if (hidden) {
    // Потеряв след, зверята патрулируют раз в два хода без знания
    // позиции кота. Сова ждёт на месте, свернувшийся ёжик тоже.
    if (kind === 'owl' || turn % 2 !== 0 || !adjacent.length ||
        (kind === 'hedgehog' && hedgehogBlocks(turn))) return enemy;
    return adjacent[(turn + enemy) % adjacent.length]!;
  }
  if (kind === 'owl') {
    if (turn % 2 !== 0) return enemy;
    const distance = (cell: number) => Math.abs(cat % width - cell % width) +
      Math.abs(Math.floor(cat / width) - Math.floor(cell / width));
    // В воздухе сове виден весь лабиринт. За стеной она приземляется
    // рядом с котиком, но не на него. На сближение остаётся ещё один ход.
    const leaps = around(enemy, 2).filter(cell => cell !== cat);
    return [...adjacent, ...leaps].reduce((best, cell) => distance(cell) < distance(best) ? cell : best, enemy);
  }

  if (!adjacent.length || (kind === 'hedgehog' && hedgehogBlocks(turn))) return enemy;
  const route = distances(cat);
  const distance = route[enemy]!;
  if (!Number.isFinite(distance)) return enemy;
  const away = adjacent.find(cell => route[cell]! > distance);
  const closer = adjacent.find(cell => route[cell]! < distance);
  if (kind === 'hedgehog') {
    // После остановки уступает проход. В развилке ищет узкую дорожку,
    // но никогда не шагает на котёнка и не становится постоянной стеной.
    if (distance <= 1 || turn % 3 === 1) return away ?? enemy;
    return adjacent.find(cell => around(cell).length === 2 && route[cell]! < distance) ?? closer ?? enemy;
  }

  // Фенёк подбирается к ближайшему повороту и ждёт в засаде. Быстрый
  // бросок всегда занимает соседнюю клетку. Затем есть ход для обхода.
  if (turn % 4 === 0) return away ?? enemy;
  if (turn % 4 === 3) return closer ?? enemy;
  const bend = adjacent.length === 2 && Math.abs(adjacent[0]! - adjacent[1]!) !== 2 &&
    Math.abs(adjacent[0]! - adjacent[1]!) !== 2 * width;
  if (distance <= 2 || (distance <= 4 && bend)) return enemy;
  return closer ?? enemy;
}
