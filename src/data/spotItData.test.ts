import { FULL_ALPHABET } from './gameLetters';
import {
  buildNextSpotRound, buildRoundFor, buildSpotTrainerRound, hasSpotTrainerRound,
  SCENES, SPOT_OBJECTS, type SceneKey,
} from './spotItData';

describe('новое задание в альбоме', () => {
  it.each(['ru', 'en'] as const)('меняет тему и букву на всех уровнях (%s)', lang => {
    for (const scene of Object.keys(SCENES) as SceneKey[]) {
      let prev = buildRoundFor(lang, 0, scene);
      for (let index = 1; index <= 9; index++) {
        const next = buildNextSpotRound(lang, index, prev);
        expect(next.scene.key).not.toBe(prev.scene.key);
        expect(next.targetLetter).not.toBe(prev.targetLetter);
        expect(next.allObjects).toHaveLength(index < 3 ? 6 : index < 6 ? 8 : 10);
        expect(next.targetCount).toBeGreaterThanOrEqual(2);
        expect(next.targetObjects).toHaveLength(next.targetCount);
        expect(next.allObjects.filter(item => item.letter === next.targetLetter)).toHaveLength(next.targetCount);
        prev = next;
      }
    }
  });
});

describe('задание альбома в тренажёре', () => {
  it.each(FULL_ALPHABET)('выбирает только подходящую тему и цели для буквы %s', letter => {
    const possible = SPOT_OBJECTS.some(item => item.word.startsWith(letter));
    expect(hasSpotTrainerRound(letter)).toBe(possible);
    const round = buildSpotTrainerRound(letter);
    if (!possible) {
      expect(round).toBeNull();
      return;
    }
    if (!round) throw new Error('Не найдено задание для ' + letter);
    expect(round.targetLetter).toBe(letter);
    expect(round.targetCount).toBeGreaterThan(0);
    expect(round.targetObjects).toHaveLength(round.targetCount);
    expect(round.targetObjects.every(item => item.word.startsWith(letter))).toBe(true);
    expect(round.distractors.every(item => !item.word.startsWith(letter))).toBe(true);
    expect(round.allObjects).toHaveLength(6);
    expect(round.allObjects.every(item => item.scene === round.scene.key)).toBe(true);
  });
});
