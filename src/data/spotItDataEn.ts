import { APP_THEME } from '../utils/theme';
import { pickRandomSet, shuffle } from '../utils/randomize';
import { findWordImage, type WordImage } from '../utils/wordImages';

export type SceneKey = 'farm' | 'city' | 'space' | 'forest' | 'sea';

export type SpotObject = {
  id: string;
  emoji: string;
  word: string;
  letter: string;
  scene: SceneKey;
  /** Ассет-картинка слова (native id / web URL) или null - рисуем эмодзи. */
  image: WordImage | null;
};

export type Scene = {
  key: SceneKey;
  title: string;
  emoji: string;
  /** Токен цвета из APP_THEME - используется для акцентов сцены. */
  colorToken: keyof typeof APP_THEME;
};

export type SpotRound = {
  scene: Scene;
  targetLetter: string;
  targetObjects: SpotObject[];
  distractors: SpotObject[];
  allObjects: SpotObject[];
  targetCount: number;
  totalCount: number;
};

export const SCENES: Record<SceneKey, Scene> = {
  farm: { key: 'farm', title: 'Ферма', emoji: '🚜', colorToken: 'accentGreen' },
  city: { key: 'city', title: 'Город', emoji: '🏙️', colorToken: 'accentBlue' },
  space: { key: 'space', title: 'Космос', emoji: '🚀', colorToken: 'accentPurple' },
  forest: { key: 'forest', title: 'Лес', emoji: '🌲', colorToken: 'accentEmerald' },
  sea: { key: 'sea', title: 'Море', emoji: '🌊', colorToken: 'accentCyan' },
};

/** Уникальные объекты сцен. Слова подобраны из пула WORD_AUDIO,
 *  чтобы озвучка «Кот!», «Ракета!» играла записью, а не TTS.
 *  Аудит 2026-11-12: убраны визуальные дубли и неясные эмодзи -
 *  ДЯТЕЛ/ПТИЦА (🐦), ЁЛКА/ЛЕС (🌲, рядом с ДЕРЕВО 🌳), ВОЛК (≈ СОБАКА),
 *  ТАКСИ (≈ МАШИНА), АИСТ/ЦАПЛЯ (оба 🦢), УТЁНОК (🐤 - цыплёнок). */
