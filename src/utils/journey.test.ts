/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';

import { DRAW_LETTERS } from '../data/drawLetterData';
import {
  journeyCompletedLetters,
  journeyLetterFromRoute,
  journeySummary,
  journeyTaskIdFromRoute,
  journeyTasksFor,
  JOURNEY_LETTER_STARS,
  JOURNEY_TROPHY_LETTERS,
  markJourneyTask,
  getActiveMascotSkinId,
  loadJourneyState,
  resetJourneyCache,
} from './journey';
import { getStars } from './storage';

// journey → storage/cloudSave → yandex/vk: как в storage.test.ts
jest.mock('./yandex', () => ({
  getYandexPlayer: jest.fn(async () => null),
}));

jest.mock('./vk', () => ({
  initVkBridge: jest.fn(async () => true),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.useFakeTimers();

beforeEach(async () => {
  await AsyncStorage.clear();
  // Кэш скина - модульный: возвращаем в классику перед каждым тестом
  resetJourneyCache();
});

afterAll(() => {
  jest.clearAllTimers();
});

describe('journey: задания остановки', () => {
  it('три задания: find → pop → make', () => {
    const tasks = journeyTasksFor('М');
    expect(tasks.map((t) => t.id)).toEqual(['find', 'pop', 'make']);
  });

  it('«make» для букв с рисованием - /draw-letter, без - /wake-letter', () => {
    const withDraw = DRAW_LETTERS[0].letter;
    const withoutDraw = ['А', 'Б', 'В', 'Г'].find((l) => !DRAW_LETTERS.some((d) => d.letter === l));
    expect(journeyTasksFor(withDraw)[2].route(withDraw).pathname).toBe('/draw-letter');
    expect(journeyTasksFor(withoutDraw ?? 'А')[2].route(withoutDraw ?? 'А').pathname).toBe(
      '/wake-letter',
    );
  });

  it('маршруты несут journey=1 и букву', () => {
    const route = journeyTasksFor('М')[0].route('М');
    expect(route.params).toMatchObject({ journey: '1', letter: 'М', task: 'find' });
  });
});

describe('journey: параметры маршрута', () => {
  it('без journey=1 - null', () => {
    expect(journeyLetterFromRoute({ letter: 'М' })).toBeNull();
    expect(journeyLetterFromRoute({})).toBeNull();
  });

  it('валидная буква проходит', () => {
    expect(journeyLetterFromRoute({ journey: '1', letter: 'М' })).toBe('М');
    expect(journeyLetterFromRoute({ journey: '1', letter: 'X' })).toBeNull();
  });

  it('task id: только find/pop/make', () => {
    expect(journeyTaskIdFromRoute({ task: 'pop' })).toBe('pop');
    expect(journeyTaskIdFromRoute({ task: 'world-domination' })).toBeNull();
    expect(journeyTaskIdFromRoute({})).toBeNull();
  });
});

describe('journey: прогресс и награды', () => {
  it('одно задание не закрывает букву', async () => {
    await expect(markJourneyTask('М', 'find')).resolves.toBe(false);
    const state = await loadJourneyState();
    expect(journeyCompletedLetters(state)).toBe(0);
  });

  it('все три задания закрывают букву и дают +3⭐', async () => {
    const before = await getStars();
    await markJourneyTask('М', 'find');
    await markJourneyTask('М', 'pop');
    await expect(markJourneyTask('М', 'make')).resolves.toBe(true);
    await expect(getStars()).resolves.toBe(before + JOURNEY_LETTER_STARS);
    const state = await loadJourneyState();
    expect(journeyCompletedLetters(state)).toBe(1);
  });

  it('повторное задание награду не дублирует', async () => {
    await markJourneyTask('М', 'find');
    await markJourneyTask('М', 'pop');
    await markJourneyTask('М', 'make');
    const after = await getStars();
    await markJourneyTask('М', 'make');
    await expect(getStars()).resolves.toBe(after);
  });

  it('10 букв закрывают скин (кэш активного скина обновился)', async () => {
    // Порог скина «Звезда» = 10 букв; трофей journey_10 - на том же пороге
    expect(JOURNEY_TROPHY_LETTERS).toBe(10);
    const letters = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ё', 'Ж', 'З', 'И'];
    for (const letter of letters) {
      await markJourneyTask(letter, 'find');
      await markJourneyTask(letter, 'pop');
      await markJourneyTask(letter, 'make');
    }
    const state = await loadJourneyState();
    expect(journeyCompletedLetters(state)).toBe(10);
    expect(state.skin).toBe('star');
    expect(getActiveMascotSkinId()).toBe('star');
    // Трофей journey_10 выдан
    const raw = await AsyncStorage.getItem('@alphabet_achievements');
    expect(raw).toContain('journey_10');
  });

  it('сводка: следующая буква - первая незакрытая', async () => {
    await markJourneyTask('А', 'find');
    await markJourneyTask('А', 'pop');
    await markJourneyTask('А', 'make');
    const summary = journeySummary(await loadJourneyState());
    expect(summary.lettersDone).toBe(1);
    expect(summary.nextLetter).toBe('Б');
  });
});
