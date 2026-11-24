/**
 * Постеры событийных видео (EN-версия, 2026-11-23).
 *
 * EN: буквенных видео (и их 33 постеров) нет — mp4 русских букв в копию
 * не включены; VIDEO_MAP пуст, study рисует клетки без видео. Здесь
 * остаются только 5 событийных постеров (реакции game/missing-letter,
 * magik match3, wink trace-letter, welcome study) — файлы живут в
 * assets/images/events/posters/.
 */

export const VIDEO_POSTERS: Record<string, number> = {
  'hello-video': require('../../assets/images/events/posters/hello-video.webp'),
  magik: require('../../assets/images/events/posters/magik.webp'),
  success: require('../../assets/images/events/posters/success.webp'),
  sad: require('../../assets/images/events/posters/sad.webp'),
  wink: require('../../assets/images/events/posters/wink.webp'),
};

/**
 * Постер буквенного видео по букве. EN-версия: буквенных видео нет —
 * всегда undefined (вызовы LetterCell стоят под `showVideo`, который
 * при пустом VIDEO_MAP не срабатывает).
 */
export function posterForLetter(_letter: string): number | undefined {
  return undefined;
}

// ─── Событийные: удобные алиасы для экранов ──────────────────────────
export const EVENT_POSTERS = {
  welcome: VIDEO_POSTERS['hello-video'], // study — приветственное
  magik: VIDEO_POSTERS.magik, // match3 — приветственное
  success: VIDEO_POSTERS.success, // реакции в game и missing-letter
  sad: VIDEO_POSTERS.sad,
  wink: VIDEO_POSTERS.wink, // trace-letter
};
