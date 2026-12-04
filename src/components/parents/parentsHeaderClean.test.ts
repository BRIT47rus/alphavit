/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна parents (ревью 2026-11-17 → фиксы 2026-11-17) - страж шапки и
 * интерактивов родительского экрана настроек:
 *
 * 1. Шапка - общий паттерн 9 экранов: контейнерный прижим padTop 6/10 +
 *    padBottom 6 СНАРУЖИ общих кнопок (paddingVertical в вызовы
 *    BackButton/MusicButton не добавлять - прецедент game v2, memory,
 *    missing-letter, bubbles, zaitsev-cubes, build-sentence, spot-it,
 *    trace-letter, trophies), «Назад» - общий BackButton (не самодельная
 *    текстовая стрелка).
 * 2. Контраст (ревью P2-4): подписи выбранного радио / значения ⭐ /
 *    «Сбросить…» / «Войти» / примера - тёмные пары токенов, не светлые
 *    акценты на белом.
 * 3. A11y (ревью P2-2/P2-3/P2-5): радио-ряды, свитчи, чекбоксы - с ролями,
 *    лейблами и состоянием checked.
 *
 * Файл - ВНЕ src/app/ (expo-router собирает test-файлы как веб-чанки -
 * грабли, на которые наступали 6+ раз).
 */
describe('parents: шапка на общих компонентах + a11y/контраст (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'parents.tsx'), 'utf8');

  it('шапка собирается из общих BackButton и MusicButton (2 вызова: gate + настройки)', () => {
    expect(src).toMatch(/import BackButton from '\.\.\/components\/BackButton'/);
    expect(src).toMatch(/import MusicButton from '\.\.\/components\/MusicButton'/);
    expect((src.match(/<BackButton \/>/g) || []).length).toBe(2);
    expect((src.match(/<MusicButton hideOnPhone \/>/g) || []).length).toBe(2);
    // Самодельной текстовой стрелки «←» в шапке больше нет
    expect(src).not.toMatch(/onPress=\{\(\) => router\.back\(\)\}/);
  });

  it('в вызовах общих кнопок нет paddingVertical (прижим шапки - снаружи)', () => {
    expect(src).not.toMatch(/<BackButton[^>]*paddingVertical/s);
    expect(src).not.toMatch(/<MusicButton[^>]*paddingVertical/s);
  });

  it('шапка имеет контейнерный прижим: padTop 6/10 + кнопка + padBottom 6', () => {
    expect(src).toMatch(/topBarPadTop = r\.s\(isPhone \? 6 : 10\)/);
    expect(src).toMatch(/const topBarBtnH = r\.s\(r\.isSmall \? 44 : 52\)/);
    expect(src).toMatch(/const topBarH = topBarPadTop \+ topBarBtnH \+ r\.s\(6\)/);
    expect(src).toMatch(/paddingTop: topBarPadTop/);
    expect(src).toMatch(/paddingBottom: r\.s\(6\)/);
  });

  it('нет хардкод-hex в parents.tsx (hex только в theme.ts)', () => {
    expect((src.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length).toBe(0);
  });

  it('радиусы карточек/кнопок - через SIZES, не литералы r.s(20)/r.s(16)/r.s(24)', () => {
    expect(src).not.toMatch(/borderRadius: r\.s\(2[04]\)/);
    expect(src).not.toMatch(/borderRadius: r\.s\(16\)/);
    expect(src).toMatch(/borderRadius: SIZES\.radiusLg/); // рамка примера
    expect(src).toMatch(/borderRadius: SIZES\.radiusMd/); // инпут и карточки
    expect(src).toMatch(/borderRadius: SIZES\.radiusXl/); // «Войти»
    expect(src).toMatch(/borderRadius: SIZES\.radiusSm/); // строки-радио
  });

  it('контраст: тёмные пары токенов вместо светлых акцентов (ревью P2-4)', () => {
    // Подписи выбранных радио/чекбоксов: greenTextDark (не success 2.50:1)
    // (APP_THEME.successBg - фон выбранной строки, не текст - остаётся)
    expect(src).not.toMatch(/APP_THEME\.success\b/);
    expect(src).toMatch(/APP_THEME\.greenTextDark/);
    // Значение ⭐: goldTextDark (не starDark 3.25:1 на белой карточке)
    expect(src).toMatch(/color: APP_THEME\.goldTextDark/);
    // «Сбросить…»: redTextDark (не danger 3.82:1)
    expect(src).toMatch(/color: APP_THEME\.redTextDark/);
    // «Войти»: textOnAccent (не surface 2.01:1 на accentGreen)
    expect(src).toMatch(/color: APP_THEME\.textOnAccent/);
    // Пример «a × b»: accentBlueDark (не accentBlue 2.95:1)
    expect(src).toMatch(/color: APP_THEME\.accentBlueDark/);
  });

  it('радио-ряды диапазона: radiogroup + radio + label + checked (P2-2)', () => {
    expect(src).toMatch(/accessibilityRole="radiogroup"/);
    expect(src).toMatch(/accessibilityLabel="Диапазон букв"/);
    expect(src).toMatch(/accessibilityRole="radio"/);
    expect(src).toMatch(/accessibilityLabel=\{`\$\{opt\.label\}\. \$\{opt\.hint\}`\}/);
    expect(src).toMatch(/accessibilityState=\{\{ checked: isSelected \}\}/);
    expect(src).toMatch(/aria-checked=\{isSelected\}/);
  });

  it('свитчи мозаики имеют label и state (P2-3)', () => {
    expect(src).toMatch(/accessibilityLabel="Всегда 2×2"/);
    expect(src).toMatch(/accessibilityLabel="Показывать подложку"/);
    expect(src).toMatch(/accessibilityState=\{\{ checked: settings\.mosaicAlways2x2 \}\}/);
    expect(src).toMatch(/accessibilityState=\{\{ checked: settings\.mosaicShowGhost \}\}/);
  });

  it('чекбоксы слогов: role/label + aria-checked (P2-5)', () => {
    expect(src).toMatch(/accessibilityRole="checkbox"/);
    expect(src).toMatch(/accessibilityLabel=\{SYLLABLE_A11Y\[opt\.value\]\}/);
  });

  it('кнопки «Сбросить…»: role + label + hitSlop тап-зоны (P3-2)', () => {
    expect(src).toMatch(/hitSlop=\{\{ top: 8, bottom: 8, left: 4, right: 4 \}\}/);
    expect(src).toMatch(/accessibilityLabel="Сбросить весь прогресс"/);
    expect(src).toMatch(/accessibilityLabel="Сбросить прогресс мозаики"/);
  });

  it('шрифты не ниже 10 px на телефонах (P2-6), TTS на экране нет', () => {
    expect(src).toMatch(/Math\.max\(10, r\.s\(/);
    // Девятки-минимумы ушли: все три «был 9 px» теперь под Math.max(10, …)
    expect((src.match(/Math\.max\(10, r\.s\(r\.isSmall \? 9/g) || []).length).toBe(3);
    expect(src).not.toMatch(/Speech\.speak\(/);
    expect(src).toMatch(/Speech\.stop\(\)/); // обрыв голоса при выключении озвучки
  });

  it('логика сбросов и настройки не потерялись (рамка волны)', () => {
    expect(src).toMatch(/resetAllProgress\(\)/);
    expect(src).toMatch(/resetMosaicProgress\(\)/);
    expect(src).toMatch(/getStars\(\)/);
    expect(src).toMatch(/playSfx\('toggle'\)/);
    expect(src).toMatch(/Какие буквы показывать в игре «Найди букву»/);
  });
});
