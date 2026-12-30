import { coloringLayout } from './coloringLayout';

describe('раскраска в браузере', () => {
  it.each([[320,568],[375,667],[390,844],[568,320],[667,375],[844,390],[900,500],
    [768,1024],[1024,768],[1366,768],[1920,1080]])('холст и кнопки помещаются на %i × %i', (width,height) => {
    const l = coloringLayout(width,height);
    expect(l.button).toBeGreaterThanOrEqual(44);
    expect(l.size).toBeGreaterThanOrEqual(260);
    expect(l.contentWidth + l.gap * 2).toBeLessThanOrEqual(width);
    if (l.wide) {
      expect(l.paletteLong).toBeLessThanOrEqual(height);
      expect(l.size + 2*l.gap).toBeLessThanOrEqual(height);
      expect(l.controls).toBeGreaterThanOrEqual(l.button * 3 + 12);
    } else {
      expect(l.size + 3*l.button + l.paletteShort + l.gap*6).toBeLessThanOrEqual(height);
    }
  });
});
