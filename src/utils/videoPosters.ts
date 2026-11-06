/**
 * Постеры буквенных и событийных видео (Task «Долгая загрузка медиа», 2026-11-06).
 *
 * Файлы сгенерированы scripts/gen-video-posters.js (первый кадр ffmpeg):
 *   - assets/videos/posters/<slug>.webp (33 буквенных)
 *   - assets/images/events/posters/<slug>.webp (5 событийных)
 *
 * Зачем: expo-video ~57.0.5 не поддерживает постер — VideoView до readyToPlay
 * рисует чёрный прямоугольник. Компонент VideoWithPoster кладёт постер
 * поверх видео и снимает его по statusChange → readyToPlay; при ошибке
 * загрузки видео постер остаётся (без чёрного экрана).
 *
 * Slug'и и порядок — ровно как VIDEO_MAP (src/data/alphabet.ts) и require()
 * событийных видео в экранах. Регенерация карты — руками + скриптом.
 */

// ─── Буквенные видео (slug = имя mp4 в assets/videos/) ───────────────
export const VIDEO_POSTERS: Record<string, number> = {
  // буквы (33) — slug'и из VIDEO_MAP
  a: require('../../assets/videos/posters/a.webp'),
  b: require('../../assets/videos/posters/b.webp'),
  v: require('../../assets/videos/posters/v.webp'),
  g: require('../../assets/videos/posters/g.webp'),
  d: require('../../assets/videos/posters/d.webp'),
  e: require('../../assets/videos/posters/e.webp'),
  yo: require('../../assets/videos/posters/yo.webp'),
  je: require('../../assets/videos/posters/je.webp'),
  z: require('../../assets/videos/posters/z.webp'),
  i: require('../../assets/videos/posters/i.webp'),
  yi: require('../../assets/videos/posters/yi.webp'),
  k: require('../../assets/videos/posters/k.webp'),
  l: require('../../assets/videos/posters/l.webp'),
  m: require('../../assets/videos/posters/m.webp'),
  n: require('../../assets/videos/posters/n.webp'),
  o: require('../../assets/videos/posters/o.webp'),
  p: require('../../assets/videos/posters/p.webp'),
  r: require('../../assets/videos/posters/r.webp'),
  c: require('../../assets/videos/posters/c.webp'),
  t: require('../../assets/videos/posters/t.webp'),
  u: require('../../assets/videos/posters/u.webp'),
  f: require('../../assets/videos/posters/f.webp'),
  h: require('../../assets/videos/posters/h.webp'),
  ce: require('../../assets/videos/posters/ce.webp'),
  che: require('../../assets/videos/posters/che.webp'),
  she: require('../../assets/videos/posters/she.webp'),
  cha: require('../../assets/videos/posters/cha.webp'),
  tv: require('../../assets/videos/posters/tv.webp'),
  ui: require('../../assets/videos/posters/ui.webp'),
  mya: require('../../assets/videos/posters/mya.webp'),
  yeu: require('../../assets/videos/posters/yeu.webp'),
  yooo: require('../../assets/videos/posters/yooo.webp'),
  ya: require('../../assets/videos/posters/ya.webp'),

  // события — те же require(), что в экранах (hello-video — welcome study,
  // magik — match3, success/sad — реакции game/missing-letter, wink — trace-letter)
  'hello-video': require('../../assets/images/events/posters/hello-video.webp'),
  magik: require('../../assets/images/events/posters/magik.webp'),
  success: require('../../assets/images/events/posters/success.webp'),
  sad: require('../../assets/images/events/posters/sad.webp'),
  wink: require('../../assets/images/events/posters/wink.webp'),
};

/** Буква (ключ VIDEO_MAP) → slug файла в assets/videos/ — зеркало VIDEO_MAP. */
const LETTER_KEY_TO_VIDEO_SLUG: Record<string, string> = {
  А: 'a', Б: 'b', В: 'v', Г: 'g', Д: 'd', Е: 'e', Ё: 'yo', Ж: 'je',
  З: 'z', И: 'i', Й: 'yi', К: 'k', Л: 'l', М: 'm', Н: 'n', О: 'o',
  П: 'p', Р: 'r', С: 'c', Т: 't', У: 'u', Ф: 'f', Х: 'h', Ц: 'ce',
  Ч: 'che', Ш: 'she', Щ: 'cha', Ъ: 'tv', Ы: 'ui', Ь: 'mya',
  Э: 'yeu', Ю: 'yooo', Я: 'ya',
};

/** Постер буквенного видео по букве (или undefined — карты нет). */
export function posterForLetter(letter: string): number | undefined {
  return VIDEO_POSTERS[LETTER_KEY_TO_VIDEO_SLUG[letter]];
}

// ─── Событийные: удобные алиасы для экранов ──────────────────────────
export const EVENT_POSTERS = {
  welcome: VIDEO_POSTERS['hello-video'], // study — приветственное
  magik: VIDEO_POSTERS.magik, // match3 — приветственное
  success: VIDEO_POSTERS.success, // реакции в game и missing-letter
  sad: VIDEO_POSTERS.sad,
  wink: VIDEO_POSTERS.wink, // trace-letter
};
