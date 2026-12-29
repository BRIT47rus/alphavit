// Световые слои: луч кота (ночь) и луч пёсика обрезаются стенами.
// react-test-renderer - без device'а; Animated-слушатели работают в jest.
// Троттлинг пересчёта проверяем фейковыми таймерами (хвостовое обновление).
import React from 'react';
import { Animated } from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { describe, expect, jest, test } from '@jest/globals';
import DogBeam from '../DogBeam';
import NightLayer from '../NightLayer';
import { DOG_BEAM_RANGE } from '../../../utils/mazeEngine';
import { APP_THEME } from '../../../utils/theme';

/** 4×4: одна вертикальная стена справа от (0,0) и (0,1), остальное открыто. */
const grid = {
  size: 4,
  vw: [
    [true, false, false],
    [true, false, false],
    [false, false, false],
    [false, false, false],
  ],
  hw: [
    [false, false, false, false],
    [false, false, false, false],
    [false, false, false, false],
  ],
};

/** Точки из d-строки полигона `M x y L x y ...`. */
function pointsOf(d: string): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const re = /([ML])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) out.push({ x: Number(m[2]), y: Number(m[3]) });
  return out;
}

function findByFill(tree: ReactTestRenderer, fill: string): string {
  const nodes = tree.root.findAll(
    (n) => (n.props as { fill?: string; d?: string }).fill === fill && !!(n.props as { d?: string }).d,
  );
  expect(nodes.length).toBeGreaterThan(0);
  return (nodes[0]!.props as { d: string }).d;
}

/** Дождаться хвостового пересчёта после смены значений. */
function flush(): void {
  act(() => {
    jest.advanceTimersByTime(150);
  });
}

describe('DogBeam: конус не просвечивает сквозь стены', () => {
  test('все лучи конуса упираются в ближнюю стену', () => {
    jest.useFakeTimers();
    const cell = 50;
    const at = (0.5 - DOG_BEAM_RANGE) * cell;
    const anim = new Animated.ValueXY({ x: at, y: at });
    const rotate = new Animated.Value(0);
    const opacity = new Animated.Value(0.7);
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <DogBeam anim={anim} rotate={rotate} opacity={opacity} cell={cell} grid={grid} boardSide={cell * grid.size} />,
      );
    });
    act(() => {
      anim.setValue({ x: at, y: at });
      rotate.setValue(0);
    });
    flush();
    const pts = pointsOf(findByFill(tree, 'url(#mazeDogBeam)'));
    expect(pts.length).toBeGreaterThan(2);
    // Стена x=1 от y=0 до 2 - ни один луч не уходит дальше неё.
    for (const p of pts) expect(p.x).toBeLessThanOrEqual(1 + 1e-3);
    act(() => tree.unmount());
    jest.useRealTimers();
  });

  test('без стен конус доходит до предела дальности', () => {
    jest.useFakeTimers();
    const open = {
      size: 20,
      vw: Array.from({ length: 20 }, () => Array(19).fill(false)),
      hw: Array.from({ length: 19 }, () => Array(20).fill(false)),
    };
    const cell = 40;
    // Центр поля: ближайшая рамка дальше радиуса конуса.
    const at = (10.5 - DOG_BEAM_RANGE) * cell;
    const anim = new Animated.ValueXY({ x: at, y: at });
    const rotate = new Animated.Value(0);
    const opacity = new Animated.Value(0.7);
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <DogBeam anim={anim} rotate={rotate} opacity={opacity} cell={cell} grid={open} boardSide={cell * open.size} />,
      );
    });
    act(() => {
      anim.setValue({ x: at, y: at });
      rotate.setValue(0);
    });
    flush();
    const pts = pointsOf(findByFill(tree, 'url(#mazeDogBeam)'));
    expect(pts[0]).toEqual({ x: 10.5, y: 10.5 });
    // pts[0] - сам origin; смотрим концы лучей.
    const dists = pts.slice(1).map((p) => Math.hypot(p.x - 10.5, p.y - 10.5));
    expect(Math.min(...dists)).toBeCloseTo(DOG_BEAM_RANGE, 3);
    expect(Math.max(...dists)).toBeCloseTo(DOG_BEAM_RANGE, 3);
    act(() => tree.unmount());
    jest.useRealTimers();
  });
});

