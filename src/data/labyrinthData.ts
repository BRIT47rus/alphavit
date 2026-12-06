export type LabCell = 0 | 1; // 0 = wall, 1 = floor

export type LabPickup = {
  row: number;
  col: number;
  char: string;
  /** Index in the target word (0-based). -1 = decoy (wrong letter). */
  order: number;
};

export type LabMode = 'reach' | 'collect' | 'order';

export type LabLevel = {
  id: string;
  grid: LabCell[][];
  start: { row: number; col: number };
  goal: { row: number; col: number };
  /** Target word to collect (uppercase). Omit for pure reach levels. */
  word?: string;
  /** Emoji hint for the word (visual aid for pre-readers). */
  wordEmoji?: string;
  pickups?: LabPickup[];
  hint: string;
  mode: LabMode;
  /** Target step count for 3 stars (par). 2 stars = par+4, 1 star = finish. */
  par?: number;
  /** Key to pick up to open the door. */
  key?: { row: number; col: number };
  /** Door cell: blocked until key is collected. */
  door?: { row: number; col: number };
  /** Portal pair: stepping on one teleports to the other. */
  portals?: [{ row: number; col: number }, { row: number; col: number }];
  /** Optional bonus treat on the map (extra reward, not required). */
  bonus?: { row: number; col: number; emoji?: string };
  /** Pressure plate that opens bridge cells. */
  switch?: { row: number; col: number };
  /** Bridge cells: blocked until switch is pressed. */
  bridge?: { row: number; col: number }[];
  /** Ice cells: stepping onto ice slides in move direction until blocked. */
  ice?: { row: number; col: number }[];
};

const W: LabCell = 0;
const F: LabCell = 1;

// Stage 1: reach the house (simple paths, 3x3-4x4)
const STAGE_1: LabLevel[] = [
  {
    id: 'l1',
    mode: 'reach',
    hint: 'Отведи котёнка к домику',
    start: { row: 0, col: 0 },
    goal: { row: 2, col: 2 },
    par: 4,
    grid: [
      [F, F, F],
      [W, W, F],
      [F, F, F],
    ],
  },
  {
    id: 'l2',
    mode: 'reach',
    hint: 'Найди дорожку к домику',
    start: { row: 0, col: 0 },
    goal: { row: 0, col: 3 },
    par: 7,
    grid: [
      [F, F, W, F],
      [W, F, W, F],
      [F, F, F, F],
      [F, W, W, W],
    ],
  },
  {
    id: 'l3',
    mode: 'reach',
    hint: 'Обойди стенку',
    start: { row: 3, col: 0 },
    goal: { row: 0, col: 3 },
    par: 6,
    bonus: { row: 2, col: 1, emoji: '🧶' },
    grid: [
      [F, F, F, F],
      [F, W, W, F],
      [F, F, W, F],
      [F, W, F, F],
    ],
  },
  {
    id: 'l4',
    mode: 'reach',
    hint: 'Поверни в нужную сторону',
    start: { row: 0, col: 0 },
    goal: { row: 3, col: 3 },
    par: 6,
    grid: [
      [F, W, F, F],
      [F, F, F, W],
      [W, W, F, F],
      [F, F, F, F],
    ],
  },
  {
    id: 'l5',
    mode: 'reach',
    hint: 'Дорожка длиннее, чем кажется',
    start: { row: 0, col: 2 },
    goal: { row: 4, col: 0 },
    par: 10,
    grid: [
      [F, F, F, W, F],
      [F, W, F, F, F],
      [F, W, W, W, F],
      [F, F, F, W, F],
      [F, W, F, F, F],
    ],
  },
  {
    id: 'l6',
    mode: 'reach',
    hint: 'Выбери верный поворот',
    start: { row: 2, col: 0 },
    goal: { row: 0, col: 4 },
    par: 8,
    grid: [
      [F, F, F, W, F],
      [W, W, F, W, F],
      [F, F, F, F, F],
      [F, W, W, W, F],
      [F, F, F, F, F],
    ],
  },
];

