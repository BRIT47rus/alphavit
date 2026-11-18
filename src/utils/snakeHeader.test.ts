/// <reference types="jest" />
import { computeSnakeHeaderLayout } from './snakeHeader';

/**
 * Страж волны «snake-header-overflow» (2026-11-18): на всех вьюпортах
 * центральная зона шапки змейки должна существовать (centralWidth ≥ 0),
 * иметь положительные размеры эмодзи/шрифта и физически помещаться в
 * строку шапки: backSize + gap + centralWidth + gap + rightGroupW + 2·padding ≤ width.
 *
 * Константы ролей повторяют локальные вычисления SnakeTopBar
 * (r.s() по таблице масштабов responsive.ts; isSmall на вебе всегда false).
 */
const scaleFor = (width: number): number => {
  if (width < 768) return 0.85;
  if (width < 1200) return 1;
  if (width < 1600) return 1.2;
  return 1.4;
};

const backSizeFor = (width: number): number => Math.round(52 * scaleFor(width));
const musicSizeFor = (width: number): number => Math.round(48 * scaleFor(width));
const rightGroupFor = (width: number): number => 4 + 44 + 4 + 44 + 6 + musicSizeFor(width);
const paddingFor = (width: number): number => (width < 400 ? 8 : 24);

const WIDTHS = [320, 568, 768, 844, 1024, 1440];

describe('computeSnakeHeaderLayout — раскладка зон без наездов', () => {
  it.each(WIDTHS)('width %d: зоны помещаются в строку, размеры положительные', (width) => {
    const padding = paddingFor(width);
    const backSize = backSizeFor(width);
    const rightGroupW = rightGroupFor(width);
    const layout = computeSnakeHeaderLayout(width, backSize, rightGroupW, padding);

    expect(layout.centralWidth).toBeGreaterThanOrEqual(0);
    expect(layout.emojiSize).toBeGreaterThan(0);
    expect(layout.fontSize).toBeGreaterThan(0);

    const consumed =
      backSize + layout.gap + layout.centralWidth + layout.gap + rightGroupW + 2 * padding;
    expect(consumed).toBeLessThanOrEqual(width);
  });

  it('формулы по ТЗ: эмодзи ≥ 20, шрифт зажат в [12, 22]', () => {
    for (const width of WIDTHS) {
      const layout = computeSnakeHeaderLayout(
        width,
        backSizeFor(width),
        rightGroupFor(width),
        paddingFor(width),
      );
      expect(layout.emojiSize).toBeGreaterThanOrEqual(20);
      expect(layout.fontSize).toBeGreaterThanOrEqual(12);
      expect(layout.fontSize).toBeLessThanOrEqual(22);
      expect(layout.gap).toBe(8);
    }
  });

  it('узкая центральная зона (320, портрет телефона): N/M скрыт, разрядка 1', () => {
    // 320×568 портрет: padding 8, назад 44, правая группа 143
    const layout = computeSnakeHeaderLayout(320, 44, 143, 8);
    expect(layout.centralWidth).toBe(101);
    expect(layout.showNM).toBe(false);
    expect(layout.letterSpacing).toBe(1);
    expect(layout.emojiSize).toBe(20); // max(20, min(28, floor(101*0.18)=18))
    expect(layout.fontSize).toBe(12); // clamp(12, floor(101*0.05)=5, 22)
  });

  it('568×320 (телефон landscape): всё влезает с запасом, N/M виден', () => {
    // 568: padding 8 (width < 400? нет — 568 → 24? нет: paddingFor(568) = 24)
    const layout = computeSnakeHeaderLayout(568, 44, 143, 24);
    // 568 − 48 − 44 − 143 − 16 = 317
    expect(layout.centralWidth).toBe(317);
    expect(layout.showNM).toBe(true);
    expect(layout.emojiSize).toBe(28); // min(28, floor(317*0.18)=57)
    expect(layout.fontSize).toBe(15); // floor(317*0.05)=15
  });

  it('планшет 1024 и десктоп 1440: эмодзи растёт по ТЗ (cap 36), шрифт 22', () => {
    const t = computeSnakeHeaderLayout(1024, 52, 150, 24);
    expect(t.centralWidth).toBe(758); // 1024 − 48 − 52 − 150 − 16
    expect(t.emojiSize).toBe(36);
    expect(t.fontSize).toBe(22);

    const d = computeSnakeHeaderLayout(1440, 62, 160, 24);
    expect(d.emojiSize).toBe(36);
    expect(d.fontSize).toBe(22);
  });

  it('дегенеративно узкий вход не даёт отрицательных размеров', () => {
    const layout = computeSnakeHeaderLayout(100, 52, 150, 24);
    expect(layout.centralWidth).toBe(0);
    expect(layout.emojiSize).toBe(20);
    expect(layout.fontSize).toBe(12);
  });
});
