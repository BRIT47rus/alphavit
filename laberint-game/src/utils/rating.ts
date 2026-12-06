/**
 * Рейтинг уровня «Лабиринты» ★1–4 по итогам прохождения.
 *
 * Правила подобраны под ребёнка 2–7 лет: важнее простота и прощение,
 * чем строгий счёт.
 *  - 4★ — дошёл до звезды, ни разу не пойман, не пользовался «Путём»
 *    и уложился в норматив времени (золотая звезда);
 *  - 3★ — дошёл до звезды, ни разу не пойман и не пользовался «Путём»;
 *  - 2★ — пойман максимум один раз ИЛИ пользовался подсказкой пути;
 *  - 1★ — дошёл любой ценой (две и более поимки).
 *
 * «Прыжок» и «Кость» — игровые инструменты, на рейтинг не влияют.
 * `parSeconds` — норматив времени для уровня (секунды). Если `0` —
 * время не учитывается, максимум 3★.
 */

export function ratingStars(catches: number, pathHintUsed: boolean): 1 | 2 | 3 {
  if (catches >= 2) return 1;
  if (catches === 1 || pathHintUsed) return 2;
  return 3;
}

/** Расширенный рейтинг с учётом времени. 4★ только за быстрое прохождение без ошибок. */
export function ratingStarsWithTime(
  catches: number,
  pathHintUsed: boolean,
  timeSeconds: number,
  parSeconds: number,
): 1 | 2 | 3 | 4 {
  const base = ratingStars(catches, pathHintUsed);
  if (base === 3 && parSeconds > 0 && timeSeconds > 0 && timeSeconds <= parSeconds) {
    return 4;
  }
  return base as 1 | 2 | 3 | 4;
}

/** Норматив времени (секунды) по размеру лабиринта: больше клеток — больше времени. */
export function parTimeForSize(size: number): number {
  // База 30 с + 4 с на каждую клетку стороны поля (5→50, 8→62, 10→70, 12→78).
  return 30 + size * 4;
}
