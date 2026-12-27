import { petJourney } from '../utils/petRewards';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { DRAW_LETTERS } from '../data/drawLetterData';
import {
  MASCOT_SKINS,
  findMascotSkin,
  setActiveMascotSkinCache,
  type MascotSkin,
} from '../data/mascotSkins';
import { fullAlphabetFor } from '../data/gameLetters';
import { getLang } from '../i18n/language';
import { unlockAchievement, addStars } from './storage';
import { scheduleCloudSync } from './cloudSave';

// Синхронный кэш скина живёт в data/mascotSkins.ts (без AsyncStorage) -
// сюда переэкспортируем для совместимости читателей.
export { getActiveMascotSkinId } from '../data/mascotSkins';
// ─── Кампания «33 буквы - 33 остановки» (2026-12-09) ─────
// Карта путешествия: каждая буква = остановка из трёх заданий
// (узнаём → находим в потоке → изображаем). Прогресс - AsyncStorage
// (@alphabet_journey), облако подхватывает автоматически (префикс).
//
// Задания ведут в СУЩЕСТВУЮЩИЕ игры с меткой journey=1 (паттерн
// trainer=1/daily=1): игра после победы зовёт markJourneyTask()
// и возвращается на карту. Только бесплатные игры - премиум-гейт
// не должен закрывать путь. «Нарисуй букву» знает 18 букв, для
// остальных третье задание - «Разбуди букву».
//
// Награды: буква закрыта (все 3 задания) - +3⭐; 10 букв - трофей
// journey_10; 33 буквы - трофей journey_33, +15⭐ и «Диплом» на карте.
// Скины маскота открываются за 10/20/33 букв (data/mascotSkins.ts).

const JOURNEY_KEY = '@alphabet_journey';

/** Бонус за закрытую букву (все три задания). */
export const JOURNEY_LETTER_STARS = 3;
/** Бонус за полный путь (33/33). */
export const JOURNEY_COMPLETE_STARS = 15;

/** Порог трофея «путь начат всерьёз». */
export const JOURNEY_TROPHY_LETTERS = 10;

export type JourneyTaskId = 'find' | 'pop' | 'make';

export type JourneyTask = {
  id: JourneyTaskId;
  emoji: string;
  /** Название задания для ребёнка (родитель читает подсказку). */
  title: (letter: string) => string;
  /** Маршрут задания (игра + параметры). */
  route: (letter: string) => { pathname: string; params: Record<string, string> };
};

function hasDrawStep(letter: string): boolean {
  return DRAW_LETTERS.some((d) => d.letter === letter);
}

/** Три задания остановки. Порядок фиксированный: find → pop → make. */
export function journeyTasksFor(letter: string): JourneyTask[] {
  return [
    {
      id: 'find',
      emoji: '🔍',
      title: (l) => `Найди букву ${l}`,
      route: (l) => ({ pathname: '/game', params: { journey: '1', letter: l, task: 'find' } }),
    },
    {
      id: 'pop',
      emoji: '🫧',
      title: (l) => `Поймай шарики с буквой ${l}`,
      route: (l) => ({ pathname: '/bubbles', params: { journey: '1', letter: l, task: 'pop' } }),
    },
    {
      id: 'make',
      emoji: hasDrawStep(letter) ? '✏️' : '😴',
      title: (l) => (hasDrawStep(letter) ? `Нарисуй букву ${l}` : `Разбуди букву ${l}`),
      route: (l) =>
        hasDrawStep(letter)
          ? { pathname: '/draw-letter', params: { journey: '1', letter: l, task: 'make' } }
          : { pathname: '/wake-letter', params: { journey: '1', letter: l, task: 'make' } },
    },
  ];
}

type JourneyState = {
  /** Выполненные задания по буквам (id задач). */
  tasks: Record<string, string[]>;
  /** Активный скин маскота. */
  skin: string;
};

function defaultState(): JourneyState {
  return { tasks: {}, skin: 'classic' };
}

function normalizeState(data: unknown): JourneyState {
  if (!data || typeof data !== 'object') return defaultState();
  const d = data as Partial<JourneyState>;
  const tasks: Record<string, string[]> = {};
  if (d.tasks && typeof d.tasks === 'object') {
    for (const letter of Object.keys(d.tasks)) {
      const list = d.tasks[letter];
      if (Array.isArray(list)) {
        tasks[letter] = list.filter((t) => t === 'find' || t === 'pop' || t === 'make');
      }
    }
  }
  return { tasks, skin: typeof d.skin === 'string' ? d.skin : 'classic' };
}

