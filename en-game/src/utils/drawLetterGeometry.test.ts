import { DRAW_LETTERS, pickDrawLetter } from '../data/drawLetterData';
import { LETTER_VARIANTS } from '../data/alphabet';
import {
  buildSegments,
  CLAMP_RADIUS,
  coveredFraction,
  distToSegment,
  addStrokePoint,
  makeCoverState,
  filterStrokePoints,
  insideDrawZone,
  traceStroke,
  TRACK_WIDTH,
  COMPLETE_AT,
} from './drawLetterGeometry';

describe('draw-letter — геометрия обведения', () => {
  it('distToSegment: точка на отрезке и вне его', () => {
    const s = { ax: 0, ay: 0, bx: 1, by: 0, len: 1 };
    expect(distToSegment(0.5, 0, s)).toBeCloseTo(0);
    expect(distToSegment(0.5, 0.1, s)).toBeCloseTo(0.1);
    expect(distToSegment(1.3, 0, s)).toBeCloseTo(0.3);
  });

  it('addStrokePoint: одиночный тап без движения не покрывает сегмент', () => {
    const { segments } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    const state = makeCoverState(segments.length);

    const far = addStrokePoint({ x: 0.5, y: 0.9 }, null, segments, state);
    expect(far).toEqual([]);

    // Один тап в середине — точка в радиусе, но размах проекций 0
    const tap = addStrokePoint({ x: 0.5, y: 0.5 }, null, segments, state);
    expect(tap).toEqual([]);
  });

  it('traceStroke: покрытие только при движении вдоль сегмента', () => {
    const { segments } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    const state = makeCoverState(segments.length);
    // Плотный штрих вдоль дорожки — интерполяция заполнит точки между ключевыми
    const stroke = [
      { x: 0.2, y: 0.5 },
      { x: 0.3, y: 0.5 },
      { x: 0.4, y: 0.5 },
      { x: 0.5, y: 0.5 },
      { x: 0.6, y: 0.5 },
      { x: 0.7, y: 0.5 },
      { x: 0.8, y: 0.5 },
    ];
    const fresh = traceStroke(stroke, segments, state);
    expect(fresh.length).toBeGreaterThan(0);
    expect(coveredFraction(segments, segments.reduce((a, s) => a + s.len, 0), state.covered)).toBeCloseTo(1, 1);
  });

  it('traceStroke: пересечение поперёк не засчитывает всю дорожку', () => {
    const { segments } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    const state = makeCoverState(segments.length);
    // Палец пересёк дорожку сверху вниз около центра — размах проекций мал
    traceStroke([{ x: 0.5, y: 0.44 }, { x: 0.5, y: 0.56 }], segments, state);
    const frac = coveredFraction(segments, segments.reduce((a, s) => a + s.len, 0), state.covered);
    expect(frac).toBeLessThan(0.3);
  });

  it('traceStroke: штрих по середине дорожки не закрывает концы — прогресс < 80%', () => {
    const { segments, total } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    const state = makeCoverState(segments.length);
    const stroke: { x: number; y: number }[] = [];
    for (let x = 0.35; x <= 0.651; x += 0.01) stroke.push({ x, y: 0.5 });
    traceStroke(stroke, segments, state);
    expect(state.covered[0]).toBe(0);
    expect(coveredFraction(segments, total, state.covered)).toBeLessThan(0.8);
  });

  it('insideDrawZone: до CLAMP_RADIUS от дорожки — да, дальше — нет', () => {
    const { segments } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    expect(insideDrawZone({ x: 0.5, y: 0.5 + CLAMP_RADIUS * 0.9 }, segments)).toBe(true);
    expect(insideDrawZone({ x: 0.5, y: 0.5 + CLAMP_RADIUS * 1.5 }, segments)).toBe(false);
  });

  it('addStrokePoint: покрытие локально — далёкий конец штриха не засчитан', () => {
    const { segments } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    const state = makeCoverState(segments.length);
    traceStroke([{ x: 0.2, y: 0.5 }, { x: 0.25, y: 0.5 }], segments, state);
    expect(state.covered[0]).toBe(1);
    expect(state.covered[state.covered.length - 1]).toBe(0);
  });

  it('coveredFraction: доля пройденной длины', () => {
    const { segments, total } = buildSegments([[[0, 0], [1, 0]], [[0, 1], [1, 1]]]);
    const state = makeCoverState(segments.length);
    state.covered.fill(1, 0, segments.length / 2);
    expect(coveredFraction(segments, total, state.covered)).toBeCloseTo(0.5);
  });

  it('filterStrokePoints прореживает микродрожание', () => {
    const raw = [
      { x: 0.1, y: 0.1 },
      { x: 0.1001, y: 0.1001 },
      { x: 0.1002, y: 0.1002 },
      { x: 0.2, y: 0.2 },
    ];
    expect(filterStrokePoints(raw).length).toBe(2);
  });

  it('порог завершения — 95% (почти вся буква, допуск 5%)', () => {
    expect(COMPLETE_AT).toBe(0.95);
  });

  it('половина штриха (50%) не засчитывает сегмент', () => {
    const { segments } = buildSegments([[[0.2, 0.5], [0.8, 0.5]]]);
    const state = makeCoverState(segments.length);
    const half: { x: number; y: number }[] = [];
    for (let x = 0.2; x <= 0.5001; x += 0.005) half.push({ x, y: 0.5 });
    traceStroke(half, segments, state);
    expect(state.covered[segments.length - 1]).toBe(0);
    expect(state.covered[0]).toBe(1);
  });

  it('TRACK_WIDTH шире старого значения, CLAMP_RADIUS фиксирован и ≤ 0.07', () => {
    expect(TRACK_WIDTH).toBe(0.1);
    expect(CLAMP_RADIUS).toBe(0.06);
  });
});

describe('draw-letter — подборка букв', () => {
  it('20 букв с картинкой в LETTER_VARIANTS (J/Q/V/X/Z — только эмодзи, исключены)', () => {
    expect(DRAW_LETTERS.map((d) => d.letter)).toEqual([
      'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'K', 'L', 'M', 'O', 'P', 'R', 'S', 'T', 'U', 'W', 'Y',
    ]);
  });

  it('у каждой буквы есть вариант с картинкой и словом ≤ 10 букв', () => {
    // В приложении картинка — число (require); в jest-expo — путь/объект.
    // Эмодзи — короткая строка, поэтому картинку отличаем «не эмодзи».
    // EN: слова длиннее русских (Watermelon 10), порог поднят с 8 до 10.
    const isImage = (e: string | number) => typeof e !== 'string' || e.length > 8;
    for (const d of DRAW_LETTERS) {
      const ok = (LETTER_VARIANTS[d.letter] ?? []).some(
        (v) => isImage(v.emoji) && v.word.length <= 10,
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
