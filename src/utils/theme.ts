/**
 * Центральная тема приложения.
 * Все цвета - в одном месте. На веб-сборке токены интерфейса ссылаются на
 * CSS-переменные (--bk-*), поэтому тёмная тема переключается мгновенно
 * классом .theme-night на <html> (как на сайте bukwosha.ru).
 */
import { Platform } from 'react-native';

const LIGHT_THEME = {
  // Палитра ролика «01-Bukwosha-KOT».
  sky: {
    colors: ['#619FFF', '#8BE7FA', '#FFEFBC', '#FFB177'] as const,
    locations: [0.125, 0.375, 0.625, 0.875] as const,
    nightColors: ['#111D48', '#233D77', '#443C82', '#754F8C'] as const,
    nightLocations: [0, 0.42, 0.74, 1] as const,
    moonLight: '#FFF5C4',
    moonGold: '#FFC45C',
    starlight: '#C6E6FF',
    ink: '#193D67',
    caption: '#2167C4',
    tileShadow: 'rgba(57, 134, 212, 0.26)',
    keyLight: 'rgba(255,255,255,0.42)',
    keyShade: 'rgba(34,84,160,0.16)',
    keyFace: 'linear-gradient(180deg, rgba(255,255,255,0.30), rgba(255,255,255,0.04) 42%, transparent 58%, rgba(35,97,186,0.08))',
    captionFade: ['rgba(255,255,255,0)', 'rgba(255,255,255,0.93)', '#FFFFFF'] as const,
    spark: '#FFDA53',
    empty: '#E3FAFF',
    question: '#527EA8',
  },
  soap: {
    colors: [
      { hue: '#42BFFF', ice: '#A7EEFF', letter: '#175995', edge: '#AE9BFF' },
      { hue: '#FF78B6', ice: '#FFD0D8', letter: '#B32657', edge: '#FFCF61' },
      { hue: '#27DAB2', ice: '#ACFFDF', letter: '#00675D', edge: '#FFDE72' },
      { hue: '#AD8AFF', ice: '#E5CCFF', letter: '#6534A5', edge: '#5DC6FF' },
    ],
    gold: { hue: '#FFB323', ice: '#FFF695', letter: '#8F4811', edge: '#FF8B46' },
    skySheen: '#DEFBFF', peach: '#FFF5B0', lilac: '#FFD1F4', glint: '#FFFFFFCC',
    frost: '#FFFFFFB0', film: '#FFFFFF78', shade: '#3861A637',
    star: '#FFAE00', ray: '#FFF372',
    stripes: ['#FF687F', '#FFAB45', '#FFE057', '#65D795', '#68CCFF', '#A689FF'],
    fur: '#FFA144', stripe: '#BA5828', muzzle: '#FFF4DB', nose: '#FF8187',
  },
  lostStar: {
    keys: [
      { top: '#A3E5FF', base: '#54C1FF', edge: '#2496E8', ink: '#123F82' },
      { top: '#FFCAE0', base: '#FF8EB9', edge: '#E55D96', ink: '#891944' },
      { top: '#9FFAE1', base: '#53DFB4', edge: '#22B68D', ink: '#005748' },
      { top: '#E6CEFF', base: '#BD9BFF', edge: '#9770E2', ink: '#542194' },
    ],
    sun: '#FFF986', honey: '#FFCA2C', toasted: '#F49322', blush: '#FF8A65',
    face: '#784328', sky: '#D5F4FF', skyEdge: '#79BDF5', starSlot: '#FFF4C7',
    goldInk: '#984605', shadow: 'rgba(24,78,158,.20)', glare: 'rgba(255,255,255,.77)',
    deepSlot: '#454580', deepEdge: '#9894DE', veiling: 'rgba(21,38,86,.49)', lavender: '#D9C6FF',
  },
  cloudCard: {
    // Акценты слова и крупной буквы в порядке палитр studyColors.
    vowels: ['#CB3156', '#B3490D', '#996000', '#B8356C', '#AD337B'],
    consonants: ['#205DC4', '#007280', '#16764B', '#8740B4', '#465ACA', '#00736F', '#6E43CD'],
    mist: '#E5F3FF',
    nightMist: '#454479',
    gold: '#FFAE19',
  },
  vocab: {
    sky: ['#87D9FF', '#CEF2FF', '#FFF6D0'] as const,
    title: '#204672', blue: '#2266AE', shadow: '#6DB7D8',
    meadow: '#ADE395', hill: '#8DD6B8', grass: '#6DC69C', leaf: '#40A68B',
    pine: '#329583', cloud: '#F6FDFF',
    well: '#DFEDF6', toyShadow: 'rgba(25,54,102,0.16)',
    grades: {
      1: { sky: '#BCFDE5', base: '#57DEC3', edge: '#249F93', ink: '#106C65' },
      2: { sky: '#FFF3A9', base: '#FFCA4E', edge: '#E49028', ink: '#90480F' },
      3: { sky: '#FFDAD4', base: '#FF9183', edge: '#DB6159', ink: '#A5343E' },
      4: { sky: '#E6D7FF', base: '#B299FF', edge: '#8461D1', ink: '#623AA0' },
    },
  },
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
  machineTop: '#37C7BC',
  machineFace: '#158E91',
  machineEdge: '#11646F',
  machineInk: '#183448',
  machinePaper: '#FFFCED',
  white: '#FFFFFF', // «белый» как цвет текста/иконок (не зависит от темы)
  surface: '#FFFFFF', // карточки, панели
  surfaceLight: '#FFF3C4', // светлые акценты (бейджи)
  surfaceMuted: '#EFE7D6', // нейтральные (слоты, пустые карточки)
  // Текст сайта bukwosha.ru (--text-primary / --text-secondary): тёплый шоколад
  // вместо серого - тот же оттенок, что у подписей и слогана на витрине.
  textPrimary: '#3D2B1F', // основной текст
  textSecondary: '#7A5C4A', // вторичный текст (контраст - см. theme.test.ts)
  textMuted: '#7D6B52', // приглушённый текст: 5.1:1 на белом (было 2.55:1)

  // ─── Акцентные цвета ──────────────────────────────────
  accentBlue: '#4D96FF',
  // Тёмная пара accentBlue для ТЕКСТА на белых карточках (parents, ревью
  // 2026-11-17): accentBlue #4D96FF на белом даёт 2.95:1. #1F6FD6 - 4.88:1
  // на белом (≥4.5 даже для мелкого текста), оттенок в семье accentBlue.
  accentBlueDark: '#1F6FD6',
  // Голубоватая заливка активного языка в переключателе РУ/EN (шапка меню)
  accentSky: '#9ED3F8',
  accentGreen: '#6BCB77',
  accentRed: '#FF6B6B',
  accentYellow: '#FFD93D',
  accentOrange: '#FFA726',
  accentPurple: '#A66DD4',
  accentGold: '#FFB800',
  // Коричневый для мозаики «Волшебная мозаика» (ствол, шляпка, крыша)
  accentBrown: '#A0673A',
  // Сказки по слогам: цвета витрины (theme.css) - гласные и ночной режим фонарика
  siteVowel: '#B8443A',
  // «Волшебный фонарик» сказок по слогам (как .flash-dim/.fsyl--lit на сайте)
  flashWarm: '#FFE9A8',
  beamCenter: 'rgba(255, 222, 129, 0.24)',
  beamEdge: 'rgba(9, 6, 36, 0.34)',
  flashWarmDeep: '#FFDB76',
  flashDim: '#090624',
  flashHighlight: 'rgba(255, 236, 170, 0.97)',
  flashStripe: 'rgba(255, 236, 170, 0.16)',
  karaokeStripe: 'rgba(255, 213, 79, 0.34)',
  flashOnWarm: '#3D2B1F',
  flashVowel: '#B0392B',
  nightBg: '#1B1A33',
  nightBgMid: '#23214A',
  nightCard: '#2A2855',
  nightText: '#F1ECFF',
  nightTextSecondary: '#CFC6EA',
  nightVowel: '#FF9A90',
  menuNight: {
    rim: '#ADBFFA',
    captionFade: ['rgba(31,35,81,0)', 'rgba(31,35,81,0.86)', '#202453'] as const,
    locations: [0, 0.32, 1] as const,
  },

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

  // ─── Стиль сайта bukwosha.ru (2026-12-09, по запросу владельца) ─────
  // Градиент кнопок сайта (--btn-flow) = цвета букв «БУКВОШИ» из логотипа:
  // Б(синий) → А(циан) → У(зелёный) → А(циан) → Б(синий). Крайние стопы
  // равны, поэтому при сдвиге «фона» кнопка переливается без шва.
  LETTER_FLOW: ['#4D96FF', '#3BC9DB', '#6BCB77', '#3BC9DB', '#4D96FF'] as const,
  // Тёплая пара CTA сайта (--btn-flow-warm): К → О → К (оранжево-розовая).
  LETTER_FLOW_WARM: ['#FFA726', '#F472B6', '#FFA726'] as const,
  // Текст на пилюлях сайта (--on-letter): тёмный шоколад - на всех стопах
  // градиента контраст 4.5-6.9:1 (белый на пастели не проходит).
  textOnLetter: '#3D2B1F',

  // ─── Нейтральные, состояния, декор ────────────────────
  borderWarm: '#D9CDB4', // тёплая песочная граница (слоты, свитчи, контуры букв)
  success: '#4CAF50', // зелёный успех (включённые переключатели)
  successBg: '#EAF6EC', // светло-зелёный фон успеха
  danger: '#E74C3C', // красный (сброс, предупреждения)
  textSoft: '#A0A0A0', // мягкий серый текст
  textDark: '#333333', // тёмный текст на светлых иконках
  // Текст на средних акцентных подложках (синий/фиолетовый/красный/зелёный):
  // белый там даёт 1.9–3.7:1, этот - 4.5–8.2:1 (WCAG AA для обычного текста)
  textOnAccent: '#1F1F1F',
  // Тёмные пары акцентов для ЦИФР на белых карточках (trophies, ревью
  // 2026-11-17 P2-1/P2-7): светлые accentGold/accentRed/accentGreen на белом
  // дают 1.73/2.78/2.01:1 - цифры звёзд/серии/достижений и значения рекордов
  // были почти невидимы. Замена (WCAG на surface #FFFFFF):
  // goldTextDark 5.30:1, redTextDark 5.44:1, greenTextDark 5.13:1 - ≥4.5:1.
  goldTextDark: '#8B6508',
  redTextDark: '#C0392B',
  greenTextDark: '#2E7D32',
  playerBg: '#000000', // фон видеоплеера, подложка карточки
  glowYellow: '#FFE066', // жёлтое свечение текста
  glowGreen: '#C8EFC0', // зелёное свечение текста

  // ─── Специальные ──────────────────────────────────────
  star: '#FFB800',
  starDark: '#B8860B',
  // Тёплый (шоколадно-коричневый) цвет слогана «От буквы к слову - играя!»
  // (решение владельца 2026-11-09, было textSecondary - холодный серый).
  // Контраст на верхней точке BG_GRADIENT #A8D8FF - 4.71:1 (норма ≥4.5:1),
  // на середине #E8F4FF - 6.36:1. Замер - jest theme.test, отчёт
  // docs/menu-ux-signals-2026-11-09.md.
  sloganWarm: '#8B4513',
  // Тёплый оранжево-красный акцент для целевой буквы задания (spot-it).
  // Отличается от sloganWarm (тёмный шоколад) яркостью и оттенком. Контраст
  // WCAG: 5.2:1 на белом, 3.4:1 на верхней точке BG_GRADIENT #A8D8FF -
  // крупный жирный текст (26 px bold) проходит порог 3:1.
  letterHighlightWarm: '#C2410C',

  // ─── «Собери слово» (build-word) ───────────────────────
  slotNumberText: '#9AA5B1', // номер в пустом слоте
  winFlash: '#4ADE80', // зелёная вспышка экрана при победе
  goldBright: '#F5C518', // золотое слово (каждое 5-е): обводка карточки
  shadowGoldColor: 'rgba(245, 197, 24, 0.45)', // золотое свечение карточки/бейджей

  // ─── «Кубики Зайцева» (zaitsev-cubes) ───────────────────
  // Цвета - по методике Зайцева: золотой (гласный склад), синий (твёрдый), зелёный (мягкий).
  // Контраст текста на передней грани (WCAG, по расчёту): #3E2723 на #FFC94A - 9.0:1,
  // #0B2B47 на #5DB5F0 - 6.4:1, #0E3119 на #5EC97E - 6.8:1. Все ≥ 4.5:1.
  zaitsevVowelBg: '#FFC94A',
  zaitsevVowelBgLight: '#FFE28A',
  zaitsevVowelBgDark: '#E0A800',
  zaitsevVowelText: '#3E2723',
  zaitsevVowelBorder: '#B07800',
  zaitsevHardBg: '#5DB5F0',
  zaitsevHardBgLight: '#9ED3F8',
  zaitsevHardBgDark: '#2887C5',
  zaitsevHardText: '#0B2B47',
  zaitsevHardBorder: '#1E6CA0',
  zaitsevSoftBg: '#5EC97E',
  zaitsevSoftBgLight: '#98DEA9',
  zaitsevSoftBgDark: '#2E9A4F',
  zaitsevSoftText: '#0E3119',
  zaitsevSoftBorder: '#1D6A36',

  // ─── «Мозаика» (mosaic) ────────────────────────────────
  mosaicCellBorder: 'rgba(0, 0, 0, 0.25)', // пунктирный контур пустой ячейки холста
  mosaicCellFill: 'rgba(255, 255, 255, 0.28)', // едва заметная подложка ячейки
  mosaicHintGlow: 'rgba(255, 184, 0, 0.55)', // золотое свечение подсвеченной ячейки

  // ─── Тени (boxShadow) ──────────────────────────────────
  // Цвета теней для boxShadow-массивов в SIZES и активных состояний
  shadowSmColor: 'rgba(0, 0, 0, 0.10)',
  shadowMdColor: 'rgba(0, 0, 0, 0.15)',
  shadowLgColor: 'rgba(0, 0, 0, 0.20)',
  shadowXlColor: 'rgba(0, 0, 0, 0.30)',
  shadowGlowColor: 'rgba(0, 0, 0, 0.50)', // усиленная тень активных элементов (LetterCell)

  // ─── Оверлеи и подложки (study) ───────────────────────
  overlaySoft: 'rgba(0, 0, 0, 0.35)', // мягкое затемнение позади модалок (Мемори - победа)
  overlayLight: 'rgba(0, 0, 0, 0.55)',
  overlayDeep: 'rgba(0, 0, 0, 0.75)',
  // Подпись карточки spot-it в EN-режиме (лёгкий режим, как в en-game):
  // без подложки, мягкий персиково-розовый текст; читаемость поверх
  // картинки даёт тёмная обводка (двухслойный текст: тёмный слой
  // spotCaptionOutline снизу) + тень.
  spotCaptionText: '#FFB3A7',
  spotCaptionOutline: '#3A2225',
  spotCaptionShadow: 'rgba(40, 20, 20, 0.9)',
  glassLight: 'rgba(255, 255, 255, 0.6)',
  glassSolid: 'rgba(255, 255, 255, 0.95)',
  glassFaint: 'rgba(255, 255, 255, 0.2)', // пустой слот зоны событий (змея)
  hairline: 'rgba(0, 0, 0, 0.08)',
  scrimTransparent: 'rgba(0, 0, 0, 0)', // прозрачная точка градиента-скрима под подписью кнопки-логотипа (index)
  // Лёгкое тёплое затенение locked-карточек меню (2026-11-18): вместо серого
  // rgba(0,0,0,0.3) + opacity 0.65/0.5 - «карточка ждёт видео», а не «закрыто».
  // rgb(61,43,31) - тёмный шоколад из палитры витрины (семейство sloganWarm).
  lockedCardWarm: 'rgba(61, 43, 31, 0.15)',
  sparkGlow: 'rgba(255, 200, 0, 0.8)',
  letterGlow: 'rgba(255, 255, 255, 0.6)',
  // Блик на шарике (стеклянный отблеск) и вспышка фона при победе (accentGold)
  bubbleGloss: 'rgba(255, 255, 255, 0.45)',
  victoryFlash: 'rgba(255, 184, 0, 0.4)',
  // Мягкое свечение головы змейки (зелёный акцент, полупрозрачное)
  snakeHeadGlow: 'rgba(107, 203, 119, 0.55)',
  eraserTint: 'rgba(138, 138, 138, 0.28)', // кружок ластика в рисовалке

  // ─── Ночной режим (snake, 7.3) ────────────────────────
  nightBoardBg: '#1A1A2E', // тёмный холст
  nightGrid: '#2A2A4E', // линии сетки ночью

  // ─── Погоды змейки (snake, этап погод): фон холста и сетка ──
  snakeGridSand: '#D4B896', // тёплая песочная сетка - «Солнце» и «Осень»
  weatherRainBoard: '#E8F4FF', // «Дождь»: голубой холст
  weatherRainGrid: '#A8C8F8', // «Дождь»: сетка
  weatherSnowBoard: '#F0F8FF', // «Снег»: снежно-белый холст
  weatherSnowGrid: '#C8E0F8', // «Снег»: сетка
  weatherFogBoard: '#F0F0F0', // «Туман»: серый холст
  weatherFogGrid: '#D0D0D0', // «Туман»: сетка
  weatherAutumnBoard: '#FFF3E0', // «Осень»: тёплый холст
  weatherFogBand: 'rgba(255, 255, 255, 0.4)', // полосы тумана
  weatherSunRay: '#FFD870', // лучи «Солнца» (прозрачность анимируется в слое)

  // ─── Радужная кисть (trace-letter) ────────────────────
  // 7 опорных точек спектра (красный → фиолетовый): штрих разбивается
  // на ~24 сегмента, каждый - своего цвета. НЕ то же, что rainbowColors
  // (пастельный скин змейки) - тут чистые спектральные hues.
  rainbowStops: ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#00BFFF', '#0000FF', '#8B00FF'],

  // ─── Скины змейки (snake, 3.2) ────────────────────────
  rainbowColors: ['#FF6B6B', '#FFB800', '#6BCB77', '#4D96FF', '#A66DD4'], // скин «Радуга»
  fireHead: '#E53935', // скин «Огонь»: голова
  fireBody: '#FF9800', // скин «Огонь»: тело (чётные круги)
  fireBodyAlt: '#FFB300', // скин «Огонь»: тело (нечётные круги)
  iceHead: '#81D4FA', // скин «Лёд»: голова
  iceBody: '#E1F5FE', // скин «Лёд»: тело (чётные круги)
  iceBodyAlt: '#B3E5FC', // скин «Лёд»: тело (нечётные круги)

  // ─── Сезонные темы (snake, 3.3): выдаются магическим кружком 🌈 ──
  seasons: [
    { key: 'winter', emoji: '❄️', name: 'Зима!', bg: '#E8F4FF', grid: '#B8D8F8', snakeColor: '#4D96FF' },
    { key: 'autumn', emoji: '🍂', name: 'Осень!', bg: '#FFF3E0', grid: '#D4B896', snakeColor: '#FFA726' },
    { key: 'spring', emoji: '🌸', name: 'Весна!', bg: '#FFF0F5', grid: '#F8C8DC', snakeColor: '#6BCB77' },
    { key: 'summer', emoji: '☀️', name: 'Лето!', bg: '#FFFCE8', grid: '#FFE066', snakeColor: '#FFB800' },
    { key: 'night', emoji: '🌙', name: 'Ночь!', bg: '#1A1A2E', grid: '#2A2A4E', snakeColor: '#A66DD4' },
  ],

  // ─── Погодные эффекты и HUD (bubbles) ─────────────────
  glassSoft: 'rgba(255, 255, 255, 0.5)',
  // Блик на рубашке карточек «Мемори» (2026-11-16): верхняя кромка белого
  glossTop: 'rgba(255, 255, 255, 0.28)',
  snowFlake: 'rgba(255, 255, 255, 0.95)',
  snowEdge: 'rgba(180, 210, 235, 0.6)',
  rainDrop: 'rgba(90, 140, 190, 0.55)',
  flashWhite: 'rgba(255, 255, 255, 0.9)',
  fogCloud: 'rgba(255, 255, 255, 0.35)',
  lightningBeam: 'rgba(255, 235, 120, 0.9)',
  // ─── Погодные эффекты Reanimated (bubbles/WeatherLayer) ──
  rainDropFar: 'rgba(150, 182, 216, 0.35)', // дальний слой капель (параллакс)
  stormDrop: 'rgba(176, 196, 238, 0.6)', // капли в грозу - ярче на тёмном фоне
  snowGlow: 'rgba(206, 234, 252, 0.45)', // мягкое ядро крупного снежного пятна
  sunHalo: 'rgba(255, 206, 96, 0.42)', // ореол солнца
  sunRay: 'rgba(255, 226, 138, 0.6)', // лучи солнца
  moonHalo: 'rgba(226, 236, 255, 0.22)', // ореол луны
  starWarm: 'rgba(255, 244, 214, 0.95)', // тёплые звёзды (часть из них)
  hazeSoft: 'rgba(255, 255, 255, 0.14)', // статичная дымка тумана
  flashSoft: 'rgba(255, 255, 255, 0.5)', // вторая, более мягкая вспышка грозы
  inkShadow: 'rgba(0, 0, 0, 0.6)',
};

