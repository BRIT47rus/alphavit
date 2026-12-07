// Глобалы джеста - явным импортом (@jest/globals): типы едут с самим
// jest-пакетом (разрешение вверх к node_modules корневого репо) и не
// зависят от auto-включения typeRoots.
import { describe, expect, test } from '@jest/globals';
import {
  buildLevel,
  castRay,
  CAT_BODY_RADIUS,
  cellKeyOf,
  deadEnds,
  decorCells,
  distField,
  DOG_BEAM_HALF_ANGLE,
  DOG_BEAM_RANGE,
  DOG_BODY_RADIUS,
  DOG_CHASE_STAMINA_MS,
  DOG_PATROL_SPEED,
  DOG_TIRED_REST_MS,
  farthestFreeCell,
  followPointer,
  followTarget,
  hasLineOfSight,
  hitsWalls,
  inVisionCone,
  interiorWallsPath,
  isOpen,
  isVowel,
  CAT_ICE_SPEED_MULT,
  CAT_ICE_TAU_MS,
  MAGNET_GOAL_RANGE,
  MAGNET_RANGE,
  mazeSizeForWord,
  pickIceLanes,
  pickLampCells,
  pickPatrolTarget,
  pickPortalCells,
  stepChaseStamina,
  wallSegments,
  wallsPath,
  chaseStep,
  conePolygon,
  visibilityPolygon,
  type Dir,
  type Point,
} from '../mazeEngine';
import { LEVELS } from '../../data/levels';

/**
 * «Золотой» лабиринт листа «А - Арбуз» (bukwosha.ru/pechat/labirinty/bukva-a/):
 * строка `d` стен из SVG печатного листа. Если тест падает - генерация
 * разошлась с витриной (порядок соседей/сид/BFS) и лабиринты игры
 * перестали совпадать с напечатанными у детей листами.
 */
const GOLDEN_A_WALLS =
  'M0 0h10 M0 10h10 M0 0v10 M10 0v10 M1 0v1 M8 0v1 M3 1v1 M4 1v1 M5 1v1 M7 1v1 M4 2v1 M5 2v1 M6 2v1 M8 2v1 M1 3v1 M4 3v1 M6 3v1 M8 3v1 M4 4v1 M5 4v1 M6 4v1 M3 5v1 M4 5v1 M5 5v1 M7 5v1 M9 5v1 M2 6v1 M4 6v1 M6 6v1 M8 6v1 M9 6v1 M1 7v1 M2 7v1 M5 7v1 M8 7v1 M1 8v1 M4 8v1 M8 8v1 M2 9v1 M6 1h1 M8 1h1 M0 2h1 M1 2h1 M3 2h1 M7 2h1 M8 2h1 M2 3h1 M9 3h1 M1 4h1 M2 4h1 M3 4h1 M7 4h1 M8 4h1 M0 5h1 M1 5h1 M2 5h1 M6 5h1 M7 5h1 M8 5h1 M1 6h1 M2 6h1 M3 7h1 M4 7h1 M2 8h1 M3 8h1 M5 8h1 M6 8h1 M7 8h1 M1 9h1 M3 9h1 M4 9h1 M5 9h1 M6 9h1';

/** Буквы АРБУЗ на клетках листа «А» (в порядке А, Р, Б, У, З). */
const GOLDEN_A_LETTERS = [
  { x: 0, y: 1 },
  { x: 4, y: 0 },
  { x: 6, y: 2 },
  { x: 9, y: 4 },
  { x: 9, y: 8 },
];

describe('mazeEngine: совпадение с печатными листами', () => {
  test('«А - Арбуз»: стены и буквы совпадают с листом bukwosha.ru 1:1', () => {
    const level = buildLevel('А', 'Арбуз');
    expect(level.size).toBe(10);
    expect(wallsPath(level.size, level.vw, level.hw)).toBe(GOLDEN_A_WALLS);
    expect(level.letterCells).toEqual(GOLDEN_A_LETTERS);
  });

  test('размер сетки по длине слова - как у листов (3→8, 5→10, 8→12)', () => {
    expect(mazeSizeForWord('Кот')).toBe(8);
    expect(mazeSizeForWord('Арбуз')).toBe(10);
    expect(mazeSizeForWord('Черепаха')).toBe(12);
  });
});

