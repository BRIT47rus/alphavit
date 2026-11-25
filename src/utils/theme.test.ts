/// <reference types="jest" />
import { contrastRatio } from './contrast';
import { APP_THEME } from './theme';

/**
 * Токены вторичного текста обязаны читаться на светлых подложках: раньше
 * textSecondary давал 3.45:1, textMuted - 2.55:1 при норме 4.5:1.
 */
describe('контраст текстовых токенов', () => {
  it.each(['textPrimary', 'textSecondary', 'textMuted'] as const)(
    '%s читается на белом и на surfaceLight',
    (key) => {
      expect(contrastRatio(APP_THEME[key], APP_THEME.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(APP_THEME[key], APP_THEME.surfaceLight)).toBeGreaterThanOrEqual(4.5);
    },
  );

  // Белый текст на акцентах давал 1.63–3.65:1 (бейджи build-word, кнопки study,
  // RhymeModal, PremiumLockModal) - это была ошибка, а не «стиль».
  it.each([
    'accentBlue',
    'accentPurple',
    'accentRed',
    'accentGreen',
    'accentOrange',
    'goldBright',
  ] as const)('textOnAccent читается на %s', (bg) => {
    expect(contrastRatio(APP_THEME.textOnAccent, APP_THEME[bg])).toBeGreaterThanOrEqual(4.5);
  });

  // trophies (ревью 2026-11-17, P2-1/P2-7): цифры звёзд/серии/достижений и
  // значения рекордов играли accentGold/accentRed/accentGreen на белом -
  // 1.73/2.78/2.01:1. Тёмные пары обязаны давать ≥4.5:1 на белой карточке.
  it.each(['goldTextDark', 'redTextDark', 'greenTextDark'] as const)(
    '%s читается на белом (карточки trophies)',
    (key) => {
      expect(contrastRatio(APP_THEME[key], APP_THEME.surface)).toBeGreaterThanOrEqual(4.5);
    },
  );

  // trophies (P2-2): текст кнопок «Получить»/«Открыть» - textOnAccent
  // на accentPurple и accentBlue (белый давал 3.65/2.95:1).
  it.each(['accentPurple', 'accentBlue'] as const)('textOnAccent читается на %s (кнопки trophies)', (bg) => {
    expect(contrastRatio(APP_THEME.textOnAccent, APP_THEME[bg])).toBeGreaterThanOrEqual(4.5);
  });

  // trophies (P2-3): описания открытых достижений - textSecondary на белой
  // карточке; заголовки/описания закрытых - textPrimary на surfaceMuted.
  it('trophies: textSecondary на surface, textPrimary на surfaceMuted (достижения)', () => {
    expect(contrastRatio(APP_THEME.textSecondary, APP_THEME.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(APP_THEME.textPrimary, APP_THEME.surfaceMuted)).toBeGreaterThanOrEqual(4.5);
  });

  it('textDark читается на золоте и оранжевом (бейджи build-word)', () => {
    expect(contrastRatio(APP_THEME.textDark, APP_THEME.goldBright)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(APP_THEME.textDark, APP_THEME.accentOrange)).toBeGreaterThanOrEqual(4.5);
  });

  // game (волна game-fixes 2026-11-12): чип ✅ шапки - текст на accentBlue
  // (был белый 2.95:1; textDark давал лишь 4.28:1, поэтому textOnAccent 5.6:1),
  // баннер «⭐ +1 звезда!» - текст на accentGold (был белый 1.73:1, стало 9.5:1).
  it.each(['accentBlue', 'accentGold'] as const)('textOnAccent читается на %s (чип ✅ / баннер game)', (bg) => {
    expect(contrastRatio(APP_THEME.textOnAccent, APP_THEME[bg])).toBeGreaterThanOrEqual(4.5);
  });

  // Слоган главного экрана живёт на самом светлом участке шапки - верхняя точка
  // BG_GRADIENT. Требование ≥4.5:1 (round 2026-11-09: серый textSecondary давал 3.38:1).
  it('sloganWarm читается на верхней точке градиента фона (≥4.5:1)', () => {
    expect(
      contrastRatio(APP_THEME.sloganWarm, APP_THEME.backgroundGradient.colors[0]),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
