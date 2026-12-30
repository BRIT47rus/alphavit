/**
 * Холст рисования с поддержкой указателя (мышь/палец/стилус).
 * Умеет работать в режимах «невидимые чернила» и «одной линии».
 */

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DrawingEngine } from '../../canvas/DrawingEngine';
import { useCanvasStore } from '../../store/useCanvasStore';
import type { NormalizedStroke, StrokeData } from '../../types';
import { stampDiameter } from '../../constants';
import { THEME } from '../../utils/theme';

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
  /** В мастерской лист сохраняет пропорции и разрешение при повороте. */
  paper?: { width: number; height: number; strokes: StrokeData[] };
  rainbow?: boolean;
  onChange?: (engine: DrawingEngine) => void;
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
      paper,
      rainbow,
      onChange,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<DrawingEngine | null>(null);
    const [paws, setPaws] = useState<Paw[]>([]);
    const pawId = useRef(0);
    const lastPaw = useRef<{ x: number; y: number } | null>(null);
    const pawTimers = useRef<number[]>([]);
    const pointer = useRef<number | null>(null);

    const { tool, color, size, stamp } = useCanvasStore();

    // Курсор-«кисть»: кружок текущего цвета и толщины, чтобы ребёнок видел,
    // каким пятном будет рисовать (у ластика — белый кружок с обводкой;
    // у штампа — пятно размером со штамп). Только для мыши/стилуса: на
    // тач-экране курсор не виден, ущерба нет.
    const cursor = useMemo(() => {
      if (disabled) return 'not-allowed';
      if (pawTrail) return 'none';

      const shownSize = tool === 'stamp' ? stampDiameter(size) : size;
      const radius = Math.max(shownSize / 2, 4);
      const diameter = Math.round(radius * 2 + 6);
      const center = diameter / 2;
      const fill = tool === 'eraser' ? THEME.surface : rainbow ? THEME.pink : color;
      const ring = tool === 'eraser' ? THEME.textSecondary : THEME.textPrimary;
      const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${diameter}" height="${diameter}">` +
        `<circle cx="${center}" cy="${center}" r="${radius}" fill="${fill}" fill-opacity="0.55" ` +
        `stroke="${ring}" stroke-width="1.5"/></svg>`;

      return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${center} ${center}, crosshair`;
    }, [disabled, pawTrail, tool, color, size, rainbow]);

    // Инициализация движка и слежение за размером.
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const engine = new DrawingEngine(canvas, paper);
      if (paper) engine.replaceStrokes([...paper.strokes]);
      engineRef.current = engine;

      const observer = paper ? null : new ResizeObserver(() => engine.resize());
      observer?.observe(canvas);

      return () => {
        observer?.disconnect();
        pointer.current = null;
        engine.destroy();
        engineRef.current = null;
        pawTimers.current.forEach((timer) => window.clearTimeout(timer));
        pawTimers.current = [];
      };
    }, [paper]);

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
          const engine = engineRef.current;
          if (pointer.current === null && engine?.undo()) onChange?.(engine);
        },
        redo: () => {
          const engine = engineRef.current;
          if (pointer.current === null && engine?.redo()) onChange?.(engine);
        },
        save: () => engineRef.current?.toDataURL() ?? '',
        isEmpty: () => engineRef.current?.isEmpty() ?? true,
        reveal: () => {
          engineRef.current?.reveal();
          setPaws([]);
        },
      }),
      [onChange]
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

    // Нажатие есть только у стилуса (у пальца/мыши pressure 0 или 0.5 —
    // заглушка, для них толщиной управляет скорость).
    const penPressure = (event: { pointerType: string; pressure: number }): number | undefined =>
      event.pointerType === 'pen' && event.pressure > 0 ? event.pressure : undefined;

    const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (disabled) return;
      const engine = engineRef.current;
      if (!engine) return;

      // Один палец — один штрих: второй палец или ладонь, лежащая на экране,
      // не должны обрывать уже начатую линию.
      if (pointer.current !== null) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const scale = paper ? paper.width / rect.width : 1;
      const started = engine.begin(
        x * scale,
        y * scale,
        tool,
        rainbow && tool === 'brush' ? 'rainbow' : color,
        (paper && tool === 'stamp' ? stampDiameter(size) : size) * scale,
        penPressure(event.nativeEvent),
        stamp
      );
      if (!started) return;

      pointer.current = event.pointerId;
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

      const rect = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      if (pointer.current === null) {
        // Лапка-курсор даже до начала штриха.
        if (pawTrail) addPaw(x, y);
        return;
      }
      if (pointer.current !== event.pointerId) return;
      const scale = paper ? paper.width / rect.width : 1;

      // getCoalescedEvents: браузер отдаёт все промежуточные точки, собранные
      // между кадрами — быстрый жест больше не превращается в ломаную.
      // Каждая точка несёт своё время и нажатие — кисть «дышит» по скорости.
      const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
      if (samples.length > 0) {
        for (const sample of samples) {
          engine.move(
            (sample.clientX - rect.left) * scale,
            (sample.clientY - rect.top) * scale,
            penPressure(sample),
            sample.timeStamp
          );
        }
      } else {
        engine.move(x * scale, y * scale, penPressure(event.nativeEvent), event.timeStamp);
      }

      if (pawTrail) addPaw(x, y);
    };

    const finishStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (pointer.current !== event.pointerId) return;

      pointer.current = null;
      lastPaw.current = null;

      const added = engine.end();
      if (added) {
        onChange?.(engine);
        onStrokeEnd?.(engine.isEmpty());
      }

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
            cursor,
            touchAction: 'none',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onLostPointerCapture={finishStroke}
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
