/**
 * Состояние комнаты и игроков
 */

import { create } from 'zustand';
import type { Room, Player, ChatMessage } from '@shared/types';

interface RoomStore {
  // Комната
  currentRoom: Room | null;
  
  // Игроки
  players: Player[];
  myPlayerId: string | null;
  
  // Чат
  chatMessages: ChatMessage[];
  
  // Действия
  setCurrentRoom: (room: Room | null) => void;
  setPlayers: (players: Player[]) => void;
  addPlayer: (player: Player) => void;
  removePlayer: (playerId: string) => void;
  setMyPlayerId: (id: string) => void;
  addChatMessage: (message: ChatMessage) => void;
  clearChat: () => void;
  reset: () => void;
}

export const useRoomStore = create<RoomStore>((set) => ({
  // Начальные значения
  currentRoom: null,
  players: [],
  myPlayerId: null,
  chatMessages: [],

  // Действия
  setCurrentRoom: (room) => set({ currentRoom: room }),
  
  setPlayers: (players) => set({ players }),
  
  addPlayer: (player) =>
    set((state) => ({
      players: [...state.players.filter(p => p.id !== player.id), player],
    })),
  
  removePlayer: (playerId) =>
    set((state) => ({
      players: state.players.filter((p) => p.id !== playerId),
    })),
  
  setMyPlayerId: (id) => set({ myPlayerId: id }),
  
  addChatMessage: (message) =>
    set((state) => ({
      chatMessages: [...state.chatMessages.slice(-99), message], // Храним последние 100 сообщений
    })),
  
  clearChat: () => set({ chatMessages: [] }),
  
  reset: () =>
    set({
      currentRoom: null,
      players: [],
      myPlayerId: null,
      chatMessages: [],
    }),
}));
