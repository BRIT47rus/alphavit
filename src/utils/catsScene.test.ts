import {
  CATS_MIN_HIT_PX,
  centerTranslation,
  clampTranslation,
  computeCoverScale,
  findCatHit,
  findCatNear,
  hitRadiusPx,
  scenePointFromScreen,
  zoomAtPoint,
} from './catsScene';
import type { CatPlacement } from '../data/catsScenes';

const IMG_W = 1200;
const IMG_H = 896;

const P: CatPlacement[] = [
  { id: 'a', sprite: 'cat-sit-ginger', x: 0.5, y: 0.5, size: 0.15, hitX: 0.5, hitY: 0.5, hitR: 0.09, tier: 'easy' },
  { id: 'b', sprite: 'cat-ears', x: 0.2, y: 0.2, size: 0.1, hitX: 0.2, hitY: 0.2, hitR: 0.05, tier: 'hard' },
];

describe('catsScene geometry', () => {
  it('coverScale заполняет вьюпорт по большей оси', () => {
    const portrait = computeCoverScale(320, 500, IMG_W, IMG_H);
    expect(portrait).toBeCloseTo(500 / 896);
    const wide = computeCoverScale(1440, 820, IMG_W, IMG_H);
    expect(wide).toBeCloseTo(1440 / 1200);
  });

  it('centerTranslation ставит картинку по центру и не выходит за края', () => {
    const k = computeCoverScale(1440, 820, IMG_W, IMG_H);
    const c = centerTranslation(1440, 820, k, IMG_W, IMG_H);
    expect(c.tx).toBeLessThanOrEqual(0);
    expect(c.ty).toBeLessThanOrEqual(0);
    expect(c.ty).toBeCloseTo((820 - IMG_H * k) / 2);
  });

  it('clampTranslation не даёт утащить сцену в пустоту', () => {
    const k = 1;
    expect(clampTranslation(50, 50, k, IMG_W, IMG_H, 800, 600)).toEqual({ tx: 0, ty: 0 });
    expect(clampTranslation(-9999, -9999, k, IMG_W, IMG_H, 800, 600)).toEqual({
      tx: 800 - IMG_W,
      ty: 600 - IMG_H,
    });
  });

  it('zoomAtPoint держит точку под курсором на месте', () => {
    const base = computeCoverScale(800, 600, IMG_W, IMG_H);
    const start = centerTranslation(800, 600, base, IMG_W, IMG_H);
    const focusX = 500;
    const focusY = 260;
    const before = scenePointFromScreen(focusX, focusY, base, start.tx, start.ty, IMG_W, IMG_H);
    const next = zoomAtPoint(1, start.tx, start.ty, 1.8, focusX, focusY, base, IMG_W, IMG_H, 800, 600);
    const after = scenePointFromScreen(
      focusX,
      focusY,
      base * next.zoom,
      next.tx,
      next.ty,
      IMG_W,
      IMG_H,
    );
    expect(after.nx).toBeCloseTo(before.nx, 5);
    expect(after.ny).toBeCloseTo(before.ny, 5);
    expect(next.zoom).toBe(1.8);
  });

  it('хитбокс не меньше 44 px на экране и находит кота под тапом', () => {
    const base = computeCoverScale(320, 500, IMG_W, IMG_H);
    const k = base;
    expect(hitRadiusPx(0.001, IMG_H, k)).toBe(CATS_MIN_HIT_PX);
    const x = 0.5 * IMG_W * k;
    const y = 0.5 * IMG_H * k;
    const hit = findCatHit(P, new Set(), {
      x,
      y,
      zoom: 1,
      tx: 0,
      ty: 0,
      baseScale: base,
      imgW: IMG_W,
      imgH: IMG_H,
    });
    expect(hit?.id).toBe('a');
  });

  it('найденный кот не ловится и не мурчит; рядом с ненайденным — мурр', () => {
    const base = computeCoverScale(320, 500, IMG_W, IMG_H);
    const k = base;
    const x = 0.5 * IMG_W * k;
    const y = 0.5 * IMG_H * k;
    const s = { x, y, zoom: 1, tx: 0, ty: 0, baseScale: base, imgW: IMG_W, imgH: IMG_H };
    expect(findCatHit(P, new Set(['a']), s)).toBeNull();
    expect(findCatNear(P, new Set(['a']), s)).toBeNull();
    // Точка чуть дальше хитбокса, но в пределах мурчания (1.9× радиуса).
    const rA = hitRadiusPx(0.09, IMG_H, k);
    const near = findCatNear(P, new Set(), {
      ...s,
      x: x + rA * 1.3,
      y,
    });
    expect(near?.id).toBe('a');
  });
});
