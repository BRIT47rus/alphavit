#!/usr/bin/env node
/**
 * Проверка уровней «Лабиринта» (src/data/labyrinthData.ts).
 *
 * Запуск:  node scripts/check-labyrinth-levels.js
 *
 * Что проверяет:
 *  - старт/цель/буквы/лёд/мост/ключ/дверь/кнопка/портал/бонус стоят на полу, а не на стене;
 *  - уровень проходим (BFS по состояниям: буквы по порядку, ключ→дверь, кнопка→мост, лёд, портал);
 *  - `par` не меньше оптимального числа шагов (иначе 3 звезды недостижимы);
 *  - количество и порядок букв совпадают со словом уровня.
 *
 * ВАЖНО: логика ходьбы здесь повторяет `isWalkable` / `slideOnIce` / `getPortalExit`
 * из `src/app/labyrinth.tsx`. При изменении правил движения поправить и тут.
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const DATA_PATH = path.join(__dirname, '..', 'src', 'data', 'labyrinthData.ts');

function loadLevels() {
  const source = fs.readFileSync(DATA_PATH, 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 },
  }).outputText;
  const mod = { exports: {} };
  // eslint-disable-next-line no-new-func
  new Function('exports', 'module', 'require', js)(mod.exports, mod, require);
  return mod.exports.LABYRINTH_LEVELS;
}

const DIRS = [
  { dr: -1, dc: 0 },
  { dr: 1, dc: 0 },
  { dr: 0, dc: -1 },
  { dr: 0, dc: 1 },
];

const keyOf = (p) => `${p.row}:${p.col}`;
const same = (a, b) => a.row === b.row && a.col === b.col;

function isWalkable(level, row, col, keyCollected, switchOn) {
  const cell = level.grid[row]?.[col];
  if (cell !== 1) return false;
  if (level.door && !keyCollected && level.door.row === row && level.door.col === col) return false;
  if (!switchOn && level.bridge?.some((b) => b.row === row && b.col === col)) return false;
  return true;
}

function getPortalExit(level, pos) {
  if (!level.portals) return null;
  const [a, b] = level.portals;
  if (same(pos, a)) return { ...b };
  if (same(pos, b)) return { ...a };
  return null;
}

const isIce = (level, pos) => !!level.ice?.some((c) => same(c, pos));

function slideOnIce(level, start, dr, dc, keyCollected, switchOn) {
  let cur = start;
  for (let i = 0; i < 20; i++) {
    if (!isIce(level, cur)) break;
    if (getPortalExit(level, cur)) break;
    const next = { row: cur.row + dr, col: cur.col + dc };
    if (next.row < 0 || next.row >= level.grid.length || next.col < 0 || next.col >= level.grid[0].length) break;
    if (!isWalkable(level, next.row, next.col, keyCollected, switchOn)) break;
    cur = next;
    if (getPortalExit(level, cur)) break;
  }
  return cur;
}

/** Минимальное число шагов до победы или null, если уровень непроходим. */
function solve(level) {
  const required = (level.pickups ?? []).filter((p) => p.order >= 0);
  const total = required.length;
  const fullMask = total === 0 ? 0 : (1 << total) - 1;
  const start = { row: level.start.row, col: level.start.col, mask: 0, key: false, sw: false };
  const enc = (s) => `${s.row}:${s.col}:${s.mask}:${s.key ? 1 : 0}:${s.sw ? 1 : 0}`;
  const q = [start];
  const dist = new Map([[enc(start), 0]]);
  for (let head = 0; head < q.length; head++) {
    const s = q[head];
    const d = dist.get(enc(s));
    const allCollected = s.mask === fullMask;
    if (allCollected && s.row === level.goal.row && s.col === level.goal.col) return d;
    for (const dir of DIRS) {
      const target = { row: s.row + dir.dr, col: s.col + dir.dc };
      if (!isWalkable(level, target.row, target.col, s.key, s.sw)) continue;
      let finalPos = isIce(level, target)
        ? slideOnIce(level, target, dir.dr, dir.dc, s.key, s.sw)
        : target;
      finalPos = getPortalExit(level, finalPos) ?? finalPos;

      const keyNext = s.key || (!!level.key && same(target, level.key));
      const swNext = s.sw || (!!level.switch && same(target, level.switch));

      let maskNext = s.mask;
      const pickup = (level.pickups ?? []).find((p) => same(p, target));
      if (pickup && pickup.order >= 0) {
        let collectedCount = 0;
        for (let i = 0; i < total; i++) if (s.mask & (1 << i)) collectedCount++;
        if (pickup.order === collectedCount) {
          const idx = required.indexOf(pickup);
          if (idx >= 0) maskNext = s.mask | (1 << idx);
        }
      }

      const nextState = { row: finalPos.row, col: finalPos.col, mask: maskNext, key: keyNext, sw: swNext };
      const encoded = enc(nextState);
      if (dist.has(encoded)) continue;
      dist.set(encoded, d + 1);
      q.push(nextState);
    }
  }
  return null;
}

function checkLevel(level) {
  const problems = [];
  const onFloor = (p) => level.grid[p?.row]?.[p?.col] === 1;

  if (!onFloor(level.start)) problems.push('старт на стене');
  if (!onFloor(level.goal)) problems.push('цель на стене');
  if (level.goal && isIce(level, level.goal)) problems.push('цель на льду (на неё нельзя встать)');

  for (const p of level.pickups ?? []) if (!onFloor(p)) problems.push(`буква ${p.char} на стене`);
  for (const p of level.ice ?? []) if (!onFloor(p)) problems.push(`лёд на стене (${keyOf(p)})`);
  for (const p of level.bridge ?? []) if (!onFloor(p)) problems.push(`мост на стене (${keyOf(p)})`);

  const specials = [
    ['ключ', level.key],
    ['дверь', level.door],
    ['кнопка', level.switch],
    ['бонус', level.bonus],
    ...(level.portals ?? []).map((p, i) => [`портал ${i + 1}`, p]),
  ].filter(([, p]) => p);
  for (const [name, p] of specials) if (!onFloor(p)) problems.push(`${name} на стене (${keyOf(p)})`);

  const required = (level.pickups ?? []).filter((p) => p.order >= 0).sort((a, b) => a.order - b.order);
  if (level.word) {
    if (required.length !== level.word.length) {
      problems.push(`букв ${required.length}, а в слове «${level.word}» ${level.word.length}`);
    }
    const letters = required.map((p) => p.char).join('');
    if (letters !== level.word) problems.push(`порядок букв «${letters}» ≠ «${level.word}»`);
  }

  const optimal = solve(level);
  if (optimal === null) problems.push('НЕПРОХОДИМ');
  if (optimal !== null && level.par !== undefined && optimal > level.par) {
    problems.push(`par ${level.par} меньше оптимума ${optimal} — 3 звезды недостижимы`);
  }
  return { problems, optimal };
}

const levels = loadLevels();
let failed = 0;
for (const level of levels) {
  const { problems, optimal } = checkLevel(level);
  if (problems.length) failed++;
  const status = problems.length ? `FAIL        ${problems.join(' | ')}` : 'ok';
  console.log(
    `${level.id.padEnd(4)} ${String(level.mode).padEnd(8)} optimal=${String(optimal).padEnd(4)} par=${String(level.par ?? '-').padEnd(4)} ${status}`
  );
}
console.log('');
if (failed) {
  console.error(`Проблемных уровней: ${failed} из ${levels.length}`);
  process.exit(1);
}
console.log(`Все ${levels.length} уровней проходимы, par корректен.`);