// Stage 2: collect letters in order to form a word
const STAGE_2: LabLevel[] = [
  {
    id: 'l7',
    mode: 'collect',
    hint: 'Собери слово по пути',
    word: 'КОТ',
    wordEmoji: '🐱',
    start: { row: 0, col: 0 },
    goal: { row: 3, col: 3 },
    par: 8,
    pickups: [
      { row: 0, col: 2, char: 'К', order: 0 },
      { row: 2, col: 2, char: 'О', order: 1 },
      { row: 2, col: 3, char: 'Т', order: 2 },
    ],
    grid: [
      [F, F, F, W],
      [W, W, F, W],
      [F, F, F, F],
      [F, W, W, F],
    ],
  },
  {
    id: 'l8',
    mode: 'collect',
    hint: 'Собери слово ДОМ',
    word: 'ДОМ',
    wordEmoji: '🏠',
    start: { row: 3, col: 0 },
    goal: { row: 0, col: 3 },
    par: 8,
    bonus: { row: 1, col: 0, emoji: '🧶' },
    pickups: [
      { row: 2, col: 0, char: 'Д', order: 0 },
      { row: 1, col: 2, char: 'О', order: 1 },
      { row: 0, col: 2, char: 'М', order: 2 },
    ],
    grid: [
      [F, F, F, F],
      [F, W, F, W],
      [F, F, F, F],
      [F, W, W, F],
    ],
  },
  {
    id: 'l9',
    mode: 'collect',
    hint: 'Собери слово СЫР',
    word: 'СЫР',
    wordEmoji: '🧀',
    start: { row: 0, col: 0 },
    goal: { row: 4, col: 4 },
    par: 14,
    pickups: [
      { row: 0, col: 2, char: 'С', order: 0 },
      { row: 2, col: 2, char: 'Ы', order: 1 },
      { row: 4, col: 2, char: 'Р', order: 2 },
    ],
    grid: [
      [F, F, F, W, F],
      [W, W, F, W, F],
      [F, F, F, F, F],
      [F, W, W, W, F],
      [F, F, F, F, F],
    ],
  },
  {
    id: 'l10',
    mode: 'collect',
    hint: 'Собери слово ЛУК',
    word: 'ЛУК',
    wordEmoji: '🧅',
    start: { row: 4, col: 0 },
    goal: { row: 0, col: 4 },
    par: 10,
    pickups: [
      { row: 3, col: 1, char: 'Л', order: 0 },
      { row: 2, col: 3, char: 'У', order: 1 },
      { row: 0, col: 3, char: 'К', order: 2 },
    ],
    grid: [
      [F, F, F, F, F],
      [F, W, W, W, F],
      [F, F, F, F, F],
      [W, F, W, W, F],
      [F, F, F, W, F],
    ],
  },
  {
    id: 'l11',
    mode: 'collect',
    hint: 'Собери слово МЯЧ',
    word: 'МЯЧ',
    wordEmoji: '⚽',
    start: { row: 0, col: 4 },
    goal: { row: 4, col: 0 },
    par: 10,
    pickups: [
      { row: 0, col: 2, char: 'М', order: 0 },
      { row: 2, col: 2, char: 'Я', order: 1 },
      { row: 3, col: 0, char: 'Ч', order: 2 },
    ],
    grid: [
      [F, F, F, F, F],
      [F, W, F, W, W],
      [F, F, F, F, F],
      [F, W, W, F, W],
      [F, F, F, F, F],
    ],
  },
  {
    id: 'l12',
    mode: 'collect',
    hint: 'Собери слово ЁЖ',
    word: 'ЁЖ',
    wordEmoji: '🦔',
    start: { row: 0, col: 0 },
    goal: { row: 4, col: 4 },
    par: 10,
    pickups: [
      { row: 1, col: 2, char: 'Ё', order: 0 },
      { row: 3, col: 3, char: 'Ж', order: 1 },
    ],
    grid: [
      [F, F, W, F, F],
      [W, F, F, F, W],
      [F, F, W, F, F],
      [F, W, F, F, F],
      [F, F, F, W, F],
    ],
  },
];

