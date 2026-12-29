import { lightParams, type NightChoice } from './night';
/**
 * Параметры запуска уровней, собранные из настроек игрока.
 *
 * Раньше builder параметров жил внутри menu.tsx, а после переезда
 * настроек в шестерёнку и появления отдельных экранов категорий
 * («Лабиринты букв» / «Лабиринты слов») строить параметры нужно
 * в двух местах - вынесено сюда, чтобы настройки не расходились.
 */

import {
  loadCatSkin,
  loadDifficulty,
  loadDogEnabled,
  loadFreeOrder,
  loadHintsEnabled,
  loadMagnetEnabled,
  loadMazeTheme,
  loadNightChoice,
  loadSniffEnabled,
  loadSyllableMode,
  loadVibration,
  loadVoiceEnabled,
  loadWinterEnabled,
  loadWordGate,
} from './storage';
import type { Difficulty } from './storage';
import type { MazeThemeSetting } from './theme';
import type { CatSkinId } from '../data/catSkins';

export type MazeLaunch = {
  difficulty: Difficulty;
  dog: boolean;
  voice: boolean;
  hints: boolean;
  magnet: boolean;
  theme: MazeThemeSetting;
  sniff: boolean;
  skin: CatSkinId;
  freeOrder: boolean;
  night: NightChoice;
  winter: boolean;
  gate: boolean;
  vibration: boolean;
  syllable: boolean;
};

/**
 * Загрузить все настройки одним пакетом (14 обращений к AsyncStorage -
 * только на входе в фокус экрана, не в рендере).
 */
export async function loadMazeLaunch(): Promise<MazeLaunch> {
  const [
    difficulty,
    dog,
    voice,
    hints,
    magnet,
    theme,
    sniff,
    skin,
    freeOrder,
    night,
    winter,
    gate,
    vibration,
    syllable,
  ] = await Promise.all([
    loadDifficulty(),
    loadDogEnabled(),
    loadVoiceEnabled(),
    loadHintsEnabled(),
    loadMagnetEnabled(),
    loadMazeTheme(),
    loadSniffEnabled(),
    loadCatSkin(),
    loadFreeOrder(),
    loadNightChoice(),
    loadWinterEnabled(),
    loadWordGate(),
    loadVibration(),
    loadSyllableMode(),
  ]);
  return {
    difficulty,
    dog,
    voice,
    hints,
    magnet,
    theme,
    sniff,
    skin,
    freeOrder,
    night,
    winter,
    gate,
    vibration,
    syllable,
  };
}

/** Слагаемые строки запроса для маршрута /maze (порядок полей - как раньше). */
export function mazeParams(l: MazeLaunch): Record<string, string> {
  return {
    difficulty: l.difficulty,
    dog: l.dog ? '1' : '0',
    voice: l.voice ? '1' : '0',
    hints: l.hints ? '1' : '0',
    magnet: l.magnet ? '1' : '0',
    theme: l.theme,
    sniff: l.sniff ? '1' : '0',
    skin: l.skin,
    free: l.freeOrder ? '1' : '0',
    ...lightParams(l.night),
    winter: l.winter ? '1' : '0',
    gate: l.gate ? '1' : '0',
    vibration: l.vibration ? '1' : '0',
    syllable: l.syllable ? '1' : '0',
  };
}

/** Слагаемые строки запроса для маршрута /maze-run. */
export function runParams(l: MazeLaunch): Record<string, string> {
  return {
    dog: l.dog ? '1' : '0',
    voice: l.voice ? '1' : '0',
    vibration: l.vibration ? '1' : '0',
  };
}
