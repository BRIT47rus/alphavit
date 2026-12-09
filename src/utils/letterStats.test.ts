/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  confusedLetters,
  CONFUSED_MIN_ERRORS,
  loadLetterStats,
  playedLetters,
  reportLetterAnswer,
} from './letterStats';
import { todayStr } from './gameplayTime';

// letterStats → cloudSave → yandex/vk: подменяем тяжёлые зависимости,
// как в storage.test.ts.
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

// scheduleCloudSync ставит таймеры - в тестах они не нужны
jest.useFakeTimers();

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterAll(() => {
  jest.clearAllTimers();
});

describe('letterStats: reportLetterAnswer', () => {
  it('верный ответ добавляет ok и дату, неверный - err', async () => {
    await reportLetterAnswer('М', true);
    await reportLetterAnswer('М', true);
    await reportLetterAnswer('М', false);

    const stats = await loadLetterStats();
    expect(stats['М']).toMatchObject({ ok: 2, err: 1, last: todayStr() });
  });

  it('кириллица и латиница не смешиваются (разные кодпоинты)', async () => {
    await reportLetterAnswer('А', true);
    await reportLetterAnswer('A', false);

    const stats = await loadLetterStats();
    expect(stats['А']).toMatchObject({ ok: 1, err: 0 });
    expect(stats['A']).toMatchObject({ ok: 0, err: 1 });
  });

  it('пустая буква игнорируется', async () => {
    await reportLetterAnswer('', true);
    expect(await loadLetterStats()).toEqual({});
  });
});

describe('letterStats: confusedLetters', () => {
  const stats = {
    // путается: 4 ошибки против 1 верного
    М: { ok: 1, err: 4, last: '' },
    // путается слабее: 2 ошибки против 1
    Щ: { ok: 1, err: 2, last: '' },
    // ошибок мало (ниже порога)
    Ъ: { ok: 0, err: 1, last: '' },
    // ошибок не больше верных
    Ю: { ok: 5, err: 2, last: '' },
  };

  it('берёт буквы с err >= порога и err > ok, худшая - первая', () => {
    expect(confusedLetters(stats)).toEqual([
      { letter: 'М', err: 4, ok: 1 },
      { letter: 'Щ', err: 2, ok: 1 },
    ]);
  });

  it('лимит обрезает список', () => {
    expect(confusedLetters(stats, 1)).toHaveLength(1);
  });

  it('порог = 2 ошибки', () => {
    expect(CONFUSED_MIN_ERRORS).toBe(2);
  });
});

describe('letterStats: playedLetters', () => {
  it('только буквы с ok > 0', () => {
    const stats = { А: { ok: 3, err: 0, last: '' }, Б: { ok: 0, err: 2, last: '' } };
    expect(playedLetters(stats)).toEqual(['А']);
  });
});
