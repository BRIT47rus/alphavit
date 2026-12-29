import { APP_THEME as t } from './theme';

const colors = [t.accentYellow, t.accentTangerine, t.accentRose, t.accentCyan, t.accentYellow,
  t.accentTangerine, t.accentRose, t.accentCyan, t.accentYellow];

// Одна надпись для статичной заставки и живого меню.
export const brandLetters = Array.from('ЛАБИРИНТЫ', (char, i) => {
  const x = 51 + i * 81;
  const y = 93 + (i - 4) ** 2;
  return { char, x, y, color: colors[i], transform: `rotate(${(i - 4) * 2.3} ${x} ${y - 35})` };
});
