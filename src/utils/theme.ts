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

  // ─── Дополнительные акценты (буквы, карточки игр) ─────
  accentCyan: '#3BC9DB',
  accentEmerald: '#1ABC9C',
  accentDeepOrange: '#E67E22',
  accentViolet: '#9B59B6',
  accentTangerine: '#FF8C42',
  accentRose: '#F472B6',
  accentPink: '#EC4899',
  accentPeriwinkle: '#5C7CFA',
  accentSeaGreen: '#14B8A6',
  accentIndigo: '#8B5CF6',
  accentAmber: '#FF9F1C',
  accentTurquoise: '#26C6DA',

  // ─── Нейтральные, состояния, декор ────────────────────
  borderWarm: '#D9CDB4', // тёплая песочная граница (слоты, свитчи, контуры букв)
  success: '#4CAF50', // зелёный успех (включённые переключатели)
  successBg: '#EAF6EC', // светло-зелёный фон успеха
  danger: '#E74C3C', // красный (сброс, предупреждения)
  textSoft: '#A0A0A0', // мягкий серый текст
  textDark: '#333333', // тёмный текст на светлых иконках
  playerBg: '#000000', // фон видеоплеера, подложка карточки
  glowYellow: '#FFE066', // жёлтое свечение текста
  glowGreen: '#C8EFC0', // зелёное свечение текста

  // ─── Специальные ──────────────────────────────────────
  star: '#FFB800',
  starDark: '#B8860B',
};

/**
 * Декоративные цвета плавающих пузырей (GradientBackground).
 */
export const DECOR_BUBBLE_COLORS = [
  '#FFFFFF',
  '#FFF3C4',
  '#E8F4FF',
  '#FFE4F0',
  '#D4F1D4',
] as const;

/**
 * Готовый массив цветов для LinearGradient.
 */
export const BG_GRADIENT = APP_THEME.backgroundGradient;
