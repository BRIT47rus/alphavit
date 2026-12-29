import type { Landscape } from './gameArt';

// ─────────────────────────────────────────────────────────
// «Словарный лабиринт» - данные второго режима.
//
// Уровень = одно предложение. Слова предложения раскладываются на слоги
// движком (utils/wordMazeEngine), слоги стоят вдоль трассы по порядку:
// собрал слоги - получил слово, собрал слова - предложение.
//
// Предложения выбраны из «Собери предложение» (build-sentences) - у них
// есть готовые записи: слова в assets/audio/run/words/ (голос Буквоши из
// bukvi/words) и фраза целиком в assets/audio/run/sentences/. Ничего не
// выдумано: id совпадает с id записи предложения (sentences/*.mp3).
// ─────────────────────────────────────────────────────────

export type RunSentence = {
  /** id = ключ записи предложения (см. SENTENCE_AUDIO корневого проекта). */
  id: string;
  /** Вся фраза заглавными - для шапки и карточки победы. */
  text: string;
  /** Эмодзи-сцена карточки (2-3 знака). */
  emoji: string;
  /** Слова по порядку (заглавными) - каждое слово звучит записью. */
  words: readonly string[];
};

export const RUN_SENTENCES: readonly RunSentence[] = [
  // Сначала короткие (2 слова), потом длинные (3) - как уровни Буквоши.
  { id: 'kot-spit', text: 'КОТ СПИТ', emoji: '🐱😴', words: ['КОТ', 'СПИТ'] },
  { id: 'mama-doma', text: 'МАМА ДОМА', emoji: '👩🏠', words: ['МАМА', 'ДОМА'] },
  { id: 'papa-est', text: 'ПАПА ЕСТ', emoji: '👨🍽', words: ['ПАПА', 'ЕСТ'] },
  { id: 'sobaka-laet', text: 'СОБАКА ЛАЕТ', emoji: '🐶💬', words: ['СОБАКА', 'ЛАЕТ'] },
  { id: 'ptica-letit', text: 'ПТИЦА ЛЕТИТ', emoji: '🐦☁️', words: ['ПТИЦА', 'ЛЕТИТ'] },
  { id: 'solnce-svetit', text: 'СОЛНЦЕ СВЕТИТ', emoji: '☀️✨', words: ['СОЛНЦЕ', 'СВЕТИТ'] },
  { id: 'dozhd-idet', text: 'ДОЖДЬ ИДЁТ', emoji: '🌧️💧', words: ['ДОЖДЬ', 'ИДЁТ'] },
  { id: 'devochka-poet', text: 'ДЕВОЧКА ПОЁТ', emoji: '👧🎵', words: ['ДЕВОЧКА', 'ПОЁТ'] },
  { id: 'malchik-igraet', text: 'МАЛЬЧИК ИГРАЕТ', emoji: '👦🧸', words: ['МАЛЬЧИК', 'ИГРАЕТ'] },
  { id: 'myshka-bezhit', text: 'МЫШКА БЕЖИТ', emoji: '🐭💨', words: ['МЫШКА', 'БЕЖИТ'] },
  { id: 'mama-moet-ramu', text: 'МАМА МОЕТ РАМУ', emoji: '👩🧼🪟', words: ['МАМА', 'МОЕТ', 'РАМУ'] },
  { id: 'kot-pet-moloko', text: 'КОТ ПЬЁТ МОЛОКО', emoji: '🐱🥛', words: ['КОТ', 'ПЬЁТ', 'МОЛОКО'] },
  { id: 'ptica-est-hleb', text: 'ПТИЦА ЕСТ ХЛЕБ', emoji: '🐦🍞', words: ['ПТИЦА', 'ЕСТ', 'ХЛЕБ'] },
  { id: 'papa-chitaet-knigu', text: 'ПАПА ЧИТАЕТ КНИГУ', emoji: '👨📖', words: ['ПАПА', 'ЧИТАЕТ', 'КНИГУ'] },
  { id: 'devochka-risuet-dom', text: 'ДЕВОЧКА РИСУЕТ ДОМ', emoji: '👧🖍️🏠', words: ['ДЕВОЧКА', 'РИСУЕТ', 'ДОМ'] },
  { id: 'sobaka-est-kost', text: 'СОБАКА ЕСТ КОСТЬ', emoji: '🐶🦴', words: ['СОБАКА', 'ЕСТ', 'КОСТЬ'] },
  { id: 'babushka-vyazhet-sharf', text: 'БАБУШКА ВЯЖЕТ ШАРФ', emoji: '👵🧶🧣', words: ['БАБУШКА', 'ВЯЖЕТ', 'ШАРФ'] },
  { id: 'malchik-lovit-rybu', text: 'МАЛЬЧИК ЛОВИТ РЫБУ', emoji: '👦🎣🐟', words: ['МАЛЬЧИК', 'ЛОВИТ', 'РЫБУ'] },
  { id: 'koshka-lovit-myshku', text: 'КОШКА ЛОВИТ МЫШКУ', emoji: '🐱🐭', words: ['КОШКА', 'ЛОВИТ', 'МЫШКУ'] },
  { id: 'deti-igrayut-vmeste', text: 'ДЕТИ ИГРАЮТ ВМЕСТЕ', emoji: '🧒👧🧸', words: ['ДЕТИ', 'ИГРАЮТ', 'ВМЕСТЕ'] },
  { id: 'papa-chinit-stul', text: 'ПАПА ЧИНИТ СТУЛ', emoji: '👨🔧🪑', words: ['ПАПА', 'ЧИНИТ', 'СТУЛ'] },
  { id: 'mama-varit-sup', text: 'МАМА ВАРИТ СУП', emoji: '👩🍲', words: ['МАМА', 'ВАРИТ', 'СУП'] },
  { id: 'brat-risuet-kota', text: 'БРАТ РИСУЕТ КОТА', emoji: '👦🖍️🐱', words: ['БРАТ', 'РИСУЕТ', 'КОТА'] },
  { id: 'olya-est-yabloko', text: 'ОЛЯ ЕСТ ЯБЛОКО', emoji: '👧🍎', words: ['ОЛЯ', 'ЕСТ', 'ЯБЛОКО'] },
  { id: 'myshka-est-syr', text: 'МЫШКА ЕСТ СЫР', emoji: '🐭🧀', words: ['МЫШКА', 'ЕСТ', 'СЫР'] },
] as const;

