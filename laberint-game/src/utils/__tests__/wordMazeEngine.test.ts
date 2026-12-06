// Глобалы джеста - явным импортом (@jest/globals), как в mazeEngine.test.ts.
import { describe, expect, test } from '@jest/globals';
import { RUN_SENTENCES } from '../../data/wordMaze';
import {
  buildRunLevel,
  cameraTarget,
  catBox,
  catTouchesDog,
  createRunner,
  currentWordIndex,
  currentWordProgress,
  isStomp,
  overlaps,
  RUN_CAT_H,
  RUN_GROUND_Y,
  RUN_ROWS,
  splitSyllables,
  stepCamera,
  stepDog,
  stepRunner,
  wordsDone,
} from '../wordMazeEngine';

describe('wordMazeEngine: слоги', () => {
  test('сколько гласных - столько слогов', () => {
    expect(splitSyllables('МАМА')).toEqual(['МА', 'МА']);
    expect(splitSyllables('МОЛОКО')).toEqual(['МО', 'ЛО', 'КО']);
    expect(splitSyllables('КОТ')).toEqual(['КОТ']);
    expect(splitSyllables('ХЛЕБ')).toEqual(['ХЛЕБ']);
    expect(splitSyllables('ПТИЦА')).toEqual(['ПТИ', 'ЦА']);
    expect(splitSyllables('ЧИТАЕТ')).toEqual(['ЧИ', 'ТА', 'ЕТ']);
  });

  test('склейка слогов даёт исходное слово (регистр верхний)', () => {
    for (const word of ['МАМА', 'СОБАКА', 'ДЕВОЧКА', 'МАЛЬЧИК', 'КНИГУ', 'ПЬЁТ', 'СОЛНЦЕ']) {
      expect(splitSyllables(word).join('')).toBe(word);
    }
  });
});

describe('wordMazeEngine: трасса', () => {
  test('все предложения строятся: слоги по порядку, финиш после последнего', () => {
    for (const sentence of RUN_SENTENCES) {
      const level = buildRunLevel(sentence, { dogs: true });
      expect(level.words.length).toBe(sentence.words.length);
      expect(level.syllables.length).toBe(level.words.reduce((n, w) => n + w.syllables.length, 0));
      // Порядок: сначала все слоги слова 0, потом слова 1 и т.д.
      let expectedWord = 0;
      let expectedSyllable = 0;
      for (const s of level.syllables) {
        expect(s.wordIndex).toBe(expectedWord);
        expect(s.syllableIndex).toBe(expectedSyllable);
        expectedSyllable++;
        if (expectedSyllable >= level.words[expectedWord]!.syllables.length) {
          expectedWord++;
          expectedSyllable = 0;
        }
      }
      // Слоги идут слева направо, все до финиша и над землёй.
      for (let i = 0; i < level.syllables.length; i++) {
        const s = level.syllables[i]!;
        expect(s.x).toBeLessThan(level.finishX);
        expect(s.y).toBeGreaterThan(1);
        expect(s.y).toBeLessThan(RUN_GROUND_Y);
        if (i > 0) expect(s.x).toBeGreaterThan(level.syllables[i - 1]!.x);
      }
      // Земля непрерывная: старт и финиш на ней.
      const ground = level.platforms.find((p) => p.kind === 'ground')!;
      expect(ground.x).toBe(0);
      expect(ground.w).toBe(level.width);
      expect(level.finishX).toBeLessThan(level.width);
      expect(level.startX).toBeGreaterThan(0);
    }
  });

  test('детерминизм: один id - одна трасса', () => {
    const a = buildRunLevel(RUN_SENTENCES[0]!, { dogs: true });
    const b = buildRunLevel(RUN_SENTENCES[0]!, { dogs: true });
    expect(a.syllables).toEqual(b.syllables);
    expect(a.coins).toEqual(b.coins);
    expect(a.dogs).toEqual(b.dogs);
    expect(a.platforms).toEqual(b.platforms);
  });

  test('пёсики не ставятся на первый слог и патрулируют в своих границах', () => {
    for (const sentence of RUN_SENTENCES) {
      const level = buildRunLevel(sentence, { dogs: true });
      expect(level.dogs.length).toBeGreaterThanOrEqual(1);
      for (const dog of level.dogs) {
        expect(dog.minX).toBeLessThan(dog.maxX);
        expect(dog.x).toBeGreaterThanOrEqual(dog.minX);
        expect(dog.x).toBeLessThanOrEqual(dog.maxX);
        let d = dog;
        for (let i = 0; i < 400; i++) {
          d = stepDog(d, 16);
          expect(d.x).toBeGreaterThanOrEqual(d.minX - 1e-9);
          expect(d.x).toBeLessThanOrEqual(d.maxX + 1e-9);
        }
      }
    }
  });
});

