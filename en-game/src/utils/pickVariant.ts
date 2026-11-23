/**
 * Выбор варианта картинки для пулов из `*_ICONS`/словарей ассетов.
 *
 * Пул задаётся asset-модулём (`require(...)`, тип `number`) или их массивом
 * (`number[]`, когда у элемента есть несколько вариантов файлов вида
 * `weather-drop-1.webp` … `weather-drop-2.webp`).
 *
 * Правила применения по каждой группе хранятся рядом с пулом:
 * — Погодные частицы: `pickVariant(pool)` — на каждую каплю/снежинку свой
 *   вариант, поле выглядит живым.
 * — Праздничные картинки: `pickVariant(pool)` в useState-инициализаторе —
 *   каждый показ модалки победы берёт новый вариант.
 * — Пустые стейты: `pickVariant(pool)` в useState-инициализаторе — при каждом
 *   заходе на экран новый вариант.
 * — UI-иконки шапки: `pickPrimary(pool)` (первый) — кнопка не «прыгает».
 * — Фоновый декор: `pickVariant(pool)` в useState-инициализаторе —
 *   при монтировании экрана.
 */
export function pickVariant(pool: number | number[]): number {
  if (Array.isArray(pool)) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return pool;
}

/** Первый вариант — для стабильных UI-иконок (кнопка не должна «прыгать»). */
export function pickPrimary(pool: number | number[]): number {
  return Array.isArray(pool) ? pool[0] : pool;
}
