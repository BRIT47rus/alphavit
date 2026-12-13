// ==========================================
// Рисуй-ка — Константы
// ==========================================

// --- Canvas ---
export const CANVAS_DEFAULT_WIDTH = 800;
export const CANVAS_DEFAULT_HEIGHT = 600;
export const CANVAS_MIN_WIDTH = 400;
export const CANVAS_MAX_WIDTH = 1200;
export const CANVAS_MIN_HEIGHT = 300;
export const CANVAS_MAX_HEIGHT = 900;

// --- Кисть ---
export const BRUSH_MIN_SIZE = 1;
export const BRUSH_MAX_SIZE = 30;
export const BRUSH_DEFAULT_SIZE = 5;
export const BRUSH_DEFAULT_COLOR = '#000000';
export const ERASER_DEFAULT_SIZE = 10;

// --- Палитра цветов (24 цвета) ---
export const DEFAULT_COLORS = [
  '#000000', '#434343', '#666666', '#999999', '#B7B7B7', '#CCCCCC', '#D9D9D9', '#EFEFEF',
  '#F44336', '#E91E63', '#9C27B0', '#673AB7', '#3F51B5', '#2196F3', '#03A9F4', '#00BCD4',
  '#009688', '#4CAF50', '#8BC34A', '#CDDC39', '#FFEB3B', '#FFC107', '#FF9800', '#FF5722',
];

// --- Комната ---
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;
export const DEFAULT_MAX_PLAYERS = 8;
export const MAX_ROOM_NAME_LENGTH = 30;
export const MAX_NICKNAME_LENGTH = 20;

// --- Игра ---
export const ROUND_TIMES = [60, 80, 100]; // секунды
export const DEFAULT_ROUND_TIME = 80;
export const ROUND_OPTIONS = [3, 5, 7];
export const DEFAULT_MAX_ROUNDS = 5;

// --- Очки ---
export const POINTS_FOR_DRAWING = 10; // за каждого угадавшего
export const POINTS_FOR_GUESSING = (timeLeft: number, totalTime: number): number => {
  // Больше очков за быстрое угадывание
  const ratio = timeLeft / totalTime;
  return Math.ceil(50 + ratio * 50); // 50-100 очков
};
export const POINTS_BONUS_FIRST_GUESS = 20; // бонус первому угадавшему

// --- Чат ---
export const MAX_CHAT_LENGTH = 100;
export const CHAT_RATE_LIMIT_MS = 1000; // 1 сообщение в секунду
export const MAX_CHAT_HISTORY = 50;

// --- WebSocket ---
export const WS_RECONNECT_INTERVAL = 3000;
export const WS_MAX_RECONNECT_ATTEMPTS = 5;
export const WS_HEARTBEAT_INTERVAL = 30000; // 30 секунд
export const STROKE_THROTTLE_MS = 33; // ~30fps

// --- Undo/Redo ---
export const MAX_HISTORY = 20;

// --- Nickname validation ---
export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 20;
export const NICKNAME_REGEX = /^[a-zA-Zа-яА-Я0-9ёЁ_ -]+$/;

// --- Game modes ---
export const GAME_MODES = {
  DRAW_AND_GUESS: 'draw-and-guess',
  FREE_DRAW: 'free-draw',
  CONTEST: 'contest',
} as const;

export const GAME_MODE_LABELS: Record<string, string> = {
  'draw-and-guess': 'Рисуй и угадывай',
  'free-draw': 'Свободное рисование',
  'contest': 'Конкурс',
};