describe('wordMazeEngine: физика кота', () => {
  test('кот падает на землю и стоит: пол под лапами держит', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: false });
    let cat = { ...createRunner(level), y: 2, vy: 0, onGround: false };
    for (let i = 0; i < 200; i++) cat = stepRunner(cat, { left: false, right: false, jumpPressed: false }, 16, level);
    expect(cat.onGround).toBe(true);
    expect(cat.y + RUN_CAT_H / 2).toBeCloseTo(RUN_GROUND_Y, 5);
  });

  test('прыжок поднимает кота выше головы и возвращает на землю', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: false });
    let cat = createRunner(level);
    const startY = cat.y;
    cat = stepRunner(cat, { left: false, right: false, jumpPressed: true }, 16, level);
    expect(cat.vy).toBeLessThan(0);
    let peak = cat.y;
    for (let i = 0; i < 200; i++) {
      cat = stepRunner(cat, { left: false, right: false, jumpPressed: false }, 16, level);
      peak = Math.min(peak, cat.y);
    }
    // Высота прыжка достаёт до высоких слогов (y ≈ 3.55): кот поднимается > 1.5 клетки.
    expect(startY - peak).toBeGreaterThan(1.5);
    expect(cat.onGround).toBe(true);
  });

  test('ступенька-блок не пропускает кота, идущего по земле', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: false });
    const block = level.platforms.find((p) => p.kind === 'block');
    expect(block).toBeDefined();
    if (!block) return;
    let cat = { ...createRunner(level), x: block.x - 1.5, y: RUN_GROUND_Y - RUN_CAT_H / 2 };
    for (let i = 0; i < 240; i++) cat = stepRunner(cat, { left: false, right: true, jumpPressed: false }, 16, level);
    expect(cat.x).toBeLessThan(block.x);
    expect(cat.x).toBeGreaterThan(block.x - 1.5);
  });

  test('кот не выходит за границы мира', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: false });
    let cat = createRunner(level);
    for (let i = 0; i < 600; i++) cat = stepRunner(cat, { left: true, right: false, jumpPressed: false }, 16, level);
    expect(cat.x).toBeGreaterThan(0);
    for (let i = 0; i < 600; i++) cat = stepRunner(cat, { left: false, right: true, jumpPressed: false }, 16, level);
    expect(cat.x).toBeLessThan(level.width);
  });
});

describe('wordMazeEngine: камера', () => {
  test('камера не уезжает за края мира и плавно догоняет цель', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: false });
    expect(cameraTarget(0, 12, level.width)).toBe(0);
    expect(cameraTarget(level.width, 12, level.width)).toBe(level.width - 12);
    let cam = 0;
    const target = cameraTarget(level.width / 2, 12, level.width);
    const first = stepCamera(cam, target, 16);
    expect(first).toBeGreaterThan(cam);
    expect(first).toBeLessThan(target);
    for (let i = 0; i < 200; i++) cam = stepCamera(cam, target, 16);
    expect(cam).toBeCloseTo(target, 3);
  });
});

describe('wordMazeEngine: прогресс слов', () => {
  test('счётчики слов согласованы со слогами', () => {
    const level = buildRunLevel(RUN_SENTENCES[6]!, { dogs: false }); // КОТ ПЬЁТ МОЛОКО
    const lengths = level.words.map((w) => w.syllables.length);
    const total = lengths.reduce((a, b) => a + b, 0);
    expect(wordsDone(level, 0)).toBe(0);
    expect(currentWordIndex(level, 0)).toBe(0);
    expect(currentWordProgress(level, 0)).toBe(0);
    let acc = 0;
    for (let wi = 0; wi < lengths.length; wi++) {
      for (let p = 0; p < lengths[wi]!; p++) {
        expect(currentWordIndex(level, acc)).toBe(wi);
        expect(currentWordProgress(level, acc)).toBe(p);
        acc++;
      }
      expect(wordsDone(level, acc)).toBe(wi + 1);
    }
    expect(acc).toBe(total);
    expect(currentWordIndex(level, total)).toBe(lengths.length - 1);
  });

  test('столкновение с пёсиком и прыжок сверху', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: true });
    const dog = level.dogs[0]!;
    const cat = { ...createRunner(level), x: dog.x, y: dog.y - 0.1, vy: 3 };
    expect(catTouchesDog(cat, dog)).toBe(true);
    expect(isStomp(cat, dog)).toBe(true);
    expect(isStomp({ ...cat, vy: 0 }, dog)).toBe(false);
  });

  test('коробка кота и пересечение коробок', () => {
    const box = catBox(1, 1);
    expect(box.w).toBeGreaterThan(0);
    expect(box.h).toBeGreaterThan(0);
    expect(overlaps(box, { x: 0.8, y: 0.8, w: 0.4, h: 0.4 })).toBe(true);
    expect(overlaps(box, { x: 3, y: 3, w: 0.4, h: 0.4 })).toBe(false);
    expect(RUN_ROWS).toBeGreaterThan(RUN_GROUND_Y);
  });
});
