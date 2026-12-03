/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Буква потерялась» (missing-letter), 2026-11-16 - страж чистки шапки:
 * в missing-letter.tsx нет строки-заголовка «Какая буква потерялась»
 * и нет ни одного счётчика (✅ сессия / 🏅 рекорд / ⭐ звёзды / 🔥 серия).
 * Данные в AsyncStorage продолжают писаться (addStars/incrementBestScore),
 * логика серии (награды на 3/5/10) сохранена, диско-фон победы подключён.
 * Файл живёт в components/ (не в app/) - expo-router собирал бы тест
 * из src/app как веб-чанк (грабли game-волны 2026-11-16).
 */
describe('missing-letter: шапка без заголовка и счётчиков (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'missing-letter.tsx'), 'utf8');

  it('заголовок «Какая буква потерялась» удалён (блок A)', () => {
    expect(src).not.toMatch(/Какая буква потерялась/);
    // стили/константы заголовка тоже не остались мёртвыми
    expect(src).not.toMatch(/styles\.hint\b/);
    expect(src).not.toMatch(/hintTextSize|hintH/);
  });

  it('нет эмодзи-счётчиков ✅ / 🏅 / 🔥 нигде в файле (блок B)', () => {
    expect(src).not.toMatch(/✅/);
    expect(src).not.toMatch(/🏅/);
    expect(src).not.toMatch(/🔥/);
  });

  it('счётчик звёзд ⭐ удалён из шапки (⭐⭐⭐ модалки 10 слов не тронут)', () => {
    // был чип `⭐ {stars}` - шаблон-интерполяция после ⭐ не встречается
    expect(src).not.toMatch(/⭐ \{/);
    expect(src).not.toMatch(/\{stars\}/);
    // модалка «Ура! Ты угадал десять слов!» сохранена
    expect(src).toMatch(/⭐⭐⭐/);
  });

  it('мёртвый код счётчиков удалён (state/чтения/стили/константы)', () => {
    expect(src).not.toMatch(/scoreBox|scoreValue/);
    expect(src).not.toMatch(/totalSolved/);
    expect(src).not.toMatch(/setStars|getStars/);
    expect(src).not.toMatch(/getBestScores/);
    expect(src).not.toMatch(/scoreBoxMinW|scoreValueSize/);
  });

  it('запись в AsyncStorage сохранена (UI больше не показывает, ключи не тронуты)', () => {
    expect(src).toMatch(/incrementBestScore\('missingLetters', 1\)/);
    expect(src).toMatch(/addStars\(1\)/);
    expect(src).toMatch(/updateBestScore\('missingStreak'/);
  });

  it('логика серии сохранена: state streak + награды на 3/5/10 (Q5)', () => {
    expect(src).toMatch(/const \[streak, setStreak\] = useState\(0\)/);
    expect(src).toMatch(/newStreak === 3/);
    expect(src).toMatch(/newStreak === 5/);
    expect(src).toMatch(/newStreak === 10/);
  });

  it('диско-фон победы подключён (блок E): общий DiscoBackdrop + токены', () => {
    expect(src).toMatch(/import DiscoBackdrop from '\.\.\/components\/common\/DiscoBackdrop'/);
    expect(src).toMatch(/DISCO_COLORS/);
    expect(src).toMatch(/setDiscoOn\(true\)/);
    expect(src).toMatch(/setDiscoOn\(false\)/);
    expect(src).toMatch(/onDone=\{\(\) => setDiscoOn\(false\)\}/);
  });

  it('рамка картинки прямоугольная (блок D): borderRadius и overflow hidden убраны', () => {
    expect(src).not.toMatch(/borderRadius: r\.s\(r\.isSmall \? 24 : 32\)/);
    expect(src).not.toMatch(/overflow: 'hidden', \/\/ скругляет/);
    // обводка и тень рамки остались
    expect(src).toMatch(/borderColor: frameColor/);
    expect(src).toMatch(/SIZES\.shadowLg/);
  });

  it('декоративные L-уголки удалены (волна 2026-11-17, запрос владельца)', () => {
    expect(src).not.toMatch(/frameCorners/);
    expect(src).not.toMatch(/frameCorner/);
    expect(src).not.toMatch(/cornerInset|cornerLen|cornerW/);
  });

  it('картинка занимает всю внутреннюю область рамки (волна 2026-11-17)', () => {
    // внутренний паддинг рамки убран: рамка = обводка вокруг картинки
    expect(src).not.toMatch(/framePad/);
    expect(src).toMatch(/const emojiSize = frameSize - frameChrome/);
    // свечение за картинкой убрано вместе с паддингом (ему негде быть)
    expect(src).not.toMatch(/frameGlow/);
    expect(src).not.toMatch(/hexToRgba/);
  });

  it('кнопки 💡/⏭ перенесены в центр шапки (волна 2026-11-17)', () => {
    // прежний absolute-контейнер правого края удалён вместе со стилем
    expect(src).not.toMatch(/sideActions/);
    expect(src).not.toMatch(/iconBtnSize|iconEmojiSize/);
    // паттерн game v2: три зоны шапки, кнопки по центру
    expect(src).toMatch(/topZoneCenter/);
    expect(src).toMatch(/topActionsRow/);
    expect(src).toMatch(/accessibilityLabel=\{lang === 'en' \? 'Hint' : 'Подсказка'\}/);
    expect(src).toMatch(/accessibilityLabel=\{lang === 'en' \? 'Skip word' : 'Пропустить слово'\}/);
    // размер = размеру «Назад»/«Музыки» (topBarBtnH 44/52), прежние 56/64 убраны
    expect(src).toMatch(/const headerIconSize = topBarBtnH/);
  });
});
