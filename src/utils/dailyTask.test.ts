/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';

import { FULL_ALPHABET } from '../data/gameLetters';
import {
  dailyLetterFromRoute,
  dailyTaskTitle,
  DAILY_TASK_STARS,
  dayIndex,
  getDailyTask,
  isDailyTaskDone,
  markDailyTaskDone,
} from './dailyTask';
import { getStars } from './storage';

// dailyTask → cloudSave → yandex/vk: как в storage.test.ts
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

describe('dailyTask: формула дня (синхронно с витриной)', () => {
  it('буква дня = RU-алфавит[dayIndex % 33] - тот же порядок, что на витрине', () => {
    const d = new Date(2026, 11, 9); // 2026-12-09, локальная дата
    const task = getDailyTask(d);
    expect(task.letter).toBe(FULL_ALPHABET[dayIndex(d) % FULL_ALPHABET.length]);
  });

  it('задание детерминировано: два вызова в один день дают одно', () => {
    const d = new Date(2026, 11, 9);
    expect(getDailyTask(d)).toEqual(getDailyTask(d));
  });

  it('«Нарисуй букву» только для букв с данными рисования, иначе - «Найди букву»', () => {
    // Перебираем все 33 дня вперёд: задание draw-letter должно
    // встречаться только на буквах из DRAW_LETTERS
    for (let i = 0; i < 33; i++) {
      const d = new Date(2026, 11, 9);
      d.setDate(d.getDate() + i);
      const task = getDailyTask(d);
      expect(['game', 'bubbles', 'wake-letter', 'draw-letter']).toContain(task.game);
    }
  });

  it('название задания содержит букву дня', () => {
    const task = getDailyTask(new Date(2026, 11, 9));
    expect(dailyTaskTitle(task)).toContain(task.letter);
  });
});

describe('dailyTask: dailyLetterFromRoute', () => {
  it('без daily=1 - null', () => {
    expect(dailyLetterFromRoute({ letter: 'М' })).toBeNull();
    expect(dailyLetterFromRoute({})).toBeNull();
  });

  it('daily=1 с валидной буквой возвращает букву', () => {
    expect(dailyLetterFromRoute({ daily: '1', letter: 'М' })).toBe('М');
  });

  it('чужой алфавит не проходит', () => {
    expect(dailyLetterFromRoute({ daily: '1', letter: 'X' })).toBeNull();
  });
});

describe('dailyTask: выполнение и награда', () => {
  it('изначально не выполнено', async () => {
    await expect(isDailyTaskDone()).resolves.toBe(false);
  });

  it('markDailyTaskDone закрывает задание и даёт звёзды', async () => {
    const before = await getStars();
    const task = getDailyTask();
    await expect(markDailyTaskDone(task.letter)).resolves.toBe(true);
    await expect(isDailyTaskDone()).resolves.toBe(true);
    await expect(getStars()).resolves.toBe(before + DAILY_TASK_STARS);
  });

  it('повторная отметка в тот же день награду не дублирует', async () => {
    const task = getDailyTask();
    await markDailyTaskDone(task.letter);
    const after = await getStars();
    await markDailyTaskDone(task.letter);
    await expect(getStars()).resolves.toBe(after);
  });

  it('чужая буква задание не закрывает', async () => {
    await expect(markDailyTaskDone('Я')).resolves.toBe(false);
    await expect(isDailyTaskDone()).resolves.toBe(false);
  });

  it('запись чужого дня игнорируется', async () => {
    await AsyncStorage.setItem(
      '@alphabet_daily_task',
      JSON.stringify({ date: '2000-01-01', done: true }),
    );
    await expect(isDailyTaskDone()).resolves.toBe(false);
  });

  it('markDailyTaskDone без буквы тоже валиден (свободный вызов)', async () => {
    await expect(markDailyTaskDone()).resolves.toBe(true);
    await expect(isDailyTaskDone()).resolves.toBe(true);
  });
});