describe('NightLayer: свет кота - только по коридорам', () => {
  test('маска занимает всё прямоугольное поле и начинает светить из стартового угла', () => {
    const field = {
      size: 3, columns: 6,
      vw: Array.from({ length: 3 }, () => Array(5).fill(false)),
      hw: Array.from({ length: 2 }, () => Array(6).fill(false)),
    };
    const position = { current: { x: 5.5, y: 2.5 } };
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <NightLayer grid={field} boardSide={150} catPosition={position}
          catAnim={new Animated.ValueXY({ x: 250, y: 100 })} litLamps={[]} />,
      );
    });
    const mask = tree.root.findAll(node => node.props.id === 'nightMask')[0]!;
    expect(mask.props.width).toBe(6);
    expect(mask.props.height).toBe(3);
    const points = pointsOf(findByFill(tree, 'url(#nightFlash)'));
    expect(points[0]).toEqual({ x: 6, y: 2.5 });
    act(() => tree.unmount());
  });

  test('маска со световым полигоном, тёмный слой на месте', () => {
    const cell = 50;
    const catAnim = new Animated.ValueXY({ x: 0, y: 0 });
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <NightLayer grid={grid} boardSide={cell * grid.size} catAnim={catAnim} litLamps={[]} />,
      );
    });
    const d = findByFill(tree, 'url(#nightFlash)');
    const pts = pointsOf(d);
    // Круг замыкается между концами лучей, без тёмного сектора на востоке.
    expect(pts).toHaveLength(96);
    expect(pts[0]).toEqual({ x: 1, y: 0.5 });
    expect(pts[95]!.x).toBeCloseTo(1);
    expect(pts[95]!.y).toBeLessThan(0.5);
    expect(pts).not.toContainEqual({ x: 0.5, y: 0.5 });
    expect(d.endsWith('Z')).toBe(true);
    // Все точки не далее радиуса; вправо луч не проходит сквозь стену x=1.
    for (const p of pts) {
      const dist = Math.hypot(p.x - 0.5, p.y - 0.5);
      expect(dist).toBeLessThanOrEqual(2.4 + 1e-3);
      if (p.y < 2) expect(p.x).toBeLessThanOrEqual(1 + 1e-3);
    }
    const dark = tree.root.findAll((n) => (n.props as { fill?: string }).fill === APP_THEME.nightOverlay);
    expect(dark.length).toBeGreaterThan(0);
    act(() => tree.unmount());
  });

  test('пёсик тоже светит: его конус в маске обрезан стенами', () => {
    jest.useFakeTimers();
    const cell = 50;
    const catAnim = new Animated.ValueXY({ x: 0, y: 0 });
    const dogAnim = new Animated.ValueXY({ x: 0, y: 0 });
    const dogRotate = new Animated.Value(0);
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <NightLayer
          grid={grid}
          boardSide={cell * grid.size}
          catAnim={catAnim}
          litLamps={[]}
          dogAnim={dogAnim}
          dogRotate={dogRotate}
          dogActive
        />,
      );
    });
    act(() => {
      dogAnim.setValue({ x: 0, y: 0 });
      dogRotate.setValue(0);
    });
    flush();
    const dogPath = findByFill(tree, 'url(#nightDog)');
    const pts = pointsOf(dogPath);
    expect(pts[0]).toEqual({ x: 0.5, y: 0.5 });
    // Стена x=1 справа - конус пса дальше неё не светит.
    for (const p of pts) expect(p.x).toBeLessThanOrEqual(1 + 1e-3);
    act(() => tree.unmount());
    jest.useRealTimers();
  });

  test('свет едет за котом (слушатель Animated)', () => {
    jest.useFakeTimers();
    const cell = 50;
    const catAnim = new Animated.ValueXY({ x: 0, y: 0 });
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <NightLayer grid={grid} boardSide={cell * grid.size} catAnim={catAnim} litLamps={[]} />,
      );
    });
    act(() => {
      catAnim.setValue({ x: cell, y: 0 });
    });
    flush();
    const pts = pointsOf(findByFill(tree, 'url(#nightFlash)'));
    // После шага вправо восточный луч заканчивается через 2,4 клетки.
    expect(pts[0]).toEqual({ x: 3.9, y: 0.5 });
    act(() => tree.unmount());
    jest.useRealTimers();
  });
});
