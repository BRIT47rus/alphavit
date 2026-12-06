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
  { id: 'kot-spit', text: 'КОТ СПИТ', emoji: '🐱😴', words: ['КОТ', 'СПИТ'] },
  { id: 'mama-doma', text: 'МАМА ДОМА', emoji: '👩🏠', words: ['МАМА', 'ДОМА'] },
  { id: 'sobaka-laet', text: 'СОБАКА ЛАЕТ', emoji: '🐶💬', words: ['СОБАКА', 'ЛАЕТ'] },
  { id: 'ptica-letit', text: 'ПТИЦА ЛЕТИТ', emoji: '🐦☁️', words: ['ПТИЦА', 'ЛЕТИТ'] },
  { id: 'solnce-svetit', text: 'СОЛНЦЕ СВЕТИТ', emoji: '☀️✨', words: ['СОЛНЦЕ', 'СВЕТИТ'] },
  { id: 'devochka-poet', text: 'ДЕВОЧКА ПОЁТ', emoji: '👧🎵', words: ['ДЕВОЧКА', 'ПОЁТ'] },
  { id: 'kot-pet-moloko', text: 'КОТ ПЬЁТ МОЛОКО', emoji: '🐱🥛', words: ['КОТ', 'ПЬЁТ', 'МОЛОКО'] },
  { id: 'mama-moet-ramu', text: 'МАМА МОЕТ РАМУ', emoji: '👩🧼🪟', words: ['МАМА', 'МОЕТ', 'РАМУ'] },
  { id: 'ptica-est-hleb', text: 'ПТИЦА ЕСТ ХЛЕБ', emoji: '🐦🍞', words: ['ПТИЦА', 'ЕСТ', 'ХЛЕБ'] },
  { id: 'papa-chitaet-knigu', text: 'ПАПА ЧИТАЕТ КНИГУ', emoji: '👨📖', words: ['ПАПА', 'ЧИТАЕТ', 'КНИГУ'] },
] as const;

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