const RAW_SPOT_OBJECTS: Omit<SpotObject, 'id' | 'letter' | 'image'>[] = [
  // Ферма
  { emoji: '🐄', word: 'COW', scene: 'farm' },
  { emoji: '🐷', word: 'PIG', scene: 'farm' },
  { emoji: '🐔', word: 'HEN', scene: 'farm' },
  { emoji: '🦆', word: 'DUCK', scene: 'farm' },
  { emoji: '🐐', word: 'GOAT', scene: 'farm' },
  { emoji: '🚜', word: 'TRACTOR', scene: 'farm' },
  { emoji: '🏠', word: 'HOUSE', scene: 'farm' },
  { emoji: '🍎', word: 'APPLE', scene: 'farm' },
  { emoji: '🐕', word: 'DOG', scene: 'farm' },
  { emoji: '🐱', word: 'CAT', scene: 'farm' },
  { emoji: '🐭', word: 'MOUSE', scene: 'farm' },
  { emoji: '🥛', word: 'MILK', scene: 'farm' },
  { emoji: '🧀', word: 'CHEESE', scene: 'farm' },
  { emoji: '🍞', word: 'BREAD', scene: 'farm' },
  { emoji: '🐰', word: 'RABBIT', scene: 'farm' },

  // Город
  { emoji: '🏠', word: 'HOUSE', scene: 'city' },
  { emoji: '🚗', word: 'CAR', scene: 'city' },
  { emoji: '🚌', word: 'BUS', scene: 'city' },
  { emoji: '✈️', word: 'AIRPLANE', scene: 'city' },
  { emoji: '🚂', word: 'TRAIN', scene: 'city' },
  { emoji: '🚀', word: 'ROCKET', scene: 'city' },
  { emoji: '🚩', word: 'FLAG', scene: 'city' },
  { emoji: '🏮', word: 'LANTERN', scene: 'city' },
  { emoji: '📞', word: 'PHONE', scene: 'city' },
  { emoji: '🤖', word: 'ROBOT', scene: 'city' },
  { emoji: '🪟', word: 'WINDOW', scene: 'city' },
  { emoji: '🚪', word: 'DOOR', scene: 'city' },
  { emoji: '🪑', word: 'CHAIR', scene: 'city' },
  { emoji: '🛏️', word: 'BED', scene: 'city' },

  // Космос
  { emoji: '🚀', word: 'ROCKET', scene: 'space' },
  { emoji: '⭐', word: 'STAR', scene: 'space' },
  { emoji: '🌙', word: 'MOON', scene: 'space' },
  { emoji: '☀️', word: 'SUN', scene: 'space' },
  { emoji: '☁️', word: 'CLOUD', scene: 'space' },
  { emoji: '🌈', word: 'RAINBOW', scene: 'space' },
  { emoji: '⚽', word: 'BALL', scene: 'space' },
  { emoji: '🎈', word: 'BALLOON', scene: 'space' },
  { emoji: '🤖', word: 'ROBOT', scene: 'space' },
  { emoji: '📞', word: 'PHONE', scene: 'space' },
  { emoji: '📷', word: 'CAMERA', scene: 'space' },
  { emoji: '🚩', word: 'FLAG', scene: 'space' },
  { emoji: '🐱', word: 'CAT', scene: 'space' },
  { emoji: '🐕', word: 'DOG', scene: 'space' },
  { emoji: '🐭', word: 'MOUSE', scene: 'space' },

  // Лес
  { emoji: '🌳', word: 'TREE', scene: 'forest' },
  { emoji: '🍄', word: 'MUSHROOM', scene: 'forest' },
  { emoji: '🦊', word: 'FOX', scene: 'forest' },
  { emoji: '🐇', word: 'RABBIT', scene: 'forest' },
  { emoji: '🐻', word: 'BEAR', scene: 'forest' },
  { emoji: '🐿️', word: 'SQUIRREL', scene: 'forest' },
  { emoji: '🦔', word: 'HEDGEHOG', scene: 'forest' },
  { emoji: '🌸', word: 'FLOWER', scene: 'forest' },
  { emoji: '🍓', word: 'BERRY', scene: 'forest' },
  { emoji: '🐦', word: 'BIRD', scene: 'forest' },
  { emoji: '🦉', word: 'OWL', scene: 'forest' },

  // Море
  { emoji: '🐟', word: 'FISH', scene: 'sea' },
  { emoji: '🐳', word: 'WHALE', scene: 'sea' },
  { emoji: '🐬', word: 'DOLPHIN', scene: 'sea' },
  { emoji: '🐙', word: 'OCTOPUS', scene: 'sea' },
  { emoji: '🐢', word: 'TURTLE', scene: 'sea' },
  { emoji: '🌊', word: 'SEA', scene: 'sea' },
  { emoji: '⛵', word: 'BOAT', scene: 'sea' },
  { emoji: '🐧', word: 'PENGUIN', scene: 'sea' },
  { emoji: '🦆', word: 'DUCK', scene: 'sea' },
  { emoji: '💧', word: 'WATER', scene: 'sea' },
  { emoji: '☀️', word: 'SUN', scene: 'sea' },
  { emoji: '⚽', word: 'BALL', scene: 'sea' },
];

/**
 * Собственные картинки spot-it из assets/images/words (волна 2026-11-13).
 * Новые webp, которых нет в LETTER_VARIANTS: часть пришла из missing-letter,
 * часть нарисована только для spot-it. Карта приоритетнее findWordImage -
 * так LETTER_VARIANTS не расширяется (study/snake/zaitsev и др. не меняются).
 * Ключ - слово из SPOT_OBJECTS в UPPER CASE; нет файла (КИТ, ПАРУСНИК, ФЛАГ,
 * МОЛОКО) - эмодзи-фолбэк через image === null.
 */
const SPOT_WORD_IMAGES: Partial<Record<string, WordImage>> = {
  // Ферма / город / космос / лес / море
  // EN-версия (2026-11-23): ключи - английские слова, файлы - те же webp.
  HEN: require('../../assets/images/words/kurica.webp'),
  DUCK: require('../../assets/images/words/utka.webp'),
  GOAT: require('../../assets/images/words/koza.webp'),
  RABBIT: require('../../assets/images/words/krolik.webp'),
  PIG: require('../../assets/images/words/svinka.webp'),
  CHEESE: require('../../assets/images/words/syr.webp'),
  CAR: require('../../assets/images/words/mashina.webp'),
  BUS: require('../../assets/images/words/avtobus.webp'),
  TRAIN: require('../../assets/images/words/poezd.webp'),
  PHONE: require('../../assets/images/words/telefon.webp'),
  ROBOT: require('../../assets/images/words/robot.webp'),
  WINDOW: require('../../assets/images/words/okno.webp'),
  DOOR: require('../../assets/images/words/dver.webp'),
  CHAIR: require('../../assets/images/words/stul.webp'),
  BED: require('../../assets/images/words/krovat.webp'),
  STAR: require('../../assets/images/words/zvezda.webp'),
  MOON: require('../../assets/images/words/luna.webp'),
  SUN: require('../../assets/images/words/solnce.webp'),
  RAINBOW: require('../../assets/images/words/raduga.webp'),
  BALL: require('../../assets/images/words/myach.webp'),
  FOX: require('../../assets/images/words/lisa.webp'),
  SQUIRREL: require('../../assets/images/words/belka.webp'),
  BERRY: require('../../assets/images/words/yagoda.webp'),
  BIRD: require('../../assets/images/words/ptica.webp'),
  SEA: require('../../assets/images/words/more.webp'),
  WATER: require('../../assets/images/words/voda.webp'),
};

