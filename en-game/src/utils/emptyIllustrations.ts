/**
 * Иллюстрации пустых стейтов (assets/images/empty/).
 * Пути - по фактическому содержимому папки (ls 2026-11-06): четыре файла
 * без номерных вариантов, поэтому каждый пул - один asset-модуль.
 *
 * Применение: pickVariant в useState-инициализаторе - при каждом заходе
 * на экран фиксируется выбор (сейчас пул из одного элемента, но когда
 * владелец доложит варианты - код менять не придётся).
 */

export const EMPTY = {
  trophies: require('../../assets/images/empty/empty-trophies.webp') as number,
  album: require('../../assets/images/empty/empty-album.webp') as number,
  records: require('../../assets/images/empty/empty-records.webp') as number,
  search: require('../../assets/images/empty/empty-search.webp') as number,
} as const;

export const EMPTY_AVAILABLE = {
  trophies: true,
  album: true,
  records: true,
  search: true,
} as const;
