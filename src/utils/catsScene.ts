/**
 * Чистая геометрия сцены «Найди котика»: масштаб cover, ограничение
 * панорамы, зум к точке и проверка попадания по кругу-хитбоксу.
 * Без React/RN — можно тестировать обычным Jest.
 */
/** Общий вид цели-прятки (кот на кухне или буква за предметом в городе). */
export type HitPlacement = {
  id: string;
  hitX: number;
  hitY: number;
  hitR: number;
};

// Поиск начинается крупным планом. Полный обзор доступен после последней находки.
export const CATS_ZOOM_MIN = 1.6;
export const CATS_ZOOM_MAX = 2.6;
export const CATS_ZOOM_STEPS = [CATS_ZOOM_MIN, 2.1, CATS_ZOOM_MAX] as const;
export const CATS_ZOOM_MAX_DESKTOP = 4.2;
export const CATS_ZOOM_STEPS_DESKTOP = [...CATS_ZOOM_STEPS, 3.4, CATS_ZOOM_MAX_DESKTOP] as const;

/** Масштаб применяется относительно центра слоя, перевод — в пикселях экрана. */
export function overviewTransform(viewW: number, viewH: number, layerW: number, layerH: number) {
  return {
    tx: (viewW - layerW) / 2,
    ty: (viewH - layerH) / 2,
    scale: Math.min(viewW / layerW, viewH / layerH),
  };
}

/** Тап vs драг: смещение меньше — находка, больше — панорама. */
export const CATS_TAP_SLOP_PX = 8;
/** Минимальный радиус хитбокса на экране, px (детская доступность). */
export const CATS_MIN_HIT_PX = 44;
/** Радиус «мурчания»: во сколько раз дальше кота ещё слышно мурр. */
export const CATS_PURR_RANGE = 1.9;

export type CatsTransform = { zoom: number; tx: number; ty: number };

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Масштаб, при котором картинка заполняет вьюпорт без пустых полей. */
export function computeCoverScale(viewW: number, viewH: number, imgW: number, imgH: number): number {
  if (viewW <= 0 || viewH <= 0 || imgW <= 0 || imgH <= 0) return 1;
  return Math.max(viewW / imgW, viewH / imgH);
}

/** Сдвиг слоя сцены в допустимых пределах (картинка не уезжает в пустоту). */
export function clampTranslation(
  tx: number,
  ty: number,
  kTotal: number,
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number,
): { tx: number; ty: number } {
  const scaledW = imgW * kTotal;
  const scaledH = imgH * kTotal;
  const minX = viewW - scaledW;
  const minY = viewH - scaledH;
  return {
    tx: clamp(tx, Math.min(0, minX), 0),
    ty: clamp(ty, Math.min(0, minY), 0),
  };
}

/** Начальный сдвиг: центр картинки по центру вьюпорта. */
export function centerTranslation(
  viewW: number,
  viewH: number,
  kTotal: number,
  imgW: number,
  imgH: number,
): { tx: number; ty: number } {
  return clampTranslation((viewW - imgW * kTotal) / 2, (viewH - imgH * kTotal) / 2, kTotal, imgW, imgH, viewW, viewH);
}

/**
 * Зум к точке вьюпорта: точка под пальцем/курсором остаётся на месте.
 * `tx/ty` — текущий сдвиг, `nextZoom` — новая ступень относительно cover.
 */
export function zoomAtPoint(
  currentZoom: number,
  currentTx: number,
  currentTy: number,
  nextZoom: number,
  focusX: number,
  focusY: number,
  baseScale: number,
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number,
  maxZoom: number = CATS_ZOOM_MAX,
): CatsTransform {
  const next = clamp(nextZoom, CATS_ZOOM_MIN, maxZoom);
  const ratio = next / currentZoom;
  const tx = focusX - (focusX - currentTx) * ratio;
  const ty = focusY - (focusY - currentTy) * ratio;
  const clamped = clampTranslation(tx, ty, baseScale * next, imgW, imgH, viewW, viewH);
  return { zoom: next, tx: clamped.tx, ty: clamped.ty };
}

/** Экранная точка вьюпорта → нормализованные координаты сцены (0..1). */
export function scenePointFromScreen(
  screenX: number,
  screenY: number,
  kTotal: number,
  tx: number,
  ty: number,
  imgW: number,
  imgH: number,
): { nx: number; ny: number } {
  return {
    nx: (screenX - tx) / (imgW * kTotal),
    ny: (screenY - ty) / (imgH * kTotal),
  };
}

/** Радиус хитбокса на экране: масштабируется вместе со сценой, но не меньше 44 px. */
export function hitRadiusPx(hitR: number, imgH: number, kTotal: number): number {
  return Math.max(hitR * imgH * kTotal, CATS_MIN_HIT_PX);
}

export type CatHitSearch = {
  /** Точка тапа в экранных координатах вьюпорта (px). */
  x: number;
  y: number;
  zoom: number;
  tx: number;
  ty: number;
  baseScale: number;
  imgW: number;
  imgH: number;
};

/** Ближайший найденный кот под тапом (или null). */
export function findCatHit<T extends HitPlacement>(
  placements: readonly T[],
  found: ReadonlySet<string>,
  search: CatHitSearch,
): T | null {
  const kTotal = search.baseScale * search.zoom;
  const { nx, ny } = scenePointFromScreen(search.x, search.y, kTotal, search.tx, search.ty, search.imgW, search.imgH);
  let best: { placement: T; d: number } | null = null;
  for (const p of placements) {
    if (found.has(p.id)) continue;
    const dx = (nx - p.hitX) * search.imgW * kTotal;
    const dy = (ny - p.hitY) * search.imgH * kTotal;
    const d = Math.hypot(dx, dy);
    if (d <= hitRadiusPx(p.hitR, search.imgH, kTotal)) {
      if (!best || d < best.d) best = { placement: p, d };
    }
  }
  return best?.placement ?? null;
}

/** Кот, рядом с которым тапнули — пора тихонько мурлыкнуть (но не находка). */
export function findCatNear<T extends HitPlacement>(
  placements: readonly T[],
  found: ReadonlySet<string>,
  search: CatHitSearch,
): T | null {
  const kTotal = search.baseScale * search.zoom;
  const { nx, ny } = scenePointFromScreen(search.x, search.y, kTotal, search.tx, search.ty, search.imgW, search.imgH);
  let best: { placement: T; d: number } | null = null;
  for (const p of placements) {
    if (found.has(p.id)) continue;
    const dx = (nx - p.hitX) * search.imgW * kTotal;
    const dy = (ny - p.hitY) * search.imgH * kTotal;
    const d = Math.hypot(dx, dy);
    if (d <= hitRadiusPx(p.hitR, search.imgH, kTotal) * CATS_PURR_RANGE) {
      if (!best || d < best.d) best = { placement: p, d };
    }
  }
  return best?.placement ?? null;
}
