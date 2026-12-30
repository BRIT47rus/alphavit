import AsyncStorage from '@react-native-async-storage/async-storage';
import { ALPHABET } from '../data/alphabet';
import { setLang } from '../i18n/language';
import { hasSpotTrainerRound } from '../data/spotItData';
import { trainerExamples, trainerParams, trainerPlan } from './trainerPlan';
import { getWordDuration } from './letterAudio';
import {
  TRAINER_STEPS_PER_ROUND, completeTrainerRound, consumeTrainerGate, getTrainerSession,
  hasDrawStep, loadTrainerProgress, setSessionRunning, startTrainerSession, trainerAdvance,
  trainerFinishStep, trainerReportError,
} from './trainer';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => { setLang('ru'); await AsyncStorage.clear(); });

it.each(ALPHABET)('буква %s получает пять разных заданий и записанные примеры', letter => {
  const plan = trainerPlan(letter);
  const mixed = trainerPlan(letter, plan);
  expect(mixed[0]).not.toBe(plan[0]);
  for (const steps of [plan, mixed]) {
    expect(steps).toHaveLength(TRAINER_STEPS_PER_ROUND);
    expect(new Set(steps).size).toBe(steps.length);
    expect(steps).toContain('missing');
    for (const step of steps) {
      const params = trainerParams(step, letter);
      expect(params.letter).toBe(letter);
      if (step === 'coloring') expect(params.id).toBeTruthy();
      if (step === 'draw') expect(hasDrawStep(letter)).toBe(true);
      if (step === 'spot') expect(hasSpotTrainerRound(letter)).toBe(true);
      if (step === 'listen') expect(params.listen).toBe('1');
    }
  }
  const examples = trainerExamples(letter);
  expect(examples.length).toBeGreaterThan(0);
  for (const example of examples) expect(getWordDuration(example.word)).toBeGreaterThan(0);
});

it('выход, повторное нажатие, продолжение, победа и выбор следующей буквы', async () => {
  const plan = trainerPlan('Ё');
  await consumeTrainerGate('Ё');
  expect((await loadTrainerProgress()).currentLetter).toBe('Ё');
  const session = startTrainerSession('Ё', plan);
  setSessionRunning(false);
  trainerFinishStep();
  trainerReportError();
  expect(trainerAdvance()).toBe(false);
  expect(session.index).toBe(0);
  setSessionRunning(true);
  trainerReportError();
  for (let i = 0; i < plan.length; i++) {
    trainerFinishStep();
    trainerFinishStep();
    expect(trainerAdvance()).toBe(i === plan.length - 1);
    expect(session.index).toBe(i + 1);
  }
  expect(await completeTrainerRound()).toEqual({ letter:'Ё', passed:true, errors:1 });
  expect(getTrainerSession()).toBeNull();
  const next = await loadTrainerProgress();
  expect(next.currentLetter).not.toBe('Ё');
  expect(next.mastered).toEqual(['Ё']);
  expect(next.gateOpen).toBe(false);
});
