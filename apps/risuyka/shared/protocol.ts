// ==========================================
// Рисуй-ка — WebSocket протокол
// ==========================================

import type { Stroke, ChatMessage, Room, RoomSettings, GameMode, Point } from './types';

// --- Типы сообщений ---

// Клиент → Сервер
export type ClientMessage =
  | { type: 'JOIN_ROOM'; payload: { roomId: string; nickname: string } }
  | { type: 'CREATE_ROOM'; payload: { name: string; mode: GameMode; settings: Partial<RoomSettings> } }
  | { type: 'LEAVE_ROOM'; payload: {} }
  | { type: 'LIST_ROOMS'; payload: {} }
  | { type: 'START_GAME'; payload: {} }
  | { type: 'CHOOSE_WORD'; payload: { wordIndex: number } }
  | { type: 'SUBMIT_GUESS'; payload: { word: string } }
  | { type: 'SUBMIT_STROKE'; payload: { stroke: Stroke } }
  | { type: 'SUBMIT_VOTE'; payload: { targetPlayerId: string } }
  | { type: 'CLEAR_CANVAS'; payload: {} }
  | { type: 'SEND_CHAT'; payload: { message: string } }
  | { type: 'SEND_EMOTE'; payload: { emoteId: string } }
  | { type: 'REQUEST_SNAPSHOT'; payload: {} }
  | { type: 'KICK_PLAYER'; payload: { targetPlayerId: string } }
  | { type: 'UPDATE_SETTINGS'; payload: { settings: Partial<RoomSettings> } };

// Сервер → Клиент
export type ServerMessage =
  | { type: 'ROOM_LIST'; payload: { rooms: RoomSummary[] } }
  | { type: 'ROOM_JOINED'; payload: { room: Room } }
  | { type: 'ROOM_CREATED'; payload: { room: Room } }
  | { type: 'ROOM_UPDATED'; payload: { room: Room } }
  | { type: 'PLAYER_JOINED'; payload: { player: { id: string; nickname: string } } }
  | { type: 'PLAYER_LEFT'; payload: { playerId: string } }
  | { type: 'PLAYER_KICKED'; payload: { playerId: string; reason: string } }
  | { type: 'GAME_STARTED'; payload: { round: number; drawerId: string; wordHint: string } }
  | { type: 'WORD_CHOICES'; payload: { words: string[] } }
  | { type: 'WORD_CHOSEN'; payload: { word: string } }
  | { type: 'WORD_REVEALED'; payload: { word: string } }
  | { type: 'GUESS_RESULT'; payload: { playerId: string; correct: boolean; points: number } }
  | { type: 'ROUND_ENDED'; payload: { scores: Record<string, number>; nextDrawerId: string; word: string } }
  | { type: 'GAME_ENDED'; payload: { finalScores: Record<string, number>; winnerId: string } }
  | { type: 'STROKE_RECEIVED'; payload: { stroke: Stroke } }
  | { type: 'CANVAS_CLEARED'; payload: {} }
  | { type: 'SNAPSHOT'; payload: { strokes: Stroke[]; width: number; height: number } }
  | { type: 'CHAT_MESSAGE'; payload: ChatMessage }
  | { type: 'EMOTE'; payload: { playerId: string; emoteId: string } }
  | { type: 'TIMER_UPDATE'; payload: { timeLeft: number } }
  | { type: 'ERROR'; payload: { code: string; message: string } }
  | { type: 'VOTING_STARTED'; payload: { canvases: Record<string, { playerId: string; nickname: string }> } }
  | { type: 'VOTING_ENDED'; payload: { results: Record<string, number>; scores: Record<string, number> } };

// Краткое описание комнаты для списка
export interface RoomSummary {
  id: string;
  name: string;
  mode: GameMode;
  playerCount: number;
  maxPlayers: number;
  state: string;
}

// --- Коды ошибок ---
export const ErrorCodes = {
  ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
  ROOM_FULL: 'ROOM_FULL',
  GAME_ALREADY_STARTED: 'GAME_ALREADY_STARTED',
  NOT_ENOUGH_PLAYERS: 'NOT_ENOUGH_PLAYERS',
  NOT_HOST: 'NOT_HOST',
  NOT_DRAWER: 'NOT_DRAWER',
  INVALID_GUESS: 'INVALID_GUESS',
  ALREADY_GUESSED: 'ALREADY_GUESSED',
  CHAT_SPAM: 'CHAT_SPAM',
  PROFANITY: 'PROFANITY',
  KICKED: 'KICKED',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];
