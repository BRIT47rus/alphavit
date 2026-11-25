/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addStars,
  getCachedBestScores,
  getBestScores,
  getStars,
  incrementBestScore,
  preloadBestScores,
  resetAllProgress,
  resetBestScores,
} from './storage';

// Облако в тестах не нужно: `yandex.ts` тянет audioEngine (нативный модуль).
jest.mock('./yandex', () => ({
  getYandexPlayer: jest.fn(async () => null),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// `scheduleCloudSync` ставит таймеры - в тестах они не должны тикать.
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
  it('incrementBestScore(snakeWords, 1) дважды даёт 2', async () => {
    await incrementBestScore('snakeWords', 1);
    await incrementBestScore('snakeWords', 1);

    const best = await getBestScores();
    expect(best.snakeWords).toBe(2);
  });
});

describe('синхронный кэш рекордов', () => {
  it('preloadBestScores читает хранилище в кэш, доступный синхронно', async () => {
    await AsyncStorage.setItem('@alphabet_en_best', JSON.stringify({ snakeWords: 5 }));

    await preloadBestScores();

    expect(getCachedBestScores().snakeWords).toBe(5);
  });

  it('getBestScores на пустом хранилище кэширует пустой объект', async () => {
    await preloadBestScores();

    expect(getCachedBestScores()).toEqual({});
  });

  it('incrementBestScore обновляет кэш после записи', async () => {
    await preloadBestScores();
    expect(getCachedBestScores().snakeWords ?? 0).toBe(0);

    const next = await incrementBestScore('snakeWords', 1);

    expect(next).toBe(1);
    expect(getCachedBestScores().snakeWords).toBe(1);
  });

  it('resetBestScores обнуляет кэш', async () => {
    await incrementBestScore('snakeWords', 2);

    await resetBestScores();

    expect(getCachedBestScores()).toEqual({});
  });
});

describe('сброс всего прогресса', () => {
  it('стирает прогресс всех игр, но не родительские настройки', async () => {
    await AsyncStorage.setItem('@alphabet_stars', '7');
    await AsyncStorage.setItem('@alphabet_en_studied_letters', '["А","Б"]');
    await AsyncStorage.setItem('@alphabet_en_hints_shown', '{"letter":true}');
    await AsyncStorage.setItem('@alphabet_en_bubbles_collection', '["А🐣"]');
    await AsyncStorage.setItem('@alphabet_en_snake_collected_words', '["КОТ"]');
    await AsyncStorage.setItem('@alphabet_en_snake_level', '4');
    await AsyncStorage.setItem('@alphabet_en_mosaic_level', '3');
    await AsyncStorage.setItem('@alphabet_en_game_unlocks', '{"memory":123}');
    // Предпочтения - должны пережить сброс
    await AsyncStorage.setItem('@alphabet_en_settings', '{"soundEnabled":false}');
    await AsyncStorage.setItem('@alphabet_en_snake_parent', '{"speed":"fast"}');

    await resetAllProgress();

    await expect(AsyncStorage.getItem('@alphabet_stars')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@alphabet_en_studied_letters')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@alphabet_en_hints_shown')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@alphabet_en_bubbles_collection')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@alphabet_en_snake_collected_words')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@alphabet_en_snake_level')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@alphabet_en_mosaic_level')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('@alphabet_en_game_unlocks')).resolves.toBeNull();

    await expect(AsyncStorage.getItem('@alphabet_en_settings')).resolves.not.toBeNull();
    await expect(AsyncStorage.getItem('@alphabet_en_snake_parent')).resolves.not.toBeNull();
  });

  it('пишет метку сброса после очистки, чтобы облако не вернуло старое', async () => {
    await AsyncStorage.setItem('@alphabet_stars', '7');

    await resetAllProgress();

    const resetAt = Number(await AsyncStorage.getItem('@alphabet_en_reset_at'));
    expect(resetAt).toBeGreaterThan(0);
  });
});

describe('общие звёзды с русской версией', () => {
  it('переносит старый EN-счёт и берёт бо́льшее из двух значений', async () => {
    await AsyncStorage.setItem('@alphabet_stars', '73');
    await AsyncStorage.setItem('@alphabet_en_stars', '20');

    await expect(getStars()).resolves.toBe(73);
    await expect(AsyncStorage.getItem('@alphabet_en_stars')).resolves.toBeNull();
  });

  it('если русского счёта нет - берёт EN-счёт', async () => {
    await AsyncStorage.setItem('@alphabet_en_stars', '12');

    await expect(getStars()).resolves.toBe(12);
    await expect(AsyncStorage.getItem('@alphabet_stars')).resolves.toBe('12');
  });
});
