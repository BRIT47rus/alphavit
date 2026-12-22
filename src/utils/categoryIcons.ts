/**
 * Иконки категорий главного меню (assets/images/logos/category-*.webp).
 * Появились в папке logos/webp как webp-копии print-исходников (один и тот же
 * арт, jpg-файл в ~3 раза тяжелее) - картинки берутся отсюда.
 *
 * Применение: pickPrimary (первый вариант) в CategoryButton - стабильная
 * картинка карточки, она не прыгает между рендерами (вариантов нет,
 * поэтому pickPrimary = pickVariant, но правило тут едино).
 */

export const CATEGORY_ICONS = {
  study: require('../../assets/images/logos/category-study.webp') as number,
  play: require('../../assets/images/logos/category-play.webp') as number,
  read: require('../../assets/images/logos/category-read.webp') as number,
  trophies: require('../../assets/images/logos/category-trophies.webp') as number,
  // «Логопедия и игры с буквами» (2026-12-22): обложка «Домашних заданий
  // от логопеда» с витрины (showcase og-thumbs/dz.webp).
  logopediya: require('../../assets/images/logos/category-logopediya.webp') as number,
} as const;

export const CATEGORY_ICONS_AVAILABLE = {
  study: true,
  play: true,
  read: true,
  trophies: true,
  logopediya: true,
} as const;
