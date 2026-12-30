import { APP_THEME } from '../utils/theme';
import { pickRandomSet, shuffle } from '../utils/randomize';
import { findWordImage, type WordImage } from '../utils/wordImages';
import type { Lang } from '../i18n/language';
import * as EN from './spotItDataEn';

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
  { emoji: '🐄', word: 'КОРОВА', scene: 'farm' },
  { emoji: '🐷', word: 'СВИНКА', scene: 'farm' },
  { emoji: '🐔', word: 'КУРИЦА', scene: 'farm' },
  { emoji: '🦆', word: 'УТКА', scene: 'farm' },
  { emoji: '🐐', word: 'КОЗА', scene: 'farm' },
  { emoji: '🚜', word: 'ТРАКТОР', scene: 'farm' },
  { emoji: '🏠', word: 'ДОМ', scene: 'farm' },
  { emoji: '🍎', word: 'ЯБЛОКО', scene: 'farm' },
  { emoji: '🐕', word: 'СОБАКА', scene: 'farm' },
  { emoji: '🐱', word: 'КОТ', scene: 'farm' },
  { emoji: '🐭', word: 'МЫШКА', scene: 'farm' },
  { emoji: '🥛', word: 'МОЛОКО', scene: 'farm' },
  { emoji: '🧀', word: 'СЫР', scene: 'farm' },
  { emoji: '🍞', word: 'ХЛЕБ', scene: 'farm' },
  { emoji: '🐰', word: 'КРОЛИК', scene: 'farm' },

  // Город
  { emoji: '🏠', word: 'ДОМ', scene: 'city' },
  { emoji: '🚗', word: 'МАШИНА', scene: 'city' },
  { emoji: '🚌', word: 'АВТОБУС', scene: 'city' },
  { emoji: '✈️', word: 'САМОЛЁТ', scene: 'city' },
  { emoji: '🚂', word: 'ПОЕЗД', scene: 'city' },
  { emoji: '🚀', word: 'РАКЕТА', scene: 'city' },
  { emoji: '🚩', word: 'ФЛАГ', scene: 'city' },
  { emoji: '🏮', word: 'ФОНАРЬ', scene: 'city' },
  { emoji: '📞', word: 'ТЕЛЕФОН', scene: 'city' },
  { emoji: '🤖', word: 'РОБОТ', scene: 'city' },
  { emoji: '🪟', word: 'ОКНО', scene: 'city' },
  { emoji: '🚪', word: 'ДВЕРЬ', scene: 'city' },
  { emoji: '🪑', word: 'СТУЛ', scene: 'city' },
  { emoji: '🛏️', word: 'КРОВАТЬ', scene: 'city' },

  // Космос
  { emoji: '🚀', word: 'РАКЕТА', scene: 'space' },
  { emoji: '⭐', word: 'ЗВЕЗДА', scene: 'space' },
  { emoji: '🌙', word: 'ЛУНА', scene: 'space' },
  { emoji: '☀️', word: 'СОЛНЦЕ', scene: 'space' },
  { emoji: '☁️', word: 'ОБЛАКО', scene: 'space' },
  { emoji: '🌈', word: 'РАДУГА', scene: 'space' },
  { emoji: '⚽', word: 'МЯЧ', scene: 'space' },
  { emoji: '🎈', word: 'ШАР', scene: 'space' },
  { emoji: '🤖', word: 'РОБОТ', scene: 'space' },
  { emoji: '📞', word: 'ТЕЛЕФОН', scene: 'space' },
  { emoji: '📷', word: 'ФОТОАППАРАТ', scene: 'space' },
  { emoji: '🚩', word: 'ФЛАГ', scene: 'space' },
  { emoji: '🐱', word: 'КОТ', scene: 'space' },
  { emoji: '🐕', word: 'СОБАКА', scene: 'space' },
  { emoji: '🐭', word: 'МЫШКА', scene: 'space' },

  // Лес
  { emoji: '🌳', word: 'ДЕРЕВО', scene: 'forest' },
  { emoji: '🍄', word: 'ГРИБ', scene: 'forest' },
  { emoji: '🦊', word: 'ЛИСА', scene: 'forest' },
  { emoji: '🐇', word: 'ЗАЯЦ', scene: 'forest' },
  { emoji: '🐻', word: 'МЕДВЕДЬ', scene: 'forest' },
  { emoji: '🐿️', word: 'БЕЛКА', scene: 'forest' },
  { emoji: '🦔', word: 'ЁЖИК', scene: 'forest' },
  { emoji: '🌸', word: 'ЦВЕТОК', scene: 'forest' },
  { emoji: '🍓', word: 'ЯГОДА', scene: 'forest' },
  { emoji: '🐦', word: 'ПТИЦА', scene: 'forest' },
  { emoji: '🦉', word: 'СОВА', scene: 'forest' },

  // Море
  { emoji: '🐟', word: 'РЫБА', scene: 'sea' },
  { emoji: '🐳', word: 'КИТ', scene: 'sea' },
  { emoji: '🐬', word: 'ДЕЛЬФИН', scene: 'sea' },
  { emoji: '🐙', word: 'ОСЬМИНОГ', scene: 'sea' },
  { emoji: '🐢', word: 'ЧЕРЕПАХА', scene: 'sea' },
  { emoji: '🌊', word: 'МОРЕ', scene: 'sea' },
  { emoji: '⛵', word: 'ПАРУСНИК', scene: 'sea' },
  { emoji: '🐧', word: 'ПИНГВИН', scene: 'sea' },
  { emoji: '🦆', word: 'УТКА', scene: 'sea' },
  { emoji: '💧', word: 'ВОДА', scene: 'sea' },
  { emoji: '☀️', word: 'СОЛНЦЕ', scene: 'sea' },
  { emoji: '⚽', word: 'МЯЧ', scene: 'sea' },
];

