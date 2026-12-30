import { COLORING_PAGES } from '../data/coloringData';
import { hasSpotTrainerRound } from '../data/spotItData';
import { WEB_STUDY_VARIANTS } from '../data/studyVariants';
import { getWordAudio } from './letterAudio';
import { shuffle } from './randomize';
import { hasDrawStep, type TrainerStep } from './trainer';

export function trainerSheet(letter: string) {
  return COLORING_PAGES.find(p => p.letter === letter && p.isAvailable && p.image != null && p.title);
}

/** Для Ъ, Ы, Ь выделяем букву внутри слова. У всех примеров есть картинка и запись. */
export function trainerExamples(letter: string) {
  return WEB_STUDY_VARIANTS[letter].filter(({ word, emoji }) =>
    emoji && word.toUpperCase().includes(letter) && getWordAudio(word) != null);
}

/** У каждой буквы есть пробуждение, поиск и слово с пропуском.
 * Для знаков без трафарета и раскраски используем режим «На слух». */
export function trainerPlan(letter: string, previous?: TrainerStep[]): TrainerStep[] {
  const spot = hasSpotTrainerRound(letter);
  const draw = hasDrawStep(letter);
  const paint = !!trainerSheet(letter);
  const hunt: TrainerStep = spot && !previous?.includes('spot') ? 'spot' : 'bubbles';
  const art: TrainerStep = draw && !previous?.includes('draw') ? 'draw' : paint ? 'coloring' : 'listen';
  const plan: TrainerStep[] = ['wake', 'game', hunt, 'missing', art];
  if (!previous) return plan;
  const mixed = shuffle(plan);
  if (mixed[0] === previous[0]) mixed.push(mixed.shift()!);
  return mixed;
}

export function trainerParams(step: TrainerStep, letter: string) {
  return {
    trainer: '1', letter,
    ...(step === 'coloring' ? { id: trainerSheet(letter)?.id } : {}),
    ...(step === 'listen' ? { listen: '1' } : {}),
  };
}