describe('mazeEngine: лучи света', () => {
  test('castRay упирается в стену, а не проходит сквозь неё', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    // Из центра стартовой клетки во всех направлениях: точка упора
    // не дальше предела и не за стеной (видна с исходной точки).
    const origin: Point = { x: 0.5, y: 0.5 };
    for (let i = 0; i < 16; i++) {
      const p = castRay(segs, origin, (i / 16) * Math.PI * 2, 3);
      const dist = Math.hypot(p.x - origin.x, p.y - origin.y);
      expect(dist).toBeLessThanOrEqual(3 + 1e-6);
      // Середина луча видна: до стены-упора ничего нет. (Сам конец лежит
      // НА стене - hasLineOfSight считает касание пересечением.)
      expect(hasLineOfSight(segs, origin, { x: (origin.x + p.x) / 2, y: (origin.y + p.y) / 2 })).toBe(true);
      // Если упёрлись раньше предела - конец лежит на какой-то стене.
      if (dist < 3 - 1e-6) {
        const onWall = segs.some((s) => {
          const dx = s.x2 - s.x1;
          const dy = s.y2 - s.y1;
          const len2 = dx * dx + dy * dy;
          const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2));
          return Math.hypot(p.x - (s.x1 + t * dx), p.y - (s.y1 + t * dy)) < 1e-6;
        });
        expect(onWall).toBe(true);
      }
    }
  });

  test('свободная клетка без стен рядом: луч доходит до предела', () => {
    const segs = [
      { x1: 5, y1: 0, x2: 6, y2: 0 },
    ];
    const origin: Point = { x: 0.5, y: 0.5 };
    const p = castRay(segs, origin, 0, 1.2); // вправо, стена далеко
    expect(p.x).toBeCloseTo(1.7, 6);
    expect(p.y).toBeCloseTo(0.5, 6);
  });

  test('луч упирается в ближнюю стену точно на ней', () => {
    const segs = [
      { x1: 1, y1: 0, x2: 1, y2: 1 }, // стена справа от клетки (0,0)
    ];
    const origin: Point = { x: 0.5, y: 0.5 };
    const p = castRay(segs, origin, 0, 5);
    expect(p.x).toBeCloseTo(1, 6);
    expect(p.y).toBeCloseTo(0.5, 6);
  });

  test('conePolygon: конус направлен по углу и не длиннее предела', () => {
    const segs = [
      { x1: 1, y1: 0, x2: 1, y2: 1 }, // стена справа от (0,0)
    ];
    const origin: Point = { x: 0.5, y: 0.5 };
    const pts = conePolygon(segs, origin, 0, Math.PI / 6, 5, 8);
    expect(pts).toHaveLength(9);
    for (const p of pts) {
      expect(p.x).toBeLessThanOrEqual(1 + 1e-6); // стена держит все лучи
      expect(Math.hypot(p.x - origin.x, p.y - origin.y)).toBeLessThanOrEqual(5 + 1e-6);
    }
    // Крайние лучи расходятся вверх/вниз (это конус, а не точка).
    expect(Math.abs(pts[0]!.y - pts[8]!.y)).toBeGreaterThan(0.3);
  });

  test('visibilityPolygon: все вершины видны с точки (тени стен честные)', () => {
    for (const info of LEVELS.slice(0, 6)) {
      const level = buildLevel(info.letter, info.word);
      const segs = wallSegments(level);
      const origin: Point = { x: 0.5, y: 0.5 };
      const poly = visibilityPolygon(segs, origin, 3.5, 48);
      expect(poly).toHaveLength(48);
      for (const p of poly) {
        expect(Math.hypot(p.x - origin.x, p.y - origin.y)).toBeLessThanOrEqual(3.5 + 1e-6);
        // До середины луча нет стен: свет не просвечивает сквозь них.
        expect(hasLineOfSight(segs, origin, { x: (origin.x + p.x) / 2, y: (origin.y + p.y) / 2 })).toBe(true);
      }
    }
  });
});

