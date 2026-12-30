import { Animated, Platform } from 'react-native';
import { APP_THEME } from './theme';
import { alphabetFor } from '../data/alphabetByLang';
import type { Lang } from '../i18n/language';
import { BUBBLE_COLORS, type Weather } from '../data/bubbles';

export type BubbleType = 'normal' | 'bonus' | 'enemy' | 'magic' | 'lightning' | 'magnet';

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
  isPopping: boolean;
  size: number;
  type: BubbleType;
  /** Какую погоду покажет волшебный квадрат */
  magicWeather?: Weather;
  /** Скорость всплытия для молнии (положительное значение, применяется как -vy) */
  upwardSpeed?: number;
  /** Порядковый номер при спавне (используется для каскадной анимации появления) */
  index?: number;
  /** Точка притяжения магнитом - если установлена, шарик летит к этой точке */
  magnetPull?: { x: number; y: number };
  /** Шарик прилип к магниту - стоит на месте, не двигается */
  magnetStuck?: boolean;
  /** ID магнита, к которому прилип шарик */
  magnetId?: number;
  /**
   * Праздник раунда (3-й целевой шарик): шарик НЕ лопается сразу, а
   * надувается почти во весь экран (bubbles.tsx задаёт scale/сдвиг в центр,
   * BubbleView анимирует). Физика его игнорирует - pos замирает.
   */
  isInflating?: boolean;
  /** Параметры надувания: итоговый scale и сдвиг центра в центр поля */
  inflate?: { scale: number; dx: number; dy: number };
  /** Уходит плавным угасанием (праздник раунда), а не взрывом */
  popFade?: boolean;
};

const RESTITUTION = 0.95;
/** Кадр в миллисекундах, к которому привязаны скорости (60 Гц) */
export const BASE_FRAME_MS = 1000 / 60;

let nextId = 1;

export function nextBubbleId(): number {
  return nextId++;
}

function randomLetter(target: string, forceTarget: boolean, lang: Lang): string {
  if (forceTarget) return target;
  const alphabet = alphabetFor(lang).ALPHABET;
  if (Platform.OS === 'web') {
    const otherLetters = alphabet.filter(letter => letter !== target);
    return otherLetters[Math.floor(Math.random() * otherLetters.length)];
  }
  let l = target;
  while (l === target) {
    l = alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return l;
}

/** Случайная буква задания - из полного набора «Малыши» (все 33 буквы) */
export function randomTargetLetter(lang: Lang = 'ru'): string {
  const alphabet = alphabetFor(lang).ALPHABET;
  return alphabet[Math.floor(Math.random() * alphabet.length)];
}

export type SpawnOptions = {
  target: string;
  forceTarget: boolean;
  lang?: Lang;
  excluded: { x: number; y: number }[];
  screenW: number;
  fieldH: number;
  bubbleSize: number;
  /** Базовая скорость (уже с учётом уровня) */
  speed: number;
  allowEnemy: boolean;
  /** Веб: в учебном раунде даже отвлекающие буквы остаются обычными. */
  lettersOnly?: boolean;
};

export function createBubble(o: SpawnOptions): Bubble {
  const letter = randomLetter(o.target, o.forceTarget, o.lang ?? 'ru');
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
      // В excluded лежат центры, а tx и ty обозначают левый верхний угол.
      const radius = Platform.OS === 'web' ? o.bubbleSize / 2 : 0;
      const d = Math.hypot(tx + radius - p.x, ty + radius - p.y);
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
  // Цель задания ВСЕГДА обычный шарик - иначе её нельзя лопнуть как правильную
  if (letter === o.target || (Platform.OS === 'web' && o.lettersOnly)) type = 'normal';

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
    isPopping: false,
    size,
    type,
  };
}

/** Упругие столкновения: радиус каждого шарика - свой (бонус и враг меньше) */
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
  /** Гравитация (осень - шарики оседают вниз) */
  gravity: number;
  /** Прошедшее время кадра, в долях 1/60 с */
  dt: number;
};

