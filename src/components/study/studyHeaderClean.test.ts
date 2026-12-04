/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна portrait-layout 3B.1 (2026-11-17): study на портрете телефона.
 * A. Шапка в 2 строки: «Назад / Стих / Повторить / Музыка 44» + фильтр.
 * B. Карточка сверху, сетка букв по всей ширине; пагинатор - условный рендер.
 * Ландшафт/десктоп - прежняя разметка (гейт portraitPhone).
 */
const study = fs.readFileSync(path.join(__dirname, '../../app/study.tsx'), 'utf8');
const hook = fs.readFileSync(path.join(__dirname, '../../hooks/useStudyGrid.ts'), 'utf8');

describe('study: шапка портрета (3B.1)', () => {
  it('портрет-гейт: isMobilePhone && высота > ширины', () => {
    expect(hook).toMatch(/const portraitPhone = r\.isMobilePhone && r\.height > r\.width/);
  });

  it('высота шапки на портрете: padTop + 44 + gap + фильтр + padBottom', () => {
    expect(hook).toMatch(/portraitPhone\s*\n?\s*\? r\.s\(6\) \+ MIN_TAP \+ r\.s\(4\) \+ filterBarH \+ r\.s\(6\)/);
  });

  it('MusicButton на портрете - size={44} (стража-литерала у study нет)', () => {
    expect(study).toMatch(/<MusicButton hideOnPhone size=\{44\} \/>/);
  });

  it('«Стих» и «Повторить» на портрете - icon-only (iconOnly, a11y-подписи сохранены); EN: «Poem» скрыт', () => {
    const block = study.slice(study.indexOf('portraitPhone ? ('), study.indexOf(') : ('));
    expect((block.match(/iconOnly/g) || []).length).toBeGreaterThanOrEqual(2);
    // EN: стихов нет (RHYMES - только RU-буквы, как в en-game): кнопка
    // «Poem» не выводится - иначе тап молчит.
    expect(block).toMatch(/\{lang === 'ru' && \(/);
    expect(block).toMatch(/accessibilityLabel="Стих"/);
    expect(block).toMatch(/accessibilityLabel=\{lang === 'en' \? 'Repeat word' : 'Повторить слово'\}/);
  });

  it('старая одностроковая шапка - ветка !portrait (ландшафт/десктоп не тронуты)', () => {
    expect(study).toMatch(/\) : \(\s*\n\s*<View\s*\n\s*style=\{\[\s*\n?\s*styles\.topBar/);
  });
});

describe('study: раскладка портрета (3B.1)', () => {
  it('карточка сверху: высота 30% контента, clamp 140..200 (r.s)', () => {
    expect(hook).toMatch(/Math\.min\(\s*r\.s\(200\),\s*Math\.max\(r\.s\(140\)/);
  });

  it('карточка на портрете - полная ширина, колонка контента', () => {
    expect(study).toMatch(/portraitPhone\s*\n?\s*\? \{ width: '100%', height: portraitCardH/);
    expect(study).toMatch(/portraitPhone && \{ flexDirection: 'column' \}/);
  });

  it('все буквы без пагинатора - только если клетка ≥ MIN_TAP (44)', () => {
    expect(hook).toMatch(/import \{ MIN_TAP \} from '\.\.\/utils\/studyHelpers'/);
    expect(hook).toMatch(/const pageAll = portraitPhone && fitAllSize >= MIN_TAP/);
  });

  it('пагинатор - условный рендер, не display:none', () => {
    expect(study).toMatch(/\{paginateGrid && !pageAll && \(/);
    expect(study).not.toMatch(/display: ?['"]none['"]/);
  });

  it('сетка рисуется по shownAlphabet (все буквы или страница)', () => {
    expect(study).toMatch(/shownAlphabet\.map\(/);
  });

  it('страница на портрете - по клеткам 44 (cols × rows), не константа 10', () => {
    expect(hook).toMatch(/const portraitPageSize =/);
    expect(hook).toMatch(/const pageSize = portraitPhone \? portraitPageSize : GRID_PAGE_SIZE/);
    expect(hook).toMatch(/const cellW = \(areaW - \(portraitPhone \? perRow - 1 : perRow\) \* gap\) \/ perRow/);
  });

  it('ячейка на портрете - не меньше 44 (потолок 56)', () => {
    expect(hook).toMatch(/const maxCellSize = portraitPhone \? 56 :/);
  });
});

describe('study: не откатили (3B.1)', () => {
  it('подсказка 👇, модалка стиха и ⭐-бейдж - на месте', () => {
    expect(study).toMatch(/FirstUseHint|useLetterHint/);
    expect(study).toMatch(/Стих/);
    expect(study).toMatch(/studied\.has\(letter\)/);
  });

  it('«Показать все» не восстановлено (решение владельца 2026-11-12)', () => {
    expect(study).not.toMatch(/Показать все/);
  });
});
