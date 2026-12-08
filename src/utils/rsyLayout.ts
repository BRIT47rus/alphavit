import { Platform } from 'react-native';
import type { Responsive } from './responsive';
import { isYandexPlatform } from './yandex';
import { IS_VK_BUILD } from '../config/platform';

/**
 * Минимальный ВЕРТИКАЛЬНЫЙ зазор между рекламной полосой/баннером и
 * ближайшей тап-зоной экрана (просьба владельца 2026-12-04: ребёнок
 * 2–7 лет не должен кликнуть баннер случайно). Экраны вычитают его из
 * поля (rsyAreaH = зазор + высота полосы) и отдают полосе paddingTop.
 * Декоративный ряд (bubbles, 30 px, pointerEvents="none") закрывает то же
 * требование - он сам не кликабелен и бьётся отдельной константой.
 */
export const BANNER_SAFE_GAP = 40;

/**
 * Адаптивный размер нижней полосы РСЯ: слот тянется на ВСЮ ширину окна
 * (запрос владельца 2026-12-02 - «баннеры во всю ширину»), высота -
 * стандартные горизонтальные креативы РСЯ (пул: 320×50, 320×100, 468×60,
 * 728×90, 970×90).
 *
 * Ширина слота = ширина окна от края до края: блок типа «Адаптивный»/
 * «Растяжка» в кабинете РСЯ растягивает креатив на весь слот; при
 * фиксированных креативах РСЯ центрирует ближайший доступный - налезаний
 * нет, слот резервируется экраном как sibling (rsyAreaH).
 *
 * - телефонный портрет с высотой окна ≥ 700 → вся ширина × 100 (mobile-
 *   стандарт с двойной высотой; порог 700 - чтобы на компактных экранах
 *   не съедать +50 px контента);
 * - низкие окна (< 500 - ландшафт телефона) → вся ширина × 50;
 * - окно ≥ 1004 px → вся ширина × 90;
 * - 728–1003 → вся ширина × 90;
 * - 468–727 → вся ширина × 60;
 * - компактный портрет → вся ширина × 50.
 *
 * Слот центрируется экраном (RsyPlaceholder alignSelf center) - при
 * width = окно это край-в-край.
 */
export function adaptiveRsySize(r: Responsive, phonePortrait = false) {
  const width = Math.round(r.width);
  if (phonePortrait && r.height >= 700) return { width, height: 100 };
  if (r.height < 500) return { width, height: 50 };
  if (r.width >= 1004) return { width, height: 90 };
  if (r.width >= 728) return { width, height: 90 };
  if (r.width >= 468) return { width, height: 60 };
  return { width, height: 50 };
}

/**
 * Нижняя полоса РСЯ на веб-версии игры (game.bukwosha.ru).
 * desktopRsy - показывать ли полосу: планшеты и десктоп вне Яндекс Игр.
 * Телефоны полосу не получают (у них своя логика на отдельных экранах).
 */
export function bottomRsyLayout(r: Responsive, subscriptionActive: boolean) {
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsySize = adaptiveRsySize(r);
  const rsyAreaH = desktopRsy ? rsySize.height : 0;
  return { desktopRsy, rsySize, rsyAreaH };
}

/** Стандартный вертикальный креатив РСЯ (240×600) и правила его показа. */
export const SIDE_AD_WIDTH = 240;
export const SIDE_AD_HEIGHT = 600;
export const SIDE_AD_MIN_GAP = 40;
export const SIDE_AD_MIN_EDGE = 80;

/**
 * Влезает ли вертикальный баннер в пустое поле окна слева/справа от контента.
 * Тот же расчёт, что в SideAdBanners: (окно − контент) / 2 минус баннер
 * ≥ зазор, и высота окна ≥ баннер + 2 × отступ от краёв.
 * minGap поднимают там, где после скрытия нижней полосы контент вырастет,
 * а зазор уменьшится (змейка: 80 вместо 40).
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

/**
 * Стоит ли резервировать место под РСЯ: web вне Яндекс Игр и вне VK-сборки.
 * На native/Яндексе/в VK заглушка не показывается (RsyPlaceholder → null),
 * поэтому экраны не должны оставлять пустую полосу. На localhost web остаётся
 * true - серая заглушка нужна для проверки раскладки.
 */
export function isRsySurfaceEnabled(): boolean {
  return Platform.OS === 'web' && !IS_VK_BUILD && !isYandexPlatform();
}
