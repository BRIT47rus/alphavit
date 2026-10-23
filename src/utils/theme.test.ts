/// <reference types="jest" />
import { contrastRatio } from './contrast';
import { APP_THEME } from './theme';

/**
 * Токены вторичного текста обязаны читаться на светлых подложках: раньше
 * textSecondary давал 3.45:1, textMuted — 2.55:1 при норме 4.5:1.
 */
describe('контраст текстовых токенов', () => {
  it.each(['textPrimary', 'textSecondary', 'textMuted'] as const)(
    '%s читается на белом и на surfaceLight',
    (key) => {
      expect(contrastRatio(APP_THEME[key], APP_THEME.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(APP_THEME[key], APP_THEME.surfaceLight)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
