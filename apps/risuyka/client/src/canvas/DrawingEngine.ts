/**
 * Ядро рисования — управление Canvas и инструментами
 * Исправлено: плавное рисование кистью через кривые Безье
 */

import type { ToolType, Point, Stroke } from '@shared/types';
import { BRUSH_DEFAULT_COLOR, BRUSH_DEFAULT_SIZE } from '@shared/constants';

export interface DrawingState {
  tool: ToolType;
  color: string;
  size: number;
  opacity: number;
}

export class DrawingEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private isDrawing = false;
  private currentStroke: Stroke | null = null;
  private history: Stroke[] = [];
  private redoStack: Stroke[] = [];
  private state: DrawingState;
  private lastPoint: Point | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    
    this.state = {
      tool: 'brush',
      color: BRUSH_DEFAULT_COLOR,
      size: BRUSH_DEFAULT_SIZE,
      opacity: 1,
    };

    this.setupCanvas();
  }

  private setupCanvas() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;

    // Настройки контекста для плавного рисования
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.imageSmoothingEnabled = true;
  }

  setState(partial: Partial<DrawingState>) {
    this.state = { ...this.state, ...partial };
  }

  getState(): DrawingState {
    return { ...this.state };
  }

  /**
   * Начало рисования
   */
  startDrawing(x: number, y: number): Stroke | null {
    this.isDrawing = true;
    this.lastPoint = { x, y };
    
    const point = { x, y };
    
    this.currentStroke = {
      id: this.generateId(),
      playerId: 'local',
      tool: this.state.tool,
      color: this.state.color,
      size: this.state.size,
      opacity: this.state.opacity,
      points: [point],
      start: point,
      end: point,
      timestamp: Date.now(),
    };

    // Для кисти/ластика рисуем начальную точку
    if (this.state.tool === 'brush' || this.state.tool === 'eraser') {
      this.drawDot(point);
    }

    return this.currentStroke;
  }

  /**
   * Продолжение рисования
   */
  continueDrawing(x: number, y: number): Stroke | null {
    if (!this.isDrawing || !this.currentStroke || !this.lastPoint) return null;

    const point = { x, y };
    const tool = this.state.tool;

    if (tool === 'brush' || tool === 'eraser') {
      this.currentStroke.points.push(point);
      // Рисуем линию от предыдущей точки к текущей
      this.drawSmoothLine(this.lastPoint, point);
      this.lastPoint = point;
    } else if (tool === 'rect' || tool === 'circle') {
      // Для фигур — перерисовываем всю фигуру
      this.currentStroke.end = point;
      this.redraw();
      this.drawShape(this.currentStroke);
    }

    return this.currentStroke;
  }

  /**
   * Завершение рисования
   */
  endDrawing(): Stroke | null {
    if (!this.isDrawing || !this.currentStroke) return null;

    this.isDrawing = false;
    this.lastPoint = null;
    const stroke = this.currentStroke;
    this.currentStroke = null;

    // Добавляем в историю
    this.history.push(stroke);
    this.redoStack = [];

    // Для фигур рисуем финально
    if (stroke.tool === 'rect' || stroke.tool === 'circle') {
      this.drawShape(stroke);
    }

    return stroke;
  }

  /**
   * Рисование точки (одиночный клик)
   */
  private drawDot(point: Point) {
    const ctx = this.ctx;
    const tool = this.state.tool;

    ctx.save();
    ctx.globalAlpha = this.state.opacity;
    ctx.fillStyle = tool === 'eraser' ? '#FFFFFF' : this.state.color;

    ctx.beginPath();
    ctx.arc(point.x, point.y, this.state.size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Рисование плавной линии (кривая Безье)
   */
  private drawSmoothLine(from: Point, to: Point) {
    const ctx = this.ctx;
    const tool = this.state.tool;

    ctx.save();
    ctx.globalAlpha = this.state.opacity;
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : this.state.color;
    ctx.lineWidth = this.state.size;

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    
    // Используем квадратичную кривую Безье для плавности
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2;
    ctx.quadraticCurveTo(from.x, from.y, midX, midY);
    ctx.lineTo(to.x, to.y);
    
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Рисование фигуры
   */
  private drawShape(stroke: Stroke) {
    const ctx = this.ctx;
    const { tool, color, size, opacity, start, end } = stroke;

    if (!start || !end) return;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = size;

    ctx.beginPath();

    switch (tool) {
      case 'rect':
        const width = end.x - start.x;
        const height = end.y - start.y;
        ctx.strokeRect(start.x, start.y, width, height);
        break;

      case 'circle':
        const radius = Math.hypot(end.x - start.x, end.y - start.y);
        ctx.arc(start.x, start.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        break;
    }

    ctx.restore();
  }

  /**
   * Перерисовка всего холста (для фигур при движении)
   */
  private redraw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Рисуем все штрихи из истории
    for (const stroke of this.history) {
      if (stroke.tool === 'brush' || stroke.tool === 'eraser') {
        this.drawStrokePoints(stroke);
      } else {
        this.drawShape(stroke);
      }
    }
  }

  /**
   * Рисование штриха по точкам (из истории)
   */
  private drawStrokePoints(stroke: Stroke) {
    const ctx = this.ctx;
    const { tool, color, size, opacity, points } = stroke;

    if (points.length === 0) return;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (points.length === 1) {
      // Одна точка — рисуем круг
      const point = points[0]!;
      ctx.beginPath();
      ctx.arc(point.x, point.y, size / 2, 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    } else {
      // Множество точек — рисуем плавную линию
      ctx.beginPath();
      ctx.moveTo(points[0]!.x, points[0]!.y);
      
      // Используем квадратичные кривые для плавности
      for (let i = 1; i < points.length - 1; i++) {
        const midX = (points[i]!.x + points[i + 1]!.x) / 2;
        const midY = (points[i]!.y + points[i + 1]!.y) / 2;
        ctx.quadraticCurveTo(points[i]!.x, points[i]!.y, midX, midY);
      }
      
      // Последняя точка
      if (points.length > 1) {
        const last = points[points.length - 1]!;
        ctx.lineTo(last.x, last.y);
      }
      
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Очистка холста
   */
  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.history = [];
    this.redoStack = [];
  }

  /**
   * Undo (отмена последнего действия)
   */
  undo(): boolean {
    if (this.history.length === 0) return false;

    const stroke = this.history.pop()!;
    this.redoStack.push(stroke);
    this.redraw();

    return true;
  }

  /**
   * Redo (повтор отменённого действия)
   */
  redo(): boolean {
    if (this.redoStack.length === 0) return false;

    const stroke = this.redoStack.pop()!;
    this.history.push(stroke);
    this.redraw();

    return true;
  }

  /**
   * Применение внешнего штриха (от другого игрока)
   */
  applyStroke(stroke: Stroke) {
    this.history.push(stroke);

    if (stroke.tool === 'brush' || stroke.tool === 'eraser') {
      this.drawStrokePoints(stroke);
    } else {
      this.drawShape(stroke);
    }
  }

  /**
   * Получение всех штрихов (для синхронизации)
   */
  getHistory(): Stroke[] {
    return [...this.history];
  }

  /**
   * Установка размеров canvas
   */
  resize(width: number, height: number) {
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);

    this.canvas.width = width;
    this.canvas.height = height;

    this.ctx.putImageData(imageData, 0, 0);
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
  }
}
