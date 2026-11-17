/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Собери предложение» (build-sentence), 2026-11-16 — страж чистки шапки:
 * в build-sentence.tsx нет ни одного счётчика шапки (✅ сессия / 🏅 рекорд /
 * ⭐ звёзды / 🔥 серия) и нет полёта звезды к чипу. Данные в AsyncStorage
 * продолжают писаться (addStars/incrementBestScore), комбо-логика ×5 (+1
 * звезда) сохранена, название игры стоит по центру шапки.
 * Файл живёт в components/ (не в app/) — expo-router собирал бы тест
 * из src/app как веб-чанк (грабли game-волны 2026-11-16).
 */
describe('build-sentence: шапка без счётчиков (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'build-sentence.tsx'), 'utf8');

  it('чипы-счётчики удалены: ScoreChip нигде не используется', () => {
    expect(src).not.toMatch(/ScoreChip/);
    expect(src).not.toMatch(/chipsRow|levelUpBadge/);
  });

  it('нет эмодзи-счётчиков ✅ / 🏅 / 🔥 нигде в файле', () => {
    expect(src).not.toMatch(/✅/);
    expect(src).not.toMatch(/🏅/);
    expect(src).not.toMatch(/🔥/);
  });

  it('счётчик звёзд удалён из шапки (победный бейдж «🏆 +2 ⭐» на карточке не тронут)', () => {
    // был чип `⭐ {stars}` — шаблон-интерполяция после ⭐ не встречается
    expect(src).not.toMatch(/⭐ \{/);
    expect(src).not.toMatch(/\{stars\}/);
    // праздник золотого предложения сохранён
    expect(src).toMatch(/🏆 \+2 ⭐/);
  });

  it('мёртвый код счётчиков удалён (state/чтения/стили/константы/ref)', () => {
    expect(src).not.toMatch(/sessionSolved|totalSolved|setStars/);
    expect(src).not.toMatch(/getStars/);
    expect(src).not.toMatch(/starChipRef|starFlying|launchStarFlight/);
    expect(src).not.toMatch(/comboBadge|COMBO_BADGE_MS/);
    expect(src).not.toMatch(/chipMinW|chipValueSize/);
    expect(src).not.toMatch(/flyStar|starStyle/);
    // полёт звезды тянул ассеты через utils — импорты удалены
    expect(src).not.toMatch(/WEATHER_ICONS|pickPrimary/);
    expect(src).not.toMatch(/expo-image/);
  });

  it('запись в AsyncStorage сохранена (UI больше не показывает, ключи не тронуты)', () => {
    expect(src).toMatch(/await addStars\(\(isGolden \? 2 : 1\) \+ bonusStars\)/);
    expect(src).toMatch(/await incrementBestScore\('buildSentences', 1\)/);
    // чтение рекорда осталось: стартовый уровень и страховка прогрессии
    expect(src).toMatch(/getCachedBestScores\(\)/);
    expect(src).toMatch(/getBestScores\(\)/);
  });

  it('комбо-логика серии сохранена (Q2): ×5 = +1 звезда, сброс на ошибке', () => {
    expect(src).toMatch(/comboRef\.current \+= 1/);
    expect(src).toMatch(/comboRef\.current = 0/);
    expect(src).toMatch(/combo === 5/);
    expect(src).toMatch(/bonusStars = 1/);
  });

  it('название игры по центру шапки (Q1): место счётчиков не пустует', () => {
    expect(src).toMatch(/styles\.titleBox/);
    expect(src).toMatch(/Собери предложение\s*\n\s*<\/Text>/);
    expect(src).toMatch(/accessibilityRole="header"/);
  });

  it('кнопки шапки 💡/🔄 на месте с a11y-метками', () => {
    expect(src).toMatch(/accessibilityLabel="Подсказка"/);
    expect(src).toMatch(/accessibilityLabel="Другое предложение"/);
  });

  it('воздух шапки: paddingTop/Bottom в полосе, высота = паддинги + кнопка (блок B)', () => {
    // паттерн memory/game v2: полоса больше не начинается с y=0
    expect(src).toMatch(/const topBarPadTop = r\.s\(isPhone \? 6 : 10\)/);
    expect(src).toMatch(/paddingTop: topBarPadTop/);
    expect(src).toMatch(/paddingBottom: r\.s\(6\)/);
    // самая высокая кнопка шапки (🔄 48/52 raw) вмещается в полосу
    expect(src).toMatch(/topBarBtnH = Math\.max\(r\.s\(r\.isSmall \? 44 : 52\), hintBtnSize, skipSize\)/);
  });
});
