import { BLANK, EPISODES, type Mode, type Draft } from '../data/expedition';
import { hedgehogBlocks, nextEnemy } from './critters';

type Grid = { width: number; height: number; walls: ReadonlySet<number> };
export type Board = Grid & {
  id: number; world: number; word: string; mode: Mode; start: number; end: number;
  goals: number[]; enemy: number; prize: number; trap: number; wind: number; landing: number;
  caches?: number[];
};
export type Turn = {
  cat: number; enemy: number; turn: number; lives: number; shield: number; count: number;
  prizeGone: boolean; flight: boolean; map: boolean; note: string; won: boolean;
  searched?: number[];
  pair?: { player: 0 | 1; waiting: number; arrived: boolean };
};

export function adjacent(grid: Grid, cell: number) {
  const { width, height } = grid;
  return [cell + 1, cell + width, cell - 1, cell - width].filter(n => n >= 0 && n < width * height
    && (Math.abs(n - cell) === width || Math.floor(n / width) === Math.floor(cell / width)));
}

export function pathTo(grid: Grid, start: number, end: number) {
  const prev = new Map<number, number>([[start, -1]]);
  const queue = [start];
  for (const cell of queue) {
    if (cell === end) break;
    for (const n of adjacent(grid, cell)) {
      if (grid.walls.has(n) || prev.has(n)) continue;
      prev.set(n, cell);
      queue.push(n);
    }
  }
  const route: number[] = [];
  if (prev.has(end)) for (let n = end; n >= 0; n = prev.get(n)!) route.unshift(n);
  return route;
}

