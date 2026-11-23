/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Найди и покажи» (spot-it) A, 2026-11-17 — страж чистки шапки:
 * в шапке spot-it.tsx нет рекорда (🏅/bestRounds) и звёзд (⭐-чипа/state
 * stars), чтения getStars/getBestScores удалены. Данные в AsyncStorage
 * продолжают писаться: addStars(totalStars) и
 * incrementBestScore('spotItRounds') — ключи не тронуты.
 * Счётчик прогресса раунда ✅ M/N — оставлен (решение владельца).
 * Баннер победы «Молодец! +N ⭐» — отдельный UI, не шапка (не трогать).
 */
describe('spot-it: шапка без рекорда и звёзд (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'spot-it.tsx'), 'utf8');

  it('нет рекорда 🏅 нигде в файле', () => {
    expect(src).not.toMatch(/🏅/);
  });

  it('мёртвый код счётчиков удалён (state/чтения)', () => {
    expect(src).not.toMatch(/bestRounds/);
    expect(src).not.toMatch(/const \[stars/);
    expect(src).not.toMatch(/setStars\(/);
    expect(src).not.toMatch(/getStars/);
    expect(src).not.toMatch(/getBestScores/);
  });

  it('счётчик прогресса раунда ✅ M/N оставлен (не рекорд и не звёзды)', () => {
    expect(src).toMatch(/✅ \{foundIds\.size\}\/\{round\.targetCount\}/);
  });

  it('запись в AsyncStorage сохранена (UI больше не показывает, ключи не тронуты)', () => {
    expect(src).toMatch(/addStars\(totalStars\)/);
    expect(src).toMatch(/incrementBestScore\('spotItRounds', 1\)/);
  });

  it('баннер победы «Молодец! +N ⭐» остался (отдельный UI, не шапка)', () => {
    expect(src).toMatch(/Молодец! \+\$\{totalStars\} ⭐/);
  });
});

describe('spot-it: бейдж-буква вместо текста задания (страж, блок B)', () => {
  const src = fs.readFileSync(path.join(__dirname, 'SpotTaskBar.tsx'), 'utf8');

  it('текст «Найди картинку на» удалён из визуала (остался только в a11y-метке)', () => {
    // Визуальный Text с фразой удалён — фраза живёт только в
    // accessibilityLabel бейджа.
    expect(src).toMatch(/accessibilityLabel=\{`Найди картинку на букву \$\{letter\}`\}/);
    expect(src).not.toMatch(/Найди картинку на букву\{'\s*'\}/);
    expect(src).not.toMatch(/styles\.task\b/);
  });

  it('бейдж: тёплый токен фона, закругление SIZES, крупная жирная буква', () => {
    expect(src).toMatch(/backgroundColor: APP_THEME\.accentYellow/);
    expect(src).toMatch(/borderRadius: SIZES\.radiusMd/);
    expect(src).toMatch(/fontWeight: 'bold'/);
    expect(src).toMatch(/isPhoneLike \? 32 : 44/);
  });

  it('токены letterHighlightWarm/sloganWarm больше не используются в бейдже', () => {
    expect(src).not.toMatch(/letterHighlightWarm/);
    expect(src).not.toMatch(/sloganWarm/);
  });
});

describe('spot-it: праздник верного тапа — дискотека + эмодзи-взрыв (страж, блок E)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'spot-it.tsx'), 'utf8');

  it('DiscoBackdrop (общий, components/common) + WordWinBurst подключены', () => {
    expect(src).toMatch(/import DiscoBackdrop from '\.\.\/components\/common\/DiscoBackdrop'/);
    expect(src).toMatch(/import WordWinBurst from '\.\.\/components\/buildWord\/WordWinBurst'/);
    expect(src).toMatch(/DISCO_COLORS/);
  });

  it('праздник на каждый верный тап (Q6): setDiscoOn(true) в ветке isTarget', () => {
    expect(src).toMatch(/setDiscoOn\(true\)/);
    expect(src).toMatch(/showBurst\(object\)/);
  });

  it('неправильный тап — без дискотеки (shake/звук как были)', () => {
    // Диско включается только на верный тап: setDiscoOn(true) встречается в
    // файле ровно один раз (в isTarget-ветке); выключение — onDone/cleanup.
    expect(src.match(/setDiscoOn\(true\)/g)).toHaveLength(1);
  });

  it('cleanup фокуса гасит диско и burst', () => {
    expect(src).toMatch(/setDiscoOn\(false\)/);
    expect(src).toMatch(/setBurst\(null\)/);
  });
});
