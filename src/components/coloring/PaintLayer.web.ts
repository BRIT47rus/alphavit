import { COLORING_PALETTE, getThemePalette } from '../../utils/theme';
import { fillColoringRegion } from '../../utils/coloringFill';
import { loadColoring, PAPER, saveColoring, type PaintAction, type PaintTool } from '../../utils/coloringDrafts.web';

const rgb = COLORING_PALETTE.map(({ color }) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)));
const white = getThemePalette('light').white;

export function pixel(x: number, y: number) {
  const pos = (v: number) => Math.min(PAPER - 1, Math.max(0, Math.floor(v * PAPER)));
  return pos(x) + PAPER * pos(y);
}
const xOf = (p: number) => p % PAPER;
const yOf = (p: number) => Math.floor(p / PAPER);

function surface(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas;
}

/** Меняем оттенок по длине пути, поэтому радуга видна и при медленной, и при быстрой обводке. */
function rainbow(distance: number) {
  const t = distance / 95 % 8;
  const i = Math.floor(t);
  const a = rgb[i], b = rgb[(i + 1) % 8];
  return 'rgb(' + a.map((v, j) => Math.round(v + (b[j] - v) * (t - i))).join(',') + ')';
}

/** Меняем только слой красок. Чёрные линии исходного листа остаются поверх него. */
export class PaintLayer {
  private ctx: CanvasRenderingContext2D;
  private outline: Uint8ClampedArray;
  private actions: PaintAction[];
  private future: PaintAction[] = [];
  private live: PaintAction | null = null;
  private distance = 0;
  private mini = surface(176);
  private dirty = false;

  constructor(private id: string, private canvas: HTMLCanvasElement, private image: HTMLImageElement) {
    canvas.width = canvas.height = PAPER;
    const ctx = canvas.getContext('2d', { willReadFrequently:true });
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;
    ctx.drawImage(image, 0, 0, PAPER, PAPER);
    this.outline = ctx.getImageData(0, 0, PAPER, PAPER).data;
    ctx.lineJoin = ctx.lineCap = 'round';
    this.actions = loadColoring(id);
    this.replay();
  }

  get flags() {
    return { undo:this.actions.length > 0, redo:this.future.length > 0 };
  }

  private fill(a: PaintAction) {
    const data = this.ctx.getImageData(0, 0, PAPER, PAPER);
    const p = a.points[0];
    const changed = fillColoringRegion(this.outline, data.data, PAPER, PAPER,
      xOf(p), yOf(p), [...rgb[a.color], 255]);
    if (changed) this.ctx.putImageData(data, 0, 0);
    return changed;
  }

  private dab(a: PaintAction, p: number, prev?: number) {
    const ctx = this.ctx;
    const x = xOf(p), y = yOf(p);
    const multi = a.tool === 'rainbow';
    ctx.globalCompositeOperation = a.tool === 'eraser' ? 'destination-out' : 'source-over';
    if (prev === undefined) {
      this.distance = 0;
      ctx.fillStyle = multi ? rainbow(0) : COLORING_PALETTE[a.color].color;
      ctx.beginPath();
      ctx.arc(x, y, a.width / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const x0 = xOf(prev), y0 = yOf(prev);
    const len = Math.hypot(x - x0, y - y0);
    const steps = multi ? Math.max(1, Math.ceil(len / 7)) : 1;
    ctx.lineWidth = a.width;
    for (let i = 1; i <= steps; i++) {
      this.distance += len / steps;
      ctx.strokeStyle = multi ? rainbow(this.distance) : COLORING_PALETTE[a.color].color;
      ctx.beginPath();
      ctx.moveTo(x0 + (x - x0) * (i - 1) / steps, y0 + (y - y0) * (i - 1) / steps);
      ctx.lineTo(x0 + (x - x0) * i / steps, y0 + (y - y0) * i / steps);
      ctx.stroke();
    }
  }

  begin(tool: PaintTool, color: number, width: number, p: number) {
    if (this.live || (tool === 'eraser' && !this.actions.length)) return false;
    const a = { tool, color, width, points:[p] };
    if (tool === 'bucket') {
      if (!this.fill(a)) return false;
    } else this.dab(a, p);
    this.live = a;
    return true;
  }

  move(p: number) {
    const a = this.live;
    if (!a || a.tool === 'bucket') return;
    const prev = a.points[a.points.length - 1];
    if (Math.hypot(xOf(p) - xOf(prev), yOf(p) - yOf(prev)) < 2) return;
    this.dab(a, p, prev);
    a.points.push(p);
  }

  end() {
    if (!this.live) return;
    this.actions.push(this.live);
    this.live = null;
    this.future = [];
    this.dirty = true;
  }

  private apply(a: PaintAction) {
    if (a.tool === 'bucket') this.fill(a);
    else a.points.forEach((p, i) => this.dab(a, p, a.points[i - 1]));
  }

  private replay() {
    this.ctx.clearRect(0, 0, PAPER, PAPER);
    this.actions.forEach(a => this.apply(a));
  }

  history(action: 'undo' | 'redo' | 'clear') {
    this.end();
    if (action === 'clear') {
      this.actions = [];
      this.future = [];
      this.replay();
    } else if (action === 'undo') {
      const prev = this.actions.pop();
      if (!prev) return;
      this.future.push(prev);
      this.replay();
    } else {
      const next = this.future.pop();
      if (!next) return;
      this.apply(next);
      this.actions.push(next);
    }
    this.dirty = true;
  }

  private composite(dest: HTMLCanvasElement) {
    const ctx = dest.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    const size = dest.width;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = white;
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(this.canvas, 0, 0, size, size);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(this.image, 0, 0, size, size);
    return dest;
  }

  picture() {
    return this.composite(surface(PAPER));
  }

  save() {
    if (!this.dirty) return true;
    const preview = this.actions.length ? this.composite(this.mini).toDataURL('image/webp', .87) : '';
    this.dirty = false;
    return saveColoring(this.id, this.actions, preview);
  }
}
