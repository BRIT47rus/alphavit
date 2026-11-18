// Раскладка «Собери предложение» — чистые функции без React (волна
// layout-v2, 2026-11-18). Живёт в components/buildSentence (не в app/):
// expo-router собирал бы тесты из src/app как веб-чанк (грабли game-волны).
import { SIZES } from '../../utils/sharedStyles';

/**
 * Пропорция кадра всех mp4 «Собери предложение» (ширина / высота).
 * Замер ffprobe 2026-11-18: все 23 файла в assets/videos/forLive/sentenses/
 * — 608×608 (квадрат, 1:1). Бокс = квадрат кадра → при совпадении пропорций
 * `cover` = `contain`: полос нет и смысл по краям не обрезается (блок A).
 * Если владелец положит mp4 другой пропорции — поправить константу.
 */
export const SENTENCE_VIDEO_ASPECT = 1;

/**
 * «Хром» карточки по вертикали: paddingVertical 10×2 + borderWidth 3×2
 * (SentenceCard.styles.card). Вынесен, чтобы бюджет высоты в экране считался
 * ровно по рендеру карточки.
 */
export const SENTENCE_CARD_CHROME_H = 26;

/** Минимальная высота бокса (мелкие ландшафтные телефоны) */
const MIN_BOX_H = 44;

/**
 * Высота видео-бокса (квадратного, в пропорции кадра).
 *
 *  - Телефоны — СТРОГИЙ бюджет: карточка обязана уместиться вместе со слотами
 *    и словами (иначе наезд/вылет — урок волны 650f833).
 *  - Планшет/десктоп — приоритет «видео крупнее» (блок B): 60% свободной
 *    высоты между шапкой и нижним краем (баннер/РСЯ вычтены), с потолком
 *    MAX_H = 48% высоты вьюпорта (≈420 px на 1440×900, ≈520 на 1920×1080,
 *    ≈490 на планшете-портрете 768×1024) и строгим бюджетом как страховкой.
 */
export function computeVideoBoxH(opts: {
  viewportH: number;
  /** Шапка + paddingTop группы (то, что сверху над карточкой) */
  contentTopH: number;
  /** AdBanner + РСЯ-полоса (то, что снизу под группой) */
  bottomBarsH: number;
  /** Слоты + слова + зазоры группы — игровое состояние (худший случай) */
  slotsWordsH: number;
  /** Максимум ширины бокса (карточные паддинги и рамка учтены снаружи) */
  boxWMax: number;
  /** Резерв под AnimatedWord фразы на победе */
  winReserveH: number;
  isPhone: boolean;
  aspect?: number;
}): number {
  const { viewportH, contentTopH, bottomBarsH, slotsWordsH, boxWMax, winReserveH, isPhone } = opts;
  const aspect = opts.aspect ?? SENTENCE_VIDEO_ASPECT;
  // Строгий бюджет: карточка (бокс + хром + резерв фразы) вмещается вместе
  // со слотами и словами — наезд на шапку/слоты невозможен по построению.
  const strictMax =
    viewportH - contentTopH - bottomBarsH - slotsWordsH - SENTENCE_CARD_CHROME_H - winReserveH;
  const widthCap = Math.floor(boxWMax / aspect);
  if (isPhone) {
    return Math.max(MIN_BOX_H, Math.min(strictMax, widthCap));
  }
  const availableH = viewportH - contentTopH - bottomBarsH;
  const maxH = Math.round(viewportH * 0.48);
  return Math.max(MIN_BOX_H, Math.min(Math.floor(availableH * 0.6), maxH, widthCap, strictMax));
}

/** Роль вьюпорта для вертикальной позиции группы (блок D) */
export type BuildSentenceRole =
  | 'portrait-phone'
  | 'portrait-tablet'
  | 'landscape-phone'
  | 'landscape-tablet'
  | 'desktop';

/**
 * Роль по геометрии окна: на вебе `r.isTablet` всегда false (deviceType
 * 'web'), «планшетность» определяет `tabletViewport` — паттерн match3/
 * missing-letter (`r.isTablet || (r.isWeb && min(w,h) > 600 && w < 1400)`).
 */
export function getScreenRole(opts: {
  isMobilePhone: boolean;
  isLandscape: boolean;
  tabletViewport: boolean;
}): BuildSentenceRole {
  if (opts.isMobilePhone) {
    return opts.isLandscape ? 'landscape-phone' : 'portrait-phone';
  }
  if (opts.tabletViewport) {
    return opts.isLandscape ? 'landscape-tablet' : 'portrait-tablet';
  }
  return 'desktop';
}

/**
 * Вертикальная позиция группы «видео + слоты + слова» (блок D):
 *  - портрет телефона и планшета — прижата к шапке (flex-start + paddingTop);
 *  - десктоп и оба ландшафта — по центру вертикали (высота мала или воздуха
 *    много; прижимать к шапке ландшафт — открытый вопрос владельцу).
 */
export function getGroupLayout(role: BuildSentenceRole): {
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
