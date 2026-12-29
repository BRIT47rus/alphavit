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
  lagoon: '#096674',
  lagoonEdge: '#084755',
  softMint: '#D5F9DE',
  parchment: '#FFFAE7',
  biscuit: '#E8C084',
  honey: '#FFCB39',
  toffee: '#C56711',
  brightGold: '#FFEB86',
  cocoa: '#622F11',
  shell: '#D9F0EE',
  grass: '#245B34',
  frosted: 'rgba(255,255,255,0.94)',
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
  // Дополнительные акценты корневой палитры - для букв сетки меню
  // (палитра studyColors: гласные тёплые, согласные холодные).
  accentCyan: '#3BC9DB',
  accentEmerald: '#1ABC9C',
  accentDeepOrange: '#E67E22',
  accentTangerine: '#FF8C42',
  accentRose: '#F472B6',
  accentPink: '#EC4899',
  accentSeaGreen: '#14B8A6',
  accentIndigo: '#8B5CF6',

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
  scrimTransparent: 'rgba(0,0,0,0)',
  overlayLight: 'rgba(0,0,0,0.27)',
  overlayDeep: 'rgba(0,0,0,0.6)',
  overlaySoft: 'rgba(0, 0, 0, 0.35)', // затемнение позади модалок
  glassLight: 'rgba(255, 255, 255, 0.6)',
  hairline: 'rgba(0, 0, 0, 0.08)',
  victoryFlash: 'rgba(255, 184, 0, 0.4)',

  // ─── Лабиринт ─────────────────────────────────────────
  // Стены - зелёная «изгородь» (как на фирменном арте лабиринта
  // bukwosha): градиент переливания из семейства zaitsevSoft/accentGreen,
  // светлее к верхнему левому углу. Тёмный дубль-контур даёт объём.
  boardMaterials: {
    // Пол, тень пола, основание, кромка, свет, блик, орнамент.
    meadow: ['#FFF2CA', '#EAC288', '#2C643A', '#439F38', '#8FDC3D', '#ECFF94', '#FFF1B9'],
    forest: ['#E3F7D8', '#98C698', '#0E4E47', '#12806B', '#42BE74', '#B4FEAC', '#F8EB84'],
    candy:  ['#FFF2EB', '#F3BAB5', '#B6366A', '#E85285', '#FF83B0', '#FFEEE6', '#FFFBD6'],
    space:  ['#172051', '#060F32', '#3825A1', '#6054DB', '#5F9DFF', '#98FCFF', '#C9FEFF'],
    castle: ['#FFF2DC', '#D6AF95', '#51297F', '#8051B4', '#B98FE6', '#F6D6FF', '#FFD450'],
    winter: ['#EFFDFF', '#92CFE7', '#2664AD', '#438ED4', '#77CEFA', '#FFFFFF', '#F3FCFF'],
  },
  mazeWallStops: ['#8FD96A', '#5EC97E', '#2E9A4F', '#1B6B3A'],
  mazeWallShadow: 'rgba(27, 107, 58, 0.22)',
  mazeWallHighlight: '#E8F7C8',
  // «Бумага» поля - тёплый крем, а не чистый белый: поле читается как
  // карточка Буквоша на градиенте, а не как вырванный лист.
  mazePaper: '#FFFDF5',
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
  // Анимированная световая полоса по стенам (солнечный зайчик).
  mazeLightStreak: 'rgba(255, 255, 255, 0.5)',
  // Таймер уровня: цвет цифр и плашки.
  mazeTimerText: '#3E2723',
  mazeTimerBg: 'rgba(255, 184, 0, 0.25)',
  // 4-я «золотая» звезда за быстрое прохождение.
  starGold: '#FFD700',

  // ─── «Словарный лабиринт» (второй режим) ──────────────
  // Трасса-платформер: земля-лужайка, ступеньки и полки, слоговые
  // медальоны (текущий - золотой), монетки, флажок чекпойнта.
  runGround: '#7FCB6B',
  runGroundTop: '#B7E894',
  runGroundDark: '#4E9A44',
  runPlatform: '#FFD37A',
  runPlatformEdge: '#E0A32E',
  runBlock: '#F2B45C',
  runBlockEdge: '#C9822B',
  runSyllableBg: '#FFA726',
  runSyllableBorder: '#E67E22',
  runSyllableText: '#3E2723',
  runSyllableInertBg: '#EFE7D6',
  runSyllableInertText: '#7D6B52',
  runCurrentBg: '#FFB800',
  runCurrentBorder: '#B8860B',
  runCoin: '#FFD93D',
  runCoinEdge: '#E0A32E',
  runFinish: '#FFB800',
  runFinishLocked: 'rgba(74, 74, 74, 0.45)',
  runCheckpoint: '#4D96FF',
  runWordDoneBg: '#6BCB77',
  runWordCurrentBg: '#FFF3C4',
  runWordFutureBg: '#EFE7D6',
  runSkyDecor: 'rgba(255, 255, 255, 0.55)',
  runShadow: 'rgba(0, 0, 0, 0.18)',
  runDangerFlash: 'rgba(255, 107, 107, 0.25)',
  runInvulnFlash: 'rgba(255, 255, 255, 0.55)',

  // ─── Ночной режим ─────────────────────────────────────
  // Темнота поверх поля (маска с «дырами» света) и тёплое золото фонариков.
  // Полностью непрозрачная: без света не видно ни стен, ни букв.
  nightOverlay: '#0A102A',
  moonSky: '#253065',
  moonEdge: '#101B42',
  moonMist: '#B3C9FC',
  moonPool: '#79E9E0',
  moonGlow: '#FFDF84',
  moonWater: '#186584',
  nightLampGlow: 'rgba(255, 214, 120, 0.55)',
  nightTargetGlow: 'rgba(255, 220, 130, 0.85)',
  // ─── Зимний режим ────────────────────────────────────
  snowflake: 'rgba(255, 255, 255, 0.85)',
  iceBlue: 'rgba(180, 225, 255, 0.5)',

  // Тёмные чернила для ТЕКСТА на ярких цветных плашках (зелёная/синяя/
  // оранжевая кнопки, пилюли настроек): контраст 5.6–7.4:1 по WCAG.
  // Белый на этих же плашках НЕ проходит (зелёный ~1.9:1) - правило
  // «белый только там, где контраст проходит».
  textOnColor: '#0B2B47',
} as const;

