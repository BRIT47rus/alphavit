/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Кубики Зайцева» - диско при собранном слове (2026-11-17) - страж:
 * в zaitsev-cubes.tsx подключён общий DiscoBackdrop (как в game/missing-letter/
 * spot-it) точно на победе, build-Word-овский WordWinDisco НЕ подключён,
 * существующий праздник не пострадал (CelebrateIcon medal / Confetti /
 * addStars / incrementBestScore на месте).
 * Файл живёт в components/ (не в app/) - expo-router собирал бы тест
 * из src/app как веб-чанк (грабли game-волны 2026-11-16).
 *
 * Примечание: ТЗ волны описывало API «trigger={number}» - у общего компонента
 * такого пропа нет (и менять его запрещено). Подключение - паттерном game/
 * spot-it: boolean-состояние discoOn, снимает себя по onDone.
 */
describe('zaitsev-cubes: диско при собранном слове (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'archive', 'zaitsev-cubes.tsx'), 'utf8');

  it('общий DiscoBackdrop импортирован, WordWinDisco НЕ подключён', () => {
    expect(src).toMatch(/import DiscoBackdrop from '\.\.\/components\/common\/DiscoBackdrop'/);
    expect(src).not.toMatch(/WordWinDisco/);
  });

  it('в JSX присутствует <DiscoBackdrop с colors/bounds/reduceMotion/onDone', () => {
    expect(src).toMatch(/<DiscoBackdrop/);
    expect(src).toMatch(/colors=\{DISCO_COLORS\}/);
    expect(src).toMatch(/bounds=\{\{ width: r\.width, height: r\.height \}\}/);
    expect(src).toMatch(/reduceMotion=\{reduceMotion\}/);
    expect(src).toMatch(/onDone=\{\(\) => setDiscoOn\(false\)\}/);
  });

  it('состояние discoOn объявлено и включается ровно на победе (handleWin)', () => {
    expect(src).toMatch(/const \[discoOn, setDiscoOn\] = useState\(false\)/);
    expect(src).toMatch(/setDiscoOn\(true\)/);
    // инкремент стоит рядом с Confetti-триггером - одно место победы, без дублей
    expect(src).toMatch(/setConfettiTrigger\(\(c\) => c \+ 1\);\s*\n\s*\/\/ Диско-фон победы[\s\S]*?\n\s*setDiscoOn\(true\);/);
  });

  it('cleanup фокуса гасит диско (не «доигрывает» за экраном)', () => {
    expect(src).toMatch(/setDiscoOn\(false\)/);
  });

  it('цвета диско - токены APP_THEME, без hex-литералов', () => {
    expect(src).toMatch(/const DISCO_COLORS = \[/);
    expect(src).toMatch(/APP_THEME\.accentBlue/);
    expect(src).toMatch(/APP_THEME\.accentPurple/);
    expect(src).toMatch(/APP_THEME\.accentGold/);
    expect(src).toMatch(/APP_THEME\.accentGreen/);
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('существующий праздник не тронут: медаль/конфетти/награды/голос на месте', () => {
    expect(src).toMatch(/<CelebrateIcon/);
    expect(src).toMatch(/kind="medal"/);
    expect(src).toMatch(/animate="bounce"/);
    expect(src).toMatch(/<Confetti trigger=\{confettiTrigger\}/);
    expect(src).toMatch(/await addStars\(WIN_STARS\)/);
    expect(src).toMatch(/await incrementBestScore\('zaitsevWords', 1\)/);
    expect(src).toMatch(/playVoiceSequence/);
  });

  it('рендер слоя - до SafeAreaView (первый ребёнок ScreenBackground)', () => {
    expect(src).toMatch(
      /<ScreenBackground preset="zaitsevCubes">\s*\n\s*\{\/\* Диско-фон собранного слова[\s\S]*?\{discoOn && \(/,
    );
  });
});
