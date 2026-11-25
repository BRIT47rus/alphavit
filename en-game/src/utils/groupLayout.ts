// Общая раскладка игровых групп «карточка → слоты → кнопки» (волна
// build-word-rsy+layout 2026-11-18). Функции переехали из
// components/buildSentence/layout.ts, где появились блоком D layout-v2:
// экран «Собери слово» переиспользует их по образцу build-sentence, чтобы
// вертикальная позиция группы не разъехалась между экранами. Чистые функции
// без React. components/buildSentence/layout.ts реэкспортирует их - прежняя
// импорт-поверхность build-sentence и его стража не менялась.
import { SIZES } from './sharedStyles';

/** Роль вьюпорта для вертикальной позиции группы */
export type ScreenGroupRole =
  | 'portrait-phone'
  | 'portrait-tablet'
  | 'landscape-phone'
  | 'landscape-tablet'
  | 'desktop';

/**
 * Роль по геометрии окна: на вебе `r.isTablet` всегда false (deviceType
 * 'web'), «планшетность» определяет `tabletViewport` - паттерн match3/
 * missing-letter (`r.isTablet || (r.isWeb && min(w,h) > 600 && w < 1400)`).
 */
export function getScreenRole(opts: {
  isMobilePhone: boolean;
  isLandscape: boolean;
  tabletViewport: boolean;
}): ScreenGroupRole {
  if (opts.isMobilePhone) {
    return opts.isLandscape ? 'landscape-phone' : 'portrait-phone';
  }
  if (opts.tabletViewport) {
    return opts.isLandscape ? 'landscape-tablet' : 'portrait-tablet';
  }
  return 'desktop';
}

/**
 * Вертикальная позиция группы «карточка + слоты + кнопки»:
 *  - портрет телефона и планшета - прижата к шапке (flex-start + paddingTop);
 *  - десктоп и оба ландшафта - по центру вертикали (высота мала или воздуха
 *    много; прижимать к шапке ландшафт - открытый вопрос владельцу).
 */
export function getGroupLayout(role: ScreenGroupRole): {
  justifyContent: 'flex-start' | 'center';
  paddingTop: number;
} {
  switch (role) {
    case 'portrait-phone':
    case 'portrait-tablet':
      return { justifyContent: 'flex-start', paddingTop: SIZES.paddingSm };
    default:
      return { justifyContent: 'center', paddingTop: 0 };
  }
}
