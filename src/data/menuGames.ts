// ─── Данные главного меню (перенос из src/app/index.tsx, поведение не менялось) ───
// Другие файлы эти списки НЕ импортируют: src/utils/imagePrefetch.ts держит свою
// локальную копию списков логотипов (комментарии ссылаются на GAMES только текстом),
// src/utils/premium.ts - свой список PREMIUM_GAMES. Имена и состав данных сохранены.
import type { Lang } from '../i18n/language';
import { Platform } from 'react-native';
import { CATEGORY_ICONS } from '../utils/categoryIcons';
import type { BestScores } from '../utils/storage';
import { APP_THEME } from '../utils/theme';

export type GameEntry = {
  id: string;
  title: string;
  /** Fallback, если логотипа нет (логотипы есть не у всех игр). */
  emoji: string;
  /** Логотип кнопки из assets/images/logos/; undefined → играем эмодзи. */
  logo?: number;
  color: string;
  route: string;
};

// Тренажер (2026-11-28): не входит ни в одну категорию - карточка на уровне
// категорий (на месте бывших «Трофеев»), открывается через handleGamePress.
export const TRAINER_GAME: GameEntry = {
  id: 'trainer',
  title: 'Тренажер',
  emoji: '🎯',
  logo: require('../../assets/images/logos/trainer.webp'),
  color: APP_THEME.accentGold,
  route: '/trainer',
};

// Путь Буквоши (2026-12-09): карта кампании «33 буквы - 33 остановки» -
// карточка уровня категорий, RU-меню only (буквы русские). Не игра из
// GAMES (гейта премиума нет): переход - /journey из index.tsx.
export const JOURNEY_GAME: GameEntry = {
  id: 'journey',
  title: 'Путь Буквоши',
  emoji: '🗺️',
  color: APP_THEME.accentPeriwinkle,
  route: '/journey',
};

