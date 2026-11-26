import type { Responsive } from './responsive';
import { isYandexPlatform } from './yandex';

/**
 * Нижняя полоса РСЯ на веб-версии игры (game.bukwosha.ru).
 * desktopRsy - показывать ли полосу: планшеты и десктоп вне Яндекс Игр.
 * Телефоны полосу не получают (у них своя логика на отдельных экранах).
 */
export function bottomRsyLayout(r: Responsive, subscriptionActive: boolean) {
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsySize =
    r.width >= 728
      ? { width: 728, height: 90 }
      : r.width >= 468
        ? { width: 468, height: 60 }
        : { width: Math.min(320, r.width), height: 50 };
  const rsyAreaH = desktopRsy ? rsySize.height + r.s(8) : 0;
  return { desktopRsy, rsySize, rsyAreaH };
}
