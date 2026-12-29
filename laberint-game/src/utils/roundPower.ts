import type { Cell } from './mazeEngine';

export const powers = {
  magnet: { label: 'Магнит', hint: 'Тянет буквы по прямой', ms: 8500 },
  cloak: { label: 'Тень', hint: 'Пёсик не видит кота', ms: 6500 },
  clock: { label: 'Время', hint: 'Пёсик бежит медленнее', ms: 8000 },
  echo: { label: 'След', hint: 'Пёсик бежит за двойником', ms: 7400 },
  wings: { label: 'Крылья', hint: 'Ещё два прыжка через стены', ms: 0 },
} as const;
export type Power = keyof typeof powers;
export const availablePowers = (dog: boolean): Power[] =>
  dog ? ['magnet', 'cloak', 'clock', 'echo'] : ['magnet', 'wings'];

export type Cast = { id: Power; left: number; track: Cell[] };
/** Двойник бежит по уже знакомым клеткам, затем ждёт в начале следа. */
export function echoCell(cast: Cast) {
  if (cast.id !== 'echo' || cast.left <= 0) return null;
  const step = Math.floor((powers.echo.ms - cast.left) / 550);
  return cast.track[Math.min(step, cast.track.length - 1)] ?? null;
}

export function hearJump(landing: Cell, dog: Cell, range: number, cover: boolean) {
  return !cover && Math.hypot(landing.x - dog.x, landing.y - dog.y) <= range;
}
