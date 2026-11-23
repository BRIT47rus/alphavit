/**
 * Праздничные картинки (assets/images/celebration/).
 * Пути - по фактическому содержимому папки (ls 2026-11-06): имена файлов
 * оканчиваются на -bg, нумерация начинается с безномерного файла
 * (celebrate-winner-star-bg.webp - первый вариант, -2 - второй).
 *
 * Применение: pickVariant в useState-инициализаторе CelebrateIcon -
 * каждый показ модалки победы берёт случайный вариант из пула.
 */

export const CELEBRATION = {
  star: [
    require('../../assets/images/celebration/celebrate-winner-star-bg.webp'),
    require('../../assets/images/celebration/celebrate-winner-star-2-bg.webp'),
  ] as number[],
  medal: require('../../assets/images/celebration/celebrate-gold-medal-bg.webp') as number,
  popper: [
    require('../../assets/images/celebration/celebrate-party-popper-1-bg.webp'),
    require('../../assets/images/celebration/celebrate-party-popper-2-bg.webp'),
    require('../../assets/images/celebration/celebrate-party-popper-3-bg.webp'),
    require('../../assets/images/celebration/celebrate-party-popper-4-bg.webp'),
  ] as number[],
  fireworks: [
    require('../../assets/images/celebration/celebrate-fireworks-1-bg.webp'),
    require('../../assets/images/celebration/celebrate-fireworks-2-bg.webp'),
    require('../../assets/images/celebration/celebrate-fireworks-3-bg.webp'),
    require('../../assets/images/celebration/celebrate-fireworks-4-bg.webp'),
    require('../../assets/images/celebration/celebrate-fireworks-5-bg.webp'),
  ] as number[],
} as const;

export const CELEBRATION_AVAILABLE = {
  star: true,
  medal: true,
  popper: true,
  fireworks: true,
} as const;
