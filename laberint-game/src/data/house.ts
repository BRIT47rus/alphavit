import { STAGES, isStageComplete } from './levels';
import type { PrizeSelection } from './housePrizes';

// Сундук за шесть разных слов мира. У уже игравших детей он готов сразу.
export const TREASURES = ['Подсолнух', 'Грибной фонарик', 'Букет леденцов', 'Планета с кольцом', 'Корона'] as const;
export const WALLS = ['Мята', 'Персик', 'Сирень', 'Ночное небо'] as const;
export const RUGS = ['Малиновый', 'Лесной', 'Морской', 'Медовый'] as const;
export const FURNITURE = [
  { title: 'Книжный шкаф', paws: 0 },
  { title: 'Аквариум', paws: 0 },
  { title: 'Камин', paws: 2 },
  { title: 'Радиола', paws: 4 },
] as const;
export const TOYS = [
  { title: 'Клубочек', secrets: 0 },
  { title: 'Утёнок', secrets: 1 },
  { title: 'Рыбка', secrets: 3 },
  { title: 'Паровозик', secrets: 6 },
] as const;

export type House = PrizeSelection & {
  wall: number;
  rug: number;
  toy: number;
  furniture?: number;
  display: number | null;
  opened: number[];
};

export function waitingChest(completed: ReadonlySet<string>, opened: readonly number[]) {
  return STAGES.find(stage => !opened.includes(stage.index) && isStageComplete(completed, stage.index));
}

/** После сброса или частичного восстановления прогресса не оставляем недоступные предметы. */
export function restoreHouse(value: unknown, completed: ReadonlySet<string>, secrets: number): House {
  const data = (value && typeof value === 'object' ? value : {}) as Partial<House>;
  const opened = STAGES.filter(s => Array.isArray(data.opened) && data.opened.includes(s.index)
    && isStageComplete(completed, s.index)).map(s => s.index);
  const index = (n: unknown, length: number) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < length ? n : 0;
  const toy = index(data.toy, TOYS.length);
  const furniture = index(data.furniture, FURNITURE.length);
  // Проверка доступа выполняется при открытии комнаты после чтения обоих путешествий.
  const choice = (id: unknown) => typeof id === 'number' && Number.isInteger(id) && id >= 0 && id < 5;
  return {
    wall: index(data.wall, WALLS.length),
    rug: index(data.rug, RUGS.length),
    toy: TOYS[toy]!.secrets <= secrets ? toy : 0,
    ...(furniture ? { furniture } : {}),
    ...(choice(data.guest) ? { guest: data.guest } : {}),
    ...(choice(data.panorama) ? { panorama: data.panorama } : {}),
    display: typeof data.display === 'number' && opened.includes(data.display) ? data.display : null,
    opened,
  };
}

/** Открытие и перестановка на тумбочку — одно сохранение. Повторный тап не дублирует приз. */
export function showTreasure(house: House, completed: ReadonlySet<string>, stage: number): House {
  if (!isStageComplete(completed, stage)) return house;
  return {
    ...house,
    display: stage,
    opened: house.opened.includes(stage) ? house.opened : [...house.opened, stage],
  };
}
