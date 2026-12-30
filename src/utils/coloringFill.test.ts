import { fillColoringRegion } from './coloringFill';

const pink = [241, 97, 146, 255];
const blue = [62, 124, 235, 255];

function page(...rows: string[]) {
  const width = rows[0].length;
  const outline = new Uint8ClampedArray(width * rows.length * 4);
  const paint = new Uint8ClampedArray(outline.length);
  rows.join('').split('').forEach((value, i) => {
    const level = value === '.' ? 255 : value === '+' ? 210 : value === '-' ? 130 : 0;
    outline.set([level, level, level, value === ' ' ? 0 : 255], i * 4);
  });
  return {
    outline, paint,
    fill: (x: number, y: number, color = pink) =>
      fillColoringRegion(outline, paint, width, rows.length, x, y, color),
    filled: () => rows.map((row, y) => row.split('').map((_, x) =>
      paint[(y * width + x) * 4 + 3] ? '*' : '.').join('')),
  };
}

describe('Заливка раскраски', () => {
  it('обходит островки контуров и не меняет оригинал', () => {
    const p = page('.......', '.#####.', '.#...#.', '.#.#.#.', '.#...#.', '.#####.', '.......');
    const original = p.outline.slice();
    expect(p.fill(2.9, 3.2)).toBe(true);
    expect(p.filled()).toEqual(['.......', '.......', '..***..', '..*.*..', '..***..', '.......', '.......']);
    expect(p.outline).toEqual(original);
  });

  it('не перескакивает между строками и через углы', () => {
    const p = page('##.', '.#.', '..#', '##.');
    expect(p.fill(2, 0)).toBe(true);
    expect(p.filled()).toEqual(['..*', '..*', '...', '...']);
  });

  it('заполняет прозрачный фон и светлый край, сохраняя тёмную линию', () => {
    const p = page('. +-+.');
    expect(p.fill(1, 0)).toBe(true);
    expect(p.filled()).toEqual(['***...']);
    expect(p.fill(3, 0)).toBe(false);
  });

  it('перекрашивает всю область поверх кисти, повторный тап не создаёт лишний шаг отмены', () => {
    const p = page('...');
    p.paint.set(pink, 0);
    p.paint.set(blue, 4);
    expect(p.fill(0, 0)).toBe(true);
    expect(Array.from(p.paint)).toEqual([...pink, ...pink, ...pink]);
    expect(p.fill(1, 0)).toBe(false);
    expect(p.fill(2, 0, blue)).toBe(true);
    expect(Array.from(p.paint)).toEqual([...blue, ...blue, ...blue]);
  });

  it('игнорирует нажатия на контур и за пределами листа', () => {
    const p = page('#.', '..');
    for (const [x, y] of [[0, 0], [2, 0], [-.1, 1], [1, 2], [1, -1], [NaN, 0]]) {
      expect(p.fill(x, y)).toBe(false);
    }
    expect(p.filled()).toEqual(['..', '..']);
  });
});
