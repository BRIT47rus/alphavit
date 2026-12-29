import type { Responsive } from './responsive';

// Только один блок на экран. Оставляем место и для контента, и для
// свободной полосы между рекламой и игровыми кнопками.
export const BANNER_SAFE_GAP = 40;

export function bannerPosition(r: Pick<Responsive, 'width' | 'height' | 'isWeb' | 'isMobilePhone'>, contentWidth: number) {
  if (!r.isWeb || r.width < 320 || r.height < 700) return null;
  if (r.isMobilePhone || r.width < 600) {
    return r.height > r.width ? 'phone' : null;
  }
  if (sideBannersFit(r.width, r.height, contentWidth)) return 'right';
  return r.height >= 760 ? 'bottom' : null;
}

export const SIDE_AD_WIDTH = 240;
export const SIDE_AD_HEIGHT = 600;
export const SIDE_AD_MIN_GAP = 40;
export const SIDE_AD_MIN_EDGE = 80;

/**
 * Влезает ли вертикальный баннер в пустое поле окна слева/справа от
 * контента (порт `sideBannersFit` корневой Буквоши): от края окна до
 * контента - не меньше ширины баннера + зазор, высота окна -
 * не меньше баннера + 2 × отступ от краёв.
 */
export function sideBannersFit(
  winW: number,
  winH: number,
  contentWidth: number,
  width = SIDE_AD_WIDTH,
  height = SIDE_AD_HEIGHT,
  minGap = SIDE_AD_MIN_GAP,
  minEdge = SIDE_AD_MIN_EDGE,
): boolean {
  return (winW - contentWidth) / 2 - width >= minGap && winH >= height + minEdge * 2;
}