export const GAMES: GameEntry[] = [
  {
    id: 'study',
    title: 'Алфавит',
    emoji: '📚',
    logo: require('../../assets/images/logos/study.webp'),
    color: APP_THEME.accentBlue,
    route: '/study',
  },
  {
    id: 'bubbles',
    title: 'Шарики',
    emoji: '🫧',
    logo: require('../../assets/images/logos/bubbles-logo.webp'),
    color: APP_THEME.accentPurple,
    route: '/bubbles',
  },
  {
    id: 'match3',
    title: '3 в ряд',
    emoji: '💎',
    logo: require('../../assets/images/logos/match3-logo.webp'),
    color: APP_THEME.accentCyan,
    route: '/match3',
  },
  {
    id: 'game',
    title: 'Найди букву',
    emoji: '🎮',
    logo: require('../../assets/images/logos/game.webp'),
    color: APP_THEME.accentRed,
    route: '/game',
  },
  {
    id: 'build-word',
    title: 'Собери слово',
    emoji: '🧱',
    logo: require('../../assets/images/logos/build-word.webp'),
    color: APP_THEME.accentDeepOrange,
    route: '/build-word',
  },
  {
    id: 'build-sentence',
    title: 'Собери предложение',
    emoji: '📝',
    logo: require('../../assets/images/logos/build-sentence.webp'),
    color: APP_THEME.accentTangerine,
    route: '/build-sentence',
  },
  {
    id: 'missing-letter',
    title: 'Буква потерялась',
    emoji: '❓',
    logo: require('../../assets/images/logos/missing-letter-logo.webp'),
    color: APP_THEME.danger,
    route: '/missing-letter',
  },
  {
    // «Тянем дорожку» (2026-12-15): тренажёр слияния слогов (адаптация
    // bukwosha.ru/trenazher-sliyaniya). Логотип - квадрат 1024 из картинки владельца
    id: 'dorozhka',
    title: 'Тянем дорожку',
    emoji: '🐱',
    logo: require('../../assets/images/logos/dorozhka.webp'),
    color: APP_THEME.accentBlue,
    route: '/dorozhka',
  },
  {
    // «Паровозик звуков» (2026-12-15): где звук в слове - начало, середина,
    // конец (адаптация bukwosha.ru/parovozik-zvukov, проход 12 грузов).
    // Логотип - poez2 из temp/2 (WebP 1024×1024, 36 КБ). Премиум как
    // «Тянем дорожку» (PREMIUM_GAMES); RU-игра: EN-меню прячет.
    id: 'parovozik-zvukov',
    title: 'Паровозик звуков',
    emoji: '🚂',
    logo: require('../../assets/images/logos/parovozik-zvukov.webp'),
    color: APP_THEME.accentTangerine,
    route: '/parovozik-zvukov',
  },
  {
    id: 'memory',
    title: 'Мемори',
    emoji: '🎴',
    logo: require('../../assets/images/logos/memory-logo.webp'),
    color: APP_THEME.accentViolet,
    route: '/memory',
  },
  {
    id: 'trace-letter',
    // «Рисовалка» - название по решению владельца (2026-11-09, было «Обведи букву»);
    // маршрут /trace-letter и ключи AsyncStorage не менялись
    title: 'Рисовалка',
    emoji: '✏️',
    logo: require('../../assets/images/logos/trace-letter.webp'),
    color: APP_THEME.accentEmerald,
    route: '/trace-letter',
  },
  {
    id: 'snake',
    title: 'Змейка',
    emoji: '🐍',
    logo: require('../../assets/images/logos/snake.webp'),
    color: APP_THEME.accentSeaGreen,
    route: '/snake',
  },
  {
    id: 'mosaic',
    title: 'Мозаика',
    emoji: '🧩',
    logo: require('../../assets/images/logos/mosaic.webp'),
    color: APP_THEME.accentIndigo,
    route: '/mosaic',
  },
  {
    id: 'zaitsev-cubes',
    title: 'Кубики Зайцева',
    emoji: '🎲',
    logo: require('../../assets/images/logos/zaitsev.webp'),
    color: APP_THEME.accentAmber,
    route: '/zaitsev-cubes',
  },
  {
    id: 'spot-it',
    title: 'Найди и покажи',
    emoji: '🔍',
    color: APP_THEME.accentCyan,
    route: '/spot-it',
    logo: require('../../assets/images/logos/spot.webp'),
  },
  {
    // Логотип добавлен 2026-11-13 (привезён владельцем как drow-logo.webp -
    // переименован в draw-letter.webp по конвенции <id>.webp); emoji - fallback
    id: 'draw-letter',
    title: 'Нарисуй букву',
    emoji: '✏️',
    logo: require('../../assets/images/logos/draw-letter.webp'),
    color: APP_THEME.accentPink,
    route: '/draw-letter',
  },
  {
    // «Пианино» (2026-11-13): 8 слогов/8 нот, ноты - синтез startTone/stopTone.
    // Логотип добавлен 2026-11-17 (привезён владельцем как piano.webp - имя
    // не по конвенции <id>.webp, оставлено как есть); emoji - fallback
    id: 'letter-piano',
    title: 'Слоги',
    emoji: '🎼',
    logo: require('../../assets/images/logos/piano.webp'),
    color: APP_THEME.accentViolet,
    route: '/letter-piano',
  },
  {
    // «Раскраски» (2026-11-27). Логотип от владельца - paints-logo.webp (не по
    // конвенции <id>.webp, оставлен как есть - как piano.webp); emoji - fallback
    id: 'coloring',
    title: 'Раскраски',
    emoji: '🎨',
    logo: require('../../assets/images/logos/paints-logo.webp'),
    color: APP_THEME.accentRose,
    route: '/coloring',
  },
  {
    // «Печатная машинка» (2026-12-07, в «Читаем» с 2026-12-09): диктант
    // по СЛОВАМ для 5-7 лет - ребёнок печатает слово буква за буквой
    // на клавиатуре из всего алфавита (выбор из 33, а не из 4 -
    // настоящая карта звук→буква). Озвучка минимальная (решение
    // владельца 2026-12-09): слово-задание один раз, имя нажатой
    // клавиши, подсказка, «Повторить» в шапке; фраз «Найди букву…»
    // и лестницы похвалы после каждой буквы больше нет.
    // Слова - пул «Найди букву» (записи + эмодзи есть у всех), каждая
    // буква слова обязана быть в диапазоне родзоны.
    // RU-игра: в EN-меню прячем (EN_HIDDEN_GAME_IDS ниже).
    id: 'typewriter',
    title: 'Печатная машинка',
    emoji: '⌨️',
    // Логотип добавлен 2026-12-09 (GigaChat-волна, typewriter.webp); карточки
    // в меню пока нет (игра скрыта) - активируется вместе с возвращением игры
    logo: require('../../assets/images/logos/typewriter.webp'),
    color: APP_THEME.accentOrange,
    route: '/typewriter',
  },
  {
    // «Поезд слов» (2026-12-08): скин «Собери слово» - слоги-вагоны
    // прицепляются к локомотиву по порядку. Пул слов/озвучка/подсказки 1:1
    // с build-word (BUILD_WORDS + «Сложность слов» родзоны). НОВЫХ звуков
    // и картинок нет. RU-игра: в EN-меню прячем (EN_HIDDEN_GAME_IDS ниже).
    // Премиум (2026-12-08): видео, звёзды или подписка - PREMIUM_GAMES.
    id: 'word-train',
    title: 'Поезд слов',
    emoji: '🚂',
    logo: require('../../assets/images/logos/word-train.webp'),
    color: APP_THEME.accentTangerine,
    route: '/word-train',
  },
  {
    // «Ребусы» (2026-12-15): картинка-слово + буква + слог-чип = слово
    // (КОТ + Ё + НОК = КОТЁНОК) - «шифр» тренирует слияние. Пул волны 1 -
    // только существующие ассеты (записи WORD_AUDIO + webp алфавита),
    // ответы без записи озвучивает TTS. RU-игра: в EN-меню прячем
    // (EN_HIDDEN_GAME_IDS ниже), как «Поезд слов».
    // Премиум (решение владельца 2026-12-15): видео, звёзды или подписка -
    // PREMIUM_GAMES. Логотип от владельца (rebus.webp, 2026-12-15).
    id: 'rebus',
    title: 'Ребусы',
    emoji: '🔐',
    logo: require('../../assets/images/logos/rebus.webp'),
    color: APP_THEME.accentAmber,
    route: '/rebus',
  },
  {
    // «Разбуди букву» (2026-12-07): шаг ТРЕНАЖЁРА (решение владельца:
    // будим именно тренируемую букву; BASE_STEPS в utils/trainer.ts).
    // Карточки в меню нет; прямой заход /wake-letter - свободная игра
    // (та же механика, буквы случайные). Без заданий голосом и без
    // звёзд (экономика не обесценивается тремя тапами). Аудио - только
    // готовые записи (bukvi + molodec). RU-игра: EN-меню не видит.
    // Логотип - кроп-квадрат из og-картинки владельца stihi-dlya-bukv.webp
    // (ffmpeg: центр 1664×1664 → 512×512), в меню пока не показывается.
    id: 'wake-letter',
    title: 'Разбуди букву',
    emoji: '😴',
    logo: require('../../assets/images/logos/wake-letter.webp'),
    color: APP_THEME.accentTurquoise,
    route: '/wake-letter',
  },
  {
    // «Лабиринты» (2026-12-07): отдельное приложение game.bukwosha.ru/laberint.
    // Карточка-мост на маршрут /labyrinth: в проде на вебе экран делает
    // location.replace('/laberint/'), в dev-режиме - кнопку перехода
    // (см. app/labyrinth.web.tsx - маршрут ВЕБ-ONLY, в нативную (RuStore)
    // сборку не попадает, 2026-12-10). Логотип от владельца (laberint-logo.webp).
    // Игра русскоязычная - в EN-меню прячем (EN_HIDDEN_GAME_IDS ниже).
    id: 'labyrinth',
    title: 'Лабиринты',
    emoji: '🐱',
    logo: require('../../assets/images/logos/laberint-logo.webp'),
    color: APP_THEME.accentPeriwinkle,
    route: '/labyrinth',
  },
  // «Словарные слова» — открытая бета (2026-11-29, доступ без пароля с
  // 2026-12-04): в меню НЕ входит, доступна по прямой ссылке
  // /slovarnye-slova-beta (см. app/slovarnye-slova-beta.web.tsx - маршрут
  // ВЕБ-ONLY, в нативную (RuStore) сборку не попадает, 2026-12-10).
  TRAINER_GAME,
];

