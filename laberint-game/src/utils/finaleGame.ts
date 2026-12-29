/** Ходы мини-игр не влияют на жизни, звёзды и очки лабиринта.
 * В состоянии только номера объектов, размеры и поворот экрана не важны. */
export const FINALE_TITLES = [
  'Спаси котят', 'Выход из леса', 'Испеки торт', 'Почини ракету', 'Освободи принцессу',
] as const;

export const TRAIL = [6, 3, 4, 1, 2] as const;
export const RECIPE = [2, 0, 1] as const;
export const PARTS = [1, 2, 0] as const;
export const GEMS = ['heart', 'star', 'moon', 'star', 'moon', 'heart'] as const;

export type Round = {
  stage: number;
  solved: readonly number[];
  selected: number | null;
  miss: number | null;
  /** Показываем обе открытые карты до следующего касания. */
  revealed: readonly number[];
  /** После двух промахов карты остаются открытыми. Помощь не влияет на награду. */
  misses: number;
};

export function begin(stage: number): Round {
  return { stage, solved: [], selected: null, miss: null, revealed: [], misses: 0 };
}

export function quota(stage: number): number {
  return stage === 1 ? TRAIL.length - 1 : 3;
}

export function score(round: Round) {
  return round.stage === 4 ? round.solved.length / 2 : round.solved.length;
}

export function finished(round: Round) {
  return score(round) === quota(round.stage);
}

/** Проектируем ход до воспроизведения звука. Повторный тап по занятой
 * клетке возвращает тот же объект и не запускает повторной награды. */
export function move(round: Round, index: number): Round {
  const { stage, solved, selected } = round;
  const count = [3, 9, 3, 6, 6][stage] ?? 0;
  if (finished(round) || !Number.isInteger(index) || index < 0 || index >= count) return round;
  const solve = (...ids: number[]): Round => ({ ...begin(stage), misses: round.misses, solved: [...solved, ...ids] });
  const choose = (): Round => selected === index && round.miss === null
    ? round : { ...round, selected: index, miss: null, revealed: [] };
  const miss = (): Round => ({ ...round, miss: index });
  if (stage === 3) {
    // Кнопки 0…2 — детали в мастерской, 3…5 — места на фюзеляже.
    const slot = index < 3 ? PARTS[index]! : index - 3;
    if (solved.includes(slot)) return round;
    if (index < 3) return choose();
    return selected !== null && PARTS[selected] === slot ? solve(slot) : miss();
  }
  if (solved.includes(index)) return round;
  switch (stage) {
    case 0:
      return solve(index);
    case 1:
      if (index === TRAIL[0]) return round;
      return TRAIL[solved.length + 1] === index ? solve(index) : miss();
    case 2:
      return RECIPE[solved.length] === index ? solve(index) : miss();
    case 4:
      if (selected === null || selected === index) return choose();
      if (GEMS[selected] === GEMS[index]) return solve(selected, index);
      return { ...round, selected: null, miss: index, revealed: [selected, index], misses: Math.min(2, round.misses + 1) };
    default:
      return round;
  }
}
