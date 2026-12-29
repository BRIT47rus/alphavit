import type { Landscape } from '../data/gameArt';
import {
  cellKeyOf as key, distField, gridWidth, guidePath, isOpen, neighbor,
  type Cell, type MazeLevel,
} from './mazeEngine';
import type { Tile, WorldField } from './worldPlay';

export type Mechanism = {
  kind: Landscape;
  trigger: Cell;
  from: Cell;
  to: Cell;
  opened: MazeLevel;
};

export const passageMessages: Record<Landscape, readonly [string, string, string]> = {
  meadow: ['🐾', 'Плита нажата!', 'Стена сдвинулась'],
  forest: ['🪵', 'Мостик готов!', 'По нему можно пройти'],
  candy: ['🍫', 'Хрусть!', 'Шоколадная стенка рассыпалась'],
  space: ['🚀', 'Шлюз открыт!', 'Появился новый путь'],
  castle: ['🔑', 'Ключ у тебя!', 'Открылся вход в тайник'],
  winter: ['❄️', 'Лёд треснул!', 'Теперь тут можно пройти'],
};

/** Открываем одну перемычку. Уровень печатного листа и размещение предметов неизменны. */
function openWall(maze: MazeLevel, from: Cell, to: Cell): MazeLevel {
  const part = from.x === to.x ? 'hw' : 'vw';
  const y = Math.min(from.y, to.y);
  const x = Math.min(from.x, to.x);
  const rows = maze[part].slice();
  rows[y] = rows[y]!.slice();
  rows[y]![x] = false;
  return { ...maze, [part]: rows };
}

type Candidate = { from: Cell; to: Cell; score: number };

function findTile(field: WorldField, name: Tile) {
  for (const [k, tile] of field.tiles) {
    if (tile !== name) continue;
    const [x, y] = k.split(',').map(Number);
    return { x: x!, y: y! };
  }
  return null;
}

/** Приоритет у прохода с полезным сокращением пути до ближайшей буквы.
 * Если весь маршрут уже прямой, плита открывает доступ к боковой дорожке.
 * Замок использует существующие ключ и дверцу, не отнимая их у телепорта. */
export function planMechanism(maze: MazeLevel, field: WorldField, world: Landscape): Mechanism | null {
  const width = gridWidth(maze);
  const index = (c: Cell) => c.y * maze.size + c.x;
  const path = new Set(maze.path.map(key));
  const targets = [...maze.letterCells, maze.finish];
  const occupied = new Set([maze.start, ...targets].map(key));
  const portals = new Set(field.gates?.map(key));
  const keyCell = world === 'castle' ? findTile(field, 'key') : null;
  const door = world === 'castle' ? findTile(field, 'door') : null;
  if (world === 'castle' && (!keyCell || !door)) return null;
  const start = distField(maze, maze.start);
  const fields = targets.map(c => distField(maze, c));
  let choice: Candidate | null = null;
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < width; x++) {
      const from = { x, y };
      const a = key(from);
      if (portals.has(a) || (!keyCell && (field.reserved.has(a) || occupied.has(a)))) continue;
      const distance = start[index(from)]!;
      const goal = targets.findIndex(c => start[index(c)]! > distance);
      const target = fields[goal] ?? fields[fields.length - 1]!;
      for (const dir of ['up', 'right', 'down', 'left'] as const) {
        const to = neighbor(from, dir);
        if (to.x < 0 || to.y < 0 || to.x >= width || to.y >= maze.size || isOpen(maze, from, dir)) continue;
        const b = key(to);
        if (portals.has(b) || b === key(maze.start)) continue;
        const saving = target[index(from)]! - target[index(to)]! - 1;
        const direct = path.has(a);
        const score = (door && b === key(door) ? 250 : 0)
          + (direct ? 90 : 0) + (saving > 0 ? 50 : 0) + Math.max(-6, Math.min(12, saving))
          + (field.reserved.has(b) || occupied.has(b) ? 0 : 7)
          + (start[index(to)]! > distance ? 5 : 0) - Math.abs(distance - maze.path.length * 0.4) * 0.1;
        if (!choice || choice.score < score) choice = { from, to, score };
      }
    }
  }

  if (!choice) return null;
  const { from, to } = choice;
  return { kind: world, trigger: keyCell ?? from, from, to, opened: openWall(maze, from, to) };
}

export function prepareMechanism(maze: MazeLevel, field: WorldField, world: Landscape) {
  const mechanism = planMechanism(maze, field, world);
  if (!mechanism) return { mechanism, terrain: field };
  const reserved = new Set(field.reserved);
  reserved.add(key(mechanism.trigger));
  reserved.add(key(mechanism.from));
  reserved.add(key(mechanism.to));
  return { mechanism, terrain: { ...field, reserved } };
}

/** После сдвига стены кратчайшая линия может пересечь портал. Сначала
 * ищем путь пешком. Если из кармана можно выбраться только телепортом,
 * рисуем след до входа, а после переноса экран продолжит его от выхода. */
export function passageGuide(maze: MazeLevel, from: Cell, to: Cell, gates: WorldField['gates']) {
  const direct = guidePath(maze, from, to);
  if (!gates) return direct;
  const [a, b] = gates.map(key);
  const entrance = direct.findIndex((c, i) => i > 0 && (key(c) === a || key(c) === b));
  if (entrance < 0) return direct;

  const previous = new Map<string, Cell | null>([[key(from), null]]);
  const queue = [from];
  for (const at of queue) {
    if (key(at) === key(to)) {
      const path: Cell[] = [];
      for (let c: Cell | null = at; c; c = previous.get(key(c)) ?? null) path.push(c);
      return path.reverse();
    }
    for (const dir of ['left', 'right', 'up', 'down'] as const) {
      if (!isOpen(maze, at, dir)) continue;
      const next = neighbor(at, dir);
      const k = key(next);
      if (k === a || k === b || previous.has(k)) continue;
      previous.set(k, at);
      queue.push(next);
    }
  }
  return direct.slice(0, entrance + 1);
}
