import { ROUNDS, chooseSpots, touchTargets, KITTENS } from './hideouts';
import {
  findCatHit, computeCoverScale, centerTranslation, clampTranslation,
  CATS_ZOOM_MIN, overviewTransform, zoomAtPoint,
} from '../utils/catsScene';
import { LETTER_AUDIO, WORD_AUDIO } from '../utils/letterAudio';

describe('Найди котика', () => {
  it('содержит 5 кошачьих и 6 буквенных раунда с разными ключами прогресса', () => {
    expect(new Set(ROUNDS.map(r => r.id)).size).toBe(11);
    expect(ROUNDS.filter(r => r.letters)).toHaveLength(6);
    expect(ROUNDS.reduce((n, r) => n + r.count, 0)).toEqual(96);
  });

  it.each(ROUNDS)('$id — все находки доступны с телефона и с компьютера', round => {
    const ids = new Set(round.spots.map(p => p.id));
    expect(ids.size).toBe(round.spots.length);
    for (const hard of [false, true]) {
      const spots = chooseSpots(round, hard, () => 0.4);
      const targets = touchTargets(spots);
      expect(spots).toHaveLength(round.count);
      for (const [w, h] of [[314, 263], [892, 666]]) {
        const baseScale = computeCoverScale(w, h, 1200, 896);
        const camera = centerTranslation(w, h, baseScale, 1200, 896);
        for (const p of spots) {
          expect(p.rise).toBeGreaterThan(0.15);
          for (const [nx, ny] of [[p.hitX, p.hitY], [p.x, p.y - p.size * 0.14]]) {
            const x = nx * 1200 * baseScale + camera.tx;
            const y = ny * 896 * baseScale + camera.ty;
            expect(x).toBeGreaterThan(0);
            expect(y).toBeGreaterThan(0);
            expect(x).toBeLessThan(w);
            expect(y).toBeLessThan(h);
            const hit = findCatHit(targets, new Set(), {
              ...camera, x, y, imgW: 1200, imgH: 896, baseScale, zoom: 1,
            });
            expect(hit?.id).toBe(p.id);
          }
        }
      }
    }
  });


  it.each([[314, 320], [388, 395], [621, 464], [1000, 746]])(
    'камера %i × %i — поиск с перемещением и вся картинка в финале',
    (w, h) => {
      const base = computeCoverScale(w, h, 1200, 896);
      expect(CATS_ZOOM_MIN).toBeGreaterThanOrEqual(1.5);
      const initial = centerTranslation(w, h, base * CATS_ZOOM_MIN, 1200, 896);
      expect(initial.tx).toBeLessThan(0);
      expect(initial.ty).toBeLessThan(0);
      expect(zoomAtPoint(CATS_ZOOM_MIN, initial.tx, initial.ty, 1, 0, 0, base, 1200, 896, w, h).zoom).toBe(CATS_ZOOM_MIN);
      for (const zoom of [CATS_ZOOM_MIN, 2.6, 4.2]) {
        const lw = 1200 * base * zoom;
        const lh = 896 * base * zoom;
        for (const round of ROUNDS) {
          let outside = 0;
          for (const p of round.spots) {
            const x = p.hitX * lw;
            const y = p.hitY * lh;
            if (Math.abs(x - lw/2) > w/2 || Math.abs(y - lh/2) > h/2) outside++;
            const pan = clampTranslation(w/2-x, h/2-y, base * zoom, 1200, 896, w, h);
            expect(x + pan.tx).toBeGreaterThan(0);
            expect(x + pan.tx).toBeLessThan(w);
            expect(y + pan.ty).toBeGreaterThan(0);
            expect(y + pan.ty).toBeLessThan(h);
          }
          expect(outside).toBeGreaterThan(0);
        }
        const { scale, tx, ty } = overviewTransform(w, h, lw, lh);
        expect(lw * scale).toBeLessThanOrEqual(w + 0.001);
        expect(lh * scale).toBeLessThanOrEqual(h + 0.001);
        expect(lw/2 + tx).toBeCloseTo(w/2);
        expect(lh/2 + ty).toBeCloseTo(h/2);
      }
    },
  );


  it('у каждой буквы есть озвученные буква и слово с тем же началом', () => {
    for (const round of ROUNDS.filter(r => r.letters)) {
      for (const spot of round.spots) {
        expect(spot.letter).toBe(spot.word[0].toUpperCase());
        expect(LETTER_AUDIO[spot.letter]).toBeDefined();
        expect(WORD_AUDIO[spot.word]).toBeDefined();
      }
    }
  });

  it('при повторе меняются тайники, каждый окрас встречается дважды', () => {
    for (const round of ROUNDS.filter(r => !r.letters)) {
      const a = chooseSpots(round, false, () => 0);
      const b = chooseSpots(round, false, () => 0.99);
      expect(new Set(a.map(p => p.id))).not.toEqual(new Set(b.map(p => p.id)));
      expect(new Set(a.map(p => p.id)).size).toBe(8);
      for (let i = 0; i < KITTENS.length; i++) expect(a.filter(p => p.coat === i)).toHaveLength(2);
    }
  });
});
