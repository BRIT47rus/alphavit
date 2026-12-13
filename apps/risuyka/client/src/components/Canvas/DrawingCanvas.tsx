/**
 * Холст рисования с поддержкой указателя (мышь/палец/стилус).
 * Умеет работать в режимах «невидимые чернила» и «одной линии».
 */

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { DrawingEngine } from '../../canvas/DrawingEngine';
import { useCanvasStore } from '../../store/useCanvasStore';
import type { NormalizedStroke } from '../../types';

export interface DrawingCanvasHandle {
  clear: () => void;
  undo: () => void;
  redo: () => void;
  save: () => string;
  isEmpty: () => boolean;
  reveal: () => void;
}

interface DrawingCanvasProps {
  className?: string;
  /** Скрывать штрихи до «проявления». */
  hidden?: boolean;
  /** Только один непрерывный штрих. */
  oneLine?: boolean;
  /** Заготовка Котёнка (нормализованные штрихи). */
  baseDrawing?: NormalizedStroke[];
  /** Рисование запрещено. */
  disabled?: boolean;
  /** Показывать след из лапок вместо линии. */
  pawTrail?: boolean;
  /** Вызывается после завершения штриха. */
  onStrokeEnd?: (isEmpty: boolean) => void;
}

interface Paw {
  id: number;
  x: number;
  y: number;
}

const DrawingCanvas = forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(
  function DrawingCanvas(
    {
      className = 'relative h-full w-full',
      hidden = false,
      oneLine = false,
      baseDrawing,
      disabled = false,
      pawTrail = false,
      onStrokeEnd,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<DrawingEngine | null>(null);
    const [paws, setPaws] = useState<Paw[]>([]);
    const pawId = useRef(0);
    const lastPaw = useRef<{ x: number; y: number } | null>(null);
    const pawTimers = useRef<number[]>([]);
    const drawingRef = useRef(false);

    const { tool, color, size } = useCanvasStore();

    // Инициализация движка и слежение за размером.
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const engine = new DrawingEngine(canvas);
      engineRef.current = engine;

      const observer = new ResizeObserver(() => engine.resize());
      observer.observe(canvas);

      return () => {
        observer.disconnect();
        engine.destroy();
        engineRef.current = null;
        pawTimers.current.forEach((timer) => window.clearTimeout(timer));
        pawTimers.current = [];
      };
    }, []);

    useEffect(() => {
      engineRef.current?.setOptions({ hidden, oneLine });
      if (!hidden) setPaws([]);
    }, [hidden, oneLine]);

    useEffect(() => {
      if (baseDrawing) engineRef.current?.setBase(baseDrawing);
    }, [baseDrawing]);

    useImperativeHandle(
      ref,
      () => ({
        clear: () => {
          engineRef.current?.clear();
          setPaws([]);
        },
        undo: () => {
          engineRef.current?.undo();
        },
        redo: () => {
          engineRef.current?.redo();
        },
        save: () => engineRef.current?.toDataURL() ?? '',
        isEmpty: () => engineRef.current?.isEmpty() ?? true,
        reveal: () => {
          engineRef.current?.reveal();
          setPaws([]);
        },
      }),
      []
    );

    const addPaw = (x: number, y: number) => {
      const previous = lastPaw.current;
      if (previous && Math.hypot(x - previous.x, y - previous.y) < 32) return;
      lastPaw.current = { x, y };

      const id = ++pawId.current;
      setPaws((current) => [...current.slice(-14), { id, x, y }]);

      const timer = window.setTimeout(() => {
        setPaws((current) => current.filter((paw) => paw.id !== id));
      }, 1100);
      pawTimers.current.push(timer);
      if (pawTimers.current.length > 40) {
        const old = pawTimers.current.shift();
        if (old) window.clearTimeout(old);
      }
    };

    const localPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (disabled) return;
      const engine = engineRef.current;
      if (!engine) return;

      event.preventDefault();
      const { x, y } = localPoint(event);
      const started = engine.begin(x, y, tool, color, size);
      if (!started) return;

      drawingRef.current = true;
      lastPaw.current = null;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Некоторые браузеры не поддерживают захват — не критично.
      }

      if (pawTrail) addPaw(x, y);
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
      const engine = engineRef.current;
      if (!engine) return;

      const { x, y } = localPoint(event);
      if (drawingRef.current) {
        engine.move(x, y);
        if (pawTrail) addPaw(x, y);
      } else if (pawTrail) {
        // Лапка-курсор даже до начала штриха.
        addPaw(x, y);
      }
    };

    const finishStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (!drawingRef.current) return;

      drawingRef.current = false;
      lastPaw.current = null;

      const added = engine.end();
      if (added) onStrokeEnd?.(engine.isEmpty());

      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Игнорируем.
      }
    };

    return (
      <div className={className}>
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none select-none rounded-2xl"
          style={{
            cursor: disabled ? 'not-allowed' : pawTrail ? 'none' : 'crosshair',
            touchAction: 'none',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          aria-label="Холст для рисования"
          role="img"
        />

        {pawTrail && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            {paws.map((paw) => (
              <span
                key={paw.id}
                className="paw-print"
                style={{ left: paw.x, top: paw.y }}
                aria-hidden="true"
              >
                🐾
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }
);

export default DrawingCanvas;
