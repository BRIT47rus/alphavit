/**
 * Центральная тема «Лабиринтов».
 *
 * Правило дизайн-системы (как в корневом Буквоша): ВСЕ hex-цвета живут
 * только здесь. Экраны и компоненты импортируют токены - ни одного
 * хардкод-hex вне этого файла.
 *
 * Палитра - подмножество APP_THEME корневого проекта (ru-азбука): тот же
 * градиент фона, те же акценты, та же иерархия текста, чтобы игра
 * визуально была «родной» для бренда Буквоша. Токены лабиринта (стены,
 * буквы-фишки, подложки) - новые, добавлены здесь же.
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
  surfaceLight: '#FFF3C4', // светлые акценты (фишки букв, бейджи)
  surfaceMuted: '#EFE7D6', // нейтральные (пустые слоты)
  textPrimary: '#4A4A4A', // основной текст
  textSecondary: '#6E6E6E', // вторичный текст: 5.1:1 на белом
  textMuted: '#7D6B52', // приглушённый текст

  // ─── Акцентные цвета ──────────────────────────────────
  accentBlue: '#4D96FF',
  accentBlueDark: '#1F6FD6', // синий для ТЕКСТА на белых карточках (4.88:1)
  accentGreen: '#6BCB77',
  accentRed: '#FF6B6B',
  accentYellow: '#FFD93D',
  accentOrange: '#FFA726',
  accentPurple: '#A66DD4',
  accentGold: '#FFB800',
  accentViolet: '#9B59B6',
  accentPeriwinkle: '#5C7CFA',

  // ─── Нейтральные, состояния ───────────────────────────
  borderWarm: '#D9CDB4', // тёплая песочная граница (слоты, фишки)
  success: '#4CAF50',
  danger: '#E74C3C',
  textDark: '#333333',
  star: '#FFB800',
  starDark: '#B8860B',
  // Тёплый шоколадный цвет слогана (как в корневом меню «Буквоша»)
  sloganWarm: '#8B4513',
  goldTextDark: '#8B6508', // тёмное золото для ЦИФР на белом (5.30:1)

  // ─── Тени (boxShadow) ─────────────────────────────────
  shadowSmColor: 'rgba(0, 0, 0, 0.10)',
  shadowMdColor: 'rgba(0, 0, 0, 0.15)',
  shadowLgColor: 'rgba(0, 0, 0, 0.20)',
  shadowXlColor: 'rgba(0, 0, 0, 0.30)',

  // ─── Оверлеи, стекло, декор ───────────────────────────
  overlaySoft: 'rgba(0, 0, 0, 0.35)', // затемнение позади модалок
  glassLight: 'rgba(255, 255, 255, 0.6)',
  hairline: 'rgba(0, 0, 0, 0.08)',
  victoryFlash: 'rgba(255, 184, 0, 0.4)',

  // ─── Лабиринт ─────────────────────────────────────────
  // Стены: глубокий василёк из семейства accentBlue/periwinkle - на белом
  // холсте читается как «нарисованный фломастером» контур, контраст к
  // поверхности ~4.7:1 (перепонки стен видны и на 8×8, и на 12×12).
  mazeWall: '#5C7CFA',
  // Рамка холста чуть темнее стен - «паспарту» листа.
  mazeWallFrame: '#4D96FF',
  // Фишка буквы на дорожке: тёплая (surfaceLight) с песочной границей,
  // шоколадная буква (sloganWarm, ~7:1 на #FFF3C4).
  mazeChipBg: '#FFF3C4',
  mazeChipBorder: '#D9CDB4',
  mazeChipText: '#8B4513',
  // Свечение звезды-финиша и подсветка слотов при подсказке.
  mazeStarGlow: 'rgba(255, 184, 0, 0.55)',
  mazeHintGlow: 'rgba(255, 184, 0, 0.55)',
  // Пёсик: тёплая рыжая подложка-гало, чтобы «охотник» был виден издали,
  // но не выглядел страшно (мягкий оранжевый, не красный).
  mazeDogGlow: 'rgba(255, 167, 38, 0.45)',
  // Вспышка «поймал» - мягкая, без агрессии.
  mazeCaughtFlash: 'rgba(255, 107, 107, 0.35)',
} as const;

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

/** Готовый массив цветов для LinearGradient. */
export const BG_GRADIENT = APP_THEME.backgroundGradient;

/** Цвета конфетти победы - акценты темы. */
export const CONFETTI_COLORS = [
  APP_THEME.accentRed,
  APP_THEME.accentYellow,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentOrange,
] as const;
