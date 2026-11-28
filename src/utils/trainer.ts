import AsyncStorage from '@react-native-async-storage/async-storage';
import { FULL_ALPHABET } from '../data/gameLetters';
import { DRAW_LETTERS } from '../data/drawLetterData';
import { shuffle } from './randomize';

// ─── Тренажёр: раунды «одна буква → несколько мини-игр» ─────────
// Раунд = одна буква: три «Найди букву», один «Шарики» и один «Нарисуй букву»
// в случайном порядке. Игры идут подряд: после «Далее» каждая следующая
// запускается сама, когда предыдущая засчитана. Раунд пройден, если ошибок не
// больше TRAINER_MAX_ERRORS (ошибки «Нарисуй букву» не считаются).
// Пройденная буква выучена и больше не выпадает; непройденная остаётся в пуле.
// Следующая буква хранится в прогрессе (currentLetter) - выход и перезапуск
// её не меняют. Кнопка «Далее» после раунда закрыта (gateOpen = false) до
// видео или оплаты звёздами; подписка открывает её всегда (решает экран).

export type TrainerStep = 'game' | 'bubbles' | 'draw';

const BASE_STEPS: TrainerStep[] = ['game', 'game', 'game', 'bubbles', 'draw'];

/** Заданий в раунде (для экрана: «из N»). */
export const TRAINER_STEPS_PER_ROUND = BASE_STEPS.length;

/** Раунд пройден, если ошибок не больше этого числа. */
export const TRAINER_MAX_ERRORS = 1;

/** Цена открытия «Далее» за звёзды (видео - бесплатно). */
export const TRAINER_ROUND_STARS = 30;

export const TRAINER_STEP_ROUTE: Record<TrainerStep, string> = {
  game: '/game',
  bubbles: '/bubbles',
  draw: '/draw-letter',
};

const TRAINER_KEY = '@alphabet_trainer';

export type TrainerRoundResult = {
  letter: string;
  errors: number;
  passed: boolean;
};

export type TrainerProgress = {
  /** Выученные буквы. */
  mastered: string[];
  /** Буква следующего раунда (null - весь алфавит выучен). */
  currentLetter: string | null;
  /** Кнопка «Далее» открыта (видео, звёзды или первый раунд). */
  gateOpen: boolean;
};

export type TrainerSession = {
  letter: string;
  steps: TrainerStep[];
  /** Индекс текущего шага. */
  index: number;
  /** Текущий шаг сыгран и вернул результат; экран засчитает его при фокусе. */
  stepDone: boolean;
  /** Цепочка идёт сама: после засчитанного шага запускается следующий. */
  running: boolean;
  errors: number;
};

/** Текущий раунд живёт в памяти: мини-игры пишут ошибки сюда через роутер. */
let session: TrainerSession | null = null;

export function getTrainerSession(): TrainerSession | null {
  return session;
}

/** Букву «Нарисуй букву» знает только часть алфавита: для остальных шаг заменяем. */
export function hasDrawStep(letter: string): boolean {
  return DRAW_LETTERS.some((d) => d.letter === letter);
}

export function startTrainerSession(letter: string): TrainerSession {
  const steps: TrainerStep[] = BASE_STEPS.map((step) =>
    step === 'draw' && !hasDrawStep(letter) ? 'game' : step,
  );
  session = { letter, steps: shuffle(steps), index: 0, stepDone: false, running: false, errors: 0 };
  return session;
}

export function setSessionRunning(running: boolean): void {
  if (session) session.running = running;
}

/**
 * Буква тренажёра для игры. Берётся из параметров маршрута на каждом рендере
 * (не фиксируется на монтировании): все три игры получают одну и ту же букву,
 * а если параметры пришли позже - игра перестраивает раунд. Без параметра
 * trainer=1 игра обычная.
 */
export function trainerLetterFromRoute(params: { trainer?: string; letter?: string }): string | null {
  if (params.trainer !== '1') return null;
  const letter = params.letter ?? session?.letter ?? null;
  return letter && FULL_ALPHABET.includes(letter) ? letter : null;
}

/** Ошибка мини-игры в раунде тренажёра (вызывает только игра в режиме тренажёра). */
export function trainerReportError(): void {
  if (session && !session.stepDone) session.errors += 1;
}

/** Шаг сыгран: игра вызывает перед возвратом на экран тренажёра. */
export function trainerFinishStep(): void {
  if (session) session.stepDone = true;
}

/**
 * Засчитывает сыгранный шаг. Возвращает true, если все шаги раунда сыграны.
 * Без засчитанного шага (игру закрыли «Назад») ничего не меняет.
 */
export function trainerAdvance(): boolean {
  if (!session) return false;
  if (session.stepDone) {
    session.stepDone = false;
    session.index += 1;
  }
  return session.index >= session.steps.length;
}

function defaultProgress(): TrainerProgress {
  return { mastered: [], currentLetter: null, gateOpen: true };
}

async function readProgress(): Promise<TrainerProgress> {
  try {
    const raw = await AsyncStorage.getItem(TRAINER_KEY);
    if (!raw) return defaultProgress();
    const data = JSON.parse(raw) as Partial<TrainerProgress>;
    return {
      mastered: Array.isArray(data.mastered) ? data.mastered : [],
      currentLetter: typeof data.currentLetter === 'string' ? data.currentLetter : null,
      gateOpen: data.gateOpen !== false,
    };
  } catch {
    return defaultProgress();
  }
}

async function writeProgress(progress: TrainerProgress): Promise<void> {
  await AsyncStorage.setItem(TRAINER_KEY, JSON.stringify(progress));
}

/** Прогресс; если следующая буква ещё не выбрана - выбирает и сохраняет. */
export async function loadTrainerProgress(): Promise<TrainerProgress> {
  const progress = await readProgress();
  if (progress.currentLetter === null && progress.mastered.length < FULL_ALPHABET.length) {
    const next = { ...progress, currentLetter: pickTrainerLetter(progress.mastered) };
    await writeProgress(next);
    return next;
  }
  return progress;
}

/**
 * Закрывает раунд: выученная буква - в mastered, следующая буква выбрана,
 * «Далее» закрыто до видео или звёзд.
 */
export async function completeTrainerRound(): Promise<TrainerRoundResult | null> {
  if (!session) return null;
  const { letter, errors } = session;
  session = null;
  const passed = errors <= TRAINER_MAX_ERRORS;
  const result: TrainerRoundResult = { letter, errors, passed };
  const progress = await readProgress();
  const mastered =
    passed && !progress.mastered.includes(letter) ? [...progress.mastered, letter] : progress.mastered;
  await writeProgress({
    mastered,
    currentLetter: pickTrainerLetter(mastered, letter),
    gateOpen: false,
  });
  return result;
}

/** Раунд начат: «Далее» снова закрыто до следующего гейта. */
export async function consumeTrainerGate(): Promise<void> {
  const progress = await readProgress();
  await writeProgress({ ...progress, gateOpen: false });
}

/** Видео просмотрено или звёзды уплачены: «Далее» открыто. */
export async function openTrainerGate(): Promise<void> {
  const progress = await readProgress();
  await writeProgress({ ...progress, gateOpen: true });
}

/**
 * Следующая буква: случайная из ещё не выученных; подряд ту же букву не даём,
 * если есть из чего выбрать. null - весь алфавит выучен.
 */
export function pickTrainerLetter(mastered: string[], previous?: string): string | null {
  const pool = FULL_ALPHABET.filter((l) => !mastered.includes(l));
  if (pool.length === 0) return null;
  const candidates = pool.length > 1 && previous ? pool.filter((l) => l !== previous) : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
