/**
 * Фоновые иллюстрации главного экрана (assets/images/background/).
 * Некоторые элементы имеют несколько вариантов - выбираются случайно
 * при монтировании HomeScreen (см. pickVariant в BackgroundDecor).
 *
 * Пути - по фактическому содержимому папки (ls 2026-11-06): единственный
 * файл радуги называется bg-rainbow-1.webp, файлы не переименовываем.
 */

export const MENU_DECOR = {
  cloud: [
    require('../../assets/images/background/bg-cloud-1.webp'),
    require('../../assets/images/background/bg-cloud-2.webp'),
  ] as number[],
  sun: require('../../assets/images/background/bg-sun.webp') as number,
  stars: [
    require('../../assets/images/background/bg-stars-cluster-1.webp'),
    require('../../assets/images/background/bg-stars-cluster-2.webp'),
  ] as number[],
  rainbow: require('../../assets/images/background/bg-rainbow-1.webp') as number,
} as const;

export const MENU_DECOR_AVAILABLE = {
  cloud: true,
  sun: true,
  stars: true,
  rainbow: true,
} as const;
