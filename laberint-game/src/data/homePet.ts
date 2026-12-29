export const LIGHTS = ['Утро', 'День', 'Вечер', 'Ночь'] as const;
export type Light = (typeof LIGHTS)[number];

export function localLight(hour: number): Light {
  if (hour < 6 || hour >= 21) return 'Ночь';
  if (hour < 10) return 'Утро';
  return hour < 18 ? 'День' : 'Вечер';
}
export function nextLight(light: Light): Light {
  return LIGHTS[(LIGHTS.indexOf(light) + 1) % LIGHTS.length]!;
}

export type Activity = 'idle' | 'feed' | 'play' | 'pet' | 'sleep' | 'wake' | 'shelf' | 'window';
type Pose = 'idle' | 'walk' | 'sniff' | 'happy' | 'rest';
export type Moment = {
  pose: Pose;
  place: -1 | 0 | 1; // Тумбочка, центр ковра или игрушка.
  ms: number;
  cue?: 'bite' | 'empty' | 'heart' | 'toy' | 'star' | 'moon' | 'look';
};
const center: Moment = { pose: 'idle', place: 0, ms: 0 };
const back: Moment = { pose: 'walk', place: 0, ms: 940 };

// Последний кадр без таймера. Сон и покой заканчиваются только по событию.
// Все сцены можно прервать прикосновением, нет голода и обязательных ожиданий.
const plans: Record<Activity, readonly Moment[]> = {
  idle: [center],
  sleep: [{ pose: 'rest', place: 0, ms: 0, cue: 'moon' }],
  wake: [{ pose: 'idle', place: 0, ms: 680, cue: 'look' }, { pose: 'happy', place: 0, ms: 900, cue: 'heart' }, center],
  pet: [{ pose: 'happy', place: 0, ms: 1550, cue: 'heart' }, center],
  feed: [{ pose: 'sniff', place: 0, ms: 1550, cue: 'bite' },
    { pose: 'happy', place: 0, ms: 1050, cue: 'empty' }, center],
  play: [{ pose: 'walk', place: 1, ms: 750 }, { pose: 'sniff', place: 1, ms: 420 },
    { pose: 'happy', place: 1, ms: 1950, cue: 'toy' }, back, center],
  shelf: [{ pose: 'walk', place: -1, ms: 980 }, { pose: 'sniff', place: -1, ms: 1600, cue: 'star' }, back, center],
  window: [{ pose: 'idle', place: 0, ms: 1750, cue: 'look' }, center],
};

export function petMoments(action: Activity, reduced: boolean) {
  const plan = plans[action];
  return reduced ? plan.filter(step => step.pose !== 'walk' && (action !== 'play' || step.pose !== 'sniff')) : plan;
}

/** Питомец сам осматривает комнату. К вечеру чаще смотрит на луну. */
export function idleVisit(light: Light, visit: number): Activity {
  return light === 'Ночь'
    ? (['window', 'shelf', 'window', 'play'] as const)[visit % 4]!
    : (['play', 'shelf', 'window'] as const)[visit % 3]!;
}