describe('mazeEngine: тупики (секретики)', () => {
  test('клетка с одним проходом - тупик; изолированная - нет', () => {
    // 2×2: (0,0)→(1,0)→(1,1) открыто, (0,1) замурована со всех сторон.
    const grid = {
      size: 2,
      vw: [[false], [true]],
      hw: [[true, false]],
    };
    expect(deadEnds(grid)).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ]);
  });

  test('в каждом из 30 уровней есть куда спрятать секретик', () => {
    for (const info of LEVELS) {
      const level = buildLevel(info.letter, info.word);
      expect(deadEnds(level).length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('mazeEngine: порталы', () => {
  /** Детерминированный rng для стабильного выбора. */
  function seeded(seed: number): () => number {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  test('пара свободных клеток, не из avoid и не рядом', () => {
    for (const info of LEVELS) {
      const level = buildLevel(info.letter, info.word);
      const avoid = new Set<string>([
        cellKeyOf(level.start),
        cellKeyOf(level.finish),
        ...level.letterCells.map(cellKeyOf),
      ]);
      const pair = pickPortalCells(level, avoid, seeded(info.number), 4);
      expect(pair).not.toBeNull();
      const [a, b] = pair!;
      expect(avoid.has(cellKeyOf(a))).toBe(false);
      expect(avoid.has(cellKeyOf(b))).toBe(false);
      // Далеко по лабиринту, а не только по манхэттену.
      const field = distField(level, a);
      expect(field[b.y * level.size + b.x]!).toBeGreaterThanOrEqual(4);
    }
  });

  test('мало свободных клеток - null, а не исключение', () => {
    const grid = { size: 2, vw: [[false], [false]], hw: [[false, false]] };
    expect(pickPortalCells(grid, new Set(['0,0', '1,0']), seeded(1))).toBeNull();
  });
});

describe('mazeEngine: фонарики ночного режима', () => {
  function seeded(seed: number): () => number {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  test('нужное число фонариков вне avoid, разнесённых по полю', () => {
    for (const info of LEVELS.slice(0, 8)) {
      const level = buildLevel(info.letter, info.word);
      const avoid = new Set<string>([
        cellKeyOf(level.start),
        cellKeyOf(level.finish),
        ...level.letterCells.map(cellKeyOf),
      ]);
      const lamps = pickLampCells(level, avoid, 5, seeded(info.number));
      expect(lamps).toHaveLength(5);
      for (const l of lamps) expect(avoid.has(cellKeyOf(l))).toBe(false);
      for (let i = 0; i < lamps.length; i++) {
        for (let j = i + 1; j < lamps.length; j++) {
          expect(Math.hypot(lamps[i]!.x - lamps[j]!.x, lamps[i]!.y - lamps[j]!.y)).toBeGreaterThanOrEqual(2.5);
        }
      }
    }
  });

  test('детерминированно: тот же сид - те же фонарики', () => {
    const level = buildLevel('А', 'Арбуз');
    const avoid = new Set<string>([cellKeyOf(level.start)]);
    expect(pickLampCells(level, avoid, 4, seeded(42))).toEqual(pickLampCells(level, avoid, 4, seeded(42)));
  });

  test('мало свободных клеток - сколько есть, не больше', () => {
    const grid = { size: 2, vw: [[false], [false]], hw: [[false, false]] };
    const lamps = pickLampCells(grid, new Set(['0,0', '1,0', '0,1']), 5, seeded(3));
    expect(lamps).toHaveLength(1);
  });
});

describe('mazeEngine: инварианты всех 30 уровней', () => {
  test('путь старт→финиш существует, буквы на пути и без повторов', () => {
    for (const info of LEVELS) {
      const level = buildLevel(info.letter, info.word);
      // Путь непустой и соединяет углы.
      expect(level.path.length).toBeGreaterThan(info.word.length + 1);
      expect(cellKeyOf(level.path[0]!)).toBe(cellKeyOf(level.start));
      expect(cellKeyOf(level.path[level.path.length - 1]!)).toBe(cellKeyOf(level.finish));
      // Каждая буква стоит на клетках пути.
      const pathKeys = new Set(level.path.map(cellKeyOf));
      for (const c of level.letterCells) {
        expect(pathKeys.has(cellKeyOf(c))).toBe(true);
      }
      // Клетки букв различны (иначе слоты слова не заполнятся).
      const letterKeys = level.letterCells.map(cellKeyOf);
      expect(new Set(letterKeys).size).toBe(letterKeys.length);
    }
  });

  test('детерминизм: один и тот же сид даёт один и тот же лабиринт', () => {
    const a = buildLevel('Е', 'Енот');
    const b = buildLevel('Е', 'Енот');
    expect(wallsPath(a.size, a.vw, a.hw)).toBe(wallsPath(b.size, b.vw, b.hw));
    expect(a.letterCells).toEqual(b.letterCells);
  });
});

describe('mazeEngine: гласность и рендер-примитивы', () => {
  test('isVowel: гласные - тёплые фишки, согласные - холодные', () => {
    for (const ch of ['А', 'Е', 'Ё', 'И', 'О', 'У', 'Ы', 'Э', 'Ю', 'Я']) {
      expect(isVowel(ch)).toBe(true);
    }
    for (const ch of ['Б', 'В', 'Г', 'Д', 'Ж', 'З', 'Й', 'К', 'Л', 'М', 'Н', 'П', 'Р', 'С', 'Т', 'Ф', 'Х', 'Ц', 'Ч', 'Ш', 'Щ']) {
      expect(isVowel(ch)).toBe(false);
    }
  });

  test('interiorWallsPath - это wallsPath без квадратной рамки', () => {
    const level = buildLevel('А', 'Арбуз');
    const all = wallsPath(level.size, level.vw, level.hw);
    const frame = `M0 0h${level.size} M0 ${level.size}h${level.size} M0 0v${level.size} M${level.size} 0v${level.size}`;
    expect(all).toBe(`${frame} ${interiorWallsPath(level.size, level.vw, level.hw)}`);
  });
});

describe('mazeEngine: деревья-декор вне дорожки', () => {
  test('деревья не занимают дорожку, буквы, старт и финиш; детерминизм', () => {
    for (const info of LEVELS) {
      const level = buildLevel(info.letter, info.word);
      const decor = decorCells(level, info.letter, info.word);
      expect(decor.length).toBeGreaterThanOrEqual(4);
      const taken = new Set<string>([
        ...level.path.map(cellKeyOf),
        ...level.letterCells.map(cellKeyOf),
        cellKeyOf(level.start),
        cellKeyOf(level.finish),
      ]);
      for (const d of decor) {
        expect(taken.has(cellKeyOf(d.cell))).toBe(false);
        // Указатель внутри сетки.
        expect(d.cell.x).toBeGreaterThanOrEqual(0);
        expect(d.cell.x).toBeLessThan(level.size);
        expect(d.cell.y).toBeGreaterThanOrEqual(0);
        expect(d.cell.y).toBeLessThan(level.size);
      }
      // Сид от уровня - «лес» стабилен между вызовами.
      const again = decorCells(level, info.letter, info.word);
      expect(again).toEqual(decor);
    }
  });
});

describe('mazeEngine: свободное ведение котёнка', () => {
  test('центры всех клеток свободны для тела кота (все 30 уровней)', () => {
    for (const info of LEVELS) {
      const level = buildLevel(info.letter, info.word);
      const segs = wallSegments(level);
      for (let y = 0; y < level.size; y++) {
        for (let x = 0; x < level.size; x++) {
          expect(hitsWalls(segs, x + 0.5, y + 0.5, CAT_BODY_RADIUS)).toBe(false);
        }
      }
    }
  });

  test('кот не проходит сквозь стену: цель за стеной справа от старта', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    let p: Point = { x: 0.5, y: 0.5 };
    const target: Point = { x: 2.5, y: 0.5 };
    for (let i = 0; i < 300; i++) {
      p = followPointer(segs, p, target, 16, CAT_BODY_RADIUS);
      expect(hitsWalls(segs, p.x, p.y, CAT_BODY_RADIUS)).toBe(false);
    }
    // Стена x=1 между стартом и целью: дальше 1 - радиуса кот не проходит.
    expect(p.x).toBeLessThan(1);
    expect(p.x).toBeGreaterThan(0.5);
  });

  test('по открытому коридору кот доходит до указателя и чуть отстаёт в пути', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    // Левая колонка вниз от старта открыта (лист «А»): цель - соседняя клетка.
    let p: Point = { x: 0.5, y: 0.5 };
    const target: Point = { x: 0.5, y: 1.5 };
    const first = followPointer(segs, p, target, 16, CAT_BODY_RADIUS);
    const firstMoved = Math.hypot(first.x - p.x, first.y - p.y);
    expect(firstMoved).toBeGreaterThan(0);
    expect(firstMoved).toBeLessThan(1); // кадр не телепортирует к цели
    for (let i = 0; i < 120; i++) p = followPointer(segs, p, target, 16, CAT_BODY_RADIUS);
    expect(Math.hypot(p.x - target.x, p.y - target.y)).toBeLessThan(0.05);
    // Указателя нет - кот стоит.
    expect(followPointer(segs, p, null, 16)).toEqual(p);
  });
});

describe('mazeEngine: пёсик - луч, патруль и плавное движение', () => {
  test('луч видит только в конусе и не видит сквозь стену', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    const dog: Point = { x: 0.5, y: 0.5 };
    // Вниз от старта открыто, вправо - стена x=1.
    expect(hasLineOfSight(segs, dog, { x: 0.5, y: 1.5 })).toBe(true);
    expect(hasLineOfSight(segs, dog, { x: 2.5, y: 0.5 })).toBe(false);
    // Смотрит вниз: кот внизу - да, кот сзади вне ближнего чутья - нет (угол), за стеной - нет.
    expect(inVisionCone(segs, dog, Math.PI / 2, { x: 0.5, y: 1.5 }, 2, Math.PI / 4)).toBe(true);
    expect(inVisionCone(segs, dog, 0, { x: 0.5, y: 1.8 }, 2, Math.PI / 4)).toBe(false);
    expect(inVisionCone(segs, dog, 0, { x: 2.5, y: 0.5 }, 3, Math.PI / 4)).toBe(false);
    // Совсем рядом пёсик замечает кота даже не глядя прямо (но не сквозь стену).
    expect(inVisionCone(segs, dog, 0, { x: 0.5, y: 1.0 }, 2, Math.PI / 4)).toBe(true);
    // Константы луча - в разумных пределах поля.
    expect(DOG_BEAM_RANGE).toBeGreaterThan(2);
    expect(DOG_BEAM_HALF_ANGLE).toBeGreaterThan(0.2);
  });

  test('плавный шаг пёсика ограничен скоростью и доходит до цели', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    let p: Point = { x: 0.5, y: 0.5 };
    const target: Point = { x: 0.5, y: 1.5 };
    const first = followTarget(segs, p, target, 16, DOG_PATROL_SPEED, 90, DOG_BODY_RADIUS, 0.35);
    const firstMoved = Math.hypot(first.x - p.x, first.y - p.y);
    expect(firstMoved).toBeGreaterThan(0);
    expect(firstMoved).toBeLessThanOrEqual((DOG_PATROL_SPEED * 16) / 1000 + 1e-9);
    for (let i = 0; i < 160; i++) {
      p = followTarget(segs, p, target, 16, DOG_PATROL_SPEED, 90, DOG_BODY_RADIUS, 0.35);
      expect(hitsWalls(segs, p.x, p.y, DOG_BODY_RADIUS)).toBe(false);
    }
    expect(Math.hypot(p.x - target.x, p.y - target.y)).toBeLessThan(0.05);
  });

  test('выносливость погони: копится, на лимите «устал» и счёт обнуляется', () => {
    expect(DOG_CHASE_STAMINA_MS).toBeGreaterThan(DOG_TIRED_REST_MS);
    let ms = 0;
    let tired = false;
    for (let i = 0; i < 100 && !tired; i++) {
      const step = stepChaseStamina(ms, 100);
      ms = step.ms;
      tired = step.tired;
    }
    expect(tired).toBe(true);
    expect(ms).toBe(0);
    // Сразу после «устал» копится заново.
    expect(stepChaseStamina(0, 100)).toEqual({ ms: 100, tired: false });
    // Кадры после лимита не теряются: один большой dt тоже устаёт.
    expect(stepChaseStamina(DOG_CHASE_STAMINA_MS - 10, 20).tired).toBe(true);
  });

  test('спавн пёсика: самая дальняя свободная клетка по BFS', () => {
    const level = buildLevel('А', 'Арбуз');
    const from = level.start;
    const avoid = new Set<string>([cellKeyOf(level.finish), ...level.letterCells.map(cellKeyOf)]);
    const spawn = farthestFreeCell(level, from, avoid);
    expect(avoid.has(cellKeyOf(spawn))).toBe(false);
    // Дальше этой свободной клетки от старта нет ни одной.
    const dist = distField(level, from);
    const best = dist[spawn.y * level.size + spawn.x]!;
    for (let y = 0; y < level.size; y++) {
      for (let x = 0; x < level.size; x++) {
        if (avoid.has(`${x},${y}`)) continue;
        const d = dist[y * level.size + x]!;
        if (Number.isFinite(d)) expect(d).toBeLessThanOrEqual(best);
      }
    }
  });

  test('запасной спавн по манхэттену, когда BFS не находит свободных', () => {
    const level = buildLevel('А', 'Арбуз');
    const from = level.start;
    const everything = new Set<string>();
    for (let y = 0; y < level.size; y++) {
      for (let x = 0; x < level.size; x++) everything.add(`${x},${y}`);
    }
    const fallback = farthestFreeCell(level, from, everything);
    // Все клетки заняты - берём самую дальнюю по манхэттену.
    const manhattan = (c: { x: number; y: number }) => Math.abs(c.x - from.x) + Math.abs(c.y - from.y);
    for (let y = 0; y < level.size; y++) {
      for (let x = 0; x < level.size; x++) {
        expect(manhattan({ x, y })).toBeLessThanOrEqual(manhattan(fallback));
      }
    }
  });

  test('цель патруля - открытая клетка вдали от пёсика и кота', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    const from = level.start;
    const avoid = level.letterCells[0]!;
    const target = pickPatrolTarget(level, from, avoid, () => 0.99);
    expect(target).not.toEqual(avoid);
    expect(target).not.toEqual(from);
    expect(hitsWalls(segs, target.x + 0.5, target.y + 0.5, DOG_BODY_RADIUS)).toBe(false);
    const fromDist = distField(level, from)[target.y * level.size + target.x]!;
    expect(fromDist).toBeGreaterThanOrEqual(3);
    const avoidDist = distField(level, avoid)[target.y * level.size + target.x]!;
    expect(avoidDist).toBeGreaterThanOrEqual(2);
  });
});

describe('mazeEngine: магнит (волна 2)', () => {
  test('магнитные радиусы - в пределах «дойти цель»', () => {
    expect(MAGNET_GOAL_RANGE).toBeGreaterThan(0);
    expect(MAGNET_GOAL_RANGE).toBeLessThanOrEqual(MAGNET_RANGE);
    expect(MAGNET_RANGE).toBeGreaterThan(1);
    expect(MAGNET_RANGE).toBeLessThanOrEqual(2);
  });

  test('магнит собирает цель только при видимой открытой прямой (не сквозь стену)', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    const cat: Point = { x: 0.5, y: 0.5 };
    // Вверх от старта открыто (до стены y=2) - кот смотрит и может собрать цель.
    expect(hasLineOfSight(segs, cat, { x: 0.5, y: 1.5 })).toBe(true);
    // Вправо от старта - стена: сквозь стену цель не видна.
    expect(hasLineOfSight(segs, cat, { x: 2.5, y: 0.5 })).toBe(false);
  });
});