// ─── Категории игр ──────────────────────────────────────
export type CategoryDef = {
  emoji: string;
  label: string;
  gameIds: string[];
};

/** Запись уровня «категории»: реальная категория или карточка-игра (gameId, открывается сразу). */
export type MenuEntry = {
  emoji: string;
  label: string;
  gameIds: string[];
  borderColor: string;
  /** Логотип на всю карточку (как GameEntry.logo у игр); нет файла - эмодзи-фолбэк. */
  logo?: number;
  /** Карточка-игра без подуровня: id из GAMES (сейчас - «Тренажер»). */
  gameId?: string;
};

export const GAME_CATEGORIES: CategoryDef[] = [
  // «Раскраски» перенесены в «Учимся» и закрыты премиумом (решение владельца, 2026-11-27)
  // «Разбуди букву» (2026-12-07) живёт В ТРЕНАЖЁРЕ (решение владельца):
  // шаг раунда тренировки буквы (utils/trainer.ts, BASE_STEPS). С
  // 2026-12-09 свободной игры НЕТ (решение владельца): прямой заход
  // /wake-letter без параметров возвращает в меню; prefetch-лесенка
  // маршрут не греет (исключение в index.tsx, как у моста /labyrinth).
  // Логотип (кроп из og-картинки владельца) остаётся в ассетах на случай
  // возвращения карточки.
  // «Лабиринты» (2026-12-07) СКРЫТЫ решением владельца: карточка-мост не в
  // категориях, вход - прямой ссылкой /labyrinth. С 2026-12-10 маршрут
  // веб-only (app/labyrinth.web.tsx): в native-сборке его нет; возвращение
  // в native = убрать расширение .web у файла. Вернуть в веб-меню:
  // добавить 'labyrinth' в gameIds «Играем» (данные, логотип и мост остаются).
  // «Печатная машинка» (2026-12-07) СКРЫТА решением владельца («пока что»,
  // игра будет дорабатываться) и ПЕРЕВЕДЕНА В «ЧИТАЕМ»: карточки в меню
  // нет, вход - прямой ссылкой /typewriter. Вернуть: добавить 'typewriter'
  // в gameIds «Читаем» (данные и маршрут остаются).
  { emoji: '📚', label: 'Учимся', gameIds: ['study', 'game', 'missing-letter', 'dorozhka', 'parovozik-zvukov', 'spot-it', 'draw-letter', 'coloring'] },
  { emoji: '🎮', label: 'Играем', gameIds: ['bubbles', 'match3', 'mosaic', 'memory', 'snake', 'trace-letter' /* + 'labyrinth' когда вернём в меню, см. комментарий в «Учимся» */] },
  // «Пианино» перенесено в «Читаем» (решение владельца, 2026-11-13 - слоги
  // читаем, не играем); ранее была в «Учимся», в «Играем» никогда не была
  // «Поезд слов» (2026-12-08) пришла сюда же сразу: слова из слогов читаем
  // «Ребусы» (2026-12-15) после «Поезда слов»: шифр из картинок - следующий
  // шаг после сборки слогов (собираем → расшифровываем → печатаем)
  { emoji: '📖', label: 'Читаем', gameIds: ['build-word', 'word-train', 'rebus', 'typewriter', 'build-sentence', 'zaitsev-cubes', 'letter-piano'] },
];

