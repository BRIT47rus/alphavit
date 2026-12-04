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
  // Стены: градиент «переливания» (Диагональ), стопы - из акцентов темы.
  mazeWallStops: ['#4D96FF', '#3BC9DB', '#9B59B6', '#5C7CFA'],
  // Фишки букв на дорожке: гласные - ТЁПЛЫЕ, согласные - ХОЛОДНЫЕ
  // (решение владельца 2026-12-04). Текст на фишках - тёмный шоколад/
  // тёмный синий: контраст на подложках 7.9:1 и 6.4:1 (WCAG AA).
  mazeVowelBg: '#FFA726',
  mazeVowelBorder: '#E67E22',
  mazeVowelText: '#3E2723',
  mazeConsonantBg: '#5DB5F0',
  mazeConsonantBorder: '#1E6CA0',
  mazeConsonantText: '#0B2B47',
  // Текущая (следующая по порядку) буква: золотая, с пульсом.
  mazeCurrentBg: '#FFB800',
  mazeCurrentBorder: '#B8860B',
  mazeCurrentText: '#3E2723',
  // Свечение звезды-финиша и золотой подсветки текущей буквы.
  mazeStarGlow: 'rgba(255, 184, 0, 0.55)',
  // Полупрозрачная картинка слова на фоне поля (как BG-декор азбуки,
  // там игры используют 0.08–0.12).
  mazeWatermarkOpacity: 0.12,
  // Деревья-декор в клетках вне дорожки.
  mazeTreeOpacity: 0.55,
  // Пёсик: тёплая рыжая подложка-гало, чтобы «охотник» был виден издали,
  // но не выглядел страшно (мягкий оранжевый, не красный).
  mazeDogGlow: 'rgba(255, 167, 38, 0.45)',
  // Вспышка «поймал» - мягкая, без агрессии.
  mazeCaughtFlash: 'rgba(255, 107, 107, 0.35)',
} as const;

/**
 * Системный стек шрифтов react-native-web - тот же, которым рисует Text
 * в шапке. SVG-<text> без явного fontFamily наследует дефолт браузера
 * (Times!) и выглядит чужим - все надписи поля берут этот стек.
 */
export const FONT_FAMILY_SYSTEM =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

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
