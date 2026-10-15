import { Animated } from 'react-native';
import { APP_THEME } from './theme';
import { ALPHABET, VOWELS } from '../data/alphabet';
import { BUBBLE_COLORS, type Weather } from '../data/bubbles';

export type BubbleMode = 'all' | 'vowels' | 'order';
export type BubbleType = 'normal' | 'bonus' | 'enemy' | 'magic' | 'lightning';

export type Bubble = {
  id: number;
  letter: string;
  isTarget: boolean;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pos: Animated.ValueXY;
  opacity: Animated.Value;
  scale: Animated.Value;
  isPopping: boolean;
  size: number;
  type: BubbleType;
  /** Моргание глаз (0 — открыты, 1 — закрыты) */
  blink: Animated.Value;
  /** Эффект появления уже проигран (чтобы не мигал при удалении соседей) */
  entered: boolean;
  /** Какую погоду покажет волшебный квадрат */
  magicWeather?: Weather;
};

const RESTITUTION = 0.95;
/** Кадр в миллисекундах, к которому привязаны скорости (60 Гц) */
export const BASE_FRAME_MS = 1000 / 60;

let nextId = 1;

export function nextBubbleId(): number {
  return nextId++;
}

function randomLetter(target: string, forceTarget: boolean, mode: BubbleMode): string {
  const pool = mode === 'vowels' ? VOWELS : ALPHABET;
  if (forceTarget) return target;
  let l = target;
  while (l === target) {
    l = pool[Math.floor(Math.random() * pool.length)];
  }
  return l;
}

/** Случайная буква задания: в режиме «Гласные» — только из гласных */
export function randomTargetLetter(mode: BubbleMode): string {
  const pool = mode === 'vowels' ? VOWELS : ALPHABET;
  return pool[Math.floor(Math.random() * pool.length)];
}

export type SpawnOptions = {
  target: string;
  forceTarget: boolean;
  excluded: { x: number; y: number }[];
  screenW: number;
  fieldH: number;
  bubbleSize: number;
  /** Базовая скорость (уже с учётом уровня) */
  speed: number;
  mode: BubbleMode;
  allowEnemy: boolean;
};

export function createBubble(o: SpawnOptions): Bubble {
  const letter = randomLetter(o.target, o.forceTarget, o.mode);
  const maxX = Math.max(1, o.screenW - o.bubbleSize);
  const maxY = Math.max(1, o.fieldH - o.bubbleSize);

  let x = 0;
  let y = 0;
  let best = -1;
  for (let attempt = 0; attempt < 12; attempt++) {
    const tx = Math.random() * maxX;
    const ty = Math.random() * maxY;
    let minDist = Infinity;
    for (const p of o.excluded) {
      const d = Math.hypot(tx - p.x, ty - p.y);
      if (d < minDist) minDist = d;
    }
    if (minDist > best) {
      best = minDist;
      x = tx;
      y = ty;
    }
    if (minDist > o.bubbleSize * 1.4) break;
  }

  const speed = o.speed + Math.random() * (o.speed * 0.8);
  const angle = Math.random() * Math.PI * 2;

  // 10% шанс бонусного шарика, 8% шанс врага
  let type: BubbleType = 'normal';
  const rand = Math.random();
  if (rand < 0.1) type = 'bonus';
  else if (rand < 0.18 && o.allowEnemy) type = 'enemy';
  // Цель задания ВСЕГДА обычный шарик — иначе её нельзя лопнуть как правильную
  if (letter === o.target) type = 'normal';

  const size =
    type === 'bonus' ? o.bubbleSize * 0.7 : type === 'enemy' ? o.bubbleSize * 0.9 : o.bubbleSize;

  const color =
    type === 'bonus'
      ? APP_THEME.accentGold
      : type === 'enemy'
        ? APP_THEME.textDark
        : BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)];

  return {
    id: nextBubbleId(),
    letter,
    isTarget: letter === o.target,
    color,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    pos: new Animated.ValueXY({ x, y }),
    opacity: new Animated.Value(0),
    scale: new Animated.Value(1),
    isPopping: false,
    size,
    type,
    blink: new Animated.Value(0),
    entered: false,
  };
}

/** Упругие столкновения: радиус каждого шарика — свой (бонус и враг меньше) */
export function resolveCollisions(bubbles: Bubble[]) {
  for (let i = 0; i < bubbles.length; i++) {
    const a = bubbles[i];
    if (a.isPopping) continue;
    for (let j = i + 1; j < bubbles.length; j++) {
      const b = bubbles[j];
      if (b.isPopping) continue;
      const minDist = (a.size + b.size) / 2;
      const ax = a.x + a.size / 2;
      const ay = a.y + a.size / 2;
      const bx = b.x + b.size / 2;
      const by = b.y + b.size / 2;
      let dx = bx - ax;
      let dy = by - ay;
      let dist = Math.hypot(dx, dy);
      if (dist === 0) {
        dx = Math.random() - 0.5;
        dy = Math.random() - 0.5;
        dist = Math.hypot(dx, dy) || 0.001;
      }
      if (dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;
      const shift = overlap / 2 + 0.5;
      a.x -= nx * shift;
      a.y -= ny * shift;
      b.x += nx * shift;
      b.y += ny * shift;
      const vrel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vrel > 0) continue;
      const impulse = (-(1 + RESTITUTION) * vrel) / 2;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;
    }
  }
}

export type StepOptions = {
  screenW: number;
  fieldH: number;
  /** Множитель скорости (режим, погода, «Уменьшить движение») */
  speed: number;
  /** Гравитация (осень — шарики оседают вниз) */
  gravity: number;
  /** Прошедшее время кадра, в долях 1/60 с */
  dt: number;
};

/** Один шаг физики. Скорости не зависят от частоты кадров — умножаем на dt. */
export function stepBubbles(bubbles: Bubble[], o: StepOptions) {
  const active = bubbles.filter((b) => !b.isPopping);
  const f = o.speed * o.dt;

  for (const b of active) {
    b.x += b.vx * f;
    b.y += b.vy * f;

    if (o.gravity > 0) {
      b.vy += o.gravity * o.speed * o.dt;
      // Осень: на дне шарик останавливается и лежит, а не отскакивает
      if (b.y >= o.fieldH - b.size) {
        b.y = o.fieldH - b.size;
        if (b.vy > 0) b.vy = 0;
      }
    }

    if (b.x <= 0) {
      b.x = 0;
      b.vx = Math.abs(b.vx);
    }
    if (b.x >= o.screenW - b.size) {
      b.x = o.screenW - b.size;
      b.vx = -Math.abs(b.vx);
    }
    if (b.y <= 0) {
      b.y = 0;
      b.vy = Math.abs(b.vy);
    }
    if (o.gravity === 0 && b.y >= o.fieldH - b.size) {
      b.y = o.fieldH - b.size;
      b.vy = -Math.abs(b.vy);
    }
  }

  resolveCollisions(active);

  for (const b of active) {
    b.pos.setValue({ x: b.x, y: b.y });
  }
}
