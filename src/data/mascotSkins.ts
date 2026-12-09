/**
 * Скины маскота за прогресс «Пути Буквоши» (2026-12-09).
 *
 * Кадры - позы владельца из assets/images/mascot/ (квадратные 1024×1024,
 * с прозрачностью). В коммите ТОЛЬКО кадры 1/3/7-14 (закреплены волной
 * 2026-12-08); позы 5/16-23 и c2/d1/... на диске есть, но владельцем не
 * закоммичены - как только появятся в git, их добавляют ПРАВКОЙ ОДНОГО
 * массива (репо-конвенция MenuMascot). Пока скин отличается ПОРЯДКОМ
 * проходки (разный «характер» выступления/дыхания) и бейджем-эмодзи.
 *
 * unlockLetters = 0 - базовый скин, доступен сразу.
 */
import { APP_THEME } from '../utils/theme';

export type MascotSkin = {
  id: string;
  title: string;
  /** Сколько букв пути должно быть пройдено. 0 - доступен сразу. */
  unlockLetters: number;
  /** Бейдж «играть!» на маскоте (ребёнок не читает - только эмодзи). */
  emoji: string;
  /** Цвет колец-привета (токены темы). */
  ringColors: string[];
};

/** Порядок поз по скинам - номера файлов из assets/images/mascot/. */
export const MASCOT_SKIN_FRAME_IDS: Record<string, number[]> = {
  // Классика - порядок MenuMascot волны 2026-12-08 (не меняется)
  classic: [1, 3, 7, 8, 9, 10, 11, 12, 13, 14],
  // «Звезда»: бодрый старт с «рабочих» поз
  star: [3, 1, 9, 10, 7, 13, 11, 8, 14, 12],
  // «Корона»: торжественная проходка от 7 к 1
  crown: [7, 8, 9, 10, 11, 12, 13, 14, 3, 1],
  // «Ракета»: обратный ход - финал пути начинается с конца
  rocket: [14, 13, 12, 11, 10, 9, 8, 7, 3, 1],
};

export const MASCOT_SKINS: MascotSkin[] = [
  {
    id: 'classic',
    title: 'Классика',
    unlockLetters: 0,
    emoji: '✨',
    ringColors: [APP_THEME.accentGold, APP_THEME.accentTangerine, APP_THEME.accentYellow],
  },
  {
    id: 'star',
    title: 'Звезда',
    unlockLetters: 10,
    emoji: '🌟',
    ringColors: [APP_THEME.accentGold, APP_THEME.accentYellow, APP_THEME.accentTangerine],
  },
  {
    id: 'crown',
    title: 'Корона',
    unlockLetters: 20,
    emoji: '👑',
    ringColors: [APP_THEME.accentAmber, APP_THEME.accentGold, APP_THEME.accentTangerine],
  },
  {
    id: 'rocket',
    title: 'Ракета',
    unlockLetters: 33,
    emoji: '🚀',
    ringColors: [APP_THEME.accentTangerine, APP_THEME.accentGold, APP_THEME.accentYellow],
  },
];

export function findMascotSkin(id: string): MascotSkin {
  return MASCOT_SKINS.find((s) => s.id === id) ?? MASCOT_SKINS[0];
}

// ─── Кэш активного скина (синхронное чтение для MenuMascot) ──
// Живёт в data-модуле БЕЗ AsyncStorage: MenuMascot не тянет цепочку
// storage (падают его тесты). Наполняют из utils/journey.ts (старт и
// закрытие буквы); экспорт journey.get* сохранён для совместимости.
let activeSkinCache = 'classic';

export function getActiveMascotSkinId(): string {
  return activeSkinCache;
}

export function getActiveMascotSkin(): MascotSkin {
  return findMascotSkin(activeSkinCache);
}

export function setActiveMascotSkinCache(id: string): void {
  activeSkinCache = id;
}
