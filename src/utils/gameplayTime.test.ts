/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  addActiveMinutes,
  dateStrDaysAgo,
  loadActivity,
  pruneActivity,
  recordGameplayVisit,
  todayStr,
  weeklyMinutes,
} from './gameplayTime';

// Время геймплея не зависит от yandex/vk, но storage.test.ts mock'ает их
// глобально - повторяем тот же паттерн для одинакового окружения.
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
});

afterAll(() => {
  jest.clearAllTimers();
});

describe('gameplayTime: активность', () => {
  it('addActiveMinutes копит минуты за сегодня', async () => {
    await addActiveMinutes(3);
    await addActiveMinutes(2);

    const activity = await loadActivity();
    expect(activity[todayStr()]).toMatchObject({ min: 5, plays: 0 });
  });

  it('recordGameplayVisit считает запуски и ставит день', async () => {
    await recordGameplayVisit();
    await recordGameplayVisit();

    const activity = await loadActivity();
    expect(activity[todayStr()]).toMatchObject({ min: 0, plays: 2 });
  });

  it('weeklyMinutes суммирует последние 7 дней (включая сегодня)', async () => {
    const today = todayStr();
    const sixDaysAgo = dateStrDaysAgo(6);
    const eightDaysAgo = dateStrDaysAgo(8);
    const activity = {
      [today]: { min: 4, plays: 1 },
      [sixDaysAgo]: { min: 3, plays: 1 },
      [eightDaysAgo]: { min: 10, plays: 1 },
    };

    expect(weeklyMinutes(activity)).toBe(7);
  });
});

describe('gameplayTime: подрезка старых дней', () => {
  it('pruneActivity убирает дни старше отсечки', () => {
    const today = todayStr();
    const old = dateStrDaysAgo(90);
    const cutoff = dateStrDaysAgo(44);

    const pruned = pruneActivity(
      { [today]: { min: 1, plays: 0 }, [old]: { min: 9, plays: 0 } },
      cutoff,
    );
    expect(Object.keys(pruned)).toEqual([today]);
  });
});
