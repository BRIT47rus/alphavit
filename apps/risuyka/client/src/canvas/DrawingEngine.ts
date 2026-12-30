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
import { stampDiameter } from '../constants';
import { THEME } from '../utils/theme';

export interface EngineOptions {
  /** Скрывать пользовательские штрихи (режим «Невидимые чернила»). */
  hidden?: boolean;
  /** Разрешить только один непрерывный штрих. */
  oneLine?: boolean;
}

/** Куда движок отдаёт местный штрих (для совместного холста). */
export interface StrokeSink {
  start: (sid: string, meta: { tool: ToolType; color: string; size: number }) => void;
  points: (sid: string, points: Point[]) => void;
  end: (sid: string) => void;
}

/** Кусок чужого штриха, пришедший с сервера. */
export type RemoteOp =
  | {
      kind: 'stroke';
      sid: string;
      tool: ToolType;
      color: string;
      size: number;
      points: Array<[number, number] | [number, number, number]>;
    }
  | { kind: 'clear' };

export class DrawingEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;

  /** Offscreen-слой детских штрихов (см. шапку файла). */
  private layer: HTMLCanvasElement;
  private layerCtx: CanvasRenderingContext2D;
  /** Число уже нанесённых штрихов. −1 означает, что предыдущий слой устарел. */
  private painted = -1;

  /**
   * Служебные канвы для заливки:
   *  - scratch — «что видит ребёнок» (бумага + заготовка + слой) на момент
   *    каждого fill-штриха при пересборе;
   *  - fillMask — область заливки, нарисованная цветом, перед наложением на слой.
   */
  private scratch: HTMLCanvasElement;
  private scratchCtx: CanvasRenderingContext2D;
  private fillMask: HTMLCanvasElement;
  private fillMaskCtx: CanvasRenderingContext2D;

  /** Размер холста в CSS-пикселях на прошлом resize — для пересчёта штрихов. */
  private lastSize: { width: number; height: number } | null = null;

  private strokes: StrokeData[] = [];
  private redoStack: StrokeData[] = [];
  private current: StrokeData | null = null;

  /** Индекс штрихов по sid — быстрый поиск при склейке чужих кусков. */
  private bySid = new Map<string, StrokeData>();
  private sink: StrokeSink | null = null;
  private sidSeq = 0;

  private base: NormalizedStroke[] = [];
  private baseColor = THEME.pencil;

  private hidden = false;
  private oneLine = false;
  private usedLine = false;

  private raf = 0;
  private drawing = false;

  /** Время прошлой точки (мс) и текущая толщина «живой» кисти. */
  private lastTime = 0;
  private liveWidth = 0;
  private cssPerPixel = 1;

  constructor(
    canvas: HTMLCanvasElement,
    /** В мастерской лист и штрихи живут в пикселях PNG, CSS меняет только масштаб. */
    private readonly paper?: { width: number; height: number }
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D недоступен');
    this.ctx = ctx;

    this.layer = document.createElement('canvas');
    const layerCtx = this.layer.getContext('2d');
    if (!layerCtx) throw new Error('Canvas 2D недоступен');
    this.layerCtx = layerCtx;

    this.scratch = document.createElement('canvas');
    const scratchCtx = this.scratch.getContext('2d', { willReadFrequently: true });
    if (!scratchCtx) throw new Error('Canvas 2D недоступен');
    this.scratchCtx = scratchCtx;

    this.fillMask = document.createElement('canvas');
    const fillMaskCtx = this.fillMask.getContext('2d');
    if (!fillMaskCtx) throw new Error('Canvas 2D недоступен');
    this.fillMaskCtx = fillMaskCtx;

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
    this.painted = -1;
    this.scheduleRender();
  }

  // ─── Совместный холст ─────────────────────────────────────

  /** Подписаться на местные штрихи (для отправки друзьям). */
  setSink(sink: StrokeSink | null): void {
    this.sink = sink;
  }

  /** Слить чужие куски штрихов и очистку; одна перерисовка на пачку. */
  applyRemote(ops: RemoteOp[]): void {
    if (ops.length === 0) return;
    let changed = false;

    for (const op of ops) {
      if (op.kind === 'clear') {
        this.strokes = [];
        this.bySid.clear();
        this.current = null;
        changed = true;
        continue;
      }

      let stroke = this.bySid.get(op.sid);
      if (!stroke) {
        stroke = {
          sid: op.sid,
          tool: op.tool,
          color: op.color,
          size: op.size,
          points: [],
        };
        this.strokes.push(stroke);
        this.bySid.set(op.sid, stroke);
      }
      for (const point of op.points) {
        const item: Point = { x: point[0], y: point[1] };
        if (point.length > 2) item.w = point[2];
        stroke.points.push(item);
      }
      changed = true;
    }

    if (changed) {
      this.painted = -1;
      this.scheduleRender();
    }
  }

  /** Полная синхронизация: заменить все штрихи холста. */
  replaceStrokes(strokes: StrokeData[]): void {
    this.strokes = strokes;
    this.bySid.clear();
    for (const stroke of strokes) {
      if (stroke.sid) this.bySid.set(stroke.sid, stroke);
    }
    this.current = null;
    this.redoStack = [];
    this.painted = -1;
    this.scheduleRender();
  }

  /** Все штрихи (для отладки/экспорта). */
  getStrokes(): StrokeData[] {
    return this.strokes;
  }

  /** Заблокирован ли холст (режим «одной линии»). */
  isLocked(): boolean {
    return this.oneLine && this.usedLine;
  }

  /** Есть ли хоть один штрих. */
  isEmpty(): boolean {
    return this.strokes.length === 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  getSize(): { width: number; height: number } {
    if (this.paper) return this.paper;
    return {
      width: this.canvas.getBoundingClientRect().width || this.canvas.width / this.dpr,
      height: this.canvas.getBoundingClientRect().height || this.canvas.height / this.dpr,
    };
  }

  // ─── Рисование ────────────────────────────────────────────

  /**
   * Толщина «живой» кисти.
   *
   * Стилус: ширина прямо по нажатию (0 → лёгкое касание, 1 → сильное).
   * Палец/мышь: быстро ведёшь — линия тоньше, медленно — толще. Так рисуют
   * настоящие карандаши, и детские « каракули» выглядят живыми, а не
   * проволокой одной толщины.
   */
  private widthAt(base: number, speed: number, pressure?: number): number {
    if (typeof pressure === 'number' && pressure > 0) {
      return Math.max(base * 0.3, base * (0.3 + 0.7 * pressure));
    }

    // speed — CSS-px за миллисекунду. ~0.6 px/мс — аккуратное ведение,
    // ~7 px/мс — быстрый взмах пальца.
    const SLOW = 0.6;
    const FAST = 7;
    const factor = Math.min(1, Math.max(0.45, 1 - (speed - SLOW) / (FAST - SLOW)));
    const target = base * factor;

    // Плавный переход толщины, без «дыхания» на каждой точке.
    this.liveWidth += (target - this.liveWidth) * 0.45;
    return Math.max(base * 0.3, Math.min(base, this.liveWidth));
  }

  /** Начать штрих. Возвращает false, если рисование запрещено. */
  begin(
    x: number,
    y: number,
    tool: ToolType,
    color: string,
    size: number,
    pressure?: number,
    stamp?: string,
    sid?: string
  ): boolean {
    if (this.isLocked()) return false;
    this.drawing = true;
    this.redoStack = [];
    this.lastTime = performance.now();
    const strokeSid = sid ?? `l${Date.now().toString(36)}${++this.sidSeq}`;

    if (tool === 'fill') {
      // Заливка — один тап: область посчитается при пересборе слоя.
      this.current = { sid: strokeSid, tool, color, size: 0, points: [{ x, y }] };
      this.scheduleRender();
      return true;
    }

    if (tool === 'stamp') {
      // Для фиксированного листа диаметр уже переведён в его пиксели.
      const diameter = this.paper ? size : stampDiameter(size);
      this.current = { sid: strokeSid, tool, color, size: diameter, stamp, points: [{ x, y }] };
      this.sink?.start(strokeSid, { tool, color, size: diameter });
      this.sink?.points(strokeSid, [{ x, y }]);
      this.scheduleRender();
      return true;
    }

    // Первая точка — всегда полная толщина (или нажатие стилуса):
    // «перо касается бумаги», дальше линия дышит от скорости.
    // Скорость жеста измеряется на экране даже при уменьшенном листе.
    if (this.paper) this.cssPerPixel = this.canvas.getBoundingClientRect().width / this.paper.width;
    if (typeof pressure === 'number' && pressure > 0) {
      this.liveWidth = Math.max(size * 0.3, size * (0.3 + 0.7 * pressure));
    } else {
      this.liveWidth = size;
    }
    const first: Point = { x, y, w: this.liveWidth };
    this.current = {
      sid: strokeSid,
      tool,
      color,
      size,
      points: [first],
    };
    this.sink?.start(strokeSid, { tool, color, size });
    this.sink?.points(strokeSid, [first]);
    this.scheduleRender();
    return true;
  }

  move(x: number, y: number, pressure?: number, time?: number): void {
    if (!this.drawing || !this.current) return;
    const last = this.current.points[this.current.points.length - 1];
    if (!last) return;

    const dist = Math.hypot(x - last.x, y - last.y);

    // Заливка не тянется: один тап — одна область.
    if (this.current.tool === 'fill') return;

    // Штампы идут цепочкой с зазором почти в диаметр — весёлый звёздный след.
    if (this.current.tool === 'stamp') {
      if (dist < this.current.size * 0.9) return;
      const point: Point = { x, y };
      this.current.points.push(point);
      if (this.current.sid) this.sink?.points(this.current.sid, [point]);
      this.scheduleRender();
      return;
    }

    if (dist < 0.6) return;

    const now = typeof time === 'number' && time > 0 ? time : performance.now();
    const dt = Math.max(1, now - this.lastTime);
    this.lastTime = now;

    this.liveWidth = this.widthAt(this.current.size, dist * this.cssPerPixel / dt, pressure);
    const point: Point = { x, y, w: this.liveWidth };
    this.current.points.push(point);
    if (this.current.sid) this.sink?.points(this.current.sid, [point]);
    this.scheduleRender();
  }

  /** Завершить штрих. Возвращает true, если штрих добавлен. */
  end(): boolean {
    if (!this.drawing || !this.current) return false;
    this.drawing = false;

    const stroke = this.current;
    this.current = null;

    if (stroke.points.length === 0) return false;

    if (stroke.sid) this.sink?.end(stroke.sid);
    this.strokes.push(stroke);
    if (stroke.sid) this.bySid.set(stroke.sid, stroke);
    if (this.oneLine) this.usedLine = true;

    this.scheduleRender();
    return true;
  }

  clear(): void {
    this.strokes = [];
    this.bySid.clear();
    this.redoStack = [];
    this.current = null;
    this.drawing = false;
    this.usedLine = false;
    this.painted = -1;
    this.scheduleRender();
  }

  undo(): boolean {
    if (this.strokes.length === 0) return false;
    const stroke = this.strokes.pop();
    if (stroke) {
      if (stroke.sid) this.bySid.delete(stroke.sid);
      this.redoStack.push(stroke);
    }
    this.usedLine = this.oneLine && this.strokes.length > 0;
    this.painted = -1;
    this.scheduleRender();
    return true;
  }

  redo(): boolean {
    if (this.redoStack.length === 0) return false;
    const stroke = this.redoStack.pop();
    if (stroke) {
      this.strokes.push(stroke);
      if (stroke.sid) this.bySid.set(stroke.sid, stroke);
    }
    this.usedLine = this.oneLine && this.strokes.length > 0;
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
    if (this.raf) {
      window.cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.render();
    }

    if (this.paper) return this.canvas.toDataURL('image/png');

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

  /** Миниатюра для альбома включает только завершённые штрихи. */
  thumbnail(): string {
    const { width, height } = this.getSize();
    const scale = Math.min(1, 240 / Math.max(width, height));
    const preview = document.createElement('canvas');
    preview.width = Math.max(1, Math.round(width * scale));
    preview.height = Math.max(1, Math.round(height * scale));
    const ctx = preview.getContext('2d');
    if (!ctx) return '';
    ctx.scale(preview.width / width, preview.height / height);
    this.compose(ctx, width, height, null);
    return preview.toDataURL('image/png');
  }

  // ─── Отрисовка ────────────────────────────────────────────

  resize(): void {
    if (this.paper && this.lastSize) return;
    const rect = this.paper ?? this.canvas.getBoundingClientRect();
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
            if (typeof point.w === 'number') point.w *= ratio;
          }
          // Толщина линии тоже должна расти вместе с рисунком,
          // иначе после поворота штрихи становятся «паутинкой».
          stroke.size *= ratio;
        }
        if (this.current) {
          for (const point of this.current.points) {
            point.x *= ratio;
            point.y *= ratio;
            if (typeof point.w === 'number') point.w *= ratio;
          }
          this.current.size *= ratio;
        }
      }
    }
    this.lastSize = { width, height };

    this.dpr = this.paper ? 1 : Math.min(window.devicePixelRatio || 1, 2);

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
    if (this.scratch.width !== pixelWidth || this.scratch.height !== pixelHeight) {
      this.scratch.width = pixelWidth;
      this.scratch.height = pixelHeight;
    }
    if (this.fillMask.width !== pixelWidth || this.fillMask.height !== pixelHeight) {
      this.fillMask.width = pixelWidth;
      this.fillMask.height = pixelHeight;
    }
    this.painted = -1;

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
    this.compose(ctx, width, height, this.current);
    ctx.restore();
  }

  private compose(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    current: StrokeData | null
  ): void {
    if (!this.hidden) {
      this.renderLayer(width, height);
      ctx.drawImage(this.layer, 0, 0, width, height);
      if (current) this.drawStroke(ctx, current);
    }

    // Бумага и заготовка идут под штрихами даже во время движения ластика.
    ctx.globalCompositeOperation = 'destination-over';
    this.drawBase(ctx, width, height);
    ctx.fillStyle = THEME.surface;
    ctx.fillRect(0, 0, width, height);
  }

  /** Дорисовываем только новые штрихи. Заливки пересчитываем при смене фона,
   *  отмене, ресайзе или правке уже нанесённых штрихов в общей комнате. */
  private renderLayer(width: number, height: number): void {
    if (this.painted === this.strokes.length) return;
    const ctx = this.layerCtx;
    if (this.painted < 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.layer.width, this.layer.height);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.painted = 0;
    }
    for (; this.painted < this.strokes.length; this.painted++) {
      const stroke = this.strokes[this.painted]!;
      if (stroke.tool === 'fill') {
        this.paintFill(stroke, width, height);
      } else {
        this.drawStroke(ctx, stroke);
      }
    }
  }

  /**
   * Заливка «как в детском фоторедакторе»: тап заливает видимую область
   * до контуров — до штрихов ребёнка И заготовки Котёнка.
   *
   * Штрих хранит только точку тапа и цвет: область пересчитывается по
   * композиту «бумага + заготовка + уже нарисованные штрихи». Поэтому
   * заливка честно живёт в undo/redo и переживает поворот экрана —
   * тяжёлую маску региона носить с собой не нужно.
   */
  private paintFill(stroke: StrokeData, cssWidth: number, cssHeight: number): void {
    const seed = stroke.points[0];
    if (!seed) return;

    const pw = this.layer.width;
    const ph = this.layer.height;
    if (pw < 1 || ph < 1) return;

    // Композит «что видит ребёнок» на момент этого fill-штриха.
    const sc = this.scratchCtx;
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, pw, ph);
    sc.fillStyle = THEME.surface;
    sc.fillRect(0, 0, pw, ph);
    sc.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawBase(sc, cssWidth, cssHeight);
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.drawImage(this.layer, 0, 0);

    const sx = Math.min(pw - 1, Math.max(0, Math.round(seed.x * this.dpr)));
    const sy = Math.min(ph - 1, Math.max(0, Math.round(seed.y * this.dpr)));

    const image = sc.getImageData(0, 0, pw, ph);
    const mask = floodFillMask(image.data, pw, ph, sx, sy, FILL_TOLERANCE);
    if (!mask) return;

    // Маска региона → цвет штриха → на слой (в пикселях устройства).
    const color = hexToRgb(stroke.color);
    // Снимок композита больше не нужен, используем его же байты под маску.
    const out = image.data;
    for (let i = 0; i < mask.length; i++) {
      const j = i * 4;
      if (!mask[i]) {
        out[j + 3] = 0;
        continue;
      }
      out[j] = color[0];
      out[j + 1] = color[1];
      out[j + 2] = color[2];
      out[j + 3] = 255;
    }
    this.fillMaskCtx.putImageData(image, 0, 0);

    const ctx = this.layerCtx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.fillMask, 0, 0);
    ctx.restore();
  }

  /** Заготовка Котёнка. ctx передаётся: рисуем и на холсте, и в композите заливки. */
  private drawBase(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (this.base.length === 0) return;
    const scale = Math.min(width, height) * 0.84;
    const offX = (width - scale) / 2;
    const offY = (height - scale) / 2;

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

    // Область заливки рисует paintFill() при пересборе слоя — здесь нечего.
    if (stroke.tool === 'fill') return;

    // Штампы: эмодзи цветным шрифтом, точка — центр.
    if (stroke.tool === 'stamp') {
      ctx.save();
      ctx.font = `${stroke.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const point of points) {
        ctx.fillText(stroke.stamp ?? '⭐', point.x, point.y + stroke.size * 0.06);
      }
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
    const rainbow = stroke.tool === 'brush' && stroke.color === 'rainbow';
    const hueStep = this.paper ? 720 / Math.min(this.paper.width, this.paper.height) : 1;
    let hue = -16;
    ctx.strokeStyle = ctx.fillStyle = rainbow ? rainbowColor(hue) : stroke.color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const widthOf = (point: Point): number =>
      typeof point.w === 'number' && point.w > 0 ? point.w : stroke.size;

    if (points.length === 1) {
      const point = points[0]!;
      ctx.beginPath();
      ctx.arc(point.x, point.y, widthOf(point) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Центральная линия — те же сглаженные квадратичные сегменты (через
    // середины отрезков), но каждый сегмент рисуется своей толщиной: линия
    // «дышит» вместе с рукой. Круглые шапки скрывают стыки сегментов.
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1]!;
      const point = points[i]!;

      // Сегмент i: от середины (p[i-1], p[i]) до середины (p[i], p[i+1]),
      // контрольная точка p[i] — кривая проходит через середины, как раньше.
      const startX = i === 1 ? prev.x : (prev.x + point.x) / 2;
      const startY = i === 1 ? prev.y : (prev.y + point.y) / 2;
      const endX = i === points.length - 1 ? point.x : (point.x + points[i + 1]!.x) / 2;
      const endY = i === points.length - 1 ? point.y : (point.y + points[i + 1]!.y) / 2;

      if (rainbow) {
        // Цвет зависит от пройденного пути на листе, а не от частоты событий.
        // Даже редкие точки при быстром взмахе соединяем плавным переходом.
        const delta = Math.hypot(endX - startX, endY - startY) * hueStep;
        if (delta > 10) {
          const gradient = ctx.createLinearGradient(startX, startY, endX, endY);
          const steps = Math.min(48, Math.ceil(delta / 30));
          for (let j = 0; j <= steps; j++) {
            gradient.addColorStop(j / steps, rainbowColor(hue + delta * j / steps));
          }
          ctx.strokeStyle = gradient;
        } else {
          ctx.strokeStyle = rainbowColor(hue + delta / 2);
        }
        hue += delta;
      }

      // Толщина берётся в контрольной точке сегмента — там проходит кривая.
      ctx.lineWidth = widthOf(point);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(point.x, point.y, endX, endY);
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

function rainbowColor(hue: number): string {
  return `hsl(${hue}, 88%, 49%)`;
}

// ─── Заливка: flood fill по композиту ────────────────────────

/**
 * Допуск «похожести» цвета (0–255 на канал). 60 хватает, чтобы зальётся
 * «подъедать» мягкий край линии, но не пробивает сам контур и заготовку.
 */
const FILL_TOLERANCE = 60;

/**
 * Классический scanline flood fill. Возвращает маску (1 = залить) или null,
 * если стартовая точка за пределами. По пикселям устройства.
 */
function floodFillMask(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  sx: number,
  sy: number,
  tolerance: number
): Uint8Array | null {
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return null;

  const start = (sy * width + sx) * 4;
  const sr = data[start]!;
  const sg = data[start + 1]!;
  const sb = data[start + 2]!;
  const sa = data[start + 3]!;

  const matches = (i: number): boolean =>
    Math.abs(data[i]! - sr) <= tolerance &&
    Math.abs(data[i + 1]! - sg) <= tolerance &&
    Math.abs(data[i + 2]! - sb) <= tolerance &&
    Math.abs(data[i + 3]! - sa) <= tolerance;

  const mask = new Uint8Array(width * height);
  const stack: number[] = [sy * width + sx];

  while (stack.length > 0) {
    const p = stack.pop()!;
    if (mask[p]) continue;
    if (!matches(p * 4)) continue;

    const y = Math.floor(p / width);
    let xl = p - y * width;
    let xr = xl;

    // Раскатываем строку влево и вправо.
    while (xl > 0 && !mask[y * width + xl - 1] && matches((y * width + xl - 1) * 4)) xl--;
    while (xr < width - 1 && !mask[y * width + xr + 1] && matches((y * width + xr + 1) * 4)) xr++;

    mask.fill(1, y * width + xl, y * width + xr + 1);

    // В соседних строках кладём в стек по одному началу отрезка. Иначе
    // заливка пустого листа накапливает в стеке почти все пиксели холста.
    for (let row = y - 1; row <= y + 1; row += 2) {
      if (row < 0 || row >= height) continue;
      let inRun = false;
      for (let x = xl; x <= xr; x++) {
        const index = row * width + x;
        const inside = !mask[index] && matches(index * 4);
        if (inside && !inRun) stack.push(index);
        inRun = inside;
      }
    }
  }

  return mask;
}

/** '#RRGGBB' → [r, g, b]. */
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const value = Number.parseInt(full, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}