/**
 * Темы поля: `auto` - тема следует за стадией (см. STAGE_THEMES в
 * data/levels.ts), конкретная тема - ручной выбор в настройках.
 */
export type MazeThemeId = 'candy' | 'forest' | 'space' | 'castle' | 'winter';
export type MazeThemeSetting = MazeThemeId | 'auto';

/**
 * Палитры тем поля (переключатель «Тема» в меню): фон-градиент, «бумага»
 * поля, рамка доски и стены-изгородь. Как и всё в этом файле, hex живёт
 * здесь - экраны импортируют только готовые токены (правило дизайн-системы).
 */
export const MAZE_THEMES = {
  candy: {
    bg: ['#FFF3D6', '#FFE2F0', '#DDF3FF'],
    paper: '#FFFFFF',
    border: APP_THEME.accentGold,
    // Конфетная «изгородь»: розовый мармелад/карамель, а не зелёный лес.
    wallStops: ['#FFC1D9', '#FF9CC2', '#FFD37A', '#E86A92'],
    wallShadow: 'rgba(201, 76, 122, 0.22)',
    wallHighlight: '#FFF1F7',
    treeOpacity: 0.55,
    watermarkOpacity: 0.1,
    // Портал-карамелька: вход и выход одинаковые, ребёнок узнаёт пару.
    portalEmoji: '🍭',
  },
  forest: {
    bg: ['#DFF6E6', '#BFE8C9', '#F7F1C8'],
    paper: '#FFFDF3',
    border: '#A7D1A2',
    wallStops: ['#7FAE74', '#5F8F5B', '#9BC48E'],
    wallShadow: 'rgba(27, 107, 58, 0.22)',
    wallHighlight: '#E8F7C8',
    treeOpacity: 0.55,
    watermarkOpacity: 0.1,
    portalEmoji: '🍄',
  },
  space: {
    bg: ['#1B1F5C', '#4B2A86', '#1E6FA3'],
    paper: '#EEF3FF',
    border: '#8EA7FF',
    wallStops: ['#7C6CFF', '#5B8CFF', '#9B7BFF'],
    wallShadow: 'rgba(43, 47, 120, 0.32)',
    wallHighlight: '#EAF2FF',
    treeOpacity: 0.45,
    watermarkOpacity: 0.08,
    portalEmoji: '🌀',
  },
  castle: {
    // Волшебный замок: лавандовые стены и золотая рамка.
    bg: ['#E8D9FF', '#D6C4F7', '#FFF1C9'],
    paper: '#FFFCF2',
    border: APP_THEME.accentGold,
    wallStops: ['#C4A9F0', '#A98AE0', '#8E6BC8', '#6A4A9E'],
    wallShadow: 'rgba(74, 42, 120, 0.26)',
    wallHighlight: '#F6ECFF',
    treeOpacity: 0.5,
    watermarkOpacity: 0.1,
    portalEmoji: '🚪',
  },
  winter: {
    // Зимнее событие: ледяная «изгородь», снежная бумага и морозный фон.
    bg: ['#EAF6FF', '#F7FBFF', '#DDEBFF'],
    paper: '#FFFFFF',
    border: '#9CC8EC',
    wallStops: ['#BFE3FF', '#8FC9F0', '#6FA8DC', '#4A7FB5'],
    wallShadow: 'rgba(63, 108, 160, 0.24)',
    wallHighlight: '#FFFFFF',
    treeOpacity: 0.55,
    watermarkOpacity: 0.1,
    portalEmoji: '❄️',
  },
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

/** Обложка, бумага и закладки альбома. */
export const ALBUM_THEME = {
  sky: ['#B9E6F7', '#DCF6E8', '#FFEAB7'],
  cover: '#13897E',
  binding: '#10625F',
  ink: '#163F47',
  mint: '#BEF3DA',
  paper: '#FFF8E5',
  edge: '#EDCC8A',
  tape: '#FFDF84',
  bronze: '#99612F',
} as const;

// Объёмные фигурки на поле. Тройки — блик, основной тон и собственная тень.
export const FIGURE_COLORS = {
  cat: ['#FFE395', '#FFAB39', '#E4651D'],
  pearl: ['#FFFFFF', '#F6F4FF', '#95AFE2'],
  smoke: ['#C6C9E9', '#737999', '#363655'],
  cocoa: ['#F6C486', '#AF623B', '#622847'],
  smokeStripe: '#464168',
  cocoaStripe: '#672B26',
  pearlStripe: '#899CD4',
  dog: ['#FFD88A', '#E48737', '#AD461B'],
  ear: ['#C57846', '#8A402A', '#572235'],
  cream: ['#FFFFFF', '#FFF9E4', '#F3CAA1'],
  ghost: ['#FFFFFF', '#BCFAFF', '#8C81EC'],
  gold: ['#FFFEC0', '#FFD434', '#EE8216'],
  cold: ['#FFFFFF', '#9CE4FF', '#5799EC'],
  outline: '#703028',
  stripe: '#C34C1A',
  mouth: '#6E1837',
  ink: '#211B32',
  iris: '#21B4AC',
  honey: '#FFAD46',
  rose: '#FF7882',
  ribbon: '#D92253',
  plum: '#583AB3',
  grape: '#9770FF',
  teal: '#08888C',
  blue: '#205ABA',
} as const;

/** Небо, дальние холмы, лужайка и деревянные ступеньки забега. */
export const RUN_SCENE = {
  sky: '#77C9FF',
  haze: '#FFFEE8',
  cloudShade: '#DBF3FF',
  peak: '#96D9DB',
  peakLight: '#C4F1ED',
  meadow: '#ADE39B',
  meadowLight: '#D5F5AD',
  leaf: '#54BA7F',
  grass: '#8DD94B',
  grassEdge: '#349656',
  wood: '#BA5E34',
  woodFace: '#E7924C',
  woodLight: '#FFDF8B',
  darkWood: '#904029',
} as const;

/** Обои, шторы и ткань ковров в домике. */
export const ROOM = {
  walls: [
    ['#91DCCE', '#EAF8CF', '#FF9562', '#D6514E'],
    ['#FFBC94', '#FFF1B9', '#54C7B8', '#1B8E93'],
    ['#C6B9FF', '#FFE7F8', '#F782BA', '#BD4A96'],
    ['#3E469F', '#9386EA', '#57A9F5', '#3357B4'],
  ],
  rugs: [
    ['#DD485B', '#FF9A89', '#A62954'],
    ['#199F8E', '#84E6AB', '#156F72'],
    ['#4E83E7', '#99DBFD', '#3643AB'],
    ['#F88B32', '#FFE073', '#B55821'],
  ],
  gifts: ['#EA6A37', '#289971', '#DF598C', '#6072DF', '#A059C8'],
  board: '#D48851',
  timber: '#A75436',
  plank: '#F6BD77',
  shine: '#FFE5A6',
} as const;
