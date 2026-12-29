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
  parallaxShift,
  reachesCoin,
  reachesSyllable,
  runPuzzle,
  runHint,
  RUN_CAT_H,
  RUN_FRIEND_GAP,
  RUN_FRIEND_SPEED,
  RUN_GROUND_Y,
  RUN_ROWS,
  RUN_SPEED_BOOST_MULT,
  splitSyllables,
  stepCamera,
  stepDog,
  stepFriend,
  stepRunner,
  SWIPE_JUMP_PX,
  swipeInput,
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

  test('стечение согласных не уезжает целиком в следующий слог', () => {
    // «А-РБУЗ» читать нельзя: одна согласная остаётся закрывать слог.
    expect(splitSyllables('АРБУЗ')).toEqual(['АР', 'БУЗ']);
    expect(splitSyllables('МАЛЬЧИК')).toEqual(['МАЛЬ', 'ЧИК']);
    expect(splitSyllables('КАРТИНА')).toEqual(['КАР', 'ТИ', 'НА']);
    // Одна согласная - как раньше.
    expect(splitSyllables('МАМА')).toEqual(['МА', 'МА']);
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
    expect(a.bonuses).toEqual(b.bonuses);
    expect(a.dogs).toEqual(b.dogs);
    expect(a.platforms).toEqual(b.platforms);
  });

  test('бонусы: детерминированы, в мире и не поверх слогов', () => {
    let total = 0;
    for (const sentence of RUN_SENTENCES) {
      const level = buildRunLevel(sentence, { dogs: false });
      const again = buildRunLevel(sentence, { dogs: false });
      expect(level.bonuses).toEqual(again.bonuses);
      for (const b of level.bonuses) {
        expect(['fish', 'magnet']).toContain(b.kind);
        expect(b.x).toBeGreaterThan(level.startX + 1);
        expect(b.x).toBeLessThan(level.finishX);
        expect(b.y).toBeGreaterThan(2.5);
        expect(b.y).toBeLessThan(RUN_GROUND_Y);
        // Не висит вплотную к слогу - ребёнок отличает бонус от цели.
        for (const s of level.syllables) {
          expect(Math.hypot(s.x - b.x, s.y - b.y)).toBeGreaterThan(1);
        }
        total++;
      }
    }
    // Длинные предложения получают бонусы, короткие могут обойтись.
    expect(total).toBeGreaterThan(3);
  });

  test('задания и монетки доступны во всех шести мирах', () => {
    const worlds = new Set();
    for (const sentence of RUN_SENTENCES) {
      const level = buildRunLevel(sentence);
      worlds.add(level.world.scene);
      const quiz = runPuzzle(level);
      expect(quiz.prompt.replace('…', quiz.answer)).toBe(sentence.text);
      expect(quiz.choices.filter((choice) => choice === quiz.answer)).toHaveLength(1);
      expect(new Set(quiz.choices).size).toBeGreaterThan(1);
      const coin = level.coins[0]!;
      const cat = { ...createRunner(level), x: coin.x };
      expect(reachesCoin(cat, coin, false)).toBe(false);
      expect(reachesCoin(cat, coin, true)).toBe(true);
      expect(reachesCoin({ ...cat, x: cat.x + 3 }, coin, true)).toBe(false);
      for (const dog of level.dogs) {
        expect(level.platforms.some((p) => p.kind === 'block' && dog.minX - 0.5 < p.x + p.w && dog.maxX + 0.5 > p.x)).toBe(false);
      }
    }
    expect(worlds.size).toBe(6);
  });

  test('пружина срабатывает на бегу, лёд продлевает скольжение, карамель тормозит', () => {
    const right = { left: false, right: true, jumpPressed: false };
    for (const sentence of RUN_SENTENCES) {
      const level = buildRunLevel(sentence);
      for (const pad of level.pads) {
        const cat = { ...createRunner(level), x: pad.x + 0.2, vx: 4.6 };
        const input = { ...right, right: pad.kind !== 'ice' };
        const moved = stepRunner(cat, input, 32, level);
        const basic = stepRunner(cat, input, 32, { ...level, pads: [] });
        if (pad.kind === 'spring') {
          expect(moved.vy).toBeLessThan(-11);
          expect(stepRunner({ ...cat, vx: 0 }, { ...input, right: false }, 32, level).onGround).toBe(true);
        } else if (pad.kind === 'syrup') expect(moved.x).toBeLessThan(basic.x);
        else expect(moved.x).toBeGreaterThan(basic.x);
      }
    }
  });

  test('щенок-друг: доступен только с пёсиками и до первой встречи с ними', () => {
    for (const sentence of RUN_SENTENCES) {
      const withDogs = buildRunLevel(sentence, { dogs: true });
      const noDogs = buildRunLevel(sentence, { dogs: false });
      expect(noDogs.friend).toBeNull();
      if (withDogs.dogs.length === 0) continue;
      expect(withDogs.friend).not.toBeNull();
      const f = withDogs.friend!;
      expect(f.x).toBeGreaterThan(withDogs.startX + 2);
      expect(f.x).toBeLessThan(withDogs.syllables[0]!.x - 1);
      expect(withDogs.dogs[0]!.minX).toBeGreaterThan(withDogs.syllables[0]!.x + 1);
      expect(f.y).toBeGreaterThan(1);
      expect(f.y).toBeLessThan(RUN_GROUND_Y);
    }
  });

  test('щенок держится позади кота и не обгоняет его', () => {
    // Справа: цель левее кота на отставание.
    let x = 0;
    for (let i = 0; i < 300; i++) x = stepFriend(x, 5, 1, 16);
    expect(x).toBeCloseTo(5 - RUN_FRIEND_GAP, 1);
    expect(x).toBeLessThanOrEqual(5);
    // Слева: щенок переходит на другую сторону.
    for (let i = 0; i < 300; i++) x = stepFriend(x, 5, -1, 16);
    expect(x).toBeCloseTo(5 + RUN_FRIEND_GAP, 1);
    // Один кадр не телепортирует: шаг ограничен скоростью.
    expect(Math.abs(stepFriend(0, 100, 1, 16) - 0)).toBeLessThanOrEqual(RUN_FRIEND_SPEED * 0.016 + 1e-9);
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
  test('прыжок над слогом засчитан, а под высоким слогом видна подсказка', () => {
    const level = buildRunLevel(RUN_SENTENCES[1]!, { dogs: false });
    const s = level.syllables[3]!;
    const cat = { ...createRunner(level), x: s.x };
    expect(reachesSyllable(cat, s)).toBe(false);
    expect(runHint(cat, s, false, false)).toBe('👆');
    expect(reachesSyllable({ ...cat, y: 1.8 }, s)).toBe(true);
    expect(runHint({ ...cat, x: cat.x + 2 }, s, false, false)).toBe('👈');
    expect(runHint(cat, undefined, true, false)).toBe('👉');
    expect(runHint(cat, undefined, false, true)).toBe('👆');
  });

  test.each([16, 24, 33, 48])('удержание ↗ позволяет пройти все трассы при шаге %i мс', (dt) => {
    for (const sentence of RUN_SENTENCES) {
      const level = buildRunLevel(sentence, { dogs: false });
      let cat = createRunner(level);
      let count = 0;
      for (let t = 0; t < 12000 && cat.x < level.finishX - 0.9; t += dt) {
        cat = stepRunner(cat, { left: false, right: true, jumpPressed: false, holdJump: t > 1000 }, dt, level);
        const syllable = level.syllables[count];
        if (syllable && reachesSyllable(cat, syllable)) count++;
      }
      expect({ id: sentence.id, count }).toEqual({ id: sentence.id, count: level.syllables.length });
      expect(cat.x).toBeGreaterThanOrEqual(level.finishX - 0.9);
    }
  });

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

  test('автопрыжок: удержание вверх прыгает снова при каждой посадке', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: false });
    let cat = createRunner(level);
    // Первый прыжок от edge-нажатия (как свайп вверх).
    cat = stepRunner(cat, { left: false, right: false, jumpPressed: true, holdJump: true }, 16, level);
    expect(cat.onGround).toBe(false);
    let landings = 0;
    for (let i = 0; i < 400; i++) {
      const before = cat.onGround;
      cat = stepRunner(cat, { left: false, right: false, jumpPressed: false, holdJump: true }, 16, level);
      // Кадр приземления - кот снова в воздухе только из-за удержания.
      if (!before && cat.onGround) landings++;
    }
    // Удержание держится всю симуляцию: кот прыгает много раз, а не один.
    expect(landings).toBeGreaterThan(3);
    // Отпустили - кот наконец приземляется и остаётся на земле.
    for (let i = 0; i < 300; i++) cat = stepRunner(cat, { left: false, right: false, jumpPressed: false, holdJump: false }, 16, level);
    expect(cat.onGround).toBe(true);
  });

  test('автопрыжок без удержания не срабатывает, в воздухе не зависает', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: false });
    // 1) edge-прыжок без удержания: приземлился - стоит, сам не прыгает.
    let cat = createRunner(level);
    cat = stepRunner(cat, { left: false, right: false, jumpPressed: true, holdJump: false }, 16, level);
    expect(cat.onGround).toBe(false);
    for (let i = 0; i < 300; i++) cat = stepRunner(cat, { left: false, right: false, jumpPressed: false, holdJump: false }, 16, level);
    expect(cat.onGround).toBe(true);
    // И стоит дальше - ни одного нового импульса вверх.
    const yBefore = cat.y;
    for (let i = 0; i < 60; i++) cat = stepRunner(cat, { left: false, right: false, jumpPressed: false, holdJump: false }, 16, level);
    expect(cat.y).toBeCloseTo(yBefore, 5);
    // 2) «вверх», зажатый В ВОЗДУХЕ, не зависает: каждый цикл кот касается
    // земли (автопрыжок срабатывает ТОЛЬКО с земли, не из полёта).
    let cat2 = createRunner(level);
    cat2 = stepRunner(cat2, { left: false, right: false, jumpPressed: true, holdJump: true }, 16, level);
    let touchedGround = false;
    let maxDescent = cat2.y;
    for (let i = 0; i < 300; i++) {
      cat2 = stepRunner(cat2, { left: false, right: false, jumpPressed: false, holdJump: true }, 16, level);
      if (cat2.onGround) touchedGround = true;
      maxDescent = Math.max(maxDescent, cat2.y);
    }
    expect(touchedGround).toBe(true);
    // Кот реально падает почти до земли каждый цикл, а не «повисает» вверху.
    expect(maxDescent).toBeGreaterThan(RUN_GROUND_Y - 1.2);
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

  test('рыбка ускоряет: за те же кадры кот дальше', () => {
    const level = buildRunLevel(RUN_SENTENCES[0]!, { dogs: false });
    let normal = createRunner(level);
    let boosted = createRunner(level);
    for (let i = 0; i < 30; i++) {
      normal = stepRunner(normal, { left: false, right: true, jumpPressed: false }, 16, level);
      boosted = stepRunner(boosted, { left: false, right: true, jumpPressed: false }, 16, level, RUN_SPEED_BOOST_MULT);
    }
    expect(boosted.x).toBeGreaterThan(normal.x + 0.3);
    // Множитель в разумных пределах - это рывок, а не телепорт.
    expect(RUN_SPEED_BOOST_MULT).toBeGreaterThan(1.2);
    expect(RUN_SPEED_BOOST_MULT).toBeLessThan(2);
  });

  test('параллакс: дальний слой сдвигается меньше ближнего', () => {
    expect(parallaxShift(0, 0.3)).toBe(0);
    expect(parallaxShift(100, 0.3)).toBeCloseTo(70);
    expect(parallaxShift(100, 0.8)).toBeCloseTo(20);
    expect(parallaxShift(100, 1)).toBe(0); // слой мира - без контр-сдвига
    expect(parallaxShift(50, 0.3)).toBeLessThan(parallaxShift(100, 0.3));
    // Глубина зажата: не бывает «быстрее мира» и отрицательного сдвига.
    expect(parallaxShift(100, 5)).toBe(0);
    expect(parallaxShift(100, -1)).toBe(100);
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

  test('свайпы: вправо/влево держат направление, вверх - один прыжок на подъём', () => {
    // Дрожание пальца меньше мёртвой зоны - не свайп.
    expect(swipeInput(6, -6, false)).toMatchObject({ left: false, right: false, jump: false });
    // Свайп вправо/влево.
    expect(swipeInput(40, 0, false)).toMatchObject({ right: true, left: false });
    expect(swipeInput(-40, 0, false)).toMatchObject({ left: true, right: false });
    // Короткий подъём - ещё не прыжок.
    expect(swipeInput(0, -SWIPE_JUMP_PX + 2, false).jump).toBe(false);
    // Длинный свайп вверх - прыжок ровно один раз.
    const first = swipeInput(0, -SWIPE_JUMP_PX - 10, false);
    expect(first.jump).toBe(true);
    expect(first.jumped).toBe(true);
    const held = swipeInput(0, -SWIPE_JUMP_PX - 20, first.jumped);
    expect(held.jump).toBe(false);
    expect(held.jumped).toBe(true);
    // Палец опустился ниже половины порога - прыжок снова заряжен.
    const rearmed = swipeInput(0, -SWIPE_JUMP_PX / 2 + 1, held.jumped);
    expect(rearmed.jumped).toBe(false);
    expect(swipeInput(0, -SWIPE_JUMP_PX - 10, rearmed.jumped).jump).toBe(true);
    // Диагональ вверх-вправо: и бег, и прыжок.
    expect(swipeInput(50, -60, false)).toMatchObject({ right: true, jump: true });
  });

  /**
   * Проходимость всех уровней: простой бот держит «вправо» и прыгает,
   * когда впереди ступенька или следующий слог выше кота, и обязан
   * собрать ВСЕ слоги и дойти до финиша. Пёсики выключены - проверяем
   * геометрию трассы, а не боевого соперника.
   */
  test('каждое предложение проходится: все слоги собраны, финиш достигнут', () => {
    for (const sentence of RUN_SENTENCES) {
      const level = buildRunLevel(sentence, { dogs: false });
      let cat = createRunner(level);
      let collected = 0;
      let maxX = cat.x;
      for (let frame = 0; frame < 60 * 120 && collected < level.syllables.length; frame++) {
        const nextSyl = level.syllables[collected];
        const ahead = nextSyl ? nextSyl.x - cat.x : Infinity;
        const needsHeight = nextSyl ? nextSyl.y < cat.y - 0.25 : false;
        // Кот на полке/ступеньке - не прыгать от каждого блока под ногами.
        const onHighGround = cat.onGround && cat.y < RUN_GROUND_Y - RUN_CAT_H / 2 - 0.2;
        const obstacleAhead = level.platforms.some(
          (p) =>
            p.kind !== 'ground' &&
            p.x + p.w > cat.x &&
            p.x - cat.x < 1.0 &&
            p.y < cat.y + RUN_CAT_H / 2 + 0.05 &&
            p.y + p.h > cat.y - RUN_CAT_H / 2,
        );
        const jump = cat.onGround && ((obstacleAhead && !onHighGround) || (ahead < 1.8 && needsHeight));
        cat = stepRunner(cat, { left: false, right: true, jumpPressed: jump }, 16, level);
        maxX = Math.max(maxX, cat.x);
        // Тот же критерий сбора, что в экране.
        const syl = level.syllables[collected];
        if (syl && reachesSyllable(cat, syl)) {
          collected++;
        }
      }
      expect({ id: sentence.id, collected }).toEqual({ id: sentence.id, collected: level.syllables.length });
      // После сбора кот способен добраться до финиша.
      for (let frame = 0; frame < 60 * 60 && cat.x < level.finishX - 0.9; frame++) {
        const obstacleAhead = level.platforms.some(
          (p) =>
            p.kind !== 'ground' &&
            p.x + p.w > cat.x &&
            p.x - cat.x < 1.0 &&
            p.y < cat.y + RUN_CAT_H / 2 + 0.05 &&
            p.y + p.h > cat.y - RUN_CAT_H / 2,
        );
        cat = stepRunner(cat, { left: false, right: true, jumpPressed: cat.onGround && obstacleAhead }, 16, level);
      }
      expect({ id: sentence.id, reached: cat.x >= level.finishX - 0.9 }).toEqual({ id: sentence.id, reached: true });
      expect(maxX).toBeGreaterThan(level.startX);
    }
  });
});
