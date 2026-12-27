/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Кубики Зайцева» (zaitsev-cubes), 2026-11-16 - страж чистки шапки:
 * в шапке нет трёх счётчиков (⭐ звёзды / ✅ слов за игру / 🏅 всего прочитано)
 * и нет чипа-компонента ScoreChip. Данные в AsyncStorage продолжают писаться
 * (addStars/incrementBestScore('zaitsevWords')), золотой бейдж 🏆
 * (CelebrateIcon medal bounce - праздник, НЕ счётчик) не тронут,
 * кнопки «Назад»/«Музыка» - общие компоненты с воздухом в шапке.
 * Файл живёт в components/ (не в app/) - expo-router собирал бы тест
 * из src/app как веб-чанк (грабли game-волны 2026-11-16).
 */
describe('zaitsev-cubes: шапка без счётчиков (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'archive', 'zaitsev-cubes.tsx'), 'utf8');

  it('нет эмодзи-счётчиков ✅ / 🏅 нигде в файле (блок A)', () => {
    expect(src).not.toMatch(/✅/);
    expect(src).not.toMatch(/🏅/);
  });

  it('⭐ остался только в награде модалки победы, не в шапке', () => {
    // награда «+1 ⭐» на карточке победы - не счётчик шапки, не тронута
    expect(src).toMatch(/\+\{WIN_STARS\} ⭐/);
    // чипа «⭐ {stars}» больше нет
    expect(src).not.toMatch(/⭐.*\{stars\}/);
  });

  it('компонент ScoreChip и стили чипов удалены', () => {
    expect(src).not.toMatch(/<ScoreChip/);
    expect(src).not.toMatch(/function ScoreChip/);
    expect(src).not.toMatch(/styles\.chip\b/);
    expect(src).not.toMatch(/chipsRow|chipEmoji|chipValue/);
    expect(src).not.toMatch(/chipMinW|chipValueSize/);
  });

  it('мёртвый код счётчиков удалён (state/чтения storage для шапки)', () => {
    expect(src).not.toMatch(/\{stars\}|setStars|getStars/);
    expect(src).not.toMatch(/getBestScores/);
    expect(src).not.toMatch(/sessionCount|setSessionCount/);
    expect(src).not.toMatch(/totalRead|setTotalRead/);
  });

  it('запись в AsyncStorage сохранена (UI больше не показывает, ключи не тронуты)', () => {
    expect(src).toMatch(/await addStars\(WIN_STARS\)/);
    expect(src).toMatch(/await incrementBestScore\('zaitsevWords', 1\)/);
  });

  it('золотой бейдж 🏆 НЕ удалён - это праздник (CelebrateIcon medal bounce), не счётчик', () => {
    expect(src).toMatch(/golden && \(/);
    expect(src).toMatch(/styles\.goldTrophy/);
    expect(src).toMatch(/kind="medal"/);
    expect(src).toMatch(/animate="bounce"/);
    expect(src).toMatch(/<CelebrateIcon/);
  });

  it('серия промахов (wrongStreak) сохранена как логика маскота, UI-бейджа не было', () => {
    expect(src).toMatch(/wrongStreakRef/);
  });

  it('шапка: «Назад» · 💡/🔄/музыка справа (headerButtons), центр пуст', () => {
    expect(src).toMatch(/<BackButton \/>/);
    expect(src).toMatch(/styles\.headerButtons/);
    expect(src).toMatch(/<MusicButton hideOnPhone \/>/);
    // название из шапки удалено (решение владельца, как в build-word v3/B):
    // ни JSX-литерала названия, ни заголовочной роли, ни titleBox/стилей
    // (имя игры в докблоке/комментариях файла - валидно, охраняем только UI)
    expect(src).not.toMatch(/'Кубики/);
    expect(src).not.toMatch(/accessibilityRole="header"/);
    expect(src).not.toMatch(/titleBox|styles\.title\b/);
    // 💡/🔄 на месте, a11y-метки сохранены
    expect(src).toMatch(/accessibilityLabel="Подсказка - какой кубик куда"/);
    expect(src).toMatch(/accessibilityLabel="Другое слово"/);
    // кнопки - общие компоненты, не inline-копии
    expect(src).toMatch(/import BackButton from '\.\.\/components\/BackButton'/);
    expect(src).toMatch(/import MusicButton from '\.\.\/components\/MusicButton'/);
  });

  it('воздух в шапке (блок B): паддинги контейнера, высота фиксированная', () => {
    expect(src).toMatch(/const topBarPadTop = r\.s\(isPhone \? 6 : 10\)/);
    expect(src).toMatch(/const topBarH = topBarPadTop \+ topBarBtnH \+ r\.s\(6\)/);
    expect(src).toMatch(/paddingTop: topBarPadTop/);
    expect(src).toMatch(/paddingBottom: r\.s\(6\)/);
    // эмодзи 💡/🔄 с lineHeight ≥ fontSize (не прилипает к границе кнопки)
    expect(src).toMatch(/lineHeight: headerIconSize \* 1\.1/);
  });
});
