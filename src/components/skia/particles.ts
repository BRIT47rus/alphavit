/**
 * Чистая математика частиц для Skia-эффектов (без импортов Skia/React).
 * Детерминированный ГПСЧ - один и тот же seed даёт тот же салют: рендер
 * стабилен (React 19 строгий к порядку), а jest может проверять законы
 * движения честно, без примерно.
 *
 * Позиции считаются аналитически (x = x0 + v*t + g*t²/2), без интегрирования:
 * каждый кадр - чистая функция от t в useDerivedValue, состояние не копится.
 */

/** Быстрый детерминированный ГПСЧ (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type ParticleSpec = {
  /** Начальные координаты, px. */
  x0: number;
  y0: number;
  /** Скорость, px/с. */
  vx: number;
  vy: number;
  /** Гравитация, px/с² (плюс тянет вниз). */
  g: number;
  /** Размер, px. */
  size: number;
  /** Угловая скорость вращения, рад/с (конфетти). */
  spin: number;
  /** Задержка старта, с. */
  delay: number;
  /** Полное время жизни, с. */
  life: number;
  /** Индекс цвета в палитре экрана. */
  colorIndex: number;
};

/** Позиция и вращение частицы в момент t (аналитически). */
export function particleAt(p: ParticleSpec, t: number): { x: number; y: number; rotation: number } {
  const dt = Math.max(0, t - p.delay);
  return {
    x: p.x0 + p.vx * dt,
    y: p.y0 + p.vy * dt + 0.5 * p.g * dt * dt,
    rotation: p.spin * dt,
  };
}

/** Прогресс жизни частицы 0..1 в момент t (для затухания). */
export function particleLife(p: ParticleSpec, t: number): number {
  const dt = Math.max(0, t - p.delay);
  return Math.min(1, dt / p.life);
}

type BurstOptions = {
  count: number;
  x: number;
  y: number;
  seed: number;
  /** Мин/макс стартовая скорость, px/с. */
  speedMin?: number;
  speedMax?: number;
  /** Добавка вертикального импульса вверх, px/с (искры летят вверх). */
  upBias?: number;
  /** Гравитация, px/с². */
  gravity?: number;
  /** Мин/макс размер, px. */
  sizeMin?: number;
  sizeMax?: number;
  /** Время жизни, с. */
  life?: number;
  /** Число цветов в палитре экрана. */
  colorCount: number;
};

/** Взрыв из точки: равномерный веер скоростей с детерминированным шумом. */
export function spawnBurst(o: BurstOptions): ParticleSpec[] {
  const rnd = mulberry32(o.seed);
  const speedMin = o.speedMin ?? 140;
  const speedMax = o.speedMax ?? 320;
  const sizeMin = o.sizeMin ?? 4;
  const sizeMax = o.sizeMax ?? 9;
  const life = o.life ?? 1.1;
  return Array.from({ length: o.count }, (_, i) => {
    // Равномерный веер + лёгкий шум, чтобы соседи не летели парой
    const angle = (i / o.count) * Math.PI * 2 + rnd() * 0.5;
    const speed = speedMin + rnd() * (speedMax - speedMin);
    const size = sizeMin + rnd() * (sizeMax - sizeMin);
    return {
      x0: o.x,
      y0: o.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (o.upBias ?? 0),
      g: o.gravity ?? 520,
      size,
      spin: (rnd() - 0.5) * 10,
      delay: rnd() * 0.08,
      life: life * (0.8 + rnd() * 0.4),
      colorIndex: Math.floor(rnd() * o.colorCount) % Math.max(1, o.colorCount),
    };
  });
}

type RainOptions = {
  count: number;
  /** Ширина и высота экрана, px. */
  width: number;
  height: number;
  seed: number;
  /** Число цветов в палитре экрана. */
  colorCount: number;
  /** Старт выше нуля, px (конфетти прилетает сверху). */
  spawnAbove?: number;
};

/** Конфетти-дождь: падение сверху с дрейфом и вращением (как у study/Confetti). */
export function spawnRain(o: RainOptions): ParticleSpec[] {
  const rnd = mulberry32(o.seed);
  const spawnAbove = o.spawnAbove ?? 40;
  return Array.from({ length: o.count }, () => {
    const duration = 1.7 + rnd() * 1.0;
    const drift = (rnd() - 0.5) * 170;
    return {
      x0: rnd() * o.width,
      y0: -spawnAbove - rnd() * 80,
      vx: drift / duration,
      vy: (o.height + spawnAbove * 2 + 80) / duration,
      g: 60,
      size: 7 + rnd() * 9,
      spin: (rnd() > 0.5 ? 1 : -1) * (4 + rnd() * 6),
      delay: rnd() * 0.7,
      life: duration + 0.4,
      colorIndex: Math.floor(rnd() * o.colorCount) % Math.max(1, o.colorCount),
    };
  });
}

/** SVG-путь пятиконечной звезды с центром (0,0) и радиусом r. */
export function starPathD(r: number): string {
  const outer = r;
  const inner = r * 0.45;
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(Math.cos(angle) * radius).toFixed(2)},${(Math.sin(angle) * radius).toFixed(2)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}

/**
 * Плавный путь из точек росчерка (шлейф): сглаживание средними точками
 * (quadratic midpoint) - углов нет даже при быстрой ручке.
 */
export function smoothTrailD(points: ReadonlyArray<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}
