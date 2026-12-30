import AsyncStorage from '@react-native-async-storage/async-storage';
import { scheduleCloudSync } from './cloudSave';
import { fullAlphabetFor } from '../data/gameLetters';
import { getLang } from '../i18n/language';
import { DRAW_LETTERS } from '../data/drawLetterData';
import { shuffle } from './randomize';
import { continueTrainerVoice } from './firstGesture';

// ─── Тренажёр: раунды «одна буква → несколько мини-игр» ─────────
// На русском вебе план подбирается для буквы в trainerPlan.ts.
// Базовый раунд других версий: два «Найди букву», «Разбуди букву» (шаг-передышка,
// запрос владельца 2026-12-07 - ошибок не пишет, буква озвучена именем и
// словом), один «Шарики» и один «Нарисуй букву» в случайном порядке. Игры
// идут подряд: после «Далее» каждая следующая
// запускается сама, когда предыдущая засчитана. Раунд пройден, если ошибок не
// больше TRAINER_MAX_ERRORS (ошибки «Нарисуй букву» не считаются).
// Пройденная буква выучена и больше не выпадает; непройденная остаётся в пуле.
// Алфавит - по выбранной версии (RU 33 / EN 26), прогресс каждого языка
// ведётся отдельно (2026-12-05). Раньше буквы были прибиты к русскому набору:
// после перехода РУ→EN тренажёр передавал английским «Найди букву»/«Шарикам»/
// «Нарисуй букву» русскую букву - и в раунде оставалась она одна.
// Следующая буква хранится в прогрессе (currentLetter) - выход и перезапуск
// её не меняют. Кнопка «Далее» после раунда закрыта (gateOpen = false) до
// видео или оплаты звёздами; подписка открывает её всегда (решает экран).

export type TrainerStep = 'game' | 'bubbles' | 'draw' | 'wake' | 'missing' | 'spot' | 'coloring' | 'listen';

const BASE_STEPS: TrainerStep[] = ['game', 'game', 'wake', 'bubbles', 'draw'];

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
  wake: '/wake-letter',
  missing: '/missing-letter',
  spot: '/spot-it',
  coloring: '/coloring-canvas',
  listen: '/game',
};

const TRAINER_KEY = '@alphabet_trainer';

/** Алфавит текущей версии (RU 33 / EN 26) - вся логика ниже язык-осознана. */
function activeAlphabet(): string[] {
  return fullAlphabetFor(getLang());
}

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
  // Сменили версию алфавита - цепочка чужой буквы не продолжается (2026-12-05):
  // сессия живёт в памяти, и без проверки пережила бы переключение языка.
  if (session && !activeAlphabet().includes(session.letter)) session = null;
  return session;
}

/** Букву «Нарисуй букву» знает только часть русского набора: для остальных
 *  букв (и для всех EN-букв) шаг заменяем на «Найди букву». */
export function hasDrawStep(letter: string): boolean {
  return DRAW_LETTERS.some((d) => d.letter === letter);
}

export function startTrainerSession(letter: string, plan?: TrainerStep[]): TrainerSession {
  const steps: TrainerStep[] = plan ? [...plan] : shuffle(BASE_STEPS.map((step) =>
    step === 'draw' && !hasDrawStep(letter) ? 'game' : step,
  ));
  session = { letter, steps, index: 0, stepDone: false, running: false, errors: 0 };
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
  // Буква чужой версии (ссылка/сессия тренажёра до смены языка) не проходит:
  // игра остаётся в обычном режиме со своим алфавитом (регресс 2026-12-05).
  return letter && activeAlphabet().includes(letter) ? letter : null;
}

/** Ошибка мини-игры в раунде тренажёра (вызывает только игра в режиме тренажёра). */
export function trainerReportError(): void {
  if (session?.running && !session.stepDone) session.errors += 1;
}

/** Шаг сыгран: игра вызывает перед возвратом на экран тренажёра. */
export function trainerFinishStep(): void {
  if (!session?.running || session.stepDone) return;
  session.stepDone = true;
  if (getLang() === 'ru') continueTrainerVoice(TRAINER_STEP_ROUTE[session.steps[session.index]], '/trainer');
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

/** Хранилище: прогресс каждого языка - своя запись (2026-12-05). */
type TrainerStore = { ru: TrainerProgress; en: TrainerProgress };

function normalizeProgress(data: unknown): TrainerProgress {
  if (!data || typeof data !== 'object') return defaultProgress();
  const d = data as Partial<TrainerProgress>;
  return {
    mastered: Array.isArray(d.mastered) ? d.mastered : [],
    currentLetter: typeof d.currentLetter === 'string' ? d.currentLetter : null,
    gateOpen: d.gateOpen !== false,
  };
}

async function readStore(): Promise<TrainerStore> {
  try {
    const raw = await AsyncStorage.getItem(TRAINER_KEY);
    if (!raw) return { ru: defaultProgress(), en: defaultProgress() };
    const data: unknown = JSON.parse(raw);
    // Формат до 2026-12-05 - плоская запись: тренажёр был только русским,
    // считаем её прогрессом русского языка.
    const flat = data as Partial<TrainerProgress>;
    if (Array.isArray(flat.mastered) || typeof flat.currentLetter === 'string') {
      return { ru: normalizeProgress(data), en: defaultProgress() };
    }
    const store = data as Partial<TrainerStore>;
    return { ru: normalizeProgress(store.ru), en: normalizeProgress(store.en) };
  } catch {
    return { ru: defaultProgress(), en: defaultProgress() };
  }
}

async function readProgress(): Promise<TrainerProgress> {
  return (await readStore())[getLang()];
}

async function writeProgress(progress: TrainerProgress): Promise<void> {
  // Пишем только запись текущего языка - чужая не затирается.
  const store = await readStore();
  store[getLang()] = progress;
  await AsyncStorage.setItem(TRAINER_KEY, JSON.stringify(store));
  scheduleCloudSync();
}

/** Прогресс; если следующая буква ещё не выбрана - выбирает и сохраняет. */
export async function loadTrainerProgress(): Promise<TrainerProgress> {
  const progress = await readProgress();
  if (progress.currentLetter === null && progress.mastered.length < activeAlphabet().length) {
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

/** Сохраняем выбранную букву вместе с началом раунда. */
export async function consumeTrainerGate(letter?: string): Promise<void> {
  const progress = await readProgress();
  await writeProgress({ ...progress, currentLetter: letter ?? progress.currentLetter, gateOpen: false });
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
  const pool = activeAlphabet().filter((l) => !mastered.includes(l));
  if (pool.length === 0) return null;
  const candidates = pool.length > 1 && previous ? pool.filter((l) => l !== previous) : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
