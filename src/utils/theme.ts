/**
 * Центральная тема приложения.
 * Все цвета — в одном месте. Позже легко сделать переключатель тем.
 */

export const APP_THEME = {
  // ─── Общий градиент фона ──────────────────────────────
  backgroundGradient: {
    colors: ['#A8D8FF', '#E8F4FF', '#FFF3C4'] as const,
    //                 ↑             ↑             ↑
    //              верх         середина         низ
    locations: [0, 0.5, 1] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // ─── Базовые цвета ────────────────────────────────────
  surface: '#FFFFFF', // карточки, панели
  surfaceLight: '#FFF3C4', // светлые акценты (бейджи)
  surfaceMuted: '#EFE7D6', // нейтральные (слоты, пустые карточки)
  textPrimary: '#4A4A4A', // основной текст
  textSecondary: '#8A8A8A', // вторичный текст
  textMuted: '#B0A088', // приглушённый текст

  // ─── Акцентные цвета ──────────────────────────────────
  accentBlue: '#4D96FF',
  accentGreen: '#6BCB77',
  accentRed: '#FF6B6B',
  accentYellow: '#FFD93D',
  accentOrange: '#FFA726',
  accentPurple: '#A66DD4',
  accentGold: '#FFB800',

  // ─── Специальные ──────────────────────────────────────
  star: '#FFB800',
  starDark: '#B8860B',
};

/**
 * Готовый массив цветов для LinearGradient.
 */
export const BG_GRADIENT = APP_THEME.backgroundGradient;
