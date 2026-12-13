/**
 * Ядро рисования — управление Canvas и инструментами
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
  private startPoint: Point | null = null;
  private currentStroke: Stroke | null = null;
  private history: Stroke[] = [];
  private redoStack: Stroke[] = [];
  private state: DrawingState;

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
    // Устанавливаем размеры canvas
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;

    // Настройки контекста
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
    this.startPoint = { x, y };
    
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

    // Для кисти/ластика сразу рисуем
    if (this.state.tool === 'brush' || this.state.tool === 'eraser') {
      this.drawBrushStroke([point]);
    }

    return this.currentStroke;
  }

  /**
   * Продолжение рисования
   */
  continueDrawing(x: number, y: number): Stroke | null {
    if (!this.isDrawing || !this.currentStroke) return null;

    const point = { x, y };
    const tool = this.state.tool;

    if (tool === 'brush' || tool === 'eraser') {
      this.currentStroke.points.push(point);
      this.drawBrushStroke([point]);
    } else if (tool === 'line' || tool === 'rect' || tool === 'circle') {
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
    const stroke = this.currentStroke;
    this.currentStroke = null;
    this.startPoint = null;

    // Добавляем в историю
    this.history.push(stroke);
    this.redoStack = []; // Очищаем redo при новом действии

    // Для фигур рисуем финально
    if (stroke.tool !== 'brush' && stroke.tool !== 'eraser') {
      this.drawShape(stroke);
    }

    return stroke;
  }

  /**
   * Рисование кистью/ластиком
   */
  private drawBrushStroke(points: Point[]) {
    const ctx = this.ctx;
    const tool = this.state.tool;

    ctx.save();
    ctx.globalAlpha = this.state.opacity;
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : this.state.color;
    ctx.lineWidth = this.state.size;

    if (points.length === 1) {
      // Одна точка — рисуем круг
      const point = points[0]!;
      ctx.beginPath();
      ctx.arc(point.x, point.y, this.state.size / 2, 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    } else {
      // Линия
      const last = points[points.length - 1]!;
      const prev = points[points.length - 2]!;
      
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }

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
      case 'line':
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        break;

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

    if (points.length === 1) {
      const point = points[0]!;
      ctx.beginPath();
      ctx.arc(point.x, point.y, size / 2, 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(points[0]!.x, points[0]!.y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i]!.x, points[i]!.y);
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
    // Сохраняем текущее изображение
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);

    // Меняем размеры
    this.canvas.width = width;
    this.canvas.height = height;

    // Восстанавливаем изображение
    this.ctx.putImageData(imageData, 0, 0);
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
  }
}
