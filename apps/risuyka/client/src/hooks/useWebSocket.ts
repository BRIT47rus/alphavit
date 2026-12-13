/**
 * WebSocket хук для мультиплеера
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import { socketClient } from '../network/socket';
import type { ServerMessage, ClientMessage } from '@shared/protocol';
import type { RoomSummary, Room, ChatMessage, Stroke } from '@shared/types';

interface UseWebSocketProps {
  onRoomList?: (rooms: RoomSummary[]) => void;
  onRoomJoined?: (room: Room) => void;
  onRoomCreated?: (room: Room) => void;
  onPlayerJoined?: (player: { id: string; nickname: string }) => void;
  onPlayerLeft?: (playerId: string) => void;
  onStrokeReceived?: (stroke: Stroke) => void;
  onCanvasCleared?: () => void;
  onChatMessage?: (message: ChatMessage) => void;
  onError?: (code: string, message: string) => void;
}

export function useWebSocket({
  onRoomList,
  onRoomJoined,
  onRoomCreated,
  onPlayerJoined,
  onPlayerLeft,
  onStrokeReceived,
  onCanvasCleared,
  onChatMessage,
  onError,
}: UseWebSocketProps) {
  const [isConnected, setIsConnected] = useState(socketClient.isConnected());
  const handlersRef = useRef({
    onRoomList,
    onRoomJoined,
    onRoomCreated,
    onPlayerJoined,
    onPlayerLeft,
    onStrokeReceived,
    onCanvasCleared,
    onChatMessage,
    onError,
  });

  // Обновляем refs при изменении props
  useEffect(() => {
    handlersRef.current = {
      onRoomList,
      onRoomJoined,
      onRoomCreated,
      onPlayerJoined,
      onPlayerLeft,
      onStrokeReceived,
      onCanvasCleared,
      onChatMessage,
      onError,
    };
  });

  // Подключение и обработка сообщений
  useEffect(() => {
    // Подключаемся
    socketClient.connect();

    // Подписываемся на изменение состояния подключения
    const unsubscribeConnection = socketClient.onConnectionChange((connected) => {
      setIsConnected(connected);
    });

    // Обработчик сообщений
    const unsubscribe = socketClient.onMessage((message: ServerMessage) => {
      const handlers = handlersRef.current;

      switch (message.type) {
        case 'ROOM_LIST':
          handlers.onRoomList?.(message.payload.rooms);
          break;

        case 'ROOM_JOINED':
          handlers.onRoomJoined?.(message.payload.room);
          break;

        case 'ROOM_CREATED':
          handlers.onRoomCreated?.(message.payload.room);
          break;

        case 'PLAYER_JOINED':
          handlers.onPlayerJoined?.(message.payload.player);
          break;

        case 'PLAYER_LEFT':
          handlers.onPlayerLeft?.(message.payload.playerId);
          break;

        case 'STROKE_RECEIVED':
          handlers.onStrokeReceived?.(message.payload.stroke);
          break;

        case 'CANVAS_CLEARED':
          handlers.onCanvasCleared?.();
          break;

        case 'CHAT_MESSAGE':
          handlers.onChatMessage?.(message.payload);
          break;

        case 'ERROR':
          handlers.onError?.(message.payload.code, message.payload.message);
          break;
      }
    });

    return () => {
      unsubscribe();
      unsubscribeConnection();
      // Не отключаемся при unmount — сохраняем соединение
    };
  }, []);

  // Методы для отправки сообщений
  const send = useCallback((message: ClientMessage) => {
    socketClient.send(message);
  }, []);

  const joinRoom = useCallback((roomId: string, nickname: string) => {
    send({ type: 'JOIN_ROOM', payload: { roomId, nickname } });
  }, [send]);

  const createRoom = useCallback(
    (name: string, mode: 'draw-and-guess' | 'free-draw' | 'contest') => {
      send({ type: 'CREATE_ROOM', payload: { name, mode, settings: {} } });
    },
    [send]
  );

  const leaveRoom = useCallback(() => {
    send({ type: 'LEAVE_ROOM', payload: {} });
  }, [send]);

  const submitStroke = useCallback((stroke: Stroke) => {
    send({ type: 'SUBMIT_STROKE', payload: { stroke } });
  }, [send]);

  const clearCanvas = useCallback(() => {
    send({ type: 'CLEAR_CANVAS', payload: {} });
  }, [send]);

  const sendChatMessage = useCallback((message: string) => {
    send({ type: 'SEND_CHAT', payload: { message } });
  }, [send]);

  const requestRoomList = useCallback(() => {
    send({ type: 'LIST_ROOMS', payload: {} });
  }, [send]);

  return {
    isConnected,
    joinRoom,
    createRoom,
    leaveRoom,
    submitStroke,
    clearCanvas,
    sendChatMessage,
    requestRoomList,
  };
}
