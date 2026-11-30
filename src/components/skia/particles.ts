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
  /**
   * Сопротивление воздуха, 1/с. 0 - без него (классика «пуля + гравитация»);
   * >0 - движение затухает к терминальной скорости g/drag по вертикали
   * (конфетти порхает, искры тормозятся в воздухе). Считается аналитически.
   */
  drag?: number;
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
  /**
   * Кувырок (конфетти): частота колебания scaleX, рад/с. 0 - плоский кусочек
   * без кувырка. Фаза колебания - поле phase.
   */
  flipSpeed?: number;
  /** Амплитуда покачивания по x (синус), px; частота - flipSpeed. */
  sway?: number;
  /** Универсальная фаза (кувырок/покачивание), рад. */
  phase?: number;
};

/** Позиция и вращение частицы в момент t (аналитически). */
export function particleAt(p: ParticleSpec, t: number): { x: number; y: number; rotation: number; flipX: number } {
  const dt = Math.max(0, t - p.delay);
  const drag = p.drag ?? 0;
  let x: number;
  let y: number;
  if (drag > 0) {
    // Линейное сопротивление: v -> терминальная скорость, аналитическое решение.
    const k = drag;
    const decay = (1 - Math.exp(-k * dt)) / k;
    x = p.x0 + p.vx * decay + (p.sway ?? 0) * Math.sin(dt * (p.flipSpeed ?? 1) + (p.phase ?? 0));
    // Вертикаль: v(t) = v∞ + (v0 - v∞)e^{-kt}, v∞ = g/k (вниз)
    y = p.y0 + (p.g / k) * dt + (p.vy - p.g / k) * decay;
  } else {
    x = p.x0 + p.vx * dt + (p.sway ?? 0) * Math.sin(dt * (p.flipSpeed ?? 1) + (p.phase ?? 0));
    y = p.y0 + p.vy * dt + 0.5 * p.g * dt * dt;
  }
  const flip = p.flipSpeed ?? 0;
  return {
    x,
    y,
    rotation: p.spin * dt,
    flipX: flip > 0 ? Math.sin(dt * flip + (p.phase ?? 0)) : 1,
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
  /** Сопротивление воздуха, 1/с (0 - без него). */
  drag?: number;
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
      // Искры тормозятся в воздухе: сопротивление подбирается от скорости
      drag: o.drag ?? 0,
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

/** Конфетти-дождь: падение сверху с дрейфом, кувырком и порханием (drag). */
export function spawnRain(o: RainOptions): ParticleSpec[] {
  const rnd = mulberry32(o.seed);
  const spawnAbove = o.spawnAbove ?? 40;
  return Array.from({ length: o.count }, () => {
    const duration = 1.7 + rnd() * 1.0;
    const drift = (rnd() - 0.5) * 170;
    const phase = rnd() * Math.PI * 2;
    // Нужная средняя скорость падения до низа за duration
    const fallV = (o.height + spawnAbove * 2 + 80) / duration;
    // Сопротивление воздуха: терминальная скорость = g/drag; g подобран так,
    // чтобы порхать ровно с fallV; за жизнь (duration + запас) долетает до низа.
    const drag = 1.2 + rnd() * 0.8;
    return {
      x0: rnd() * o.width,
      y0: -spawnAbove - rnd() * 80,
      vx: drift / duration,
      vy: 0,
      g: fallV * drag,
      drag,
      size: 7 + rnd() * 9,
      spin: (rnd() > 0.5 ? 1 : -1) * (4 + rnd() * 6),
      delay: rnd() * 0.7,
      life: duration + 1.0,
      colorIndex: Math.floor(rnd() * o.colorCount) % Math.max(1, o.colorCount),
      // Кувырок через scaleX (плоский кусочек переворачивается в воздухе)
      flipSpeed: 3 + rnd() * 5,
      phase,
      // Лёгкое порхание по горизонтали
      sway: 10 + rnd() * 22,
    };
  });
}

/**
 * Затемнение обратной стороны кусочка конфетти: при кувырке (flipX < 0)
 * плоскость смотрит другой стороной - она чуть темнее. 0 у лицевой стороны.
 */
export function backFaceShade(flipX: number): number {
  return Math.max(0, -flipX) * 0.35;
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

/** SVG-путь четырёхконечной искры (бриллиант с вогнутыми лучами), центр (0,0). */
export function sparklePathD(r: number): string {
  const inner = r * 0.18;
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? r : inner;
    const angle = (Math.PI / 4) * i - Math.PI / 2;
    pts.push(`${(Math.cos(angle) * radius).toFixed(2)},${(Math.sin(angle) * radius).toFixed(2)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}

/**
 * Плавный путь из точек росчерка (шлейф): сглаживание средними точками
 * (quadratic midpoint) - углов нет даже при быстрой ручке.
 */
export function smoothTrailD(points: readonly { x: number; y: number }[]): string {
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