/** При нехватке места под два отступа ставим объект посередине. */
function fitAxis(value: number, span: number, margin = 0): number {
  const room = Math.max(0, span);
  const inset = Math.min(margin, room / 2);
  return Math.max(inset, Math.min(value, room - inset));
}

/** На вебе поле меняет размер без перезапуска раунда. У единственного
 * магнита оставляем место для полной орбиты и переносим вместе с ним цели. */
function fitWebMagnet(bubbles: Bubble[], o: StepOptions) {
  const magnet = bubbles.find((b) => b.type === 'magnet' && !b.isPopping);
  if (!magnet) return;
  let margin = 0;
  for (const b of bubbles) {
    if (b.isTarget) margin = Math.max(margin, b.size + 2);
  }
  const oldX = magnet.x;
  const oldY = magnet.y;
  magnet.x = fitAxis(oldX, o.screenW - magnet.size, margin);
  magnet.y = fitAxis(oldY, o.fieldH - magnet.size, margin);
  for (const b of bubbles) {
    if (b.isPopping || b.isInflating) continue;
    if (b.magnetPull) {
      b.magnetPull.x = magnet.x + magnet.size / 2;
      b.magnetPull.y = magnet.y + magnet.size / 2;
    }
    if (!b.magnetStuck || b.magnetId !== magnet.id) continue;
    const x = fitAxis(b.x + (magnet.x - oldX), o.screenW - b.size);
    const y = fitAxis(b.y + (magnet.y - oldY), o.fieldH - b.size);
    if (x === b.x && y === b.y) continue;
    b.x = x;
    b.y = y;
    b.pos.setValue({ x, y });
  }
}

/** Найти свободное место вокруг магнита для прилипшего шарика */
function findFreeSlot(
  magnet: Bubble,
  bubble: Bubble,
  allBubbles: Bubble[],
  targetAngle: number,
): { x: number; y: number } {
  const magnetCx = magnet.x + magnet.size / 2;
  const magnetCy = magnet.y + magnet.size / 2;
  const orbitRadius = (magnet.size + bubble.size) / 2 + 2;

  // Find all bubbles stuck to this magnet
  const stuckBubbles = allBubbles.filter(
    (b) => b.magnetStuck && b.magnetId === magnet.id &&
      (Platform.OS !== 'web' || (b !== bubble && !b.isPopping)),
  );

  if (stuckBubbles.length === 0) {
    // First bubble - place it at the target angle
    return {
      x: magnetCx + Math.cos(targetAngle) * orbitRadius - bubble.size / 2,
      y: magnetCy + Math.sin(targetAngle) * orbitRadius - bubble.size / 2,
    };
  }

  // Calculate angular space needed for each bubble
  const angularSpace = 2 * Math.asin(Math.min(1, (bubble.size + 2) / (2 * orbitRadius)));

  // Check angles of existing stuck bubbles
  const occupiedAngles = stuckBubbles.map((b) => {
    const bcx = b.x + b.size / 2;
    const bcy = b.y + b.size / 2;
    return Math.atan2(bcy - magnetCy, bcx - magnetCx);
  });

  // Try to find a free slot by checking angles in both directions from target
  const stepAngle = angularSpace / 4;
  const maxSteps = Math.ceil((Math.PI * 2) / stepAngle);

  for (let step = 0; step < maxSteps; step++) {
    for (const sign of [1, -1]) {
      const testAngle = targetAngle + sign * step * stepAngle;
      let free = true;

      for (const occAngle of occupiedAngles) {
        let angleDiff = Math.abs(testAngle - occAngle);
        if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

        if (angleDiff < angularSpace) {
          free = false;
          break;
        }
      }

      if (free) {
        return {
          x: magnetCx + Math.cos(testAngle) * orbitRadius - bubble.size / 2,
          y: magnetCy + Math.sin(testAngle) * orbitRadius - bubble.size / 2,
        };
      }
    }
  }

  // Fallback: place at target angle anyway (shouldn't happen often)
  return {
    x: magnetCx + Math.cos(targetAngle) * orbitRadius - bubble.size / 2,
    y: magnetCy + Math.sin(targetAngle) * orbitRadius - bubble.size / 2,
  };
}

