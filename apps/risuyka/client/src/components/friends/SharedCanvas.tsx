/**
 * Общий холст друзей: местные штрихи уходят пачками, чужие приходят
 * событиями и сливаются в тот же DrawingEngine.
 */

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { DrawingEngine } from '../../canvas/DrawingEngine';
import type { RemoteOp } from '../../canvas/DrawingEngine';
import type { Point } from '../../types';
import type { RoomEvent, RoomView } from '../../friends/types';
import type { RoomSession } from '../../friends/session';

export type SharedTool = 'brush' | 'eraser';

interface SharedCanvasProps {
  session: RoomSession | null;
  myId: string;
  color: string;
  tool: SharedTool;
  size: number;
  /** Рисовать может только этот игрок (в «Крокодиле» — лишь рисующий). */
  canDraw: boolean;
  /** Полная синхронизация холста (пришла с сервера). */
  full: RoomView['full'];
  /**
   * Общее задание: каждый видит только свой лист. Чужие штрихи и чужие
   * очистки игнорируются, системная очистка (новое задание) — общая.
   */
  ownOnly?: boolean;
  className?: string;
}

export interface SharedCanvasHandle {
  applyEvents: (events: RoomEvent[]) => void;
  isEmpty: () => boolean;
}

const SharedCanvas = forwardRef<SharedCanvasHandle, SharedCanvasProps>(function SharedCanvas(
  { session, myId, color, tool, size, canDraw, full, ownOnly = false, className = 'relative h-full w-full' },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<DrawingEngine | null>(null);
  const pointer = useRef<number | null>(null);
  const localSeq = useRef(0);

  const cursor = useMemo(() => {
    if (!canDraw) return 'not-allowed';
    const radius = Math.max(size / 2, 4);
    const diameter = Math.round(radius * 2 + 6);
    const center = diameter / 2;
    const fill = tool === 'eraser' ? '#FFFFFF' : color;
    const ring = tool === 'eraser' ? '#7A5C4A' : 'rgba(61,43,31,0.45)';
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${diameter}" height="${diameter}">` +
      `<circle cx="${center}" cy="${center}" r="${radius}" fill="${fill}" fill-opacity="0.55" ` +
      `stroke="${ring}" stroke-width="1.5"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${center} ${center}, crosshair`;
  }, [canDraw, tool, color, size]);

  // Движок + отдача местных штрихов в сессию.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new DrawingEngine(canvas);
    engineRef.current = engine;
    engine.setSink({
      start: (sid, meta) =>
        session?.beginStroke(sid, {
          tool: meta.tool === 'eraser' ? 'eraser' : 'brush',
          color: meta.color,
          size: meta.size,
        }),
      points: (sid, points) => session?.pushPoints(sid, points.map(tuple)),
      end: (sid) => session?.endStroke(sid),
    });

    const observer = new ResizeObserver(() => engine.resize());
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      pointer.current = null;
      engine.destroy();
      engineRef.current = null;
    };
  }, [session]);

  // Полная синхронизация: заменяем холст целиком.
  useEffect(() => {
    if (!full || !engineRef.current) return;
    engineRef.current.replaceStrokes(
      full.strokes
        .filter((stroke) => !ownOnly || stroke.player === myId)
        .map((stroke) => ({
        sid: stroke.sid,
        tool: stroke.tool,
        color: stroke.color,
        size: stroke.size,
        points: stroke.points.map(([x, y, w]) => {
          const point: Point = { x, y };
          if (typeof w === 'number') point.w = w;
          return point;
        }),
      }))
    );
  }, [full, session, ownOnly, myId]);

  useImperativeHandle(
    ref,
    () => ({
      applyEvents: (events) => {
        const ops: RemoteOp[] = [];
        for (const event of events) {
          if (event.type === 'clear') {
            if (ownOnly && event.player !== myId && event.player !== 'system') continue;
            ops.push({ kind: 'clear' });
            continue;
          }
          if (event.type !== 'stroke' || event.player === myId || ownOnly) continue;
          ops.push({
            kind: 'stroke',
            sid: event.sid,
            tool: event.meta?.tool ?? 'brush',
            color: event.meta?.color ?? '#3D2B1F',
            size: event.meta?.size ?? 8,
            points: event.points,
          });
        }
        engineRef.current?.applyRemote(ops);
      },
      isEmpty: () => engineRef.current?.isEmpty() ?? true,
    }),
    [myId, ownOnly]
  );

  const localPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return;
    const engine = engineRef.current;
    if (!engine) return;
    if (pointer.current !== null) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    event.preventDefault();
    const { x, y } = localPoint(event);
    const sid = `${myId}-${++localSeq.current}`;
    const pressure =
      event.pointerType === 'pen' && event.nativeEvent.pressure > 0
        ? event.nativeEvent.pressure
        : undefined;

    if (!engine.begin(x, y, tool, color, size, pressure, undefined, sid)) return;

    pointer.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Не критично.
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || pointer.current !== event.pointerId) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    if (samples.length > 0) {
      for (const sample of samples) {
        engine.move(sample.clientX - rect.left, sample.clientY - rect.top, undefined, sample.timeStamp);
      }
    } else {
      engine.move(event.clientX - rect.left, event.clientY - rect.top, undefined, event.timeStamp);
    }
  };

  const finishStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    engineRef.current?.end();
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Не критично.
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className={`block h-full w-full touch-none select-none ${className}`}
      style={{ cursor, touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      onLostPointerCapture={finishStroke}
      role="img"
      aria-label="Общий холст для рисования"
    />
  );
});

/** Точка → плоский кортеж для отправки (экономим байты). */
function tuple(point: Point): [number, number] | [number, number, number] {
  return typeof point.w === 'number'
    ? [round(point.x), round(point.y), round(point.w)]
    : [round(point.x), round(point.y)];
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export default SharedCanvas;