// Смена декораций после каждой фразы. Новая петля знакомит с теми же
// покрытиями на более длинных трассах, сохраняя id записей и прогресса.
export const RUN_WORLDS = [
  { scene: 'meadow', title: 'Цветочная долина', tip: 'Прыгай через ящики' },
  { scene: 'forest', title: 'Грибная тропа', tip: 'Пружинка подбросит вверх' },
  { scene: 'candy', title: 'Карамельная горка', tip: 'Перепрыгни липкую карамель' },
  { scene: 'space', title: 'Лунная станция', tip: 'Здесь прыжок выше и дольше' },
  { scene: 'castle', title: 'Королевская стена', tip: 'Прыгай на башенки' },
  { scene: 'winter', title: 'Ледяное озеро', tip: 'На льду кот скользит' },
] as const satisfies readonly { scene: Landscape; title: string; tip: string }[];

export function runWorld(id: string) {
  const index = Math.max(0, RUN_SENTENCES.findIndex((s) => s.id === id));
  return RUN_WORLDS[index % RUN_WORLDS.length]!;
}

/** Уровень по id (чужой id - null). */
export function runById(id: string | undefined): RunSentence | null {
  if (!id) return null;
  return RUN_SENTENCES.find((s) => s.id === id) ?? null;
}

/** Следующее предложение (после последнего - снова первое). */
export function nextRun(id: string): RunSentence {
  const idx = RUN_SENTENCES.findIndex((s) => s.id === id);
  return RUN_SENTENCES[(idx + 1) % RUN_SENTENCES.length]!;
}

/** Первое непройденное предложение; всё пройдено - первое в списке. */
export function firstUncompletedRun(completed: ReadonlySet<string>): RunSentence {
  return RUN_SENTENCES.find((s) => !completed.has(s.id)) ?? RUN_SENTENCES[0]!;
}

/**
 * Забег дня: детерминированно от локальной даты - в один день на всех
 * устройствах одно и то же предложение (как «Лабиринт дня»).
 */
export function dailyRun(d: Date = new Date()): RunSentence {
  const seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
  return RUN_SENTENCES[((seed % RUN_SENTENCES.length) + RUN_SENTENCES.length) % RUN_SENTENCES.length]!;
}
