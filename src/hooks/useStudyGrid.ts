import { useCallback, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent, View } from 'react-native';
import { hitSlopFor, type Responsive } from '../utils/responsive';
import { SIZES } from '../utils/sharedStyles';
import type { AlphabetData } from '../data/alphabetByLang';
import type { FilterKey } from '../components/study/FilterBar';
import type { DisplayCardSizes } from '../components/study/DisplayCard';
import { MIN_TAP } from '../utils/studyHelpers';
import { useSubscriptionActive } from '../utils/subscription';
import { bottomRsyLayout } from '../utils/rsyLayout';

/** Волна D: клеток на странице пагинации «Азбуки». Решение владельца
 * 2026-11-10 было 12 (12+12+9 при «Все»); волна 2026-11-16 - 10 (10+10+10+3):
 * при консолидированной шапке телефона 5 колонок дают клетку на ~30 % крупнее
 * (приоритет размера ячейки над «впихнуть всё на одну высоту»),
 * см. docs/study-layout-wave-2026-11-16.md. */
const GRID_PAGE_SIZE = 10;

/**
 * Фильтр «Все / Гласные / Согласные», пагинация сетки и вся геометрия экрана
 * «Азбука»: топбар, шапка с кнопками, колонка букв и карточка. Высоты шапки
 * приходят из onLayout (refs), поэтому сетка вычитает фактические размеры.
 */