// Цвет рамки карточки категории (GAME_CATEGORIES данные не трогаем - карта рядом)
// EN-версия (решение владельца, 2026-12-03): слоговые игры не выводятся, как в en-game;
// категория «Читаем» из неё уходит целиком, тренажёр тоже. Русский список не меняется.
// «Лабиринты» (2026-12-07) тоже скрыты: приложение лабиринтов русскоязычное.
// «Разбуди букву» и «Печатная машинка» - тоже: буквы и записи русские.
// «Поезд слов» (2026-12-08) - тоже: слоги и слова записаны только по-русски.
// 2026-12-11 (QA-3, RuStore): 4 игры остаются в меню как пустышки с замком,
// при нажатии показываем «Скоро». Вернуть в рабочий режим: убрать из списка
// и исправить раскладку.
// 2026-12-14 (просьба владельца): код игр вернули в веб-сборку (маршруты
// <route>.web.tsx импортируют экраны из src/archive), поэтому на web доступ
// открыт полностью. В нативном APK игр нет - там по-прежнему заглушка.
export const RU_WIP_GAME_IDS: string[] = ['build-word', 'build-sentence', 'zaitsev-cubes', 'word-train'];

const EN_HIDDEN_GAME_IDS = ['build-word', 'build-sentence', 'zaitsev-cubes', 'letter-piano', 'labyrinth', 'wake-letter', 'typewriter', 'word-train', 'rebus', 'dorozhka', 'parovozik-zvukov', ...RU_WIP_GAME_IDS];