/** Один шаг физики. Скорости не зависят от частоты кадров - умножаем на dt. */
export function stepBubbles(bubbles: Bubble[], o: StepOptions) {
  const web = Platform.OS === 'web';
  if (web) fitWebMagnet(bubbles, o);
  // Надувающийся шарик (праздник раунда) вне физики: он замирает на месте,
  // его translate анимирует BubbleView, а pos больше никто не переписывает.
  const active = bubbles.filter((b) => !b.isPopping && !b.magnetStuck && !b.isInflating);
  const f = o.speed * o.dt;

  for (const b of active) {
    // Магнит стоит на месте - не подвержен физике
    if (b.type === 'magnet') {
      b.vx = 0;
      b.vy = 0;
      continue;
    }

    // Шарик-молния ⚡: всплывает вверх, игнорирует гравитацию и стены
    if (b.type === 'lightning') {
      // Принудительно тянем вверх с лёгким покачиванием по X
      b.vy = -(b.upwardSpeed ?? 0.5);
      b.vx += (Math.random() - 0.5) * 0.05 * o.dt; // лёгкое покачивание
      b.x += b.vx * f;
      b.y += b.vy * f;
      // Вышел за верхнюю границу → «улетел в небо»
      if (b.y + b.size < 0) {
        b.isPopping = true;
      }
      continue;
    }

    // Магнитное притяжение: шарик летит к точке магнита
    if (b.magnetPull) {
      const dx = b.magnetPull.x - (b.x + b.size / 2);
      const dy = b.magnetPull.y - (b.y + b.size / 2);
      const d = Math.hypot(dx, dy) || 1;
      
      // Достиг магнита - прилипает и останавливается
      if (d < 30) {
        const pullTarget = b.magnetPull;
        b.magnetPull = undefined;
        b.vx = 0;
        b.vy = 0;
        
        // Находим магнит по точке притяжения
        const magnet = bubbles.find(
          (m) =>
            m.type === 'magnet' &&
            Math.abs(m.x + m.size / 2 - pullTarget.x) < 1 &&
            Math.abs(m.y + m.size / 2 - pullTarget.y) < 1,
        );
        
        if (magnet) {
          b.magnetStuck = true;
          b.magnetId = magnet.id;
          // Находим свободное место вокруг магнита
          const targetAngle = Math.atan2(dy, dx) + Math.PI; // направление от магнита к шарику
          const pos = findFreeSlot(magnet, b, bubbles, targetAngle);
          b.x = pos.x;
          b.y = pos.y;
        } else {
          // Магнит не найден - просто останавливаем
          b.magnetStuck = true;
        }
        continue;
      }
      
      // Летим к цели с постоянной скоростью
      const speed = 10;
      b.vx = (dx / d) * speed;
      b.vy = (dy / d) * speed;
      b.x += b.vx * f;
      b.y += b.vy * f;
      // Пропускаем гравитацию и стены - летим прямо к цели
      continue;
    }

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

  // Молния и магнитные шарики не участвуют в столкновениях - они «вне» физики
  resolveCollisions(active.filter((b) =>
    b.type !== 'lightning' && b.type !== 'magnet' && !b.magnetPull && !(web && b.magnetStuck),
  ));

  for (const b of active) {
    // После поворота или столкновения край мог сдвинуться за границу.
    // Молния по-прежнему может улететь вверх.
    if (web) {
      b.x = fitAxis(b.x, o.screenW - b.size);
      b.y = b.type === 'lightning'
        ? Math.min(b.y, Math.max(0, o.fieldH - b.size))
        : fitAxis(b.y, o.fieldH - b.size);
    }
    b.pos.setValue({ x: b.x, y: b.y });
  }
}
