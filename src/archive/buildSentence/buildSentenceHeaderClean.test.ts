/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Собери предложение» (build-sentence), 2026-11-16 - страж чистки шапки:
 * в build-sentence.tsx нет ни одного счётчика шапки (✅ сессия / 🏅 рекорд /
 * ⭐ звёзды / 🔥 серия) и нет полёта звезды к чипу. Данные в AsyncStorage
 * продолжают писаться (addStars/incrementBestScore), комбо-логика ×5 (+1
 * звезда) сохранена, название игры стоит по центру шапки.
 * Файл живёт в components/ (не в app/) - expo-router собирал бы тест
 * из src/app как веб-чанк (грабли game-волны 2026-11-16).
 */
describe('build-sentence: шапка без счётчиков (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'archive', 'build-sentence.tsx'), 'utf8');

  it('чипы-счётчики удалены: ScoreChip нигде не используется', () => {
    expect(src).not.toMatch(/ScoreChip/);
    expect(src).not.toMatch(/chipsRow|levelUpBadge/);
  });

  it('нет эмодзи-счётчиков ✅ / 🏅 / 🔥 нигде в файле', () => {
    expect(src).not.toMatch(/✅/);
    expect(src).not.toMatch(/🏅/);
    expect(src).not.toMatch(/🔥/);
  });

  it('счётчик звёзд удалён из шапки (⭐⭐⭐ модалки не тронуты)', () => {
    // был чип `⭐ {stars}` - шаблон-интерполяция после ⭐ не встречается
    expect(src).not.toMatch(/⭐ \{/);
    expect(src).not.toMatch(/\{stars\}/);
  });

  it('медаль и бейдж золотого предложения удалены (волна v2, блок A)', () => {
    // в build-sentence.tsx: бейдж «🏆 +2 ⭐» над карточкой
    expect(src).not.toMatch(/goldenBadge|goldBadge|goldEnter|goldStyle/);
    expect(src).not.toMatch(/🏆/);
    // в SentenceCard: CelebrateIcon kind="medal" + стиль goldTrophy + useResponsive
    const cardSrc = fs.readFileSync(path.join(__dirname, 'SentenceCard.tsx'), 'utf8');
    expect(cardSrc).not.toMatch(/CelebrateIcon/);
    expect(cardSrc).not.toMatch(/kind="medal"/);
    expect(cardSrc).not.toMatch(/goldTrophy/);
    expect(cardSrc).not.toMatch(/useResponsive/);
    // золотость живёт: «дышащая» рамка + бонус +2 в storage сохранены
    expect(cardSrc).toMatch(/goldBorderOverlay/);
    expect(cardSrc).toMatch(/golden &&/);
    expect(src).toMatch(/currentIsGolden/);
    expect(src).toMatch(/isGolden \? 2 : 1/);
  });

  it('мёртвый код счётчиков удалён (state/чтения/стили/константы/ref)', () => {
    expect(src).not.toMatch(/sessionSolved|totalSolved|setStars/);
    expect(src).not.toMatch(/getStars/);
    expect(src).not.toMatch(/starChipRef|starFlying|launchStarFlight/);
    expect(src).not.toMatch(/comboBadge|COMBO_BADGE_MS/);
    expect(src).not.toMatch(/chipMinW|chipValueSize/);
    expect(src).not.toMatch(/flyStar|starStyle/);
    // полёт звезды тянул ассеты через utils - импорты удалены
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

  it('название по центру шапки удалено (волна v2, блок B): центр пуст, кнопки справа', () => {
    expect(src).not.toMatch(/titleBox|titleText|GAME_TITLE|BUILD_SENTENCE_TITLE/);
    expect(src).not.toMatch(/Собери предложение\s*\n\s*<\/Text>/);
    // распорка держит 💡/🔄+Музыку справа (паттерн trace-letter)
    expect(src).toMatch(/styles\.headerSpacer/);
  });

  it('подсказка «Собери предложение…» под шапкой удалена (волна v2, блок C)', () => {
    // визуальный текст и его D3-механика скрытия удалены целиком
    expect(src).not.toMatch(/Собери предложение: тапай/);
    expect(src).not.toMatch(/showCaption|captionSpaceH|styles\.caption/);
    // высота видео-бокса считает computeVideoBoxH (layout-v2, блок B):
    // РСЯ-полоса (rsyAreaH) и баннер вычтены из бюджета (bottomBarsH) -
    // этап C волны 2026-11-18, формула cardSpaceH заменена модулем раскладки
    expect(src).toMatch(/computeVideoBoxH\(/);
    expect(src).toMatch(/rsyAreaH/);
    // озвучка задания при старте раунда сохранена (actions/soberipredlozhenie)
    expect(src).toMatch(/playActionSound\('soberipredlozhenie'\)/);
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
