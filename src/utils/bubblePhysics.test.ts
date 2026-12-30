/// <reference types="jest" />
import { Platform } from 'react-native';
import { createBubble, stepBubbles, type Bubble, type StepOptions } from './bubblePhysics';

// alphabetFor получает язык явно, сохранённые настройки в физике не нужны.
jest.mock('../i18n/language', () => ({}));

const portrait = { screenW: 320, fieldH: 460, speed: 1, gravity: 0, dt: 1 };
const landscape = { ...portrait, screenW: 568, fieldH: 230 };
const spawn = {
  ...portrait, target: 'Я', forceTarget: false, allowEnemy: true, bubbleSize: 60, excluded: [],
};

function expectInside(bubble: Bubble, field: StepOptions) {
  expect(bubble.x).toBeGreaterThanOrEqual(0);
  expect(bubble.y).toBeGreaterThanOrEqual(0);
  expect(bubble.x + bubble.size).toBeLessThanOrEqual(field.screenW);
  expect(bubble.y + bubble.size).toBeLessThanOrEqual(field.fieldH);
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Шарики на вебе', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
  });

  it.each([
    [0.01, 'bonus'],
    [0.15, 'enemy'],
  ] as const)('lettersOnly сохраняет буквы при выпадении %s (%s)', (roll, type) => {
    jest.spyOn(Math, 'random').mockReturnValue(roll);
    const ordinary = createBubble(spawn);
    expect(ordinary.type).toBe(type);
    expect(createBubble({ ...spawn, lettersOnly: true })).toMatchObject({
      type: 'normal', isTarget: false, letter: ordinary.letter, size: spawn.bubbleSize,
    });
    expect(createBubble({ ...spawn, lettersOnly: true, forceTarget: true })).toMatchObject({
      type: 'normal', isTarget: true, letter: 'Я',
    });
  });

  it('поворот во время притяжения и после него сохраняет все три цели на поле', () => {
    const magnet: Bubble = {
      ...createBubble({ ...spawn, lettersOnly: true }), type: 'magnet', x: 500, y: 175, size: 50,
    };
    const targets = [0, 70, 140].map((y) => ({
      ...createBubble({ ...spawn, forceTarget: true }), x: 0, y, magnetPull: { x: 525, y: 200 },
    }));
    const bubbles = [magnet, ...targets];
    stepBubbles(bubbles, landscape);
    for (let i = 0; i < 60; i++) stepBubbles(bubbles, portrait);
    for (const b of targets) {
      expect(b).toMatchObject({ magnetStuck: true, magnetId: magnet.id });
    }
    for (const field of [portrait, { ...landscape, fieldH: 180 }, portrait]) {
      stepBubbles(bubbles, field);
      for (const b of bubbles) expectInside(b, field);
      for (const b of targets) {
        const dx = b.x + b.size / 2 - (magnet.x + magnet.size / 2);
        const dy = b.y + b.size / 2 - (magnet.y + magnet.size / 2);
        expect(Math.hypot(dx, dy)).toBeCloseTo((b.size + magnet.size) / 2 + 2);
        for (const other of targets) {
          if (b !== other) expect(Math.hypot(b.x - other.x, b.y - other.y)).toBeGreaterThanOrEqual(b.size);
        }
      }
    }
  });

  it('после сужения поля столкновение не выдавливает буквы наружу', () => {
    const bubbles = [250, 480].map((x) => ({
      ...createBubble({ ...spawn, forceTarget: true }), x, y: 40, vx: 0, vy: 0,
    }));
    stepBubbles(bubbles, portrait);
    for (const b of bubbles) expectInside(b, portrait);
  });
});

it('на Android оставляет обычную генерацию бонусов', () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Math, 'random').mockReturnValue(0.01);
  expect(createBubble({ ...spawn, lettersOnly: true }).type).toBe('bonus');
});