export async function loadJourneyState(): Promise<JourneyState> {
  try {
    const raw = await AsyncStorage.getItem(JOURNEY_KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

async function writeState(state: JourneyState): Promise<void> {
  await AsyncStorage.setItem(JOURNEY_KEY, JSON.stringify(state));
  scheduleCloudSync();
}

/** Буква задания из параметров маршрута (валидна в текущей версии RU/EN). */
export function journeyLetterFromRoute(params: {
  journey?: string;
  letter?: string;
}): string | null {
  if (params.journey !== '1') return null;
  const letter = params.letter ?? null;
  return letter && fullAlphabetFor(getLang()).includes(letter) ? letter : null;
}

/** id задания из параметров (невалидный - игнор: экран применит свой дефолт). */
export function journeyTaskIdFromRoute(params: { task?: string }): JourneyTaskId | null {
  return params.task === 'find' || params.task === 'pop' || params.task === 'make'
    ? params.task
    : null;
}

// ─── Кэш активного скина ─────────────────────────────────
// Хранится в data/mascotSkins.ts (MenuMascot не должен тянуть
// AsyncStorage). Здесь только наполнение кэша.

/** Греем кэш при старте приложения (после чтения AsyncStorage/облака). */
export async function warmJourneyCache(): Promise<void> {
  const state = await loadJourneyState();
  setActiveMascotSkinCache(state.skin);
}

/** Сброс кэша (после resetAllProgress). */
export function resetJourneyCache(): void {
  setActiveMascotSkinCache('classic');
}

// ─── Прогресс ────────────────────────────────────────────

/** Сколько букв закрыто (все 3 задания). */
export function journeyCompletedLetters(state: JourneyState): number {
  return Object.keys(state.tasks).filter(
    (letter) => journeyTasksFor(letter).every((t) => state.tasks[letter]?.includes(t.id)),
  ).length;
}

/**
 * Отметить выполненное задание. Возвращает true, если буква этим заданием
 * ЗАКРЫЛАСЬ (были все 3) - экран покажет «остановка пройдена».
 * Награды/скины/трофеи начисляются здесь же, один раз.
 */
export async function markJourneyTask(letter: string, taskId: JourneyTaskId): Promise<boolean> {
  if (!letter) return false;
  const state = await loadJourneyState();
  const done = state.tasks[letter] ?? [];
  if (done.includes(taskId)) return false;
  done.push(taskId);
  state.tasks[letter] = done;

  const completed = journeyCompletedLetters(state);

  const letterDone = journeyTasksFor(letter).every((t) => done.includes(t.id));

  if (letterDone) {
    await addStars(JOURNEY_LETTER_STARS);
  }

  const allDone = completed >= fullAlphabetFor(getLang()).length;

  // Трофеи
  if (completed >= JOURNEY_TROPHY_LETTERS) await unlockAchievement('journey_10');
  if (allDone) {
    await unlockAchievement('journey_33');
    await addStars(JOURNEY_COMPLETE_STARS);
  }

  // Скин: первый доступный по числу закрытых букв, которого ещё нет
  const available = MASCOT_SKINS.filter((s) => s.unlockLetters <= completed);
  const best = available[available.length - 1];
  if (best && best.id !== state.skin) {
    state.skin = best.id;
  }

  await writeState(state);
  // Синхронный кэш скина - сразу (MenuMascot читает при следующем простое)
  setActiveMascotSkinCache(state.skin);

  if (letterDone) petJourney(completed);
  return letterDone;
}

/** Сводка для карты и меню. */
export type JourneySummary = {
  lettersDone: number;
  totalLetters: number;
  /** Последняя незакрытая буква (null - весь путь пройден). */
  nextLetter: string | null;
  skin: MascotSkin;
};

export function journeySummary(state: JourneyState): JourneySummary {
  const alphabet = fullAlphabetFor(getLang());
  const nextLetter =
    alphabet.find((l) => !journeyTasksFor(l).every((t) => state.tasks[l]?.includes(t.id))) ?? null;
  return {
    lettersDone: journeyCompletedLetters(state),
    totalLetters: alphabet.length,
    nextLetter,
    skin: findMascotSkin(state.skin),
  };
}
