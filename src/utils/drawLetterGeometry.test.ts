import { DRAW_LETTERS, pickDrawLetter } from '../data/drawLetterData';
import { LETTER_VARIANTS } from '../data/alphabet';
import {
  buildSegments,
  CLAMP_RADIUS,
  coveredFraction,
  distToSegment,
  markCovered,
} from './drawLetterGeometry';

describe('draw-letter — геометрия обведения', () => {
  it('distToSegment: точка на отрезке и вне его', () => {
    const s = { ax: 0, ay: 0, bx: 1, by: 0, len: 1 };
    expect(distToSegment(0.5, 0, s)).toBeCloseTo(0);
    expect(distToSegment(0.5, 0.1, s)).toBeCloseTo(0.1);
    expect(distToSegment(1.3, 0, s)).toBeCloseTo(0.3);
  });

  it('markCovered: точка у дорожки отмечает кусок, далеко — нет', () => {
    const { segments } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    const covered = new Uint8Array(segments.length);

    const far = markCovered({ x: 0.5, y: 0.9 }, { x: 0.5, y: 0.9 }, segments, covered);
    expect(far).toEqual([]);

    const near = markCovered({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, segments, covered);
    expect(near.length).toBeGreaterThan(0);
  });

  it('markCovered: покрытие локально — далёкий конец штриха не засчитан', () => {
    const { segments } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    const covered = new Uint8Array(segments.length);
    markCovered({ x: 0.2, y: 0.5 }, { x: 0.2, y: 0.5 }, segments, covered);
    expect(covered[0]).toBe(1);
    expect(covered[covered.length - 1]).toBe(0);
  });

  it('markCovered: быстрый жест не перепрыгивает куски дорожки', () => {
    const { segments } = buildSegments([[[0.1, 0.5], [0.9, 0.5]]]);
    const covered = new Uint8Array(segments.length);
    markCovered({ x: 0.0, y: 0.5 }, { x: 1.0, y: 0.5 }, segments, covered);
    expect(covered.every((c) => c === 1)).toBe(true);
  });

  it('coveredFraction: доля пройденной длины', () => {
    const { segments, total } = buildSegments([[[0, 0], [1, 0]], [[0, 1], [1, 1]]]);
    const covered = new Uint8Array(segments.length);
    covered.fill(1, 0, segments.length / 2);
    expect(coveredFraction(segments, total, covered)).toBeCloseTo(0.5);
  });

  it('радиус захвата = половина дорожки + 0.05', () => {
    expect(CLAMP_RADIUS).toBeCloseTo(0.09);
  });
});

describe('draw-letter — подборка букв', () => {
  it('19 букв из решения владельца 2026-11-13', () => {
    expect(DRAW_LETTERS.map((d) => d.letter)).toEqual([
      'А', 'Б', 'Г', 'Е', 'Ж', 'З', 'К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т', 'Х', 'Ч', 'Ш', 'Ю',
    ]);
  });

  it('у каждой буквы есть вариант с картинкой и словом ≤ 8 букв', () => {
    // В приложении картинка — число (require); в jest-expo — путь/объект.
    // Эмодзи — короткая строка, поэтому картинку отличаем «не эмодзи».
    const isImage = (e: string | number) => typeof e !== 'string' || e.length > 8;
    for (const d of DRAW_LETTERS) {
      const ok = (LETTER_VARIANTS[d.letter] ?? []).some(
        (v) => isImage(v.emoji) && v.word.length <= 8,
      );
      expect(ok).toBe(true);
    }
  });

  it('путь каждой буквы в пределах квадрата 0..1 и непустой', () => {
    for (const d of DRAW_LETTERS) {
      const { segments, total } = buildSegments(d.strokes);
      expect(segments.length).toBeGreaterThan(0);
      expect(total).toBeGreaterThan(0);
      for (const stroke of d.strokes) {
        for (const [x, y] of stroke) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(1);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('pickDrawLetter не повторяет предыдущую букву подряд', () => {
    for (let i = 0; i < 50; i++) {
      expect(pickDrawLetter('А').letter).not.toBe('А');
    }
  });
});
