/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Рисовалка» wave2 (trace-letter) 2026-11-16 - стражи:
 * A - на экране нет маскота (его здесь никогда и не было: компонент Mascot
 *     живёт в build-word/build-sentence/memory/zaitsev-cubes/drawLetter);
 * B - кнопки 🗑️ «Очистить холст» нет, но механика остаётся проходимой:
 *     ластик 🧽 стирает касанием, ↩️ отменяет штрих, ✏️ и смена задания
 *     сбрасывают холст.
 * Запись прогресса (addStars/incrementBestScore) не тронута.
 */
describe('trace-letter wave2: нет маскота, нет корзины (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'trace-letter.tsx'), 'utf8');

  it('A: маскота на экране нет (компонент, эмодзи-позы)', () => {
    expect(src).not.toMatch(/Mascot/);
    // позы маскота из Mascot.tsx
    expect(src).not.toMatch(/🐱|😸|😿|🙀|😻|🤔/);
  });

  it('B: кнопки 🗑️ «Очистить холст» нет (разметка, handler, метка)', () => {
    expect(src).not.toMatch(/🗑️/);
    expect(src).not.toMatch(/handleClear/);
    expect(src).not.toMatch(/Очистить холст/);
  });

  it('B: механика проходима без корзины - ластик, отмена, свободный режим', () => {
    expect(src).toMatch(/setEraserOn/); // ластик 🧽 - стирает касанием
    expect(src).toMatch(/handleUndo/); // ↩️ - отмена последнего действия
    expect(src).toMatch(/setFreeDraw/); // ✏️ - сброс штрихов / свободное рисование
  });

  it('запись в AsyncStorage сохранена (звёзды и рекорд пишутся как раньше)', () => {
    expect(src).toMatch(/void addStars\(1\)/);
    expect(src).toMatch(/void incrementBestScore\('traceLetters', 1\)/);
  });

  it('C: шапка сгруппирована - «Назад» слева, 🔄 перед MusicButton справа', () => {
    const back = src.indexOf('<BackButton />');
    const skip = src.indexOf('Другое задание - пропустить это');
    const music = src.indexOf('<MusicButton hideOnPhone />');
    expect(back).toBeGreaterThan(-1);
    expect(skip).toBeGreaterThan(back);
    expect(music).toBeGreaterThan(skip);
  });

  it('E: воздух в шапке - topBarH = padTop + кнопка + padBottom (не прилепают к краю)', () => {
    expect(src).toMatch(/const topBarPadTop = r\.s\(/);
    expect(src).toMatch(/const topBarBtnH = r\.s\(r\.isSmall \? 44 : 52\)/);
    expect(src).toMatch(/const topBarH = topBarPadTop \+ topBarBtnH \+ r\.s\(6\)/);
    expect(src).toMatch(/paddingTop: topBarPadTop/);
    expect(src).toMatch(/paddingBottom: r\.s\(6\)/);
  });

  it('D: холст заезжает под шапку только на телефоне в landscape; шапка пропускает касания', () => {
    expect(src).toMatch(/const headerOverlap = r\.isMobilePhone && r\.isLandscape;/);
    expect(src).toMatch(/marginTop: headerOverlap \? -topBarH : 0/);
    expect(src).toMatch(/pointerEvents=\{headerOverlap \? 'box-none' : 'auto'\}/);
    expect(src).toMatch(/zIndex: headerOverlap \? 10 : undefined/);
    expect(src).toMatch(/pointerEvents="none"/); // пустой центр шапки
    expect(src).toMatch(/paddingTop: overlapTop/); // колонки ниже кнопок шапки
  });
});
