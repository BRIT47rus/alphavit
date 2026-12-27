/**
 * «Найди котика» (find-cats): сцена «Кухня» для поиска спрятанных котов.
 *
 * Картинка-фон и коты — отдельные ассеты (`assets/images/cats/`):
 * фон рисуется один раз, коты лежат спрайтами поверх (так работают
 * хитбоксы, «выпрыгивание» и переиспользование спрайтов).
 *
 * Координаты — доли исходника 1200×896:
 *  • x, y — центр спрайта (доля ширины/высоты сцены);
 *  • size — высота спрайта (доля высоты сцены);
 *  • hitX, hitY, hitR — круг «поймай меня» (доли ширины/высоты);
 *    по умолчанию центр совпадает с x/y. Хитбокс живёт отдельно от
 *    спрайта: у кота в корзине/горшке он на видимой голове, а не на
 *    всём спрайте с укрытием.
 *
 * Арт сгенерирован через Cloud.ru Foundation Models (см. docs/find-cats-art.md),
 * исходники — в assets/temp/cats/.
 */

export type CatSpriteId =
  | 'cat-sit-ginger'
  | 'cat-sit-grey'
  | 'cat-peek-basket'
  | 'cat-peek-pot'
  | 'cat-tail'
  | 'cat-ears';

export type CatTier = 'easy' | 'peek' | 'hard';

export type CatPlacement = {
  id: string;
  sprite: CatSpriteId;
  /** Центр спрайта: доля ширины / высоты сцены. */
  x: number;
  y: number;
  /** Высота спрайта: доля высоты сцены. */
  size: number;
  /** Круг хитбокса: центр в долях сцены, радиус — доля её высоты. */
  hitX: number;
  hitY: number;
  hitR: number;
  tier: CatTier;
};

export type CatsScene = {
  id: string;
  title: string;
  bg: number;
  width: number;
  height: number;
  placements: CatPlacement[];
};

/** Спрайты котов: исходник + соотношение сторон (ширина / высота). */
export const CAT_SPRITES: Record<CatSpriteId, { source: number; aspect: number }> = {
  'cat-sit-ginger': {
    source: require('../../assets/images/cats/cat-sit-ginger.png'),
    aspect: 349 / 512,
  },
  'cat-sit-grey': {
    source: require('../../assets/images/cats/cat-sit-grey.png'),
    aspect: 447 / 512,
  },
  'cat-peek-basket': {
    source: require('../../assets/images/cats/cat-peek-basket.png'),
    aspect: 556 / 512,
  },
  'cat-peek-pot': {
    source: require('../../assets/images/cats/cat-peek-pot.png'),
    aspect: 599 / 512,
  },
  'cat-tail': {
    source: require('../../assets/images/cats/cat-tail.png'),
    aspect: 460 / 512,
  },
  'cat-ears': {
    source: require('../../assets/images/cats/cat-ears.png'),
    aspect: 657 / 512,
  },
};

export const FIND_CATS_SCENE: CatsScene = {
  id: 'kitchen',
  title: 'Кухня',
  bg: require('../../assets/images/cats/kitchen-bg.webp'),
  width: 1200,
  height: 896,
  placements: [
    {
      id: 'table-ginger',
      sprite: 'cat-sit-ginger',
      x: 0.55,
      y: 0.49,
      size: 0.155,
      hitX: 0.55,
      hitY: 0.49,
      hitR: 0.095,
      tier: 'easy',
    },
    {
      id: 'window-grey',
      sprite: 'cat-sit-grey',
      x: 0.15,
      y: 0.585,
      size: 0.165,
      hitX: 0.15,
      hitY: 0.585,
      hitR: 0.095,
      tier: 'easy',
    },
    {
      id: 'floor-grey',
      sprite: 'cat-sit-grey',
      x: 0.7,
      y: 0.86,
      size: 0.14,
      hitX: 0.7,
      hitY: 0.86,
      hitR: 0.08,
      tier: 'easy',
    },
    {
      id: 'door-ginger',
      sprite: 'cat-sit-ginger',
      x: 0.8,
      y: 0.62,
      size: 0.15,
      hitX: 0.8,
      hitY: 0.62,
      hitR: 0.09,
      tier: 'easy',
    },
    {
      id: 'basket-peek',
      sprite: 'cat-peek-basket',
      x: 0.465,
      y: 0.8,
      size: 0.17,
      hitX: 0.465,
      hitY: 0.763,
      hitR: 0.09,
      tier: 'peek',
    },
    {
      id: 'pot-peek',
      sprite: 'cat-peek-pot',
      x: 0.245,
      y: 0.805,
      size: 0.17,
      hitX: 0.278,
      hitY: 0.788,
      hitR: 0.095,
      tier: 'peek',
    },
    {
      id: 'curtain-tail',
      sprite: 'cat-tail',
      x: 0.255,
      y: 0.39,
      size: 0.18,
      hitX: 0.235,
      hitY: 0.381,
      hitR: 0.085,
      tier: 'hard',
    },
    {
      id: 'shelf-ears',
      sprite: 'cat-ears',
      x: 0.525,
      y: 0.125,
      size: 0.105,
      hitX: 0.525,
      hitY: 0.099,
      hitR: 0.07,
      tier: 'hard',
    },
  ],
};
