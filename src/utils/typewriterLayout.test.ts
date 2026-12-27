/// <reference types="jest" />
import { printKey, typewriterLayout } from './typewriterLayout';

it.each([[320, 568], [375, 667], [390, 844], [568, 320], [768, 1024], [1366, 768], [1920, 1080]])(
  'keeps the paper, carriage and all 33 keys inside %i × %i', (width, height) => {
    for (let letters = 2; letters <= 7; letters++) {
      const t = typewriterLayout(width, height, 33, letters);
      const rows = Math.ceil(33 / t.cols);
      expect(t.bodyW).toBeLessThanOrEqual(width);
      expect(t.keyW).toBeGreaterThanOrEqual(44);
      expect(t.keyH).toBeGreaterThanOrEqual(44);
      expect(52 + t.railH + t.paperH + 20 + rows * t.keyH + (rows - 1) * t.gap).toBeLessThanOrEqual(height);
      expect(t.start + t.pitch * letters).toBeLessThan((t.bodyW + t.paperW) / 2);
    }
  },
);
it('recognises Ё, ignores non-letters and respects the selected alphabet', () => {
  const allowed = ['А', 'Ё', 'П'];
  expect(printKey('ё', allowed)).toBe('Ё');
  expect(printKey('П', allowed)).toBe('П');
  for (const key of ['Е', 'аa', 'A', 'Enter', ' ', 'Shift']) expect(printKey(key, allowed)).toBeNull();
});