/**
 * Тёмная тема (как .theme-night на сайте bukwosha.ru): те же значения
 * фона/текста/карточек, что в showcase/src/styles/theme.css.
 * Акцентная палитра букв/игр остаётся прежней - она и так читается на тёмном,
 * а текстовые/фоновые токены подменяются на ночные.
 */
const NIGHT_THEME = {
  ...LIGHT_THEME,
  backgroundGradient: {
    ...LIGHT_THEME.backgroundGradient,
    colors: ['#1B1A33', '#23214A', '#2D2A52'] as const,
  },
  surface: '#2A2855',
  surfaceLight: '#322E60',
  surfaceMuted: '#3B376B',
  textPrimary: '#F1ECFF',
  textSecondary: '#CFC6EA',
  textMuted: '#B9AFD8',
  accentBlueDark: '#9FD0FF',
  siteVowel: '#FF9A90',
  LETTER_FLOW: ['#9EC9FF', '#7FD8E0', '#A8E6A8', '#7FD8E0', '#9EC9FF'] as const,
  LETTER_FLOW_WARM: ['#FFCC80', '#F9A8D4', '#FFCC80'] as const,
  textOnLetter: '#3D2B1F',
  borderWarm: '#4B467A',
  successBg: '#20382D',
  goldTextDark: '#FFD27A',
  redTextDark: '#FF9A90',
  greenTextDark: '#A8E6A8',
  sloganWarm: '#E6DBFF',
  letterHighlightWarm: '#FFB267',
  slotNumberText: '#8F86B0',
  shadowSmColor: 'rgba(0, 0, 0, 0.40)',
  shadowMdColor: 'rgba(0, 0, 0, 0.45)',
  shadowLgColor: 'rgba(0, 0, 0, 0.50)',
  shadowXlColor: 'rgba(0, 0, 0, 0.55)',
  shadowGlowColor: 'rgba(0, 0, 0, 0.60)',
  glassLight: 'rgba(255, 255, 255, 0.16)',
  glassSolid: 'rgba(42, 40, 85, 0.95)',
  glassFaint: 'rgba(255, 255, 255, 0.12)',
  hairline: 'rgba(255, 255, 255, 0.14)',
  lockedCardWarm: 'rgba(10, 8, 30, 0.40)',
  letterGlow: 'rgba(255, 255, 255, 0.35)',
  bubbleGloss: 'rgba(255, 255, 255, 0.30)',
  eraserTint: 'rgba(200, 200, 255, 0.25)',
  glassSoft: 'rgba(255, 255, 255, 0.14)',
  glossTop: 'rgba(255, 255, 255, 0.18)',
} as unknown as typeof LIGHT_THEME;

