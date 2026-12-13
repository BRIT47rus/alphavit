import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { RoomManager } from './rooms/RoomManager.js';
import type { ClientMessage, ServerMessage } from '@shared/protocol';

const PORT = process.env.PORT || 3001;
const WS_PATH = '/ws'; // Путь WebSocket

// HTTP-сервер
const server = createServer((req, res) => {
  // CORS для dev
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
  
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', timestamp: Date.now() }));
    return;
  }

  res.writeHead(404);
  res.end();
});

// WebSocket-сервер
const wss = new WebSocketServer({ server, path: WS_PATH });

// Менеджер комнат
const roomManager = new RoomManager();

// Хранилище подключённых клиентов
const clients = new Map<WebSocket, { playerId: string; roomId: string | null }>();

console.log(`🚀 Рисуй-ка сервер запущен на порту ${PORT}`);
console.log(`   WebSocket: ws://localhost:${PORT}${WS_PATH}`);

wss.on('connection', (ws: WebSocket) => {
  const playerId = generateId();
  clients.set(ws, { playerId, roomId: null });

  console.log(`✅ Новый игрок подключён: ${playerId}`);

  ws.on('message', (data) => {
    try {
      const message: ClientMessage = JSON.parse(data.toString());
      handleMessage(ws, message);
    } catch (error) {
      console.error('Ошибка обработки сообщения:', error);
      sendError(ws, 'INVALID_MESSAGE', 'Неверный формат сообщения');
    }
  });

  ws.on('close', () => {
    const client = clients.get(ws);
    if (client?.roomId) {
      roomManager.removePlayer(client.roomId, client.playerId);
    }
    clients.delete(ws);
    console.log(`❌ Игрок отключён: ${playerId}`);
  });

  ws.on('error', (error) => {
    console.error('WebSocket ошибка:', error);
  });

  // Отправляем приветствие — список комнат
  sendMessage(ws, {
    type: 'ROOM_LIST',
    payload: { rooms: roomManager.getRoomSummaries() },
  });
});

// Запуск сервера
server.listen(Number(PORT), () => {
  console.log(`   HTTP: http://localhost:${PORT}`);
});

// Обработка сообщений от клиентов
function handleMessage(ws: WebSocket, message: ClientMessage) {
  const client = clients.get(ws);
  if (!client) return;

  switch (message.type) {
    case 'LIST_ROOMS':
      sendMessage(ws, {
        type: 'ROOM_LIST',
        payload: { rooms: roomManager.getRoomSummaries() },
      });
      break;

    case 'CREATE_ROOM': {
      const room = roomManager.createRoom(
        message.payload.name,
        message.payload.mode,
        client.playerId,
        message.payload.settings
      );
      client.roomId = room.id;

      sendMessage(ws, {
        type: 'ROOM_CREATED',
        payload: { room },
      });

      broadcastRoomList();
      break;
    }

    case 'JOIN_ROOM': {
      const room = roomManager.joinRoom(
        message.payload.roomId,
        client.playerId,
        message.payload.nickname
      );

      if (room) {
        client.roomId = room.id;

        sendMessage(ws, {
          type: 'ROOM_JOINED',
          payload: { room },
        });

        // Обновляем никнейм хоста если это первый игрок
        const player = room.players.find(p => p.id === client.playerId);
        if (player && !player.nickname) {
          player.nickname = message.payload.nickname;
        }

        // Уведомляем других игроков в комнате
        broadcastToRoom(room.id, {
          type: 'PLAYER_JOINED',
          payload: { player: { id: client.playerId, nickname: message.payload.nickname } },
        }, ws);

        broadcastRoomList();
      } else {
        sendError(ws, 'ROOM_NOT_FOUND', 'Комната не найдена');
      }
      break;
    }

    case 'LEAVE_ROOM': {
      if (client.roomId) {
        roomManager.leaveRoom(client.roomId, client.playerId);
        client.roomId = null;
        broadcastRoomList();
      }
      break;
    }

    case 'SUBMIT_STROKE': {
      if (client.roomId) {
        broadcastToRoom(client.roomId, {
          type: 'STROKE_RECEIVED',
          payload: { stroke: message.payload.stroke },
        }, ws);
      }
      break;
    }

    case 'CLEAR_CANVAS': {
      if (client.roomId) {
        broadcastToRoom(client.roomId, {
          type: 'CANVAS_CLEARED',
          payload: {},
        });
      }
      break;
    }

    case 'SEND_CHAT': {
      if (client.roomId) {
        const room = roomManager.getRoom(client.roomId);
        const player = room?.players.find((p) => p.id === client.playerId);
        
        if (player) {
          broadcastToRoom(client.roomId, {
            type: 'CHAT_MESSAGE',
            payload: {
              id: generateId(),
              playerId: client.playerId,
              nickname: player.nickname,
              message: message.payload.message,
              timestamp: Date.now(),
              type: 'message',
            },
          });
        }
      }
      break;
    }

    default:
      console.log('Необработанное сообщение:', message.type);
  }
}

// Утилиты
function sendMessage(ws: WebSocket, message: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function sendError(ws: WebSocket, code: string, message: string) {
  sendMessage(ws, { type: 'ERROR', payload: { code, message } });
}

function broadcastToRoom(roomId: string, message: ServerMessage, exclude?: WebSocket) {
  for (const [ws, client] of clients.entries()) {
    if (client.roomId === roomId && ws !== exclude) {
      sendMessage(ws, message);
    }
  }
}

function broadcastRoomList() {
  const rooms = roomManager.getRoomSummaries();
  for (const [ws] of clients.entries()) {
    sendMessage(ws, { type: 'ROOM_LIST', payload: { rooms } });
  }
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Завершение работы сервера...');
  server.close(() => {
    console.log('✅ Сервер остановлен');
    process.exit(0);
  });
});
