/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Нарисуй букву» (draw-letter) A, 2026-11-16 - страж чистки шапки:
 * в draw-letter.tsx нет 🏅 рекорда и ⭐ звёзд, нет state/чтений под них.
 * Данные в AsyncStorage продолжают писаться: incrementBestScore('drawLetters')
 * и addStars(1) за каждую вторую букву - UI больше не показывает.
 */
describe('draw-letter: шапка без рекорда и звёзд (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'draw-letter.tsx'), 'utf8');

  it('нет эмодзи 🏅 и ⭐ в разметке', () => {
    expect(src).not.toMatch(/🏅/);
    expect(src).not.toMatch(/⭐/);
  });

  it('мёртвый код рекорда/звёзд удалён (state, чтения, импорты)', () => {
    expect(src).not.toMatch(/bestCount/);
    expect(src).not.toMatch(/setBestCount/);
    expect(src).not.toMatch(/\bstars\b/);
    expect(src).not.toMatch(/setStars/);
    expect(src).not.toMatch(/getStars/);
    expect(src).not.toMatch(/getBestScores/);
  });

  it('запись в AsyncStorage сохранена (UI больше не показывает)', () => {
    expect(src).toMatch(/incrementBestScore\('drawLetters', 1\)/);
    expect(src).toMatch(/addStars\(1\)/);
  });

  it('процент - компактный ProgressPill сразу после «Назад» (волна B)', () => {
    const back = src.indexOf('<BackButton />');
    const pill = src.indexOf('<ProgressPill');
    const music = src.indexOf('<MusicButton hideOnPhone />');
    expect(back).toBeGreaterThan(-1);
    expect(pill).toBeGreaterThan(back);
    expect(music).toBeGreaterThan(pill);
    expect(src).not.toMatch(/scoreBox/);
  });

  it('холст заезжает под шапку только на телефоне в landscape; шапка пропускает касания (волна C)', () => {
    expect(src).toMatch(/const headerOverlap = r\.isMobilePhone && wide;/);
    expect(src).toMatch(/headerOverlap && \{ marginTop: -topBarH \}/);
    expect(src).toMatch(/pointerEvents="box-none"/);
  });

  it('дискотека на победе - общий DiscoBackdrop первым ребёнком, без накопления (волна D)', () => {
    expect(src).toMatch(/import DiscoBackdrop from '\.\.\/components\/common\/DiscoBackdrop'/);
    expect(src).toMatch(/setDiscoOn\(true\)/);
    expect(src).toMatch(/\{discoOn && \(/);
    const disco = src.indexOf('<DiscoBackdrop');
    const safe = src.indexOf('<SafeAreaView');
    expect(disco).toBeGreaterThan(-1);
    expect(disco).toBeLessThan(safe);
  });

  it('дизайн: тень холста shadowLg, отступ кнопок шапки, пульс шаблона и поп процента (волна E)', () => {
    expect(src).toMatch(/\.\.\.SIZES\.shadowLg/);
    expect(src).toMatch(/topBarPad = r\.s\(6\)/);
    expect(src).toMatch(/paddingVertical: topBarPad/);
    expect(src).toMatch(/percent=\{completed \? 100 : percent\}/);
  });
});