/** Ключи-строки, которые на веб-сборке становятся CSS-переменными. */
const CSS_VAR_KEYS = [
  'surface',
  'surfaceLight',
  'surfaceMuted',
  'textPrimary',
  'textSecondary',
  'textMuted',
  'accentBlueDark',
  'accentSky',
  'siteVowel',
  'borderWarm',
  'successBg',
  'goldTextDark',
  'redTextDark',
  'greenTextDark',
  'sloganWarm',
  'letterHighlightWarm',
  'slotNumberText',
  'shadowSmColor',
  'shadowMdColor',
  'shadowLgColor',
  'shadowXlColor',
  'shadowGlowColor',
  'glassLight',
  'glassSolid',
  'glassFaint',
  'hairline',
  'lockedCardWarm',
  'letterGlow',
  'bubbleGloss',
  'eraserTint',
  'glassSoft',
  'glossTop',
] as const;

export type ThemePalette = typeof LIGHT_THEME;

const cssKebab = (key: string): string => key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const cssVar = (key: string): string => `var(--bk-${cssKebab(key)})`;

/** CSS-переменные обеих тем: :root - светлая, .theme-night - тёмная. */
function buildThemeCss(): string {
  const root: string[] = [];
  const night: string[] = [];
  for (const key of CSS_VAR_KEYS) {
    const l = LIGHT_THEME[key] as string;
    const n = NIGHT_THEME[key] as string;
    root.push(`--bk-${cssKebab(key)}:${l};`);
    if (n !== l) night.push(`--bk-${cssKebab(key)}:${n};`);
  }
  const gLight = LIGHT_THEME.backgroundGradient.colors;
  const gNight = NIGHT_THEME.backgroundGradient.colors;
  const gKeys = ['top', 'mid', 'bottom'] as const;
  gKeys.forEach((name, i) => {
    root.push(`--bk-bg-${name}:${gLight[i]};`);
    if (gNight[i] !== gLight[i]) night.push(`--bk-bg-${name}:${gNight[i]};`);
  });
  for (const [name, lightArr, nightArr] of [
    ['letter-flow', LIGHT_THEME.LETTER_FLOW, NIGHT_THEME.LETTER_FLOW],
    ['letter-flow-warm', LIGHT_THEME.LETTER_FLOW_WARM, NIGHT_THEME.LETTER_FLOW_WARM],
  ] as const) {
    lightArr.forEach((c, i) => {
      root.push(`--bk-${name}-${i + 1}:${c};`);
      if (nightArr[i] !== c) night.push(`--bk-${name}-${i + 1}:${nightArr[i]};`);
    });
  }
  return `:root{${root.join('')}}\nhtml.theme-night{color-scheme:dark;${night.join('')}}`;
}

