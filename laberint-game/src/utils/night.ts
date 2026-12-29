import type { Cell, Point } from './mazeEngine';

export type NightChoice = 'auto' | 'day' | 'night';
export const NIGHT_CHANCE = 0.25;

/** Старый переключатель имел только значения 1 и 0. Отсутствие настройки
 * означает, что родители ещё не выбирали постоянное время суток. */
export function nightChoice(value?: string | null): NightChoice {
  if (value === '1' || value === 'night') return 'night';
  if (value === '0' || value === 'day') return 'day';
  return 'auto';
}

let lastPlayedWasNight = false;

export function rememberLight(night: boolean) {
  lastPlayedWasNight = night;
}

/** Выбор выполняется в обработчике перехода. Повтор, пауза, поворот экрана
 * и возврат из рекламы продолжают уже выбранный раунд. */
export function lightParams(choice: NightChoice, once = false, draw = Math.random) {
  const night = once || choice === 'night' ||
    (choice === 'auto' && !lastPlayedWasNight && draw() < NIGHT_CHANCE);
  return { cycle: choice, night: night ? '1' : '0' };
}

export const FLASH_RADIUS = 2.4;
export function nearLamp(cat: Point, lamp: Cell, radius = FLASH_RADIUS) {
  return Math.hypot(cat.x - lamp.x - 0.5, cat.y - lamp.y - 0.5) <= radius;
}