describe('mazeEngine: ледяные дорожки зимы', () => {
  /** Тот же ГПСЧ, что в экране (детерминизм уровня). */
  const seededRng = (seed: number) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  test('pickIceLanes: прямые открытые коридоры без avoid-клеток', () => {
    const level = buildLevel('А', 'Арбуз');
    const avoid = new Set<string>([
      ...level.letterCells.map((c) => `${c.x},${c.y}`),
      `${level.finish.x},${level.finish.y}`,
    ]);
    const lanes = pickIceLanes(level, avoid, 2, seededRng(7));
    expect(lanes.length).toBeGreaterThan(0);
    expect(lanes.length).toBeLessThanOrEqual(2);
    const seen = new Set<string>();
    for (const lane of lanes) {
      expect(lane.length).toBeGreaterThanOrEqual(3);
      const sameRow = lane.every((c) => c.y === lane[0]!.y);
      const sameCol = lane.every((c) => c.x === lane[0]!.x);
      expect(sameRow || sameCol).toBe(true);
      for (const c of lane) {
        // Не занята важными клетками и не пересекается с другими дорожками.
        expect(avoid.has(`${c.x},${c.y}`)).toBe(false);
        expect(seen.has(`${c.x},${c.y}`)).toBe(false);
        seen.add(`${c.x},${c.y}`);
      }
      // Проходимая: между соседними клетками дорожки нет стены.
      for (let i = 1; i < lane.length; i++) {
        const a = lane[i - 1]!;
        const b = lane[i]!;
        if (sameRow) {
          expect(a.y === b.y && Math.abs(a.x - b.x) === 1).toBe(true);
          expect(level.vw[a.y]![Math.min(a.x, b.x)]!).toBe(false);
        } else {
          expect(a.x === b.x && Math.abs(a.y - b.y) === 1).toBe(true);
          expect(level.hw[Math.min(a.y, b.y)]![a.x]!).toBe(false);
        }
      }
    }
  });

  test('pickIceLanes: один сид - одни дорожки (детерминизм уровня)', () => {
    const level = buildLevel('Е', 'Енот');
    const avoid = new Set<string>([`${level.finish.x},${level.finish.y}`]);
    const a = pickIceLanes(level, avoid, 2, seededRng(42));
    const b = pickIceLanes(level, avoid, 2, seededRng(42));
    expect(b).toEqual(a);
  });

  test('pickIceLanes: тесное поле/всё занято - просто меньше дорожек', () => {
    const level = buildLevel('К', 'Кот'); // маленькое поле 8×8
    const everything = new Set<string>();
    for (let y = 0; y < level.size; y++) {
      for (let x = 0; x < level.size; x++) everything.add(`${x},${y}`);
    }
    expect(pickIceLanes(level, everything, 2, seededRng(1))).toEqual([]);
  });

  test('followPointer на льду: дальше разгоняется, но отклик «скользкий»', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    // 1) Дальний разгон по открытому коридору (стен нет): за 30 кадров лёд
    //    даёт коту бОльший предельный шаг - он уезжает дальше обычного.
    const emptySegs: Parameters<typeof followPointer>[0] = [];
    const from: Point = { x: 5, y: 5 };
    const far: Point = { x: 5, y: 15 };
    let normalFar = from;
    let icyFar = from;
    for (let i = 0; i < 30; i++) {
      normalFar = followPointer(emptySegs, normalFar, far, 64);
      icyFar = followPointer(emptySegs, icyFar, far, 64, CAT_BODY_RADIUS, {
        speedMult: CAT_ICE_SPEED_MULT,
        tauMs: CAT_ICE_TAU_MS,
      });
    }
    expect(Math.hypot(icyFar.x - from.x, icyFar.y - from.y)).toBeGreaterThan(
      Math.hypot(normalFar.x - from.x, normalFar.y - from.y),
    );
    // 2) Отклик вблизи: к близкой цели лёд реагирует медленнее обычного
    //    (большая тау) - повороты и остановки «проскальзывают».
    const near: Point = { x: 0.5, y: 1.5 };
    const normalStep = followPointer(segs, { x: 0.5, y: 0.5 }, near, 64);
    const icyStep = followPointer(segs, { x: 0.5, y: 0.5 }, near, 64, CAT_BODY_RADIUS, {
      speedMult: CAT_ICE_SPEED_MULT,
      tauMs: CAT_ICE_TAU_MS,
    });
    expect(icyStep.y - 0.5).toBeLessThan(normalStep.y - 0.5);
    // Константы «не перепутаны»: лёд медленнее реагирует и быстрее едет.
    expect(CAT_ICE_TAU_MS).toBeGreaterThan(85);
    expect(CAT_ICE_SPEED_MULT).toBeGreaterThan(1);
  });

  test('followPointer без опций ведёт себя как прежде (обратная совместимость)', () => {
    const level = buildLevel('А', 'Арбуз');
    const segs = wallSegments(level);
    const from: Point = { x: 0.5, y: 0.5 };
    const target: Point = { x: 0.5, y: 1.5 };
    const withDefaults = followPointer(segs, from, target, 64, CAT_BODY_RADIUS, {});
    const plain = followPointer(segs, from, target, 64);
    expect(withDefaults).toEqual(plain);
  });
});

