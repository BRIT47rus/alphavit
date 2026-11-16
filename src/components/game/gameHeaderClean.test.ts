/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Найди букву» (game) A, 2026-11-16 — страж чистки шапки:
 * в game.tsx нет ни одного счётчика (✅ сессия / огонёк серии / 🏅 рекорд)
 * и ни одного вхождения подсказки «Нажми на правильную букву».
 * Данные в AsyncStorage продолжают писаться: updateBestScore('gameStreak')
 * и addStars(1) за веху серии 10 — UI больше не показывает, ключи не тронуты.
 * Логика серии (streak, звезда за 10-ю подряд) сохранена.
 */
describe('game: шапка без счётчиков и текстовой подсказки (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'game.tsx'), 'utf8');

  it('нет эмодзи-счётчиков ✅ / огонька / рекорда нигде в файле', () => {
    expect(src).not.toMatch(/✅/);
    expect(src).not.toMatch(/🔥/);
    expect(src).not.toMatch(/🏅/);
  });

  it('нет текста подсказки «Нажми на правильную букву»', () => {
    expect(src).not.toMatch(/Нажми на правильную букву/);
  });

  it('иконка-вопрос с a11y-подписью на месте (замена подсказки, Q2)', () => {
    expect(src).toMatch(/accessibilityLabel="Нажми на букву, которая подходит"/);
    expect(src).toMatch(/accessibilityRole="text"/);
  });

  it('название игры по центру шапки осталось (Q1)', () => {
    expect(src).toMatch(/titleZone/);
    expect(src).toMatch(/Найди букву/);
  });

  it('мёртвый код счётчиков удалён (state/chips/чтения)', () => {
    expect(src).not.toMatch(/scoreBox/);
    expect(src).not.toMatch(/scoreValue/);
    expect(src).not.toMatch(/bestStreak/);
    expect(src).not.toMatch(/seriesBestBaseRef/);
    expect(src).not.toMatch(/isOnRecord/);
    expect(src).not.toMatch(/getBestScores/);
    expect(src).not.toMatch(/setScore/);
  });

  it('запись в AsyncStorage сохранена (UI больше не показывает, ключи не тронуты)', () => {
    expect(src).toMatch(/updateBestScore\('gameStreak'/);
    expect(src).toMatch(/addStars\(1\)/);
  });

  it('логика серии для бонуса «звезда за 10-ю подряд» сохранена (Q3)', () => {
    expect(src).toMatch(/newStreak === 10/);
    expect(src).toMatch(/const \[streak, setStreak\] = useState\(0\)/);
  });

  it('диско-фон победы подключён (волна B)', () => {
    expect(src).toMatch(/DiscoBackdrop/);
    expect(src).toMatch(/DISCO_COLORS/);
  });
});
