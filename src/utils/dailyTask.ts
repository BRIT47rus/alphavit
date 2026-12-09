import AsyncStorage from '@react-native-async-storage/async-storage';

import { DRAW_LETTERS } from '../data/drawLetterData';
import { fullAlphabetFor } from '../data/gameLetters';
import { getLang } from '../i18n/language';
import { scheduleCloudSync } from './cloudSave';
import { todayStr } from './gameplayTime';
import { addStars } from './storage';

// ─── Задание дня (2026-12-09) ────────────────────────────
// Одно короткое задание в день: игра дня + «буква дня». Детерминировано
// датой (у всех детей в этот день - одно и то же), формула буквы СОВПАДАЕТ
// с витриной (showcase/src/scripts/daily.js: `LETTERS[dayIndex % 33]`,
// тот же порядок алфавита) - «буква дня» на сайте и в игре одна.
//
// Прогресс: `@alphabet_daily_task` = { date: 'YYYY-MM-DD', done: true };
// запись чужого дня игнорируется. Награда - DAILY_TASK_STARS звёзд.
//
// В ротации только БЕСПЛАТНЫЕ игры: премиум-гейт не должен закрывать
// задание дня (решение волны 2). «Нарисуй букву» знает 18 букв - для
// остальных задание заменяется «Найди буквой» (как шаг тренажёра).

const DAILY_TASK_KEY = '@alphabet_daily_task';

/** Награда за выполненное задание дня (поверх обычных звёзд игры). */
export const DAILY_TASK_STARS = 2;

const TASK_GAMES = ['game', 'bubbles', 'wake-letter', 'draw-letter'] as const;

export type DailyTaskGame = (typeof TASK_GAMES)[number];

export type DailyTask = {
  /** Буква дня (та же, что «буква дня» на витрине). */
  letter: string;
  /** Игра, в которой выполняется задание. */
  game: DailyTaskGame;
};

/** Стабильный индекс дня (UTC-полночь) - та же формула, что на витрине. */
export function dayIndex(d: Date = new Date()): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

/** Задание дня: буква = RU-алфавит[день % 33], игра = ротация из 4 бесплатных. */
export function getDailyTask(d: Date = new Date()): DailyTask {
  const idx = dayIndex(d);
  const letter = fullAlphabetFor('ru')[idx % 33];
  let game = TASK_GAMES[idx % TASK_GAMES.length];
  if (game === 'draw-letter' && !DRAW_LETTERS.some((d0) => d0.letter === letter)) {
    game = 'game';
  }
  return { letter, game };
}

/** Название задания для ребёнка (карточка модалки/подтверждения). */
export function dailyTaskTitle(task: DailyTask = getDailyTask()): string {
  switch (task.game) {
    case 'game':
      return `Найди букву ${task.letter}`;
    case 'bubbles':
      return `Шарики: буква ${task.letter}`;
    case 'wake-letter':
      return `Разбуди букву ${task.letter}`;
    case 'draw-letter':
      return `Нарисуй букву ${task.letter}`;
  }
}

/** Куда идти за заданием: игра дня с меткой daily=1 и буквой дня. */
export function dailyTaskRoute(task: DailyTask = getDailyTask()):
  | { pathname: '/game'; params: { daily: string; letter: string } }
  | { pathname: '/bubbles'; params: { daily: string; letter: string } }
  | { pathname: '/wake-letter'; params: { daily: string; letter: string } }
  | { pathname: '/draw-letter'; params: { daily: string; letter: string } } {
  switch (task.game) {
    case 'bubbles':
      return { pathname: '/bubbles', params: { daily: '1', letter: task.letter } };
    case 'wake-letter':
      return { pathname: '/wake-letter', params: { daily: '1', letter: task.letter } };
    case 'draw-letter':
      return { pathname: '/draw-letter', params: { daily: '1', letter: task.letter } };
    case 'game':
      return { pathname: '/game', params: { daily: '1', letter: task.letter } };
  }
}

/**
 * Буква задания дня из параметров маршрута (паттерн `trainerLetterFromRoute`).
 * Буква чужой версии (ссылка открыта на EN-сборке) не проходит: игра остаётся
 * обычной, а карточка задания дня в EN-меню всё равно скрыта.
 */
export function dailyLetterFromRoute(params: {
  daily?: string;
  letter?: string;
}): string | null {
  if (params.daily !== '1') return null;
  const letter = params.letter ?? null;
  return letter && fullAlphabetFor(getLang()).includes(letter) ? letter : null;
}

type DailyTaskState = { date: string; done: boolean };

async function readState(): Promise<DailyTaskState> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_TASK_KEY);
    if (!raw) return { date: '', done: false };
    const data = JSON.parse(raw) as Partial<DailyTaskState>;
    return {
      date: typeof data.date === 'string' ? data.date : '',
      done: data.done === true,
    };
  } catch {
    return { date: '', done: false };
  }
}

/** Задание дня уже выполнено СЕГОДНЯ (запись чужого дня не считается). */
export async function isDailyTaskDone(d: Date = new Date()): Promise<boolean> {
  const state = await readState();
  return state.date === todayStr() && state.done;
}

/**
 * Задание выполнено (вызывают игры в режиме daily=1 на победной ветке).
 * Буква, если передана, обязана совпасть с буквой дня - чужой раунд не
 * закрывает задание. Повторный вызов в тот же день награду не дублирует.
 */
export async function markDailyTaskDone(letter?: string): Promise<boolean> {
  const task = getDailyTask();
  if (letter && letter !== task.letter) return false;
  const today = todayStr();
  const state = await readState();
  if (state.date === today && state.done) return true;
  await AsyncStorage.setItem(DAILY_TASK_KEY, JSON.stringify({ date: today, done: true }));
  await addStars(DAILY_TASK_STARS);
  scheduleCloudSync();
  return true;
}