export const THEME_CSS = buildThemeCss();

function buildWebTheme(): ThemePalette {
  const out: Record<string, unknown> = { ...LIGHT_THEME };
  for (const key of CSS_VAR_KEYS) out[key] = cssVar(key);
  out.backgroundGradient = {
    ...LIGHT_THEME.backgroundGradient,
    colors: [
      'var(--bk-bg-top)',
      'var(--bk-bg-mid)',
      'var(--bk-bg-bottom)',
    ] as [string, string, string],
  };
  out.LETTER_FLOW = LIGHT_THEME.LETTER_FLOW.map((_, i) => `var(--bk-letter-flow-${i + 1})`);
  out.LETTER_FLOW_WARM = LIGHT_THEME.LETTER_FLOW_WARM.map((_, i) => `var(--bk-letter-flow-warm-${i + 1})`);
  return out as unknown as ThemePalette;
}

/** На веб-сборке токены - CSS-переменные (мгновенная смена темы); на native - светлая палитра. */
export const APP_THEME: ThemePalette = Platform.OS === 'web' ? buildWebTheme() : LIGHT_THEME;

export function getThemePalette(mode: 'light' | 'night'): ThemePalette {
  return mode === 'night' ? NIGHT_THEME : LIGHT_THEME;
}

/**
 * Палитра рисовалки «Нарисуй и угадай» - 19 цветов (яркие, «красочные»).
 * Белый - первый: белый фон холста им же и «затирается», плюс рамка-кружок.
 * Hex живут только здесь (правило дизайн-системы), экран импортирует список.
 */
