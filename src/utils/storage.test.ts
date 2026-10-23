/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addStars, getBestScores, getStars, incrementBestScore } from './storage';

// Облако в тестах не нужно: `yandex.ts` тянет audioEngine (нативный модуль).
jest.mock('./yandex', () => ({
  getYandexPlayer: jest.fn(async () => null),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// `scheduleCloudSync` ставит таймеры — в тестах они не должны тикать.
jest.useFakeTimers();

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterAll(() => {
  jest.clearAllTimers();
});

describe('звёзды', () => {
  it('addStars(2) возвращает 2 и сохраняет', async () => {
    await expect(addStars(2)).resolves.toBe(2);
    await expect(getStars()).resolves.toBe(2);
  });

  it('addStars(3) после addStars(2) даёт 5', async () => {
    await addStars(2);
    await addStars(3);
    await expect(getStars()).resolves.toBe(5);
  });
});

describe('рекорды', () => {
  it('incrementBestScore(buildWords, 1) дважды даёт 2', async () => {
    await incrementBestScore('buildWords', 1);
    await incrementBestScore('buildWords', 1);

    const best = await getBestScores();
    expect(best.buildWords).toBe(2);
  });
});
