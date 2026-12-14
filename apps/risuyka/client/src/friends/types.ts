/**
 * Типы совместной игры «Рисуй-ка» (сервер — apps/risuyka/api).
 */

export type RoomMode = 'draw' | 'croc' | 'prompt';
export type RoomPhase = 'lobby' | 'playing' | 'result';

/** «Общее задание»: одно слово на всех, каждый рисует свой лист. */
export interface PromptState {
  no: number;
  word: string;
  deadline: number;
  result: 'all' | 'timeout' | null;
  timer: number;
  finished: string[];
}

export interface GalleryItem {
  player: string;
  strokes: Array<{
    tool: 'brush' | 'eraser';
    color: string;
    size: number;
    points: Array<[number, number] | [number, number, number]>;
  }>;
}

export interface PublicPlayer {
  id: string;
  name: string;
  color: string;
  /** Эмодзи-аватар или «img:<версия>» (картинку тянем с api/avatar.php). */
  avatar: string;
  score: number;
  connected: boolean;
  isHost: boolean;
}

export interface RoomRound {
  no: number;
  drawer: string;
  mask: string;
  letters: number;
  startedAt: number;
  deadline: number;
  result: 'guessed' | 'timeout' | 'skipped' | null;
  guesser: string | null;
  /** Слово видят только рисующий и все — после раунда. */
  word: string | null;
}

export interface ChatMessage {
  id: string;
  player: string;
  name: string;
  color: string;
  text: string;
  kind: 'chat' | 'guess';
  at: number;
}

export interface StrokeMeta {
  tool: 'brush' | 'eraser';
  color: string;
  size: number;
}

/** Событие журнала комнаты. */
export type RoomEvent =
  | {
      id: number;
      type: 'stroke';
      sid: string;
      player: string;
      points: Array<[number, number] | [number, number, number]>;
      done?: boolean;
      meta?: StrokeMeta;
    }
  | { id: number; type: 'clear'; player: string }
  | { id: number; type: 'chat'; message: ChatMessage }
  | {
      id: number;
      type: 'round';
      no: number;
      drawer: string;
      mask: string;
      letters: number;
      deadline: number;
    }
  | {
      id: number;
      type: 'roundEnd';
      result: 'guessed' | 'timeout' | 'skipped';
      word: string;
      drawer: string;
      guesser: string | null;
      scores: Array<{ id: string; score: number }>;
    }
  | { id: number; type: 'join'; player: string; name: string; color: string }
  | { id: number; type: 'leave'; player: string }
  | { id: number; type: 'presence'; player: string; connected: boolean }
  | { id: number; type: 'host'; player: string }
  | { id: number; type: 'profile'; player: string; name: string; avatar: string }
  | { id: number; type: 'lock'; locked: boolean }
  | { id: number; type: 'start' }
  | { id: number; type: 'prompt'; no: number; word: string; deadline: number; timer: number }
  | { id: number; type: 'promptEnd'; result: 'all' | 'timeout'; word: string; finished: string[] }
  | { id: number; type: 'finish'; player: string }
  | { id: number; type: 'timer'; seconds: number };

export interface RoomView {
  ok: true;
  version: number;
  lastEventId: number;
  mode: RoomMode;
  phase: RoomPhase;
  locked: boolean;
  hostId: string;
  roundNo: number;
  round: RoomRound | null;
  players: PublicPlayer[];
  you: PublicPlayer;
  serverNow: number;
  roundSeconds: number;
  maxPlayers: number;
  prompt: PromptState | null;
  gallery: GalleryItem[];
  events: RoomEvent[];
  full: {
    strokes: Array<{
      sid: string;
      player: string;
      tool: 'brush' | 'eraser';
      color: string;
      size: number;
      points: Array<[number, number] | [number, number, number]>;
      done: boolean;
    }>;
    chat: ChatMessage[];
  } | null;
}

/** Ключи конкретного игрока (хранятся только у него). */
export interface RoomCreds {
  code: string;
  playerId: string;
  secret: string;
  name: string;
  mode: RoomMode;
}
