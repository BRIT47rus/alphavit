import type { Responsive } from './responsive';
import { isYandexPlatform } from './yandex';

/**
 * Адаптивный размер нижней полосы РСЯ: слот тянется по ширине окна, высота -
 * стандартные горизонтальные креативы РСЯ (пул: 320×50, 320×100, 468×60, 728×90, 970×90).
 * Размеры выбраны так, чтобы слот не был уже доступного креатива (иначе РСЯ отдаст
 * мелкий), и не был больше максимума формата (иначе пустые поля слота).
 *
 * - окно ≥ 1004 px → 970×90 (креатив 970×90; если его нет в пуле блока -
 *   РСЯ отдаст максимум доступного по центру слота);
 * - 728–1003 → 728×90;
 * - 468–727 → вся ширина окна × 60 (растяжка: раньше слот был прибит к 468);
 * - телефонный портрет с высотой окна ≥ 700 → 320×100 (mobile-стандарт с двойной
 *   высотой; порог 700 - чтобы на компактных экранах не съедать +50 px контента);
 * - низкие окна (< 500 - ландшафт телефона) и компактные портреты → 320×50.
 *
 * Сам слот центрируется экраном (RsyPlaceholder alignSelf center): если в пуле
 * блока нет креатива под слот, РСЯ отдаст ближайший меньший - налезаний нет,
 * слот резервируется экраном как sibling (rsyAreaH), контент ужмётся сам.
 */
export function adaptiveRsySize(r: Responsive, phonePortrait = false) {
  if (phonePortrait && r.height >= 700) return { width: Math.min(320, r.width), height: 100 };
  if (r.height < 500) return { width: Math.min(320, r.width), height: 50 };
  if (r.width >= 1004) return { width: 970, height: 90 };
  if (r.width >= 728) return { width: 728, height: 90 };
  if (r.width >= 468) return { width: Math.min(r.width, 728), height: 60 };
  return { width: Math.min(320, r.width), height: 50 };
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