describe('mazeEngine: стены и BFS (ИИ пёсика)', () => {
  test('isOpen согласован с путём: границы закрыты, соседние клетки пути соединены', () => {
    const level = buildLevel('К', 'Кот');
    const corner = level.start;
    expect(isOpen(level, corner, 'left')).toBe(false); // внешняя граница
    expect(isOpen(level, corner, 'up')).toBe(false);
    // Соседние клетки кратчайшего пути обязаны быть соединены.
    for (let i = 1; i < level.path.length; i++) {
      const a = level.path[i - 1]!;
      const b = level.path[i]!;
      const dir: Dir =
        a.x === b.x - 1 ? 'right' : a.x === b.x + 1 ? 'left' : a.y === b.y - 1 ? 'down' : 'up';
      expect(isOpen(level, a, dir)).toBe(true);
      // Стена симметрична: обратный ход тоже открыт.
      const back: Dir =
        dir === 'right' ? 'left' : dir === 'left' ? 'right' : dir === 'down' ? 'up' : 'down';
      expect(isOpen(level, b, back)).toBe(true);
    }
  });

  test('погоня уменьшает расстояние до кота', () => {
    const level = buildLevel('Е', 'Енот');
    // Ставим пёсика на клетку пути подальше от кота.
    const cat = level.path[level.path.length - 2]!;
    const dog = level.path[2]!;
    const before = distField(level, cat)[dog.y * level.size + dog.x]!;
    const step = chaseStep(level, dog, cat);
    expect(step).not.toBeNull();
    if (step) {
      const after = distField(level, cat)[step.y * level.size + step.x]!;
      expect(after).toBeLessThan(before);
    }
  });
});
