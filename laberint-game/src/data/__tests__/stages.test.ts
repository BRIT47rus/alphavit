// Стадии путешествия и гардероб котика: чистые функции, без React.
import { describe, expect, test } from '@jest/globals';
import {
  LEVELS,
  STAGES,
  STAGE_SIZE,
  STAGE_THEMES,
  dailyLevel,
  dateKey,
  firstIncompleteStage,
  isStageComplete,
  stageDoneCount,
  stageLevels,
  stageOfLevelNumber,
  stageTheme,
} from '../levels';
import { CAT_SKINS, catSkinById, isSkinUnlocked, nextLockedSkin, totalStars } from '../catSkins';

import { RUN_SENTENCES, dailyRun } from '../wordMaze';

describe('забег дня', () => {
  test('в один день - одно предложение, и оно всегда из списка', () => {
    const day = new Date(2026, 11, 6);
    expect(dailyRun(day)).toBe(dailyRun(new Date(2026, 11, 6, 23, 59)));
    expect(RUN_SENTENCES.includes(dailyRun(day))).toBe(true);
  });

  test('каждый день года даёт валидный уровень (без дыр по кругу)', () => {
    for (let m = 0; m < 12; m++) {
      const level = dailyRun(new Date(2026, m, 1));
      expect(RUN_SENTENCES).toContain(level);
    }
  });
});

describe('стадии лабиринта', () => {
  test('30 уровней делятся на 5 стадий по 6', () => {
    expect(LEVELS).toHaveLength(30);
    expect(STAGES).toHaveLength(5);
    expect(STAGE_SIZE).toBe(6);
    for (const stage of STAGES) {
      expect(stageLevels(stage.index)).toHaveLength(6);
    }
  });

  test('stageOfLevelNumber: границы и зажим', () => {
    expect(stageOfLevelNumber(1)).toBe(0);
    expect(stageOfLevelNumber(6)).toBe(0);
    expect(stageOfLevelNumber(7)).toBe(1);
    expect(stageOfLevelNumber(18)).toBe(2);
    expect(stageOfLevelNumber(30)).toBe(4);
    expect(stageOfLevelNumber(0)).toBe(0);
    expect(stageOfLevelNumber(99)).toBe(4);
  });

  test('stage у уровня совпадает с номером', () => {
    for (const level of LEVELS) {
      expect(level.stage).toBe(stageOfLevelNumber(level.number));
    }
  });

  test('stageDoneCount и isStageComplete', () => {
    const stage0 = stageLevels(0);
    const partial = new Set([stage0[0]!.slug, stage0[1]!.slug]);
    expect(stageDoneCount(partial, 0)).toBe(2);
    expect(isStageComplete(partial, 0)).toBe(false);
    const full = new Set(stage0.map((l) => l.slug));
    expect(stageDoneCount(full, 0)).toBe(6);
    expect(isStageComplete(full, 0)).toBe(true);
    // Чужие уровни не закрывают стадию.
    expect(isStageComplete(new Set(stageLevels(1).map((l) => l.slug)), 0)).toBe(false);
  });

  test('firstIncompleteStage: первая неполная, все пройдены - последняя', () => {
    expect(firstIncompleteStage(new Set())).toBe(0);
    const first = new Set(stageLevels(0).map((l) => l.slug));
    expect(firstIncompleteStage(first)).toBe(1);
    const all = new Set(LEVELS.map((l) => l.slug));
    expect(firstIncompleteStage(all)).toBe(STAGES.length - 1);
  });

  test('stageTheme: у каждой стадии свой мир, край зажимается', () => {
    expect(STAGE_THEMES).toHaveLength(STAGES.length);
    expect(stageTheme(0)).toBe('candy');
    expect(stageTheme(1)).toBe('forest');
    expect(stageTheme(3)).toBe('space');
    expect(stageTheme(4)).toBe('castle');
    expect(stageTheme(-2)).toBe('candy');
    expect(stageTheme(99)).toBe('castle');
  });

  test('dailyLevel: один день = один уровень, соседний день - другой', () => {
    const day = new Date(2026, 11, 6);
    expect(dateKey(day)).toBe('2026-12-06');
    expect(dailyLevel(day).slug).toBe(dailyLevel(new Date(2026, 11, 6)).slug);
    expect(dailyLevel(new Date(2026, 11, 7)).slug).not.toBe(dailyLevel(day).slug);
    expect(LEVELS.some((l) => l.slug === dailyLevel(day).slug)).toBe(true);
  });
});

describe('гардероб котика', () => {
  test('totalStars суммирует лучшие звёзды и зажимает 1..4', () => {
    expect(totalStars({})).toBe(0);
    expect(totalStars({ a: 4, b: 3, c: 1 })).toBe(8);
    expect(totalStars({ a: 10, b: -5, c: 2.4 })).toBe(6); // 4 + 0 + 2
    expect(totalStars({ a: Number.NaN, b: 2 })).toBe(2);
  });

  test('скины открываются по порогам звёзд', () => {
    for (const skin of CAT_SKINS) {
      expect(isSkinUnlocked(skin, skin.needStars)).toBe(true);
      if (skin.needStars > 0) {
        expect(isSkinUnlocked(skin, skin.needStars - 1)).toBe(false);
      }
    }
  });

  test('catSkinById: неизвестный id - обычный котёнок', () => {
    expect(catSkinById('none').id).toBe('none');
    expect(catSkinById('astro').id).toBe('astro');
    expect(catSkinById(undefined).id).toBe('none');
    expect(catSkinById('nope').id).toBe('none');
  });

  test('nextLockedSkin: следующий порог или null', () => {
    expect(nextLockedSkin(0)?.id).toBe('crown');
    expect(nextLockedSkin(10)?.id).toBe('wizard');
    expect(nextLockedSkin(120)).toBeNull();
  });
});