/**
 * Собственные картинки spot-it из assets/images/words (волна 2026-11-13 и
 * генерация 2026-12-23). Новые webp, которых нет в LETTER_VARIANTS: часть
 * пришла из missing-letter, часть нарисована только для spot-it, КИТ/ПАРУСНИК/
 * ФЛАГ/МОЛОКО добавлены 2026-12-23. Карта приоритетнее findWordImage - так
 * LETTER_VARIANTS не расширяется (study/snake/zaitsev и др. не меняются).
 * Ключ - слово из SPOT_OBJECTS в UPPER CASE; все 56 уникальных слов с картинкой.
 */
const SPOT_WORD_IMAGES: Partial<Record<string, WordImage>> = {
  // Ферма / город / космос / лес / море
  КУРИЦА: require('../../assets/images/words/kurica.webp'),
  МОЛОКО: require('../../assets/images/words/moloko.webp'),
  УТКА: require('../../assets/images/words/utka.webp'),
  КОЗА: require('../../assets/images/words/koza.webp'),
  КРОЛИК: require('../../assets/images/words/krolik.webp'),
  СВИНКА: require('../../assets/images/words/svinka.webp'),
  СЫР: require('../../assets/images/words/syr.webp'),
  МАШИНА: require('../../assets/images/words/mashina.webp'),
  АВТОБУС: require('../../assets/images/words/avtobus.webp'),
  ФЛАГ: require('../../assets/images/words/flag.webp'),
  ПОЕЗД: require('../../assets/images/words/poezd.webp'),
  ТЕЛЕФОН: require('../../assets/images/words/telefon.webp'),
  РОБОТ: require('../../assets/images/words/robot.webp'),
  ОКНО: require('../../assets/images/words/okno.webp'),
  ДВЕРЬ: require('../../assets/images/words/dver.webp'),
  СТУЛ: require('../../assets/images/words/stul.webp'),
  КРОВАТЬ: require('../../assets/images/words/krovat.webp'),
  ЗВЕЗДА: require('../../assets/images/words/zvezda.webp'),
  ЛУНА: require('../../assets/images/words/luna.webp'),
  СОЛНЦЕ: require('../../assets/images/words/solnce.webp'),
  РАДУГА: require('../../assets/images/words/raduga.webp'),
  МЯЧ: require('../../assets/images/words/myach.webp'),
  ЛИСА: require('../../assets/images/words/lisa.webp'),
  БЕЛКА: require('../../assets/images/words/belka.webp'),
  ЯГОДА: require('../../assets/images/words/yagoda.webp'),
  ПТИЦА: require('../../assets/images/words/ptica.webp'),
  МОРЕ: require('../../assets/images/words/more.webp'),
  КИТ: require('../../assets/images/words/kit.webp'),
  ПАРУСНИК: require('../../assets/images/words/parusnik.webp'),
  ВОДА: require('../../assets/images/words/voda.webp'),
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

/** В тренажёре достаточно одного предмета. Выбираем только темы, где он есть. */
function spotTrainerScenes(letter: string): SceneKey[] {
  return [...new Set(SPOT_OBJECTS.filter(o => o.letter === letter).map(o => o.scene))];
}

export function hasSpotTrainerRound(letter: string): boolean {
  return spotTrainerScenes(letter).length > 0;
}

export function buildSpotTrainerRound(letter: string): SpotRound | null {
  const [scene] = shuffle(spotTrainerScenes(letter));
  return scene ? buildRound(0, scene, letter) : null;
}

/**
 * Собрать раунд «Найди объекты на букву».
 *
 * @param roundIndex - номер раунда сессии (0-based); от него растёт targetCount.
 * @param forcedScene - зафиксировать сцену (иначе случайная).
 * @param forcedLetter - зафиксировать целевую букву (для отладки/родзоны).
 */
export function buildRoundFor(
  lang: Lang,
  roundIndex: number,
  forcedScene?: SceneKey,
  forcedLetter?: string,
): SpotRound {
  return lang === 'en'
    ? EN.buildRound(roundIndex, forcedScene, forcedLetter)
    : buildRound(roundIndex, forcedScene, forcedLetter);
}

function targetsForRound(index: number) {
  return Math.min(4, 2 + Math.floor(index / 3));
}

/** Перебираем темы один раз. В новой теме ищем другую букву с достаточным числом картинок. */
export function buildNextSpotRound(lang: Lang, index: number, previous: SpotRound): SpotRound {
  const scenes = shuffle((Object.keys(SCENES) as SceneKey[]).filter(key => key !== previous.scene.key));
  const objects = lang === 'en' ? EN.SPOT_OBJECTS : SPOT_OBJECTS;
  for (const scene of scenes) {
    const counts = countByLetter(objects.filter(item => item.scene === scene));
    counts.delete(previous.targetLetter);
    const needed = Math.min(targetsForRound(index), Math.max(0, ...counts.values()));
    if (needed < 2) continue;
    const letters = [...counts].filter(([, count]) => count >= needed).map(([letter]) => letter);
    return buildRoundFor(lang, index, scene, shuffle(letters)[0]);
  }
  return buildRoundFor(lang, index, scenes[0]);
}

export function buildRound(
  roundIndex: number,
  forcedScene?: SceneKey,
  forcedLetter?: string,
): SpotRound {
  let targetCount = targetsForRound(roundIndex);
  const totalCount = targetCount === 2 ? 6 : targetCount === 3 ? 8 : 10;

  const scene = SCENES[forcedScene ?? randomSceneKey()];
  let candidates = objectsForScene(scene.key);
  let counts = countByLetter(candidates);

  // В лесу у каждой буквы по одной картинке. Для заданной буквы этого хватает.
  if (!forcedLetter && ![...counts.values()].some((c) => c >= 2)) {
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