export function useStudyGrid(r: Responsive, alphabet: AlphabetData) {
  // ─── КОМПАКТНАЯ ШАПКА ТЕЛЕФОНА (волна 2026-11-16) ───
  // На мобильном телефоне в landscape фильтр и кнопки «Повторить/Стих»
  // собираются в ОДИН ряд в топбаре (фильтр слева, действия справа), а
  // отдельный блок кнопок под топбаром не рендерится - вся освободившаяся
  // высота уходит сетке букв. Портрет телефона и планшет/десктоп - прежняя
  // раскладка (фильтр в топбаре, кнопки отдельным блоком).
  // isMobilePhone - тот же класс, по которому работает пагинация сетки
  // (isSmall на вебе всегда false, поэтому телефон определяется геометрией).
  const compactHeaderRow = r.isMobilePhone && r.isLandscape;

  // ─── ФИЛЬТР ───────────────────────────────────────────
  // Объявлен до расчёта сетки: число рядов и размер ячейки зависят от того,
  // сколько букв реально показываем (иначе под фильтром «Гласные» сетка
  // считалась по 33 буквам и ячейки оставались мелкими).
  const [filterType, setFilterType] = useState<FilterKey>('all');
  const vowelSet = useMemo(() => new Set(alphabet.VOWELS), [alphabet]);
  const filteredAlphabet = useMemo(
    () =>
      alphabet.ALPHABET.filter((letter) => {
        if (filterType === 'vowels') return vowelSet.has(letter);
        if (filterType === 'consonants') return !vowelSet.has(letter);
        return true;
      }),
    [filterType, alphabet, vowelSet],
  );

  // ─── ПАГИНАЦИЯ СЕТКИ (волна D, решение владельца 2026-11-10) ───
  // На мобильном телефоне 33 клетки на 320–430 px высоты дают ячейки
  // 22–25 px с буквами 9–13 px (аудит P1-5) - нечитаемо для 2–7 лет.
  // Решение: страницы по 12 клеток (12+12+9 при фильтре «Все») с крупными
  // стрелками ‹ › и точками; планшеты/десктоп показывают все 33 как раньше.
  const paginateGrid = r.isMobilePhone;
  const [gridPage, setGridPage] = useState(0);

  // Смена фильтра - всегда первая страница (старая «страница 2» при «Гласные»
  // могла остаться несуществующей).
  const changeFilter = useCallback((key: FilterKey) => {
    setGridPage(0);
    setFilterType(key);
  }, []);

  // ─── РАЗМЕРЫ ──────────────────────────────────────────
  const baseTopBarH = r.s(r.isSmall ? 44 : 52);
  // Компактная шапка телефона: горизонтальные отступы контента меньше -
  // ряд «фильтр + действия» должен уместиться в 568 px (не ниже 8 px,
  // здесь 12 = SIZES.paddingMd).
  const paddingH = compactHeaderRow || (r.isWeb && r.isMobilePhone) ? SIZES.paddingMd : r.padding;
  // Низкий экран (телефон в landscape, маленькое окно браузера или iframe):
  // на 360 px высоты шапка, отступы и баннер съедают почти всё, и на сетку
  // остаётся ~90 px - ячейки превращаются в точки (замер 568×320: 6 px при
  // pitch 16). В этом режиме убираем «воздух»: вертикальные отступы шапки,
  // нижний отступ контента и веб-запас. Смысл и размеры кнопок не меняются.
  const tightH = r.height < 370;
  const paddingV = tightH ? r.s(4) : r.padding / 2;
  const contentMaxW = r.contentMaxWidth;
  const contentW = Math.min(r.width, contentMaxW);

  // ─── HEADER BLOCK (замеры) ────────────────────────────
  // Высоты FilterBar и блока кнопок - единственный источник правды; они
  // приходят из onLayout. Дефолты нужны только до первого замера (один
  // кадр), иначе gridH считался бы «без шапки» и сетка наезжала на кнопки.
  const filterBarRef = useRef<View>(null);
  const controlsRef = useRef<View>(null);
  const topBarRowRef = useRef<View>(null);
  const filterBarHRef = useRef(0);
  const controlsHRef = useRef(0);
  const topBarRowHRef = useRef(0);
  const [, bumpHeaderLayout] = useState(0);
  // Реальный размер колонки букв (onLayout): сетка считается по нему, а не по
  // формуле от высоты окна - формула не знала точную высоту шапки и футера.
  const [gridBox, setGridBox] = useState<{ w: number; h: number } | null>(null);
  const handleGridBoxLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setGridBox((prev) =>
      prev && Math.abs(prev.w - width) < 0.5 && Math.abs(prev.h - height) < 0.5
        ? prev
        : { w: width, h: height },
    );
  }, []);

  // Кнопки прижаты к topBar (решение владельца 2026-11-11): верхнего отступа нет
  const headerPadBottom = tightH ? 0 : r.s(4);
  // Планшет/телефон: фильтр и кнопки управления и MusicButton меньше (< 1024 px)
  const compactControls = r.width < 1024;
  // Фильтр живёт в строке топбара (рядом с BackButton/MusicButton): высота
  // топбара подстраивается под замер фильтра, сетка вычитает фактическую.
  const filterBarH = filterBarHRef.current || r.s(r.isSmall ? 40 : 48);
  const controlsH = controlsHRef.current || r.s(r.isSmall ? 48 : 56);
  // Компактная шапка: ряд «фильтр + действия» живёт в топбаре, поэтому высота
  // ЕГО СОДЕРЖИМОГО (onLayout ряда, не самого топбара!) участвует в max:
  // ряд может перенестись на 2 строки при нехватке ширины - тогда топбар
  // вырастет. Мерять сам топбар нельзя: его высота = minHeight от этого же
  // расчёта, замер заливает транзиент переноса в max навсегда (храповик).
  // Высота ряда определяется контентом (alignItems: center), поэтому она
  // честно возвращается к 60 px, когда перенос уходит.
  // Смена режима шапки (флип ориентации) - сброс: ряд размонтируется, его
  // прошлая высота невалидна (паттерн «adjust state during render»).
  const topBarRowH = compactHeaderRow ? topBarRowHRef.current : 0;
  const prevCompactRef = useRef(compactHeaderRow);
  if (prevCompactRef.current !== compactHeaderRow) {
    prevCompactRef.current = compactHeaderRow;
    topBarRowHRef.current = 0;
  }
  const topBarActionsH = compactHeaderRow ? MIN_TAP + r.s(6) : 0;
  // Портрет телефона: 2 строки - «Назад»/«Стих»/«Повторить»/«Музыка», ниже фильтр
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const topBarH = portraitPhone
    ? r.s(6) + MIN_TAP + r.s(4) + filterBarH + r.s(6)
    : Math.max(baseTopBarH, filterBarH + r.s(6), topBarActionsH, topBarRowH + r.s(6));
  // Отдельный блок кнопок под топбаром - только когда действия НЕ в топбаре.
  const headerBlockH = compactHeaderRow || (r.isWeb && portraitPhone) ? 0 : controlsH + headerPadBottom;

  // Телефонная компактная шапка: зазор сетки 6 px (веб обычно 10) - ширина
  // решает размер клетки; тап-зона добирается hitSlop'ом, а воздух вокруг
  // сетки даёт подложка-панель (см. study.tsx).
  const gap = compactHeaderRow ? 6 : r.isWeb ? 10 : r.isSmall ? 2 : r.s(3);

  // Телефон: карточка шире (0.2 → 0.24 ширины контента) - волна 2026-11-16:
  // буква/эмодзи/слово в карточке крупнее, сетке остаётся приоритет по высоте.
  const cardRatio = r.isWeb ? 0.3 : paginateGrid ? 0.24 : 0.25;
  const gridRatio = 1 - cardRatio;
  const gapBetweenCols = compactHeaderRow ? 8 : r.s(14);
  const rightColW = (contentW - paddingH * 2) * gridRatio - gapBetweenCols;

  const subscriptionActive = useSubscriptionActive();
  // Планшеты и десктоп вне Яндекс Игр - полоса РСЯ снизу (телефоны - без неё).
  const rsy = bottomRsyLayout(r, subscriptionActive);
  const bannerHeight = rsy.desktopRsy ? rsy.rsyAreaH : r.isWeb && !r.isMobilePhone && !subscriptionActive ? 56 : 0;
  // Веб-запас 24 px - страховка от скролла на обычных экранах; на низком
  // экране он сам становится причиной сжатой сетки, поэтому снимается.
  const webSlack = r.isWeb && !tightH ? 24 : 0;
  // Стрелки-точки пагинации (волна D): высота резервируется у сетки;
  // сами стрелки - 44 px высоты (тап-зона)
  // Пагинация - отдельная строка у самого низа экрана (отступ как у шапки);
  // её высота вычитается здесь один раз, fitGrid её не трогает.
  const pagerH = paginateGrid ? 44 + SIZES.paddingSm : 0;
  const gridH = Math.max(
    0,
    r.height -
      topBarH -
      headerBlockH -
      paddingV * 2 -
      bannerHeight -
      webSlack -
      pagerH -
      r.s(8),
  );

  // Волна D: на телефоне считаем по СТРАНИЦЕ (12 клеток), а не по всем 33.
  // Клетки квадратные (решение владельца 2026-11-12). Перебираем число колонок
  // и берём вариант с самой крупной клеткой; остаток места делится поровну
  // (сетка центрируется). Ширина/высота - из реального замера колонки.
  // Планшет/десктоп: карточка не растягивается на всю высоту - по пропорции
  // картинки (≈ 1 : 2.4 по ширине колонки). Блок «карточка + буквы» центрируется
  // по экрану (решение владельца 2026-11-12), поэтому ширина сетки - по содержимому.
  const cardColW = Math.max(1, (contentW - paddingH * 2) * cardRatio - gapBetweenCols);
  // Подложка-панель под сеткой (волна 2026-11-16): на телефоне сетка живёт на
  // стеклянной панели с отступом; внутренняя площадь под клетки - минус
  // панельный отступ с обеих сторон. На планшете/десктопе панели нет -
  // размеры клеток не уменьшаются (требование волны).
  const gridPanelPad = compactHeaderRow ? r.s(8) : 0;
  const gridPanelInset = gridPanelPad * 2;
  // Портрет телефона: карточка сверху (30% контента, 140–200 px), сетка - по всей
  // ширине и оставшейся высоте. Колонки/ряды подбираются под все буквы фильтра.
  const portraitCardH = portraitPhone
    ? Math.min(
        r.s(200),
        Math.max(r.s(140), Math.round((r.height - topBarH - paddingV * 2 - r.s(8)) * 0.3)),
      )
    : 0;
  const portraitGridHFull = r.height - topBarH - paddingV * 2 - portraitCardH - r.s(8) * 2;
  const areaW = portraitPhone
    ? Math.max(1, contentW - paddingH * 2 - gridPanelInset)
    : paginateGrid
      ? (gridBox?.w ?? rightColW) - gridPanelInset
      : Math.max(1, contentW - paddingH * 2 - cardColW - gapBetweenCols - gridPanelInset);
  const areaHFull = portraitGridHFull - gridPanelInset;
  const areaHPaged = portraitGridHFull - pagerH - webSlack - gridPanelInset;
  // Все буквы без пагинатора - только если клетка не меньше тап-зоны (44)
  const fitAllSize = (() => {
    let best = 0;
    for (let perRow = 1; perRow <= Math.min(filteredAlphabet.length, 13); perRow++) {
      const rows = Math.ceil(filteredAlphabet.length / perRow);
      const cellW = (areaW - perRow * gap) / perRow;
      const cellH = (areaHFull - rows * gap) / rows;
      best = Math.max(best, Math.min(cellW, cellH));
    }
    return best;
  })();
  const pageAll = portraitPhone && fitAllSize >= MIN_TAP;
  const areaH = portraitPhone
    ? pageAll
      ? areaHFull
      : areaHPaged
    : (gridBox?.h ?? gridH) - gridPanelInset;
  // Страница на портрете - сколько клеток 44 влезает в область сетки (с местом под
  // пагинатор). Ландшафт/десктоп - прежний GRID_PAGE_SIZE.
  const portraitPageSize =
    Math.max(1, Math.floor((areaW + gap) / (MIN_TAP + gap))) *
    Math.max(1, Math.floor((areaHPaged + gap) / (MIN_TAP + gap)));
  const pageSize = portraitPhone ? portraitPageSize : GRID_PAGE_SIZE;
  const gridPageCount = paginateGrid ? Math.ceil(filteredAlphabet.length / pageSize) : 1;
  const safeGridPage = Math.min(gridPage, gridPageCount - 1);
  const pagedAlphabet = useMemo(
    () =>
      paginateGrid
        ? filteredAlphabet.slice(safeGridPage * pageSize, (safeGridPage + 1) * pageSize)
        : filteredAlphabet,
    [paginateGrid, filteredAlphabet, safeGridPage, pageSize],
  );
  const fitCount = portraitPhone && pageAll ? filteredAlphabet.length : pagedAlphabet.length;
  const fitGrid = (perRow: number) => {
    const rowCount = Math.ceil(fitCount / perRow);
    // Портрет: между клетками (n − 1) зазоров, а не n - иначе 4 ряда по 44 не влезают
    const cellW = (areaW - (portraitPhone ? perRow - 1 : perRow) * gap) / perRow;
    const cellH = (areaH - (portraitPhone ? rowCount - 1 : rowCount) * gap) / rowCount;
    return { perRow, rows: rowCount, size: Math.min(cellW, cellH) };
  };
  // Берём максимально много колонок, пока клетка не меньше 95% от лучшей:
  // если места хватает - колонка (и ряд) добавляется сама, буквы почти не
  // уменьшаются. Иначе решает самая крупная клетка.
  // Телефон: не больше 2 рядов на страницу (решение владельца 2026-11-12) -
  // иначе на узком экране (SE) ряды не влезают по высоте и буквы обрезаются.
  const minPerRow = paginateGrid && !portraitPhone ? Math.max(1, Math.ceil(pagedAlphabet.length / 2)) : 1;
  const candidates = Array.from(
    { length: Math.max(1, Math.min(fitCount, 13) - minPerRow + 1) },
    (_, i) => fitGrid(minPerRow + i),
  );
  const bestSize = Math.max(...candidates.map((c) => c.size));
  // Портрет: все буквы без пагинатора - если клетка не меньше тап-зоны (44)
  const portraitFit = candidates
    .filter((c) => c.size >= MIN_TAP)
    .sort((a, b) => b.size - a.size)[0];
  const gridFit = pageAll
    ? portraitFit
    : candidates.reduce((pick, c) => (c.size >= bestSize * 0.95 ? c : pick), candidates[0]);
  const shownAlphabet = pageAll ? filteredAlphabet : pagedAlphabet;
  const lettersPerRow = gridFit.perRow;

  // P2-6 (2026-11-12): потолок клетки на десктопе 150 → 200 - на 1920×1080
  // и выше сетка 33 букв использовала место не полностью.
  const maxCellSize = portraitPhone ? 56 : r.isWeb ? 200 : r.isTablet ? 100 : 999;
  // Если места меньше, клетку уменьшаем (иначе буквы обрежутся), а тап-зону
  // добирает hitSlop до MIN_TAP.
  const cellSize = Math.max(1, Math.min(Math.floor(gridFit.size), maxCellSize));
  const cellWidth = cellSize;
  const cellHeight = cellSize;

  const cellFont = Math.floor(cellSize * 0.55);
  const cellRadius = cellSize * 0.28;
  // Тап-зону добираем до MIN_TAP, но не дальше половины зазора: иначе на
  // тесном экране зона залезает на соседнюю букву (см. hitSlopFor).
  const hitSlop = hitSlopFor(cellSize, gap, MIN_TAP);
  const sparkSize = Math.max(8, Math.floor(cellSize * 0.18));
  const sparkTravel = cellSize * 0.9;

  const bigLetterSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.09), 120)
    : r.s(r.isSmall ? 50 : r.isTablet ? 90 : 70);
  const bigWordSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.026), 32)
    : r.s(r.isSmall ? 16 : r.isTablet ? 26 : 22);
  const emojiSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.2), 240)
    : r.s(r.isSmall ? 90 : r.isTablet ? 160 : 130);

  // Телефон: карточка - по высоте всей области. Буква, слово и картинка
  // ограничены высотой, иначе точки-счётчик внизу обрезаются (баг 2026-11-12).
  // Волна 2026-11-16: содержимое карточки крупнее - база ×1.1–1.12 и более
  // щедрые потолки (эмодзи 0.42→0.45 высоты, буква 0.22→0.26, слово
  // 0.06→0.075); потолок эмодзи подобран под зону картинки (0.55 высоты
  // карточки), чтобы глиф не обрезался. Планшет/десктоп - без изменений.
  const cardBoxH = gridH + pagerH;
  const fitEmoji = paginateGrid
    ? Math.min(Math.round(emojiSize * 1.1), Math.floor(cardBoxH * 0.45))
    : emojiSize;
  const fitLetter = paginateGrid
    ? Math.min(Math.round(bigLetterSize * 1.12), Math.floor(cardBoxH * 0.26))
    : bigLetterSize;
  const fitWord = paginateGrid
    ? Math.min(Math.round(bigWordSize * 1.1), Math.floor(cardBoxH * 0.075))
    : bigWordSize;
  const cardFixedH = paginateGrid ? 0 : Math.min(areaH, Math.round(cardColW * 2.4));

  const cardSizes: DisplayCardSizes = {
    flex: cardRatio,
    marginRight: gapBetweenCols,
    borderWidth: 2,
    emoji: fitEmoji,
    bigLetter: fitLetter,
    bigWord: fitWord,
    dot: r.s(r.isSmall ? 6 : 8),
    dotGap: r.s(6),
  };

  // Замеры header'а: высоты держим в ref, одним setState-«толчком» просим
  // пересчитать gridH (без этого сетка жила бы по дефолтам до следующего
  // постороннего ререндера).
  const setHeaderHeight = useCallback((target: 'filter' | 'controls' | 'row', height: number) => {
    const ref =
      target === 'filter' ? filterBarHRef : target === 'controls' ? controlsHRef : topBarRowHRef;
    if (Math.abs(ref.current - height) < 0.5) return;
    ref.current = height;
    bumpHeaderLayout((v) => v + 1);
  }, []);

  const handleFilterBarLayout = useCallback(
    (e: LayoutChangeEvent) => setHeaderHeight('filter', e.nativeEvent.layout.height),
    [setHeaderHeight],
  );

  const handleControlsLayout = useCallback(
    (e: LayoutChangeEvent) => setHeaderHeight('controls', e.nativeEvent.layout.height),
    [setHeaderHeight],
  );

  const handleTopBarRowLayout = useCallback(
    (e: LayoutChangeEvent) => setHeaderHeight('row', e.nativeEvent.layout.height),
    [setHeaderHeight],
  );

  return {
    filterType,
    changeFilter,
    setGridPage,
    paginateGrid,
    gridPageCount,
    safeGridPage,
    pagedAlphabet,
    shownAlphabet,
    vowelSet,
    pageAll,
    portraitCardH,
    filterBarRef,
    controlsRef,
    topBarRowRef,
    handleFilterBarLayout,
    handleControlsLayout,
    handleTopBarRowLayout,
    compactHeaderRow,
    handleGridBoxLayout,
    topBarH,
    portraitPhone,
    headerPadBottom,
    compactControls,
    paddingH,
    paddingV,
    contentMaxW,
    gap,
    cardRatio,
    gridRatio,
    gapBetweenCols,
    bannerHeight,
    rsy,
    cardColW,
    cardFixedH,
    cardSizes,
    lettersPerRow,
    cellWidth,
    cellHeight,
    cellFont,
    cellRadius,
    hitSlop,
    sparkSize,
    sparkTravel,
    gridPanelPad,
  };
}
