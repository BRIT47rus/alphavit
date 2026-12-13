/**
 * Рисунок Котёнка с анимацией «штрих за штрихом».
 */

import { useEffect, useRef, useState } from 'react';
import type { NormalizedStroke, Point } from '../../types';
import { THEME } from '../../utils/theme';

interface KittenCanvasProps {
  strokes: NormalizedStroke[];
  /** Длительность анимации в мс; 0 — показать сразу. */
  duration?: number;
  /** Изменение ключа перезапускает анимацию. */
  playKey?: string | number;
  color?: string;
  lineWidth?: number;
  paper?: boolean;
  className?: string;
  onDone?: () => void;
}

function normalize(sx: number, sy: number, size: { width: number; height: number }) {
  const scale = Math.min(size.width, size.height) * 0.9;
  const offsetX = (size.width - scale) / 2;
  const offsetY = (size.height - scale) / 2;
  return { x: offsetX + sx * scale, y: offsetY + sy * scale };
}

export default function KittenCanvas({
  strokes,
  duration = 3800,
  playKey,
  color = THEME.textPrimary,
  lineWidth,
  paper = true,
  className = '',
  onDone,
}: KittenCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = Math.min(size.width, size.height);
    const width = lineWidth ?? Math.max(4, scale * 0.014);
    const points = strokes.map((stroke) => stroke.map((point) => normalize(point.x, point.y, size)));
    const lengths = points.map((stroke) => {
      let total = 0;
      for (let i = 1; i < stroke.length; i++) {
        const current = stroke[i]!;
        const previous = stroke[i - 1]!;
        total += Math.hypot(current.x - previous.x, current.y - previous.y);
      }
      return total;
    });
    const totalLength = lengths.reduce((sum, value) => sum + value, 0);

    let frame = 0;
    let startTime = 0;
    let finished = false;

    const paint = (progress: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.width, size.height);

      if (paper) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size.width, size.height);
      }

      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      let budget = totalLength * progress;
      let lastDrawn: Point | null = null;

      for (let s = 0; s < points.length; s++) {
        const stroke = points[s]!;
        if (stroke.length === 0) continue;

        if (budget <= 0) break;

        if (stroke.length === 1) {
          const point = stroke[0]!;
          ctx.beginPath();
          ctx.arc(point.x, point.y, width / 2, 0, Math.PI * 2);
          ctx.fill();
          lastDrawn = point;
          continue;
        }

        let remaining = budget;
        ctx.beginPath();
        const first = stroke[0]!;
        ctx.moveTo(first.x, first.y);

        let lastPoint: Point = first;

        for (let i = 1; i < stroke.length; i++) {
          const point = stroke[i]!;
          const previous = stroke[i - 1]!;
          const segment = Math.hypot(point.x - previous.x, point.y - previous.y);

          if (remaining >= segment) {
            ctx.lineTo(point.x, point.y);
            remaining -= segment;
            lastPoint = point;
          } else if (remaining > 0) {
            const ratio = segment === 0 ? 0 : remaining / segment;
            const x = previous.x + (point.x - previous.x) * ratio;
            const y = previous.y + (point.y - previous.y) * ratio;
            ctx.lineTo(x, y);
            lastPoint = { x, y };
            remaining = 0;
            break;
          } else {
            break;
          }
        }

        ctx.stroke();
        lastDrawn = lastPoint;
        budget -= lengths[s]!;
      }

      // Кончик карандаша Котёнка — только пока рисунок ещё рисуется.
      if (progress < 1 && lastDrawn) {
        ctx.beginPath();
        ctx.fillStyle = THEME.orange;
        ctx.arc(lastDrawn.x, lastDrawn.y, width * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = color;
      }
    };

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = duration <= 0 ? duration : timestamp - startTime;
      const progress = duration <= 0 ? 1 : Math.min(1, elapsed / duration);
      paint(progress);

      if (progress < 1) {
        frame = window.requestAnimationFrame(animate);
      } else if (!finished) {
        finished = true;
        doneRef.current?.();
      }
    };

    paint(duration <= 0 ? 1 : 0);
    if (duration > 0) frame = window.requestAnimationFrame(animate);
    else doneRef.current?.();

    return () => window.cancelAnimationFrame(frame);
  }, [strokes, size, duration, color, lineWidth, paper, playKey]);

  return (
    <canvas
      ref={canvasRef}
      className={`block h-full w-full rounded-2xl ${className}`}
      style={{ touchAction: 'none' }}
      aria-label="Рисунок Котёнка"
      role="img"
    />
  );
}
