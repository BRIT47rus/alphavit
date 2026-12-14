/**
 * Отрисовка миниатюр рисунков (для галереи). Штрихи приходят в координатах
 * холста того игрока — масштабируем всё по общей рамке, чтобы у всех
 * рисунки были одного размера и оставались целыми.
 */

import type { GalleryItem } from './types';

type Point = [number, number] | [number, number, number];

function widthOf(point: Point): number | undefined {
  return point.length > 2 ? point[2] : undefined;
}

export function drawThumb(canvas: HTMLCanvasElement, strokes: GalleryItem['strokes']): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const stroke of strokes) {
    for (const [x, y] of stroke.points) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (!Number.isFinite(minX)) return;

  const pad = 14;
  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const scale = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh, 2.5);
  const offX = (w - bw * scale) / 2 - minX * scale;
  const offY = (h - bh * scale) / 2 - minY * scale;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const stroke of strokes) {
    const color = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    const points = stroke.points;
    if (points.length === 1) {
      const [x, y] = points[0] as Point;
      const r = Math.max(1, ((widthOf(points[0] as Point) ?? stroke.size) * scale) / 2);
      ctx.beginPath();
      ctx.arc(x * scale + offX, y * scale + offY, r, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1] as Point;
      const b = points[i] as Point;
      const wa = widthOf(a) ?? stroke.size;
      const wb = widthOf(b) ?? stroke.size;
      ctx.lineWidth = Math.max(1, ((wa + wb) / 2) * scale);
      ctx.beginPath();
      ctx.moveTo(a[0] * scale + offX, a[1] * scale + offY);
      ctx.lineTo(b[0] * scale + offX, b[1] * scale + offY);
      ctx.stroke();
    }
  }
}
