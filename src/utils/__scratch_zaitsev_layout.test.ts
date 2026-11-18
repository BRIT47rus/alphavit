/// <reference types="jest" />
// ВРЕМЕННЫЙ скрипт сверки computeLayout (удалить после волны).
import { computeLayout } from './zaitsevLayout';

type R = Parameters<typeof computeLayout>[4];

function mkR(width: number, height: number): R {
  const isWeb = true;
  const scale = width < 768 ? 0.85 : width < 1200 ? 1 : width < 1600 ? 1.2 : 1.4;
  return {
    width, height,
    isLandscape: width > height,
    isPortrait: height > width,
    deviceType: 'web',
    isTablet: false,
    isSmall: false,
    isWeb,
    isMobilePhone: Math.min(width, height) <= 600 && Math.max(width, height) <= 1000,
    isTabletPortrait: false,
    scale,
    s: (v: number) => Math.round(v * scale),
    padding: 24,
    gridColumns: (b: number) => b + 2,
    contentMaxWidth: Math.min(width, 1400),
  } as unknown as R;
}

describe('scratch computeLayout bigCard', () => {
  it('trace', () => {
    const cases: Array<[number, number, number, number]> = [
      [768, 1024, 1, 2],   // СЛОН
      [1024, 768, 2, 3],   // СОВА
      [1440, 900, 2, 3],   // ЛИМОН
      [568, 320, 2, 3],    // ЖАБА
      [568, 320, 3, 11],   // худший раунд
      [320, 568, 2, 3],    // портрет телефона (keepSize)
      [768, 1024, 3, 11],  // планшетный портрет, худший
      [1024, 768, 3, 11],
      [1440, 900, 3, 11],
    ];
    const out = cases.map(([w, h, slots, cubes]) => {
      const r = mkR(w, h);
      const isPhone = r.isSmall || r.isMobilePhone;
      const topBarH = r.s(isPhone ? 6 : 10) + r.s(isPhone ? 44 : 52) + r.s(6);
      const banner = r.isWeb && !r.isMobilePhone ? 56 : 0;
      const availW = Math.min(w - 24 * 2, 720);
      const availH = h - topBarH - banner - SIZES_paddingSm * 2;
      const big = !(r.isMobilePhone && h > w);
      const L = computeLayout(availW, availH, slots, cubes, r, { bigCard: big });
      const Lold = computeLayout(availW, availH, slots, cubes, r, { bigCard: false });
      return { vp: `${w}x${h}`, slots, cubes, big,
        new: { cube: L.cubeSize, slot: L.slotSize, img: L.imageSize, rows: L.trayRows },
        oldImgNoBig: { cube: Lold.cubeSize, slot: Lold.slotSize, img: Lold.imageSize, rows: Lold.trayRows } };
    });
    console.log(JSON.stringify(out, null, 1));
    expect(true).toBe(true);
  });
});

const SIZES_paddingSm = 8;