export const DRAW_PALETTE: { color: string; label: string }[] = [
  { color: LIGHT_THEME.white, label: 'Белый' },
  { color: '#FF3B30', label: 'Красный' },
  { color: '#FF9500', label: 'Оранжевый' },
  { color: '#FFCC00', label: 'Жёлтый' },
  { color: '#34C759', label: 'Зелёный' },
  { color: '#7ED321', label: 'Салатовый' },
  { color: '#2E7D32', label: 'Тёмно-зелёный' },
  { color: '#00C7BE', label: 'Бирюзовый' },
  { color: '#30B0C7', label: 'Голубой' },
  { color: '#007AFF', label: 'Синий' },
  { color: '#1F4E9C', label: 'Тёмно-синий' },
  { color: '#5856D6', label: 'Индиго' },
  { color: '#AF52DE', label: 'Фиолетовый' },
  { color: '#FF2D55', label: 'Розовый' },
  { color: '#A2845E', label: 'Коричневый' },
  { color: '#5D4037', label: 'Кофейный' },
  { color: '#8E8E93', label: 'Серый' },
  { color: '#FFDBAC', label: 'Телесный' },
  { color: '#1C1C1E', label: 'Чёрный' },
];

/**
 * Палитра раскраски (coloring) - 10 цветов для закрашивания контурных картинок.
 * Подбор: крупные кружки палитры должны покрыть предметы раскрасок А...З
 * (арбуз, бабочка, воробей, гриб, дом, енот, ёжик, жук, заяц). Белый не нужен -
 * холст раскраски белый. Hex живут только здесь (правило дизайн-системы),
 * экран импортирует список.
 */
