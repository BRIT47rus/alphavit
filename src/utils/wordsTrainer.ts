import AsyncStorage from '@react-native-async-storage/async-storage';
import { scheduleCloudSync } from './cloudSave';
import { VOCAB_WORDS, type VocabWord } from '../data/trainerWords';
import { shuffle } from './randomize';

/** Режимы тренажёра: en - ищем английское слово, ru - ищем русское, custom - «Мой список». */
export type TrainerMode = 'en' | 'ru' | 'custom';

/** Направление одной карточки: en - варианты английские, ru - русские. */
export type TrainerDirection = 'en' | 'ru';

export type TrainerCard = {
  word: VocabWord;
  direction: TrainerDirection;
  /** Варианты ответа (включают правильный), перемешаны. */
  options: VocabWord[];
};

/** Карточек в одном раунде (примерно 5–7 по задумке, берём 6). */
export const TRAINER_CARDS_PER_ROUND = 6;
/** Раундов в одной сессии: после последнего - конец игры. */
export const TRAINER_ROUNDS = 5;
/** Вариантов ответа на карточке. */
export const TRAINER_OPTIONS = 3;
/** Минимум слов в «Моём списке», без него играть нельзя. */
export const TRAINER_MIN_CUSTOM = 3;

/** Ключ AsyncStorage: id слов «Моего списка» (JSON-массив). Префикс @alphabet_en_ → попадает в облако. */
export const TRAINER_WORDS_KEY = '@alphabet_en_trainer_words';

export function poolForMode(mode: TrainerMode, selectedIds: readonly string[]): VocabWord[] {
  if (mode !== 'custom') return VOCAB_WORDS;
  const selected = new Set(selectedIds);
  return VOCAB_WORDS.filter((w) => selected.has(w.id));
}

export function directionFor(mode: TrainerMode, rand: () => number = Math.random): TrainerDirection {
  if (mode === 'en') return 'en';
  if (mode === 'ru') return 'ru';
  return rand() < 0.5 ? 'en' : 'ru';
}

/**
 * Карточки одного раунда: случайные слова пула без повторов внутри раунда,
 * для каждой - варианты с правильным ответом. В режиме custom направление
 * каждой карточки выбирается случайно.
 */
export function buildRoundCards(
  pool: readonly VocabWord[],
  mode: TrainerMode,
  rand: () => number = Math.random,
): TrainerCard[] {
  const cardCount = Math.min(TRAINER_CARDS_PER_ROUND, pool.length);
  const optionCount = Math.min(TRAINER_OPTIONS, pool.length);
  return shuffle(pool)
    .slice(0, cardCount)
    .map((word) => {
      const distractors = shuffle(pool.filter((w) => w.id !== word.id)).slice(0, optionCount - 1);
      return {
        word,
        direction: directionFor(mode, rand),
        options: shuffle([word, ...distractors]),
      };
    });
}

export async function loadSelectedWordIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(TRAINER_WORDS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const known = new Set(VOCAB_WORDS.map((w) => w.id));
    return parsed.filter((id): id is string => typeof id === 'string' && known.has(id));
  } catch (e) {
    console.warn('[words-trainer] не удалось прочитать список:', e);
    return [];
  }
}

export async function saveSelectedWordIds(ids: readonly string[]): Promise<void> {
  await AsyncStorage.setItem(TRAINER_WORDS_KEY, JSON.stringify([...ids]));
  scheduleCloudSync();
}
