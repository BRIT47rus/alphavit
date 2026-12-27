/**
 * Пресеты фонового декора для всех экранов (решение владельца 2026-11-09:
 * «BG-иконки только на главном - применять на всех играх и экранах, сделать
 * динамичными и разными»).
 *
 * Картинки - существующие webp из assets/images/background/ (карта MENU_DECOR
 * в utils/menuDecor.ts): облачко ×2, солнце, звёзды ×2, радуга. Новые файлы
 * не добавляли (чего не хватает - в отчёте docs/menu-ux-signals-2026-11-09.md).
 *
 * Правила прозрачности (решение владельца): игровые экраны 0.08–0.12
 * (декор не отвлекает от поля), меню/трофеи 0.15–0.18. «Динамичность»:
 * у облака и звёзд по 2 варианта - каждые variantSwitchMs (30–60 с) вариант
 * меняется crossfade'ом 1 с; у каждой картинки своя базовая анимация
 * (облако - дрейф ±15 px/8 с, солнце - пульс 6 %/4 с, звёзды - мерцание,
 * радуга - мягкое «дыхание»). «Уменьшить движение»: всё статично.
 *
 * Позиции - ДОЛИ экрана: left/right - от соответствующего края (доля ширины),
 * top/bottom - от соответствующего края (доля высоты), size - доля ширины
 * (квадратный бокс, contentFit contain). Отрицательная доля left/right -
 * картинка выглядывает за край экрана (как на главном экране до этой волны).
 */

export type DecorKind = 'cloud' | 'sun' | 'stars' | 'rainbow';

export type DecorSpec = {
  kind: DecorKind;
  /** Доля ширины экрана; отрицательная - за левый/правый край. */
  left?: number;
  right?: number;
  /** Доля высоты экрана; отрицательная - за верхний/нижний край. */
  top?: number;
  bottom?: number;
  /** Бокс картинки - доля ширины экрана. */
  size: number;
  /** Прозрачность слоя: игровые 0.08–0.12, меню/трофеи 0.15–0.18. */
  opacity: number;
  /** false - без анимации (спокойные экраны: родители). */
  animate?: boolean;
};

/** Ключи пресетов - по одному на каждый из 17 экранов. */
export type ScreenPresetKey =
  | 'menu'
  | 'study'
  | 'bubbles'
  | 'match3'
  | 'game'
  | 'buildWord'
  | 'buildSentence'
  | 'missingLetter'
  | 'memory'
  | 'traceLetter'
  | 'snake'
  | 'mosaic'
  | 'zaitsevCubes'
  | 'trophies'
  | 'parents'
  | 'parentZone'
  | 'wordAlbum'
  | 'findCats'
  | 'spotIt'
  | 'drawLetter'
  | 'letterPiano'
  | 'coloring'
  | 'coloringCanvas'
  | 'slovarnyeSlova'
  | 'rebus'
  | 'dorozhka'
  | 'parovozik';

export type ScreenPreset = {
  items: DecorSpec[];
  /** Период смены варианта (облако/звёзды), 0 - вариант фиксируется на монтирование. */
  variantSwitchMs?: number;
};