// Stage 3: harder (order matters, decoys, bigger grid)
const STAGE_3: LabLevel[] = [
  {
    id: 'l13',
    mode: 'order',
    hint: 'Собери буквы по порядку: РЫБА',
    word: 'РЫБА',
    wordEmoji: '🐟',
    start: { row: 0, col: 0 },
    goal: { row: 4, col: 4 },
    par: 14,
    pickups: [
      { row: 0, col: 2, char: 'Р', order: 0 },
      { row: 1, col: 4, char: 'Ы', order: 1 },
      { row: 3, col: 2, char: 'Б', order: 2 },
      { row: 4, col: 3, char: 'А', order: 3 },
      { row: 2, col: 0, char: 'О', order: -1 },
    ],
    grid: [
      [F, F, F, W, F],
      [W, W, F, F, F],
      [F, F, F, W, F],
      [F, W, F, F, F],
      [F, F, W, F, F],
    ],
  },
  {
    id: 'l14',
    mode: 'order',
    hint: 'Собери слово СЛОН',
    word: 'СЛОН',
    wordEmoji: '🐘',
    start: { row: 4, col: 0 },
    goal: { row: 0, col: 4 },
    par: 14,
    pickups: [
      { row: 3, col: 0, char: 'С', order: 0 },
      { row: 2, col: 2, char: 'Л', order: 1 },
      { row: 1, col: 3, char: 'О', order: 2 },
      { row: 0, col: 3, char: 'Н', order: 3 },
      { row: 4, col: 2, char: 'У', order: -1 },
    ],
    grid: [
      [F, F, W, F, F],
      [F, W, F, F, W],
      [F, F, F, W, F],
      [F, W, F, F, F],
      [F, F, F, W, F],
    ],
  },
  {
    id: 'l15',
    mode: 'order',
    hint: 'Собери слово МАМА',
    word: 'МАМА',
    wordEmoji: '👩',
    start: { row: 0, col: 0 },
    goal: { row: 5, col: 5 },
    par: 16,
    bonus: { row: 4, col: 0, emoji: '🧶' },
    pickups: [
      { row: 0, col: 2, char: 'М', order: 0 },
      { row: 2, col: 2, char: 'А', order: 1 },
      { row: 3, col: 4, char: 'М', order: 2 },
      { row: 5, col: 4, char: 'А', order: 3 },
      { row: 0, col: 4, char: 'К', order: -1 },
    ],
    grid: [
      [F, F, F, W, F, F],
      [W, W, F, F, F, W],
      [F, F, F, W, F, F],
      [F, W, W, F, F, W],
      [F, F, F, F, W, F],
      [W, W, F, F, F, F],
    ],
  },
  {
    id: 'l16',
    mode: 'order',
    hint: 'Собери слово ЛИСА',
    word: 'ЛИСА',
    wordEmoji: '🦊',
    start: { row: 5, col: 0 },
    goal: { row: 0, col: 5 },
    par: 16,
    pickups: [
      { row: 4, col: 1, char: 'Л', order: 0 },
      { row: 3, col: 3, char: 'И', order: 1 },
      { row: 1, col: 3, char: 'С', order: 2 },
      { row: 0, col: 4, char: 'А', order: 3 },
      { row: 2, col: 1, char: 'О', order: -1 },
      { row: 5, col: 3, char: 'У', order: -1 },
    ],
    grid: [
      [F, F, F, W, F, F],
      [F, W, F, F, F, W],
      [F, F, F, W, F, F],
      [W, F, W, F, F, F],
      [F, F, F, F, W, F],
      [F, W, F, F, F, F],
    ],
  },
  {
    id: 'l17',
    mode: 'order',
    hint: 'Собери слово ЗАЯЦ',
    word: 'ЗАЯЦ',
    wordEmoji: '🐰',
    start: { row: 0, col: 0 },
    goal: { row: 5, col: 5 },
    par: 22,
    pickups: [
      { row: 1, col: 1, char: 'З', order: 0 },
      { row: 1, col: 4, char: 'А', order: 1 },
      { row: 3, col: 2, char: 'Я', order: 2 },
      { row: 4, col: 4, char: 'Ц', order: 3 },
      { row: 0, col: 4, char: 'Е', order: -1 },
      { row: 4, col: 1, char: 'О', order: -1 },
    ],
    grid: [
      [F, F, W, F, F, F],
      [F, F, F, W, F, W],
      [F, W, F, F, F, F],
      [F, F, F, W, W, F],
      [F, F, W, F, F, F],
      [W, F, F, F, W, F],
    ],
  },
  {
    id: 'l18',
    mode: 'order',
    hint: 'Собери слово КНИГА',
    word: 'КНИГА',
    wordEmoji: '📖',
    start: { row: 0, col: 0 },
    goal: { row: 5, col: 5 },
    par: 18,
    pickups: [
      { row: 0, col: 2, char: 'К', order: 0 },
      { row: 1, col: 4, char: 'Н', order: 1 },
      { row: 3, col: 4, char: 'И', order: 2 },
      { row: 4, col: 2, char: 'Г', order: 3 },
      { row: 5, col: 4, char: 'А', order: 4 },
      { row: 2, col: 1, char: 'О', order: -1 },
      { row: 4, col: 0, char: 'У', order: -1 },
    ],
    grid: [
      [F, F, F, W, F, F],
      [W, W, F, F, F, F],
      [F, F, F, W, W, F],
      [F, W, F, F, F, F],
      [F, F, F, W, F, W],
      [W, W, F, F, F, F],
    ],
  },
];