export const SPOT_OBJECTS: SpotObject[] = RAW_SPOT_OBJECTS.map((o) => ({
  ...o,
  id: `${o.scene}-${o.word.toLowerCase()}`,
  letter: o.word[0].toUpperCase(),
  // Картинка ищется один раз на модуль, не на каждый рендер:
  // сначала собственная карта новых webp, затем LETTER_VARIANTS.
  image: SPOT_WORD_IMAGES[o.word] ?? findWordImage(o.word),
}));

/** Все уникальные слова игры - для прогрева маршрута. */
export const SPOT_WORDS: string[] = [...new Set(SPOT_OBJECTS.map((o) => o.word))];

function countByLetter(objects: SpotObject[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const o of objects) {
    map.set(o.letter, (map.get(o.letter) ?? 0) + 1);
  }
  return map;
}

function randomSceneKey(): SceneKey {
  const keys = Object.keys(SCENES) as SceneKey[];
  return keys[Math.floor(Math.random() * keys.length)];
}

function objectsForScene(sceneKey: SceneKey): SpotObject[] {
  return SPOT_OBJECTS.filter((o) => o.scene === sceneKey);
}

/**
 * Собрать раунд «Найди объекты на букву».
 *
 * @param roundIndex - номер раунда сессии (0-based); от него растёт targetCount.
 * @param forcedScene - зафиксировать сцену (иначе случайная).
 * @param forcedLetter - зафиксировать целевую букву (для отладки/родзоны).
 */
export function buildRound(
  roundIndex: number,
  forcedScene?: SceneKey,
  forcedLetter?: string,
): SpotRound {
  let targetCount = Math.min(4, 2 + Math.floor(roundIndex / 3));
  const totalCount = targetCount === 2 ? 6 : targetCount === 3 ? 8 : 10;

  const scene = SCENES[forcedScene ?? randomSceneKey()];
  let candidates = objectsForScene(scene.key);
  let counts = countByLetter(candidates);

  // Если в сцене нет буквы с ≥2 объектами - fallback на весь пул.
  if (![...counts.values()].some((c) => c >= 2)) {
    candidates = [...SPOT_OBJECTS];
    counts = countByLetter(candidates);
  }

  // Подходящие буквы: в сцене достаточно объектов.
  let suitableLetters = [...counts.entries()]
    .filter(([, c]) => c >= targetCount)
    .map(([l]) => l);

  // Fallback: меньше целей, но минимум 2.
  if (suitableLetters.length === 0) {
    suitableLetters = [...counts.entries()]
      .filter(([, c]) => c >= 2)
      .map(([l]) => l);
    if (suitableLetters.length > 0) {
      const maxCount = Math.max(...suitableLetters.map((l) => counts.get(l) ?? 0));
      targetCount = Math.min(targetCount, maxCount);
    }
  }

  // Если совсем нет - fallback на букву с максимальным count (может быть 1).
  if (suitableLetters.length === 0) {
    const maxCount = Math.max(1, ...counts.values());
    targetCount = Math.min(targetCount, maxCount);
    suitableLetters = [...counts.entries()]
      .filter(([, c]) => c >= targetCount)
      .map(([l]) => l);
  }

  const targetLetter = forcedLetter?.toUpperCase() ??
    suitableLetters[Math.floor(Math.random() * suitableLetters.length)];

  const availableCount = counts.get(targetLetter) ?? 0;
  targetCount = Math.min(targetCount, Math.max(1, availableCount));

  const targetObjects = pickRandomSet(
    candidates.filter((o) => o.letter === targetLetter),
    targetCount,
    (o) => o.word,
  );

  const distractorCount = Math.max(0, totalCount - targetCount);
  const distractors = pickRandomSet(
    candidates.filter((o) => o.letter !== targetLetter),
    distractorCount,
    (o) => o.word,
  );

  // Если дистракторов не хватило - добираем из всех объектов.
  if (distractors.length < distractorCount) {
    const needed = distractorCount - distractors.length;
    const extra = pickRandomSet(
      SPOT_OBJECTS.filter((o) => o.letter !== targetLetter && !distractors.some((d) => d.id === o.id)),
      needed,
      (o) => o.word,
    );
    distractors.push(...extra);
  }

  const allObjects = shuffle([...targetObjects, ...distractors]);

  return {
    scene,
    targetLetter,
    targetObjects,
    distractors,
    allObjects,
    targetCount,
    totalCount,
  };
}