export function getGames(lang: Lang): GameEntry[] {
  if (lang === 'ru') return GAMES;
  // EN: тренажёр открывает хаб «Алфавит / Слова» (EN-only экран trainer-hub)
  return GAMES.filter((g) => !EN_HIDDEN_GAME_IDS.includes(g.id)).map((g) =>
    g.id === TRAINER_GAME.id ? { ...g, route: '/trainer-hub' } : g,
  );
}

export function getGameCategories(lang: Lang): CategoryDef[] {
  if (lang === 'ru') return GAME_CATEGORIES;
  return GAME_CATEGORIES.map((c) => ({
    ...c,
    gameIds: c.gameIds.filter((id) => !EN_HIDDEN_GAME_IDS.includes(id)),
  })).filter((c) => c.gameIds.length > 0);
}

// 2026-12-11 (QA-3, RuStore): игры-пустышки в RU-меню.
// 2026-12-14: на web игры снова доступны (код в src/app/*.web.tsx), поэтому
// «Скоро» показываем только в нативной сборке, где экраны - заглушки.
export function isWipGame(id: string): boolean {
  if (Platform.OS === 'web') return false;
  return RU_WIP_GAME_IDS.includes(id);
}

export const CATEGORY_BORDER: Record<string, string> = {
  Учимся: APP_THEME.accentBlue,
  Играем: APP_THEME.accentPurple,
  Читаем: APP_THEME.accentGreen,
};
// Категория без списка игр (у нас одна - «Трофеи») - золотая
export const CATEGORY_FALLBACK_BORDER = APP_THEME.accentGold;

// Логотипы карточек категорий (categoryIcons.ts: тот же арт из print-исходников,
// webp ~3× меньше; нет файла - эмодзи-фолбэк)
export const CATEGORY_LOGOS: Record<string, number | undefined> = {
  Учимся: CATEGORY_ICONS.study,
  Играем: CATEGORY_ICONS.play,
  Читаем: CATEGORY_ICONS.read,
  Трофеи: CATEGORY_ICONS.trophies,
};

// ─── Голосовые названия (решение владельца, 2026-11-09) ─
// Тап по карточке озвучивает её название записью из assets/audio/actions/
// через 80 мс после click. Записи большинства названий - новая волна
// владельца (2026-11-09). Ключа в ACTION_AUDIO пока нет - тишина +
// reportMissingVoice (не TTS), по общему правилу меню.
export const CATEGORY_VOICE_KEY: Record<string, string> = {
  Учимся: 'uchimsya',
  Играем: 'igraem',
  Читаем: 'chitaem',
  Трофеи: 'trofei',
};

