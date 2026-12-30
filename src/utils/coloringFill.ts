// В исходных WebP бумага белая. Считаем светлый край сглаженного контура
// частью бумаги, чтобы вокруг заливки не оставалась белая кайма.
const PAPER_MIN = 180;

/**
 * Заливает область, ограниченную исходными линиями раскраски. Штрихи кисти
 * не становятся границами. Изменяет только paint и сообщает, нужна ли отмена.
 * Оба слоя содержат width × height пикселей RGBA в порядке строк.
 */
export function fillColoringRegion(
  outline: Uint8ClampedArray,
  paint: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
  rgba: readonly number[],
): boolean {
  const count = width * height;
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      !(x >= 0 && x < width && y >= 0 && y < height) ||
      outline.length !== count * 4 || paint.length !== count * 4 || rgba.length !== 4) {
    return false;
  }

  function isPaper(pixel: number) {
    const i = pixel * 4;
    // Яркость чёрно-белого контура поверх белого листа. Полностью
    // прозрачный пиксель пропускает краску при любом значении RGB.
    const darkness = 3 * 255 - outline[i] - outline[i + 1] - outline[i + 2];
    return darkness * outline[i + 3] <= (255 - PAPER_MIN) * 3 * 255;
  }

  const start = Math.floor(y) * width + Math.floor(x);
  if (!isPaper(start)) return false;
  const [red, green, blue, alpha] = new Uint8ClampedArray(rgba);
  const seen = new Uint8Array(count);
  const pending = [start];
  let changed = false;

  // В стек попадает по одной точке на свободный участок соседней строки.
  // Только 4-связность: краска не просачивается через диагональные линии.
  while (pending.length) {
    const seed = pending.pop()!;
    if (seen[seed]) continue;
    const row = seed - seed % width;
    let left = seed;
    while (left > row && !seen[left - 1] && isPaper(left - 1)) left--;
    let above = false;
    let below = false;
    for (let p = left; p < row + width && !seen[p] && isPaper(p); p++) {
      seen[p] = 1;
      const i = p * 4;
      if (paint[i] !== red || paint[i + 1] !== green || paint[i + 2] !== blue || paint[i + 3] !== alpha) {
        paint[i] = red;
        paint[i + 1] = green;
        paint[i + 2] = blue;
        paint[i + 3] = alpha;
        changed = true;
      }

      const up = p >= width && !seen[p - width] && isPaper(p - width);
      const down = p + width < count && !seen[p + width] && isPaper(p + width);
      if (up && !above) pending.push(p - width);
      if (down && !below) pending.push(p + width);
      above = up;
      below = down;
    }
  }
  return changed;
}
