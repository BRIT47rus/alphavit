/**
 * Ядро рисования «Рисуй-ка» — Canvas 2D, плавные штрихи, undo/redo.
 * Полностью локальное: без сети и внешних зависимостей.
 *
 * Слои (волна 2026-12-13):
 *  - «Бумага»: белый лист + заготовка Котёнка рисуются прямо на видимом холсте.
 *  - Детский слой: штрихи ребёнка и ластик живут на отдельной offscreen-канве
 *    и переносятся на холст одним drawImage.
 *    · Ластик (destination-out) стирает ТОЛЬКО детские штрихи, а заготовку
 *      Котёнка и бумагу не трогает (раньше «проедал» в ней дыры).
 *    · Пока ребёнок ведёт палец, перерисовывается только текущая линия поверх
 *      кэша, а не все штрихи заново: длинный рисунок (Крокодил, 60 с) не
 *      «тяжелеет» к концу раунда.
 */

import type { NormalizedStroke, Point, StrokeData, ToolType } from '../types';
import { THEME } from '../utils/theme';

export interface EngineOptions {
  /** Скрывать пользовательские штрихи (режим «Невидимые чернила»). */
  hidden?: boolean;
  /** Разрешить только один непрерывный штрих. */
  oneLine?: boolean;
}

export class DrawingEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;

  /** Offscreen-слой детских штрихов (см. шапку файла). */
  private layer: HTMLCanvasElement;
  private layerCtx: CanvasRenderingContext2D;
  private layerDirty = true;

  /** Размер холста в CSS-пикселях на прошлом resize — для пересчёта штрихов. */
  private lastSize: { width: number; height: number } | null = null;

  private strokes: StrokeData[] = [];
  private redoStack: StrokeData[] = [];
  private current: StrokeData | null = null;

  private base: NormalizedStroke[] = [];
  private baseColor = THEME.pencil;

  private hidden = false;
  private oneLine = false;
  private usedLine = false;

  private raf = 0;
  private drawing = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D недоступен');
    this.ctx = ctx;

    this.layer = document.createElement('canvas');
    const layerCtx = this.layer.getContext('2d');
    if (!layerCtx) throw new Error('Canvas 2D недоступен');
    this.layerCtx = layerCtx;

    this.resize();
  }

  // ─── Настройки ────────────────────────────────────────────

  setOptions(options: EngineOptions): void {
    if (typeof options.hidden === 'boolean') this.hidden = options.hidden;
    if (typeof options.oneLine === 'boolean') this.oneLine = options.oneLine;
    this.scheduleRender();
  }

  setBase(strokes: NormalizedStroke[], color = THEME.pencil): void {
    this.base = strokes;
    this.baseColor = color;
    this.scheduleRender();
  }

  /** Заблокирован ли холст (режим «одной линии»). */
  isLocked(): boolean {
    return this.oneLine && this.usedLine;
  }

  /** Есть ли хоть один штрих. */
  isEmpty(): boolean {
    return this.strokes.length === 0;
  }

  getSize(): { width: number; height: number } {
    return {
      width: this.canvas.getBoundingClientRect().width || this.canvas.width / this.dpr,
      height: this.canvas.getBoundingClientRect().height || this.canvas.height / this.dpr,
    };
  }

  // ─── Рисование ────────────────────────────────────────────

  /** Начать штрих. Возвращает false, если рисование запрещено. */
  begin(x: number, y: number, tool: ToolType, color: string, size: number): boolean {
    if (this.isLocked()) return false;
    this.drawing = true;
    this.redoStack = [];
    this.current = {
      tool,
      color,
      size,
      points: [{ x, y }],
    };
    this.scheduleRender();
    return true;
  }

  move(x: number, y: number): void {
    if (!this.drawing || !this.current) return;
    const last = this.current.points[this.current.points.length - 1];
    if (last && Math.hypot(x - last.x, y - last.y) < 0.6) return;
    this.current.points.push({ x, y });
    this.scheduleRender();
  }

  /** Завершить штрих. Возвращает true, если штрих добавлен. */
  end(): boolean {
    if (!this.drawing || !this.current) return false;
    this.drawing = false;

    const stroke = this.current;
    this.current = null;

    if (stroke.points.length === 0) return false;

    this.strokes.push(stroke);
    if (this.oneLine) this.usedLine = true;

    this.layerDirty = true;
    this.scheduleRender();
    return true;
  }

  clear(): void {
    this.strokes = [];
    this.redoStack = [];
    this.current = null;
    this.drawing = false;
    this.usedLine = false;
    this.layerDirty = true;
    this.scheduleRender();
  }

  undo(): boolean {
    if (this.strokes.length === 0) return false;
    const stroke = this.strokes.pop();
    if (stroke) this.redoStack.push(stroke);
    this.usedLine = this.oneLine && this.strokes.length > 0;
    this.layerDirty = true;
    this.scheduleRender();
    return true;
  }

  redo(): boolean {
    if (this.redoStack.length === 0) return false;
    const stroke = this.redoStack.pop();
    if (stroke) this.strokes.push(stroke);
    this.usedLine = this.oneLine && this.strokes.length > 0;
    this.layerDirty = true;
    this.scheduleRender();
    return true;
  }

  reveal(): void {
    this.hidden = false;
    this.scheduleRender();
  }

  /** Экспорт в PNG (с белым фоном). */
  toDataURL(): string {
    // Сбрасываем отложенный кадр: «Сохранить» нажимают между rAF,
    // иначе в PNG может уехать предыдущее состояние.
    this.render();

    const temp = document.createElement('canvas');
    temp.width = this.canvas.width;
    temp.height = this.canvas.height;
    const tctx = temp.getContext('2d');
    if (!tctx) return this.canvas.toDataURL('image/png');

    tctx.fillStyle = THEME.surface;
    tctx.fillRect(0, 0, temp.width, temp.height);
    tctx.drawImage(this.canvas, 0, 0);
    return temp.toDataURL('image/png');
  }

  // ─── Отрисовка ────────────────────────────────────────────

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));

    // Поворот телефона / ресайз окна: штрихи хранятся в CSS-пикселях холста,
    // поэтому масштабируем их пропорционально (по меньшей стороне) - рисунок
    // остаётся целым и не растягивается.
    const prev = this.lastSize;
    if (prev && prev.width > 0 && prev.height > 0 && this.strokes.length > 0) {
      const ratio = Math.min(width / prev.width, height / prev.height);
      if (Number.isFinite(ratio) && ratio > 0 && Math.abs(ratio - 1) > 0.001) {
        for (const stroke of this.strokes) {
          for (const point of stroke.points) {
            point.x *= ratio;
            point.y *= ratio;
          }
          // Толщина линии тоже должна расти вместе с рисунком,
          // иначе после поворота штрихи становятся «паутинкой».
          stroke.size *= ratio;
        }
        if (this.current) {
          for (const point of this.current.points) {
            point.x *= ratio;
            point.y *= ratio;
          }
          this.current.size *= ratio;
        }
      }
    }
    this.lastSize = { width, height };

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pixelWidth = Math.round(width * this.dpr);
    const pixelHeight = Math.round(height * this.dpr);

    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    if (this.layer.width !== pixelWidth || this.layer.height !== pixelHeight) {
      this.layer.width = pixelWidth;
      this.layer.height = pixelHeight;
    }
    this.layerDirty = true;

    this.render();
  }

  private scheduleRender(): void {
    if (this.raf) return;
    this.raf = window.requestAnimationFrame(() => {
      this.raf = 0;
      this.render();
    });
  }

  private render(): void {
    const { width, height } = this.getSize();
    const ctx = this.ctx;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Белый «лист бумаги».
    ctx.fillStyle = THEME.surface;
    ctx.fillRect(0, 0, width, height);

    this.drawBase(width, height);

    // Кэш детских штрихов пересобираем только после их изменения
    // (commit/undo/redo/clear/resize) — не на каждое движение пальца.
    if (this.layerDirty) this.renderLayer();

    if (!this.hidden) {
      ctx.drawImage(this.layer, 0, 0, width, height);
      if (this.current) this.drawStroke(ctx, this.current);
    }

    ctx.restore();
  }

  /** Перерисовать offscreen-слой детских штрихов с нуля. */
  private renderLayer(): void {
    const ctx = this.layerCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.layer.width, this.layer.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    for (const stroke of this.strokes) this.drawStroke(ctx, stroke);

    this.layerDirty = false;
  }

  private drawBase(width: number, height: number): void {
    if (this.base.length === 0) return;
    const scale = Math.min(width, height) * 0.84;
    const offX = (width - scale) / 2;
    const offY = (height - scale) / 2;

    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = this.baseColor;
    ctx.fillStyle = this.baseColor;
    ctx.lineWidth = Math.max(4, scale * 0.018);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of this.base) {
      if (stroke.length === 0) continue;

      if (stroke.length === 1) {
        const point = stroke[0]!;
        ctx.beginPath();
        ctx.arc(offX + point.x * scale, offY + point.y * scale, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      // Заготовки Котёнка — ломаные и многоугольники: углы должны
      // оставаться острыми, поэтому соединяем точки напрямую.
      ctx.beginPath();
      const first = stroke[0]!;
      ctx.moveTo(offX + first.x * scale, offY + first.y * scale);

      for (let i = 1; i < stroke.length; i++) {
        const point = stroke[i]!;
        ctx.lineTo(offX + point.x * scale, offY + point.y * scale);
      }

      ctx.stroke();
    }

    ctx.restore();
  }

  private drawStroke(ctx: CanvasRenderingContext2D, stroke: StrokeData): void {
    const points = stroke.points;
    if (points.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (points.length === 1) {
      const point = points[0]!;
      ctx.beginPath();
      ctx.arc(point.x, point.y, stroke.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const first = points[0]!;
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);

      for (let i = 1; i < points.length - 1; i++) {
        const point = points[i]!;
        const next = points[i + 1]!;
        const midX = (point.x + next.x) / 2;
        const midY = (point.y + next.y) / 2;
        ctx.quadraticCurveTo(point.x, point.y, midX, midY);
      }

      const last = points[points.length - 1]!;
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  destroy(): void {
    if (this.raf) window.cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}

/** Точки для курсора-лапки. */
export type { Point };