export const GAME_VOICE_KEY: Partial<Record<string, string>> = {
  study: 'alphavit',
  bubbles: 'shariki',
  match3: 'trivryad', // записи нет - тишина (см. отчёт menu-ux-signals)
  // Волна game v2 (2026-11-16, блок C): объявление с карточки убрано -
  // оно дублировало стартовое задание экрана (ребёнок слышал «Найди букву»
  // с карточки и сразу «Найди букву + буква» в игре; замер CDP-пробой).
  // Тап карточки: click + переход, задание озвучивает сам экран.
  'build-word': 'soberislovo',
  'build-sentence': 'soberipredlozhenie',
  'missing-letter': 'bukvapoteralas',
  memory: 'memori', // записи нет - тишина (см. отчёт)
  'trace-letter': 'risovalka',
  snake: 'zmeyka',
  mosaic: 'mozayka',
  'zaitsev-cubes': 'kubikizayceva', // записи нет - тишина (см. отчёт)
  'spot-it': 'naydiipokazhi', // записи нет - тишина + reportMissingVoice
  'draw-letter': 'narisuybukvu', // записи нет - тишина + reportMissingVoice
  'letter-piano': 'pianino', // записи нет - тишина + reportMissingVoice
  coloring: 'raskraski', // записи нет - тишина + reportMissingVoice
};

// ─── Маппинг рекордов для игр ───────────────────────────
// AsyncStorage-ключи хранит utils/storage.ts (BestScores) - здесь только карта
// «игра → поле рекорда». Названия полей не менять.
export const BEST_SCORE_KEY: Record<string, keyof BestScores> = {
  bubbles: 'bubblesScore',
  match3: 'match3Score',
  game: 'gameStreak',
  'build-word': 'buildWords',
  'build-sentence': 'buildSentences',
  'missing-letter': 'missingLetters',
  memory: 'memoryMoves',
  'trace-letter': 'traceLetters',
  snake: 'snakeWords',
  mosaic: 'mosaicWords',
  'zaitsev-cubes': 'zaitsevWords',
  'spot-it': 'spotItRounds',
  'draw-letter': 'drawLetters',
  rebus: 'rebusWords',
  'parovozik-zvukov': 'parovozikWords',
};

// ─── Подсказки доступности ──────────────────────────────
export const GAME_HINTS: Record<string, string> = {
  study: 'Изучай буквы, смотри видео и читай стихи',
  bubbles: 'Лопай шарики с буквами',
  match3: 'Собирай три в ряд',
  game: 'Найди нужную букву',
  'build-word': 'Собери слово из букв',
  'build-sentence': 'Сложи слова по порядку - получится предложение',
  'missing-letter': 'Угадай пропущенную букву',
  memory: 'Найди пары карточек',
  'trace-letter': 'Рисуй буквы пальцем',
  snake: 'Веди змейку и собирай буквы слова',
  mosaic: 'Собери картинку из кусочков',
  'zaitsev-cubes': 'Собери слово из кубиков-слогов',
  'spot-it': 'Найди все предметы на букву',
  'draw-letter': 'Обведи букву и увидишь сюрприз',
  'letter-piano': 'Читай слоги на пианино',
  coloring: 'Выбирай картинку и раскрашивай',
  labyrinth: 'Веди котёнка к букве и собирай слова в лабиринте',
  'wake-letter': 'Буква спит - нажми три раза, чтобы её разбудить',
  typewriter: 'Печатай слово по буквам - как на машинке',
  'word-train': 'Прицепляй вагоны-слоги по порядку - получится слово',
  rebus: 'Картинка плюс буква - разгадай секретное слово',
  'parovozik-zvukov': 'Где спрятался звук - в начале, в середине или в конце слова',
  trainer: 'Учи буквы по одной: раунд из пяти заданий',
  journey: '33 остановки по три задания: карта, звёзды и скины маскота',
};