export const BACKGROUND_PRESETS: Record<ScreenPresetKey, ScreenPreset> = {
  // Главный экран: прежний вид (совпадает с декором до этой волны 1:1)
  menu: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', left: -0.05, top: 0.08, size: 0.28, opacity: 0.18 },
      { kind: 'sun', right: -0.02, top: 0.03, size: 0.18, opacity: 0.15 },
      // Варианты звёзд мерцают 0.2–0.35 - базовая прозрачность 0.2
      { kind: 'stars', left: 0.02, bottom: 0.06, size: 0.15, opacity: 0.2 },
    ],
  },

  // «Азбука»: облака + солнце
  study: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', left: -0.04, top: 0.1, size: 0.22, opacity: 0.1 },
      { kind: 'sun', right: -0.02, top: 0.05, size: 0.15, opacity: 0.09 },
    ],
  },

  // «Шарики»: звёзды + облачко; при активной погоде слой не рисуется (decor=false)
  bubbles: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'stars', right: 0.04, top: 0.08, size: 0.12, opacity: 0.08 },
      { kind: 'cloud', left: -0.04, bottom: 0.07, size: 0.2, opacity: 0.08 },
    ],
  },

  // «3 в ряд»: солнце + облачко
  match3: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'sun', left: 0.03, top: 0.06, size: 0.14, opacity: 0.09 },
      { kind: 'cloud', right: -0.04, bottom: 0.08, size: 0.18, opacity: 0.09 },
    ],
  },

  // «Найди букву»: облачко + звёзды
  game: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', right: -0.03, top: 0.09, size: 0.2, opacity: 0.1 },
      { kind: 'stars', left: 0.03, bottom: 0.05, size: 0.13, opacity: 0.08 },
    ],
  },

  // «Собери слово»: звёзды + облачко
  buildWord: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'stars', right: 0.03, top: 0.07, size: 0.12, opacity: 0.09 },
      { kind: 'cloud', left: -0.04, bottom: 0.06, size: 0.2, opacity: 0.1 },
    ],
  },

  // «Собери предложение»: облачко + солнце
  buildSentence: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', left: -0.05, top: 0.09, size: 0.2, opacity: 0.09 },
      { kind: 'sun', right: 0.02, bottom: 0.12, size: 0.13, opacity: 0.08 },
    ],
  },

  // «Буква потерялась»: солнце + звёзды
  missingLetter: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'sun', right: -0.02, top: 0.07, size: 0.14, opacity: 0.08 },
      { kind: 'stars', left: 0.03, top: 0.1, size: 0.12, opacity: 0.08 },
    ],
  },

  // «Мемори»: облачко + звёзды
  memory: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', right: -0.04, top: 0.08, size: 0.19, opacity: 0.1 },
      { kind: 'stars', left: 0.02, top: 0.12, size: 0.12, opacity: 0.08 },
    ],
  },

  // «Рисовалка»: радуга (кисть - радужная) + облачко
  traceLetter: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'rainbow', right: 0.02, top: 0.07, size: 0.14, opacity: 0.1 },
      { kind: 'cloud', left: -0.04, bottom: 0.07, size: 0.19, opacity: 0.09 },
    ],
  },

  // «Змейка»: звёзды + облачко (погода змейки - отдельный слой, не трогаем)
  snake: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'stars', right: 0.03, top: 0.07, size: 0.12, opacity: 0.08 },
      { kind: 'cloud', left: -0.05, bottom: 0.08, size: 0.2, opacity: 0.08 },
    ],
  },

  // «Мозаика»: радуга + облачко
  mosaic: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'rainbow', left: 0.02, top: 0.08, size: 0.13, opacity: 0.1 },
      { kind: 'cloud', right: -0.04, bottom: 0.08, size: 0.18, opacity: 0.08 },
    ],
  },

  // «Кубики Зайцева»: солнце + облачко
  zaitsevCubes: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'sun', left: 0.03, top: 0.08, size: 0.14, opacity: 0.09 },
      { kind: 'cloud', right: -0.05, bottom: 0.1, size: 0.19, opacity: 0.08 },
    ],
  },

  // «Трофеи»: звёзды + солнце - как главный экран (0.15–0.18)
  trophies: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'stars', right: 0.02, top: 0.08, size: 0.15, opacity: 0.17 },
      { kind: 'sun', left: 0.03, top: 0.04, size: 0.16, opacity: 0.15 },
    ],
  },

  // «Для родителей»: спокойный - одно статичное облако, без мерцания
  parents: {
    items: [
      { kind: 'cloud', left: -0.05, bottom: 0.1, size: 0.22, opacity: 0.12, animate: false },
    ],
  },

  // Родительская зона змейки: спокойное облако без анимации
  parentZone: {
    items: [
      { kind: 'cloud', right: -0.04, top: 0.08, size: 0.2, opacity: 0.1, animate: false },
    ],
  },

  // «Альбом слов»: звёзды + облачко
  wordAlbum: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'stars', left: 0.03, top: 0.09, size: 0.12, opacity: 0.11 },
      { kind: 'cloud', right: -0.04, top: 0.05, size: 0.2, opacity: 0.1 },
    ],
  },

  // «Найди и покажи»: облачко + звёзды
  findCats: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', left: -0.04, top: 0.08, size: 0.2, opacity: 0.1 },
      { kind: 'stars', right: 0.03, bottom: 0.06, size: 0.12, opacity: 0.09 },
    ],
  },
  spotIt: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', left: -0.04, top: 0.08, size: 0.2, opacity: 0.09 },
      { kind: 'stars', right: 0.03, bottom: 0.06, size: 0.12, opacity: 0.08 },
    ],
  },

  // «Ребусы»: звёзды (шифр-секрет) + солнце
  rebus: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'stars', left: -0.02, top: 0.08, size: 0.13, opacity: 0.09 },
      { kind: 'sun', right: -0.02, top: 0.06, size: 0.13, opacity: 0.08 },
    ],
  },

  // «Тянем дорожку»: радуга (дорожка!) + облачко - как drawLetter
  dorozhka: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'rainbow', left: 0.02, top: 0.07, size: 0.13, opacity: 0.1 },
      { kind: 'cloud', right: -0.04, bottom: 0.08, size: 0.18, opacity: 0.09 },
    ],
  },

  // «Паровозик звуков»: облачко + солнце - дорожное небо для паровоза
  parovozik: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', left: -0.04, top: 0.08, size: 0.2, opacity: 0.1 },
      { kind: 'sun', right: -0.02, top: 0.06, size: 0.13, opacity: 0.09 },
    ],
  },

  // «Нарисуй букву»: радуга (как дорожка) + облачко
  drawLetter: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'rainbow', left: 0.02, top: 0.07, size: 0.13, opacity: 0.1 },
      { kind: 'cloud', right: -0.04, bottom: 0.08, size: 0.18, opacity: 0.09 },
    ],
  },

  // «Пианино»: звёзды (музыкальное небо) + облачко
  letterPiano: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'stars', right: 0.03, top: 0.08, size: 0.12, opacity: 0.09 },
      { kind: 'cloud', left: -0.04, bottom: 0.07, size: 0.19, opacity: 0.09 },
    ],
  },

  // «Раскраски» (альбом выбора): облачко + звёзды - спокойный, как у альбомов
  coloring: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', left: -0.04, top: 0.08, size: 0.2, opacity: 0.11 },
      { kind: 'stars', right: 0.03, bottom: 0.06, size: 0.12, opacity: 0.09 },
    ],
  },

  // «Раскраска» (холст): радуга + облачко - как у рисовалок
  coloringCanvas: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'rainbow', right: 0.02, top: 0.07, size: 0.13, opacity: 0.1 },
      { kind: 'cloud', left: -0.04, bottom: 0.08, size: 0.19, opacity: 0.09 },
    ],
  },

  // «Словарные слова»: облачко + звёзды - спокойный учебный, как у альбомов
  slovarnyeSlova: {
    variantSwitchMs: 45000,
    items: [
      { kind: 'cloud', left: -0.04, top: 0.08, size: 0.2, opacity: 0.1 },
      { kind: 'stars', right: 0.03, bottom: 0.06, size: 0.12, opacity: 0.09 },
    ],
  },
};