export const COLORING_PALETTE: { color: string; label: string }[] = [
  { color: '#FF3B30', label: 'Красный' },
  { color: '#FF9500', label: 'Оранжевый' },
  { color: '#FFCC00', label: 'Жёлтый' },
  { color: '#34C759', label: 'Зелёный' },
  { color: '#30B0C7', label: 'Голубой' },
  { color: '#007AFF', label: 'Синий' },
  { color: '#AF52DE', label: 'Фиолетовый' },
  { color: '#FF2D55', label: 'Розовый' },
  { color: '#A2845E', label: 'Коричневый' },
  { color: '#1C1C1E', label: 'Чёрный' },
];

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
 * радуга - 7 цветов.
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

/** Сезонный тип (snake, 3.3): ключевая строка сайта + тема, выдаваемая магическим 🌈 */
export type SeasonTheme = {
  key: 'winter' | 'autumn' | 'spring' | 'summer' | 'night';
  emoji: string;
  name: string; // «Зима!» - озвучка при съедании
  bg: string; // фон холста на раунд
  grid: string; // цвет линий сетки на раунд
  snakeColor: string; // цвет головы/пустых кругов на раунд
};

/** Тип склада Зайцева: гласный / твёрдый / мягкий (см. syllableKind в data/zaitsevData.ts) */
export type SyllableKind = 'vowel' | 'hard' | 'soft';

