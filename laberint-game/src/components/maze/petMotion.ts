import { useEffect, useState } from 'react';
import type { Landscape } from '../../data/gameArt';

export type PetCue = 'wash' | 'yawn' | 'stretch' | 'notice' | 'scratch' | 'fetch' | 'treat';

/** Длительность показа на поле. В пробуждении всего 900 мс. */
export const POSE_MS = { wash: 2200, yawn: 1640, stretch: 1630, notice: 460, scratch: 860 } as const;

const quietMoments = [
  { cue: 'wash', wait: 2300 },
  { cue: 'yawn', wait: 2700 },
  { cue: 'stretch', wait: 1300 },
] as const;

/** Только у игрового котёнка. Один таймер на смену позы. Движение,
 * появление щенка и пауза сразу возвращают управление обычному спрайту. */
export function useKittenMoment(mode: 'quiet' | 'watch' | 'busy') {
  const [previous, setPrevious] = useState(mode);
  const [pose, setPose] = useState<typeof quietMoments[number]['cue'] | 'notice' | undefined>(mode === 'watch' ? 'notice' : undefined);
  // При смене режима первый кадр сразу показывает нужную позу.
  if (previous !== mode) {
    setPrevious(mode);
    setPose(mode === 'watch' ? 'notice' : undefined);
  }
  useEffect(() => {
    if (mode === 'busy') return;
    let timer: ReturnType<typeof setTimeout>;
    function waitFor(index: number) {
      const { cue, wait } = quietMoments[index]!;
      timer = setTimeout(() => {
        setPose(cue);
        timer = setTimeout(() => {
          setPose(undefined);
          waitFor((index + 1) % quietMoments.length);
        }, POSE_MS[cue]);
      }, wait);
    }
    if (mode === 'watch') {
      timer = setTimeout(() => setPose(undefined), POSE_MS.notice);
    } else {
      waitFor(0);
    }
    return () => clearTimeout(timer);
  }, [mode]);
  return pose;
}

// Характер меняет только позу: длина полушага, темп и глубина обнюхивания,
// наклон головы, взмах хвоста и подпрыгивание в долях высоты фигурки.
export const PUPPY_MOTION = {
  meadow: { stepMs: 260, sniffMs: 240, dip: 0.11, lean: 4, wag: 24, bounce: 0.032 },
  forest: { stepMs: 280, sniffMs: 285, dip: 0.16, lean: 7, wag: 14, bounce: 0.019 },
  candy:  { stepMs: 215, sniffMs: 190, dip: 0.09, lean: 6, wag: 31, bounce: 0.055 },
  space:  { stepMs: 305, sniffMs: 320, dip: 0.07, lean: 10, wag: 17, bounce: 0.045 },
  castle: { stepMs: 270, sniffMs: 265, dip: 0.08, lean: 2, wag: 11, bounce: 0.016 },
  winter: { stepMs: 245, sniffMs: 225, dip: 0.13, lean: 5, wag: 21, bounce: 0.027 },
} as const satisfies Record<Landscape, {
  stepMs: number; sniffMs: number; dip: number; lean: number; wag: number; bounce: number;
}>;