function draftGrid(draft: Draft): Grid {
  return { width: 5, height: 5, walls: new Set(draft.walls) };
}
export function draftIssue(draft: Draft) {
  if (draft.start === draft.end || draft.walls.includes(draft.start) || draft.walls.includes(draft.end)) return 'Освободи котика и звезду';
  const n = pathTo(draftGrid(draft), draft.start, draft.end).length;
  return !n ? 'Открой проход к звезде' : n < 3 ? 'Раздвинь котика и звезду' : '';
}
export function readDraft(raw: string | null): Draft {
  try {
    const data = JSON.parse(raw ?? 'null');
    const cell = (n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 25;
    if (data && cell(data.start) && cell(data.end) && Array.isArray(data.walls)
      && data.walls.length <= 25 && data.walls.every(cell) && !draftIssue(data)) return data;
  } catch { /* Пустое поле при повреждённой записи. */ }
  return BLANK;
}

export function boardFor(id: number, mode: Mode, draft = BLANK, lap = 1): Board {
  const e = EPISODES[id - 1]!;
  const mini = mode === 'mini';
  const custom = mode === 'custom';
  const width = mini ? 4 : !custom && e.part > 3 ? 6 : 5;
  const height = mini ? 4 : 5;
  const length = width * height;
  const start = custom ? draft.start : 0;
  const end = custom ? draft.end : length - 1;
  const walls = new Set<number>(custom ? draft.walls : []);
  const grid = { width, height, walls };
  // Сид фиксирует отдельный рисунок островов для каждой главы.
  const salt: Record<Mode, number> = {
    story: 19, mini: 19, custom: 19, hide: 461, rescue: 1289, memory: 1499, treasure: 863, duo: 1867,
    endless: Math.imul(lap, 2654435761),
  };
  let seed = (id * 7823 + salt[mode]) >>> 0;
  const cells = Array.from({ length: length - 2 }, (_, i) => i + 1);
  for (let n = cells.length - 1; n > 0; n--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const k = Math.floor(seed / 4294967296 * (n + 1));
    [cells[k], cells[n]] = [cells[n]!, cells[k]!];
  }
  if (!custom) {
    for (const c of cells) {
      if (walls.size >= (mini ? 1 : 4 + e.part)) break;
      walls.add(c);
      if (!pathTo(grid, start, end).length) walls.delete(c);
    }
  }
  const path = pathTo(grid, start, end);
  const road = path.slice(1, -1);
  const word = custom ? 'КОТ'.slice(0, road.length) : mini ? e.word.slice(0, 1) : e.word;
  const plain = { ...grid, start, end, mode, id, word, world: e.world,
    prize: -1, trap: -1, enemy: -1, wind: -1, landing: -1 };
  if (mode === 'treasure') {
    // Шесть одинаковых тайников в достижимой части поля. Содержимое нельзя
    // угадать ни по порядку отрисовки, ни по имени кнопки.
    const caches = cells.filter(c => !walls.has(c) && pathTo(grid, start, c).length > 0).slice(0, 6);
    return { ...plain, goals: caches.slice(0, 3), caches: caches.sort((a, b) => a - b) };
  }
  if (mode === 'memory') return { ...plain, goals: road };
  if (mode === 'duo') {
    // Котики начинают в разных углах. По очереди берут буквы с ближних
    // концов дороги, затем каждому нужно дойти до домика друга.
    const goals = Array.from({ length: word.length }, (_, i) => {
      const step = Math.floor((Math.floor(i / 2) + 1) * (road.length + 1) / (word.length + 1));
      return road[i % 2 ? road.length - step : step - 1]!;
    });
    return { ...plain, goals };
  }
  const size = mode === 'hide' || mode === 'rescue' ? 3 : word.length;
  const goals = Array.from({ length: size }, (_, i) => road[Math.floor(i * road.length / size)]!);
  const free = road.filter(c => !goals.includes(c));
  const live = !mini && !custom;
  const forward = live && (e.world === 0 || e.world === 4) && e.part >= 2 && free.length > 1;
  const wind = forward ? free[0]! : -1;
  const landing = forward ? path[path.indexOf(wind) + 1]! : -1;
  const sides = cells.filter(c => !walls.has(c) && !path.includes(c) && pathTo(grid, start, c).length > 0);
  const prize = live ? free.find(c => c !== wind && c !== landing) ?? sides.shift() ?? -1 : -1;
  const trap = live ? sides.shift() ?? -1 : -1;
  const foe = live && mode !== 'endless' && (mode !== 'story' || e.part >= 3 || e.world === 3);
  const enemy = foe ? sides.sort((a, b) => pathTo(grid, start, b).length - pathTo(grid, start, a).length)[0] ?? -1 : -1;
  return { ...grid, start, end, mode, id, word, world: e.world, goals, prize, wind, landing, trap, enemy };
}

export function begin(board: Board): Turn {
  return { cat: board.start, enemy: board.enemy, turn: 0, lives: 3, shield: 0, count: 0,
    prizeGone: false, flight: false, map: false, note: '', won: false,
    ...(board.mode === 'duo' ? { pair: { player: 0 as const, waiting: board.end, arrived: false } } : {}),
    ...(board.mode === 'treasure' ? { searched: [] } : {}) };
}
export function goal(b: Board, s: Turn) {
  if (s.searched) {
    const pending = b.goals.filter(n => !s.searched!.includes(n));
    return pending.sort((a, c) => pathTo(b, s.cat, a).length - pathTo(b, s.cat, c).length)[0] ?? b.end;
  }
  return b.goals[s.count] ?? (s.pair?.player === 1 ? b.start : b.end);
}
export const dangerous = (b: Board, s: Turn) => b.world < 2 || s.turn % 2 === 0;
export function canFly(b: Board, s: Turn, to: number) {
  const mid = (s.cat + to) / 2;
  return s.flight && Number.isInteger(mid) && b.walls.has(mid) && adjacent(b, s.cat).includes(mid)
    && adjacent(b, mid).includes(to) && !b.walls.has(to);
}
export function recover(board: Board, turn: Turn) {
  return { ...turn, cat: board.start, enemy: board.enemy, shield: 5, lives: 3, note: 'Ты под защитой!' };
}

export function advance(b: Board, prev: Turn, to: number): Turn {
  if (prev.won || prev.lives <= 0 || !Number.isInteger(to) || to === prev.cat || to < 0 || to >= b.width * b.height) return prev;
  if (b.mode === 'memory') {
    // Воспроизведение по соседним клеткам. Неверный шаг не сбрасывает
    // уже пройденную часть дорожки, на любом шаге доступен повтор.
    if (to !== goal(b, prev)) return { ...prev, note: adjacent(b, prev.cat).includes(to)
      ? 'Попробуй другую клетку' : 'Шагай по одной клетке' };
    return { ...prev, count: Math.min(prev.count + 1, b.goals.length), cat: to,
      turn: prev.turn + 1, note: '', won: to === b.end };
  }
  const flying = canFly(b, prev, to);
  const step = flying ? to : pathTo(b, prev.cat, to)[1];
  if (step === undefined) return { ...prev, note: 'Здесь стенка' };
  const s = { ...prev, cat: step, turn: prev.turn + 1, shield: Math.max(prev.shield - 1, 0), note: '' };
  if (prev.pair) {
    if (step !== goal(b, prev)) return s;
    const finishing = prev.count === b.goals.length;
    if (finishing && prev.pair.arrived) return { ...s, won: true };
    const player = prev.pair.player === 0 ? 1 : 0;
    return { ...s, count: finishing ? s.count : s.count + 1, cat: prev.pair.waiting,
      pair: { player, waiting: step, arrived: finishing }, note: 'Передай ход!' };
  }
  if (prev.searched) {
    if (b.caches?.includes(step) && !prev.searched.includes(step)) {
      s.searched = [...prev.searched, step];
      const found = b.goals.includes(step);
      if (found) s.count++;
      s.note = found ? 'Нашли клад!' : 'Пусто. Поищем ещё!';
    }
    if (step === b.end) s.won = s.count === b.goals.length;
    return s;
  }
  if (flying) { s.flight = false; s.note = 'Перелетели!'; }
  // С обратной стороны можно пройти против течения за два шага.
  if (s.cat === b.wind && prev.cat !== b.landing) { s.cat = b.landing; s.note = b.world === 0 ? 'Течение!' : 'Попутный ветер!'; }
  if (s.cat === s.enemy && b.world === 2 && hedgehogBlocks(prev.turn) && !prev.shield) {
    return { ...prev, turn: s.turn, note: 'Ёжик свернулся. Ещё шаг!' };
  }
  if (s.cat === goal(b, prev) && prev.count < b.goals.length) {
    s.count++;
    if (b.mode === 'hide') { s.shield = 4; s.note = 'Котик спрятался!'; }
    if (b.mode === 'rescue') s.note = 'Котёнок спасён!';
  }
  if (s.cat === b.end) {
    if (s.count === b.goals.length) return { ...s, won: true };
    s.note = 'Сначала собери всё';
  }
  if (s.cat === b.prize && !s.prizeGone) {
    s.prizeGone = true;
    s.shield = 5;
    s.flight = b.world === 4;
    s.map = b.world === 3;
    s.note = ['Воздушный щит!', 'Золотой ключ!', 'Яйцо в тепле!', 'Карта найдена!', 'Перелети через стену!'][b.world]!;
  }
  const protectedNow = prev.shield > 0 || s.shield > 0;
  const hidden = b.mode === 'hide' && b.goals.includes(s.cat);
  const sand = b.world === 1 && s.cat === b.trap;
  const hit = s.cat === b.trap && dangerous(b, prev) && b.world !== 1 && b.world !== 4;
  if (sand) { s.note = 'Песок! Лиса идёт дважды'; s.turn++; }
  if (s.cat === b.trap && b.world === 4) { s.flight = true; s.note = 'Облако даёт полёт!'; }
  if (s.enemy >= 0) {
    const target = b.world === 0 ? (s.prizeGone ? undefined : b.prize) : goal(b, s);
    const moves = sand ? 2 : 1;
    for (let n = 0; n < moves && (s.cat !== s.enemy || protectedNow || b.world === 3); n++) {
      s.enemy = nextEnemy(b.world, b.width, b.height, b.walls, s.cat, s.enemy, prev.turn + n, hidden || protectedNow, target);
      if (s.enemy === b.prize && b.world === 0 && !s.prizeGone) {
        s.prizeGone = true;
        s.note = 'Мышонок забрал пузырёк';
      }
    }
  }
  if (!protectedNow && !hidden && (hit || (s.cat === s.enemy && (b.world === 1 || b.world === 4)))) {
    s.lives--;
    s.shield = 5;
    s.cat = b.start;
    s.enemy = b.enemy;
    s.note = 'Пять шагов под защитой';
  }
  return s;
}
