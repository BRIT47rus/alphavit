import { DRAW_LETTERS } from '../data/drawLetterData';
import { DRAW_LETTERS as ENGLISH } from '../data/drawLetterDataEn';
import { createSketch, sketchLayout } from './drawSketch';
import { COMPLETE_AT } from './drawLetterGeometry';

const a = DRAW_LETTERS.find(d => d.letter === 'А')!;
function draw(sketch: ReturnType<typeof createSketch>, points: number[][], color = 0) {
  sketch.begin(color);
  for (const [x, y] of points) sketch.move({ x, y });
  sketch.end();
}

describe('веб-альбом', () => {
  it.each([...DRAW_LETTERS, ...ENGLISH])('букву $letter можно обвести по её шаблону', letter => {
    const s = createSketch(letter.strokes);
    expect(s.guide().length).toBeGreaterThan(0);
    for (const line of letter.strokes) draw(s, line);
    expect(s.progress).toBeGreaterThanOrEqual(COMPLETE_AT - 1e-9);
    expect(s.done).toBe(true);
  });

  it('подсказки, касание и промах не рисуют и не засчитывают ответ', () => {
    const s = createSketch(a.strokes);
    s.guide();
    draw(s, [[.15,.85]]);
    draw(s, [[.02,.08],[.05,.8]]);
    expect(s.progress).toBe(0);
    expect(s.lines).toHaveLength(0);
  });

  it('при выходе за трафарет не соединяет разные участки прямой', () => {
    const s = createSketch(a.strokes);
    draw(s, [[.15,.85],[.85,.85]]);
    expect(s.progress).toBeLessThan(.08);
    expect(s.lines[0].d.match(/M/g)).toHaveLength(2);
  });

  it('отмена возвращает цвет, покрытие и подсказку к предыдущему штриху', () => {
    const s = createSketch(a.strokes);
    draw(s, a.strokes[0].slice(0, 2), 3);
    const first = s.progress;
    const guide = s.guide();
    expect(first).toBeGreaterThan(.36);
    draw(s, a.strokes[0].slice(1), 2);
    expect(s.lines.map(l => l.color)).toEqual([3, 2]);
    expect(s.progress).toBeGreaterThan(first);
    expect(s.guide().every(p => Math.abs(p.ay - .6) < .001)).toBe(true);
    s.undo();
    expect(s.progress).toBe(first);
    expect(s.guide()).toEqual(guide);
    expect(s.lines.map(l => l.color)).toEqual([3]);
    s.undo();
    expect(s.progress).toBe(0);
    expect(s.lines).toHaveLength(0);
  });

  it.each([[320,478],[375,577],[390,704],[568,320],[667,375],[844,390],[768,1024],[1366,768],[1920,1080]])(
    'на экране %i × %i хватает места для листа и инструментов', (w, h) => {
      const l = sketchLayout(w, h);
      expect(l.size).toBeGreaterThanOrEqual(260);
      expect(l.contentWidth).toBeLessThanOrEqual(w);
      const vertical = l.horizontal ? 0 : l.gap * 3 + l.tools + l.header + l.meter + 4;
      expect(l.size + 8 + vertical).toBeLessThanOrEqual(h);
    });
});
