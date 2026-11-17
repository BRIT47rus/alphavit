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
