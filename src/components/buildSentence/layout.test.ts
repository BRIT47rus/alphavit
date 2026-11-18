/// <reference types="jest" />
import {
  computeVideoBoxH,
  SENTENCE_VIDEO_ASPECT,
  SENTENCE_CARD_CHROME_H,
  getScreenRole,
  getGroupLayout,
} from './layout';

/**
 * Волна layout-v2 (2026-11-18), блок B: высота видео-бокса «Собери
 * предложение» на 6 вьюпортах. Ожидания — арифметика формулы:
 *  - телефоны: строгий бюджет (viewportH − top − bars − слоты/слова −
 *    хром карточки − резерв фразы), не уменьшать;
 *  - планшет/десктоп: min(60% свободной высоты, 48% вьюпорта, ширина, строгий).
 * Входы повторяют расчёты экрана build-sentence (см. отчёт волны — таблица).
 */
describe('computeVideoBoxH (блок B layout-v2)', () => {
  const cardChrome = SENTENCE_CARD_CHROME_H; // 26

  it('константы: квадрат кадра (23 mp4 608×608, ffprobe) и хром карточки', () => {
    expect(SENTENCE_VIDEO_ASPECT).toBe(1);
    expect(SENTENCE_CARD_CHROME_H).toBe(26);
  });

  it('телефон-портрет 320×568: строгий бюджет', () => {
    // topBar 62 + РСЯ 57; слоты 102 + слова 100 + 2 зазора s(2)=4;
    // резерв фразы 24; ширина бокса не режет (289 ≥ высоты)
    expect(
      computeVideoBoxH({
        viewportH: 568,
        contentTopH: 62,
        bottomBarsH: 57,
        slotsWordsH: 102 + 100 + 4,
        boxWMax: 289,
        winReserveH: 24,
        isPhone: true,
      }),
    ).toBe(568 - 62 - 57 - 206 - cardChrome - 24); // 193
  });

  it('телефон-ландшафт 568×320: строгий бюджет (маленький, но не меньше минимума)', () => {
    // topBar 62; слоты 57 + слова 57 + 2 зазора 8 → 130; резерв 18
    expect(
      computeVideoBoxH({
        viewportH: 320,
        contentTopH: 62,
        bottomBarsH: 0,
        slotsWordsH: 57 + 57 + 16,
        boxWMax: 506,
        winReserveH: 18,
        isPhone: true,
      }),
    ).toBe(320 - 62 - 130 - cardChrome - 18); // 84
  });

  it('планшет-портрет 768×1024: 48% вьюпорта', () => {
    expect(
      computeVideoBoxH({
        viewportH: 1024,
        contentTopH: 68,
        bottomBarsH: 56,
        slotsWordsH: 110 + 100 + 16,
        boxWMax: 702,
        winReserveH: 28,
        isPhone: false,
      }),
    ).toBe(Math.round(1024 * 0.48)); // 491
  });

  it('планшет-ландшафт 1024×768: строгий бюджет жмёт 60%-формулу', () => {
    // 60% свободной высоты = 386, потолок 369, но строгий = 364 → 364
    expect(
      computeVideoBoxH({
        viewportH: 768,
        contentTopH: 68,
        bottomBarsH: 56,
        slotsWordsH: 110 + 100 + 16,
        boxWMax: 958,
        winReserveH: 28,
        isPhone: false,
      }),
    ).toBe(768 - 68 - 56 - 226 - cardChrome - 28); // 364
  });

  it('десктоп 1440×900: потолок ≈420', () => {
    expect(
      computeVideoBoxH({
        viewportH: 900,
        contentTopH: 81,
        bottomBarsH: 56,
        slotsWordsH: 110 + 100 + 16,
        boxWMax: 1329,
        winReserveH: 34,
        isPhone: false,
      }),
    ).toBe(Math.round(900 * 0.48)); // 432
  });

  it('десктоп 1920×1080: потолок ≈520', () => {
    expect(
      computeVideoBoxH({
        viewportH: 1080,
        contentTopH: 95,
        bottomBarsH: 56,
        slotsWordsH: 110 + 100 + 16,
        boxWMax: 1695,
        winReserveH: 39,
        isPhone: false,
      }),
    ).toBe(Math.round(1080 * 0.48)); // 518
  });

  it('не-телефон: строгий бюджет — страховка, бокс не наезжает на слоты/слова', () => {
    // тесный не-телефонный вьюпорт: строгий меньше всех долей
    expect(
      computeVideoBoxH({
        viewportH: 500,
        contentTopH: 68,
        bottomBarsH: 56,
        slotsWordsH: 226,
        boxWMax: 2000,
        winReserveH: 28,
        isPhone: false,
      }),
    ).toBe(500 - 68 - 56 - 226 - cardChrome - 28); // 96
  });

  it('минимум 44 px на самом тесном вьюпорте', () => {
    expect(
      computeVideoBoxH({
        viewportH: 200,
        contentTopH: 62,
        bottomBarsH: 0,
        slotsWordsH: 130,
        boxWMax: 506,
        winReserveH: 18,
        isPhone: true,
      }),
    ).toBe(44);
  });
});

/**
 * Волна layout-v2 (2026-11-18), блок D — страж вертикальной позиции группы:
 * портреты телефона/планшета прижаты к шапке (flex-start + paddingTop ≤ 16),
 * десктоп и оба ландшафта — по центру.
 */
describe('getScreenRole / getGroupLayout (блок D layout-v2)', () => {
  it('роли определяются по геометрии (на вебе isTablet всегда false)', () => {
    expect(getScreenRole({ isMobilePhone: true, isLandscape: false, tabletViewport: false })).toBe('portrait-phone');
    expect(getScreenRole({ isMobilePhone: true, isLandscape: true, tabletViewport: false })).toBe('landscape-phone');
    expect(getScreenRole({ isMobilePhone: false, isLandscape: false, tabletViewport: true })).toBe('portrait-tablet');
    expect(getScreenRole({ isMobilePhone: false, isLandscape: true, tabletViewport: true })).toBe('landscape-tablet');
    expect(getScreenRole({ isMobilePhone: false, isLandscape: false, tabletViewport: false })).toBe('desktop');
    expect(getScreenRole({ isMobilePhone: false, isLandscape: true, tabletViewport: false })).toBe('desktop');
  });

  it('портреты — flex-start + paddingTop 8 (не больше 16)', () => {
    expect(getGroupLayout('portrait-phone')).toEqual({ justifyContent: 'flex-start', paddingTop: 8 });
    expect(getGroupLayout('portrait-tablet')).toEqual({ justifyContent: 'flex-start', paddingTop: 8 });
  });

  it('десктоп и ландшафты — center без paddingTop', () => {
    expect(getGroupLayout('desktop')).toEqual({ justifyContent: 'center', paddingTop: 0 });
    expect(getGroupLayout('landscape-phone')).toEqual({ justifyContent: 'center', paddingTop: 0 });
    expect(getGroupLayout('landscape-tablet')).toEqual({ justifyContent: 'center', paddingTop: 0 });
  });
});
