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

  // ─── Оверлеи и подложки (study) ───────────────────────
  overlayLight: 'rgba(0, 0, 0, 0.55)',
  overlayDeep: 'rgba(0, 0, 0, 0.75)',
  glassLight: 'rgba(255, 255, 255, 0.6)',
  glassSolid: 'rgba(255, 255, 255, 0.95)',
  hairline: 'rgba(0, 0, 0, 0.08)',
  sparkGlow: 'rgba(255, 200, 0, 0.8)',
  letterGlow: 'rgba(255, 255, 255, 0.6)',
  eraserTint: 'rgba(138, 138, 138, 0.28)', // кружок ластика в рисовалке

  // ─── Погодные эффекты и HUD (bubbles) ─────────────────
  progressDotOff: 'rgba(0, 0, 0, 0.18)',
  glassSoft: 'rgba(255, 255, 255, 0.5)',
  snowFlake: 'rgba(255, 255, 255, 0.95)',
  snowEdge: 'rgba(180, 210, 235, 0.6)',
  rainDrop: 'rgba(90, 140, 190, 0.55)',
  flashWhite: 'rgba(255, 255, 255, 0.9)',
  fogCloud: 'rgba(255, 255, 255, 0.35)',
  lightningBeam: 'rgba(255, 235, 120, 0.9)',
  inkShadow: 'rgba(0, 0, 0, 0.6)',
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

/**
 * Палитры погод волшебного квадрата (bubbles): 3 цвета фона как у BG_GRADIENT,
 * радуга — 7 цветов.
 */
export const WEATHER_PALETTES = {
  sun: ['#FFC46B', '#FFE2A3', '#FFECD0'],
  rain: ['#9FB6C6', '#C6D3DC', '#DFE7EC'],
  snow: ['#C9E4F6', '#E6F3FB', '#F3F9FD'],
  storm: ['#5A5070', '#7D7391', '#9C93AB'],
  winter: ['#8FBFE3', '#C2DDF2', '#E3F0FA'],
  autumn: ['#F3C98B', '#EAB072', '#DD9A5E'],
  night: ['#1E2A4A', '#2E3B5E', '#4A5578'],
  fog: ['#C9CCD1', '#DDDFE3', '#ECEEF0'],
  rainbow: ['#F8B4B4', '#F8D4A8', '#F5F0B0', '#BDE8B8', '#B4D8F0', '#C8B4E8', '#F0B4D8'],
} as const;