// Stage 4: new mechanics (portal, key+door)
const STAGE_4: LabLevel[] = [
  {
    id: 'l19',
    mode: 'order',
    hint: 'Портал переносит котёнка! Собери слово МОСТ',
    word: 'МОСТ',
    wordEmoji: '🌉',
    start: { row: 5, col: 0 },
    goal: { row: 0, col: 5 },
    par: 28,
    bonus: { row: 1, col: 4, emoji: '🐟' },
    portals: [
      { row: 4, col: 4 },
      { row: 1, col: 1 },
    ],
    pickups: [
      { row: 5, col: 2, char: 'М', order: 0 },
      { row: 3, col: 4, char: 'О', order: 1 },
      { row: 2, col: 2, char: 'С', order: 2 },
      { row: 0, col: 2, char: 'Т', order: 3 },
      { row: 3, col: 1, char: 'А', order: -1 },
    ],
    grid: [
      [F, F, F, W, F, F],
      [F, F, W, F, F, W],
      [F, F, F, F, W, F],
      [F, F, W, F, F, F],
      [W, F, F, W, F, F],
      [F, F, F, F, W, F],
    ],
  },
  {
    id: 'l20',
    mode: 'order',
    hint: 'Сначала возьми ключ 🔑, потом открой дверь',
    word: 'КЛЮЧ',
    wordEmoji: '🔑',
    start: { row: 0, col: 0 },
    goal: { row: 5, col: 5 },
    par: 18,
    key: { row: 4, col: 0 },
    door: { row: 2, col: 3 },
    pickups: [
      { row: 0, col: 2, char: 'К', order: 0 },
      { row: 2, col: 1, char: 'Л', order: 1 },
      { row: 4, col: 2, char: 'Ю', order: 2 },
      { row: 5, col: 3, char: 'Ч', order: 3 },
      { row: 1, col: 4, char: 'О', order: -1 },
    ],
    grid: [
      [F, F, F, W, F, F],
      [W, W, F, F, F, W],
      [F, F, F, F, W, F],
      [F, W, W, F, F, F],
      [F, F, F, W, F, W],
      [W, F, F, F, F, F],
    ],
  },
  {
    id: 'l21',
    mode: 'order',
    hint: 'Портал и ключ — ты справишься! Собери ШКОЛА',
    word: 'ШКОЛА',
    wordEmoji: '🏫',
    start: { row: 5, col: 0 },
    goal: { row: 0, col: 5 },
    par: 38,
    key: { row: 5, col: 4 },
    door: { row: 1, col: 3 },
    portals: [
      { row: 3, col: 0 },
      { row: 2, col: 5 },
    ],
    pickups: [
      { row: 4, col: 1, char: 'Ш', order: 0 },
      { row: 2, col: 1, char: 'К', order: 1 },
      { row: 0, col: 1, char: 'О', order: 2 },
      { row: 0, col: 3, char: 'Л', order: 3 },
      { row: 4, col: 4, char: 'А', order: 4 },
      { row: 2, col: 3, char: 'У', order: -1 },
    ],
    grid: [
      [F, F, W, F, F, F],
      [F, W, F, F, W, F],
      [F, F, F, F, F, F],
      [F, W, W, F, W, F],
      [F, F, W, F, F, F],
      [F, F, F, W, F, F],
    ],
  },
  {
    id: 'l22',
    mode: 'order',
    hint: 'Нажми кнопку, чтобы открыть мост',
    word: 'КИТ',
    wordEmoji: '🐳',
    start: { row: 4, col: 0 },
    goal: { row: 0, col: 4 },
    par: 16,
    switch: { row: 0, col: 0 },
    bridge: [{ row: 1, col: 3 }],
    bonus: { row: 4, col: 4, emoji: '🐟' },
    pickups: [
      { row: 3, col: 1, char: 'К', order: 0 },
      { row: 2, col: 2, char: 'И', order: 1 },
      { row: 0, col: 3, char: 'Т', order: 2 },
    ],
    grid: [
      [F, F, W, F, F],
      [F, W, F, F, W],
      [F, F, F, W, F],
      [F, F, F, F, F],
      [F, W, F, F, F],
    ],
  },
  {
    id: 'l23',
    mode: 'order',
    hint: 'Сначала кнопка, потом мост. Собери ЛУНА',
    word: 'ЛУНА',
    wordEmoji: '🌙',
    start: { row: 0, col: 0 },
    goal: { row: 4, col: 4 },
    par: 26,
    switch: { row: 0, col: 4 },
    bridge: [{ row: 2, col: 2 }],
    pickups: [
      { row: 0, col: 2, char: 'Л', order: 0 },
      { row: 2, col: 0, char: 'У', order: 1 },
      { row: 2, col: 4, char: 'Н', order: 2 },
      { row: 4, col: 2, char: 'А', order: 3 },
      { row: 3, col: 0, char: 'О', order: -1 },
    ],
    grid: [
      [F, F, F, W, F],
      [W, W, F, F, F],
      [F, F, F, W, F],
      [F, W, F, F, F],
      [F, F, F, F, F],
    ],
  },
  {
    id: 'l24',
    mode: 'order',
    hint: 'Ключ, кнопка и мост — ты уже мастер! Собери ПУТЬ',
    word: 'ПУТЬ',
    wordEmoji: '🧭',
    start: { row: 4, col: 0 },
    goal: { row: 0, col: 4 },
    par: 26,
    key: { row: 0, col: 0 },
    door: { row: 1, col: 3 },
    switch: { row: 3, col: 0 },
    bridge: [{ row: 2, col: 2 }],
    pickups: [
      { row: 4, col: 1, char: 'П', order: 0 },
      { row: 2, col: 1, char: 'У', order: 1 },
      { row: 2, col: 4, char: 'Т', order: 2 },
      { row: 0, col: 3, char: 'Ь', order: 3 },
      { row: 0, col: 1, char: 'О', order: -1 },
    ],
    grid: [
      [F, F, W, F, F],
      [F, W, F, F, W],
      [F, F, F, W, F],
      [F, W, F, F, F],
      [F, F, W, W, F],
    ],
  },
  {
    id: 'l25',
    mode: 'reach',
    hint: 'Лёд! Котёнок скользит по льду ❄️',
    start: { row: 4, col: 2 },
    goal: { row: 0, col: 2 },
    par: 5,
    ice: [{ row: 1, col: 2 }],
    bonus: { row: 2, col: 0, emoji: '🧶' },
    grid: [
      [W, W, F, W, W],
      [W, W, F, W, W],
      [F, F, F, F, F],
      [W, F, W, F, W],
      [W, F, F, F, W],
    ],
  },
  {
    id: 'l26',
    mode: 'collect',
    hint: 'Скользи по льду и собери слово МИР',
    word: 'МИР',
    wordEmoji: '🌍',
    start: { row: 4, col: 0 },
    goal: { row: 0, col: 4 },
    par: 12,
    ice: [{ row: 2, col: 2 }],
    pickups: [
      { row: 1, col: 0, char: 'М', order: 0 },
      { row: 2, col: 4, char: 'И', order: 1 },
      { row: 0, col: 3, char: 'Р', order: 2 },
    ],
    grid: [
      [W, F, F, F, F],
      [F, F, W, W, F],
      [F, F, F, F, F],
      [F, W, W, W, F],
      [F, F, F, F, W],
    ],
  },
  {
    id: 'l27',
    mode: 'order',
    hint: 'Кнопка, мост и лёд — собери слово ЛЁД',
    word: 'ЛЁД',
    wordEmoji: '🧊',
    start: { row: 4, col: 0 },
    goal: { row: 0, col: 4 },
    par: 24,
    switch: { row: 0, col: 0 },
    bridge: [{ row: 2, col: 1 }],
    ice: [{ row: 2, col: 3 }],
    bonus: { row: 4, col: 4, emoji: '⭐' },
    pickups: [
      { row: 4, col: 2, char: 'Л', order: 0 },
      { row: 3, col: 4, char: 'Ё', order: 1 },
      { row: 0, col: 2, char: 'Д', order: 2 },
    ],
    grid: [
      [F, W, F, F, F],
      [F, W, F, W, F],
      [F, F, F, F, W],
      [F, F, W, F, F],
      [F, F, F, W, F],
    ],
  },
];

export const LABYRINTH_LEVELS: LabLevel[] = [...STAGE_1, ...STAGE_2, ...STAGE_3, ...STAGE_4];

export const LABYRINTH_STAGE_NAMES = ['Сад', 'Дом', 'Приключение', 'Волшебство'] as const;

export function getLabyrinthLevel(index: number): LabLevel {
  return LABYRINTH_LEVELS[Math.max(0, Math.min(index, LABYRINTH_LEVELS.length - 1))];
}

export function getLabyrinthStage(index: number): number {
  if (index < STAGE_1.length) return 0;
  if (index < STAGE_1.length + STAGE_2.length) return 1;
  if (index < STAGE_1.length + STAGE_2.length + STAGE_3.length) return 2;
  return 3;
}