/**
 * Цвета кубиков «Зайцева» по типу склада (методика: золотый/синий/зелёный).
 * Токены - из APP_THEME выше (правило дизайн-системы: hex только здесь).
 */
export const CUBE_COLORS: Record<SyllableKind, {
  bg: string; // передняя грань
  bgLight: string; // верхняя грань (светлее)
  bgDark: string; // правая грань (темнее)
  text: string; // текст на передней грани
  border: string; // обводка/подсказка
}> = {
  vowel: {
    bg: APP_THEME.zaitsevVowelBg,
    bgLight: APP_THEME.zaitsevVowelBgLight,
    bgDark: APP_THEME.zaitsevVowelBgDark,
    text: APP_THEME.zaitsevVowelText,
    border: APP_THEME.zaitsevVowelBorder,
  },
  hard: {
    bg: APP_THEME.zaitsevHardBg,
    bgLight: APP_THEME.zaitsevHardBgLight,
    bgDark: APP_THEME.zaitsevHardBgDark,
    text: APP_THEME.zaitsevHardText,
    border: APP_THEME.zaitsevHardBorder,
  },
  soft: {
    bg: APP_THEME.zaitsevSoftBg,
    bgLight: APP_THEME.zaitsevSoftBgLight,
    bgDark: APP_THEME.zaitsevSoftBgDark,
    text: APP_THEME.zaitsevSoftText,
    border: APP_THEME.zaitsevSoftBorder,
  },
};
