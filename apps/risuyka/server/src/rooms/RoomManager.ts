import type { Room, RoomSettings, GameMode, Player, RoomSummary } from '@shared/types';
import { DEFAULT_MAX_PLAYERS, DEFAULT_MAX_ROUNDS, DEFAULT_ROUND_TIME, CANVAS_DEFAULT_WIDTH, CANVAS_DEFAULT_HEIGHT } from '@shared/constants';

export class RoomManager {
  private rooms = new Map<string, Room>();

  createRoom(
    name: string,
    mode: GameMode,
    hostId: string,
    settings?: Partial<RoomSettings>
  ): Room {
    const roomId = this.generateRoomId();

    const host: Player = {
      id: hostId,
      nickname: '', // будет установлен при JOIN_ROOM
      isHost: true,
      score: 0,
      isConnected: true,
    };

    const room: Room = {
      id: roomId,
      name: name || `Комната ${roomId.slice(0, 6)}`,
      mode,
      hostId,
      players: [host],
      maxPlayers: settings?.maxPlayers ?? DEFAULT_MAX_PLAYERS,
      state: 'waiting',
      settings: {
        roundTime: settings?.roundTime ?? DEFAULT_ROUND_TIME,
        maxRounds: settings?.maxRounds ?? DEFAULT_MAX_ROUNDS,
        canvasWidth: settings?.canvasWidth ?? CANVAS_DEFAULT_WIDTH,
        canvasHeight: settings?.canvasHeight ?? CANVAS_DEFAULT_HEIGHT,
        maxPlayers: settings?.maxPlayers ?? DEFAULT_MAX_PLAYERS,
        childFriendly: settings?.childFriendly ?? true,
        private: settings?.private ?? false,
        roomCode: settings?.roomCode,
      },
      createdAt: Date.now(),
    };

    this.rooms.set(roomId, room);
    console.log(`🏠 Комната создана: ${roomId} (${mode})`);
    return room;
  }

  joinRoom(roomId: string, playerId: string, nickname: string): Room | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    // Проверяем, не в комнате ли уже
    const existing = room.players.find((p) => p.id === playerId);
    if (existing) {
      existing.nickname = nickname;
      return room;
    }

    // Проверяем лимит
    if (room.players.length >= room.maxPlayers) {
      return null;
    }

    const player: Player = {
      id: playerId,
      nickname,
      isHost: room.players.length === 0, // первый игрок = хост
      score: 0,
      isConnected: true,
    };

    room.players.push(player);
    console.log(`➡️ Игрок ${nickname} (${playerId}) вошёл в комнату ${roomId}`);
    return room;
  }

  leaveRoom(roomId: string, playerId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const index = room.players.findIndex((p) => p.id === playerId);
    if (index !== -1) {
      const player = room.players[index];
      console.log(`⬅️ Игрок ${player?.nickname} (${playerId}) вышел из комнаты ${roomId}`);
      room.players.splice(index, 1);

      // Если комната пуста — удаляем
      if (room.players.length === 0) {
        this.rooms.delete(roomId);
        console.log(`🗑️ Комната ${roomId} удалена (пуста)`);
      } else {
        // Передаём хоста
        if (room.hostId === playerId) {
          room.hostId = room.players[0]!.id;
          room.players[0]!.isHost = true;
        }
      }
    }
  }

  removePlayer(roomId: string, playerId: string): void {
    this.leaveRoom(roomId, playerId);
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getRoomSummaries(): RoomSummary[] {
    return Array.from(this.rooms.values())
      .filter((room) => !room.settings.private) // приватные не показываем
      .map((room) => ({
        id: room.id,
        name: room.name,
        mode: room.mode,
        playerCount: room.players.length,
        maxPlayers: room.maxPlayers,
        state: room.state,
      }));
  }

  updateRoomSettings(roomId: string, settings: Partial<RoomSettings>): Room | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    room.settings = { ...room.settings, ...settings };
    return room;
  }

  private generateRoomId(): string {
    return Math.random().toString(36).substring(2, 10);
  }
}
