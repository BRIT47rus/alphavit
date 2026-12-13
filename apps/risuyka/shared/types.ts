// ==========================================
// Рисуй-ка — Общие типы (shared)
// ==========================================

// --- Игрок ---
export interface Player {
  id: string;
  nickname: string;
  avatar?: string; // URL или emoji
  isHost: boolean;
  score: number;
  isConnected: boolean;
}

// --- Комната ---
export interface Room {
  id: string;
  name: string;
  mode: GameMode;
  hostId: string;
  players: Player[];
  maxPlayers: number;
  state: RoomState;
  settings: RoomSettings;
  createdAt: number;
}

export type GameMode = 'draw-and-guess' | 'free-draw' | 'contest';
export type RoomState = 'waiting' | 'playing' | 'voting' | 'round-ended' | 'finished';

export interface RoomSettings {
  roundTime: number; // секунды (60, 80, 100)
  maxRounds: number; // 3, 5, 7
  canvasWidth: number;
  canvasHeight: number;
  maxPlayers: number; // 2-12
  childFriendly: boolean;
  private: boolean;
  roomCode?: string; // для приватных комнат
}

// --- Рисование ---
export type ToolType = 'brush' | 'eraser' | 'line' | 'rect' | 'circle' | 'fill' | 'text';

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  id: string;
  playerId: string;
  tool: ToolType;
  color: string; // #RRGGBB
  size: number; // 1-30
  opacity: number; // 0-1
  points: Point[]; // для brush/eraser
  start?: Point; // для фигур
  end?: Point; // для фигур
  text?: string; // для текста
  position?: Point; // для текста/fill
  timestamp: number;
}

// --- Игра: Draw & Guess ---
export interface DrawAndGuessState {
  currentRound: number;
  totalRounds: number;
  currentDrawerId: string | null;
  currentWord: string | null;
  wordChoices: string[]; // 3 слова на выбор художника
  timeLeft: number;
  guessedPlayers: string[]; // ID угадавших
  scores: Record<string, number>;
  drawerOrder: string[]; // очередь художников
}

// --- Игра: Contest ---
export interface ContestState {
  currentRound: number;
  totalRounds: number;
  currentTheme: string;
  timeLeft: number;
  playerCanvases: Record<string, Stroke[]>; // рисунки каждого игрока
  votes: Record<string, string[]>; // voterId -> votedPlayerIds
  scores: Record<string, number>;
}

// --- Чат ---
export interface ChatMessage {
  id: string;
  playerId: string;
  nickname: string;
  message: string;
  timestamp: number;
  type: 'message' | 'system' | 'correct-guess';
}

// --- Настройки пользователя ---
export interface UserSettings {
  nickname: string;
  avatar?: string;
  preferredColor: string;
  preferredBrushSize: number;
}

// --- Canvas snapshot ---
export interface CanvasSnapshot {
  strokes: Stroke[];
  width: number;
  height: number;
}

// --- Game result ---
export interface GameResult {
  roomId: string;
  mode: GameMode;
  scores: Record<string, number>;
  winner: string;
  rounds: number;
  finishedAt: number;
}

// --- Room summary (для списка комнат) ---
export interface RoomSummary {
  id: string;
  name: string;
  mode: GameMode;
  playerCount: number;
  maxPlayers: number;
  state: string;
}
