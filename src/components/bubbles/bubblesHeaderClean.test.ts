/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Шарики» (bubbles) A–E, 2026-11-16 - стражи шапки и поля:
 *
 * A - режим «А→Я» (A-Z) удалён полностью (сегмент, порядок букв,
 *     alphabetIndexRef, экспорт ALPHABET_ORDER);
 * B - фильтры «Все»/«Гласные» удалены (state mode, switchMode, BubbleMode,
 *     ветка VOWELS в bubblePhysics);
 * C - кнопка «Малыши» в шапке справа от целевой буквы: переключатель
 *     облегчённого режима (правка владельца 2026-11-17 - индикатор снова
 *     стал кликабельным тогглом);
 * D - воздух в шапке: padTop/padBottom, кнопки «Назад»/«Музыка» не прилепают;
 * E - резерв высоты панели режимов убран из формулы поля.
 *
 * Ключи прогресса (@alphabet_bubbles_collection) не тронуты.
 */
describe('bubbles: режимы и фильтры удалены (страж A + B)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'bubbles.tsx'), 'utf8');
  const physics = fs.readFileSync(
    path.join(__dirname, '..', '..', 'utils', 'bubblePhysics.ts'),
    'utf8',
  );
  const data = fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'bubbles.ts'), 'utf8');

  it('сегменты «А→Я», «Все», «Гласные» удалены из разметки', () => {
    expect(src).not.toMatch(/label: 'Все'/);
    expect(src).not.toMatch(/label: 'Гласные'/);
    expect(src).not.toMatch(/label: 'А→Я'/);
    // панель режимов (ряд кнопок внизу экрана) удалена - осталась кнопка в шапке
    expect(src).not.toMatch(/styles\.modeBar/);
    expect(src).not.toMatch(/styles\.modeButton/);
  });

  it('мёртвый код режимов удалён (state mode, BubbleMode, порядок букв)', () => {
    expect(src).not.toMatch(/const \[mode, setMode\]/);
    expect(src).not.toMatch(/modeRef/);
    expect(src).not.toMatch(/switchMode/);
    expect(src).not.toMatch(/BubbleMode/);
    expect(src).not.toMatch(/alphabetIndexRef/);
    expect(data).not.toMatch(/ALPHABET_ORDER/);
    expect(physics).not.toMatch(/BubbleMode/);
    expect(physics).not.toMatch(/VOWELS/);
  });

  it('набор букв - полный алфавит (33 буквы) для задания и обманщиков', () => {
    expect(physics).toMatch(/import \{ alphabetFor \} from '\.\.\/data\/alphabetByLang'/);
    expect(physics).not.toMatch(/mode === 'vowels'/);
  });

  it('ключи прогресса не тронуты', () => {
    expect(src).toMatch(/COLLECTION_KEY = '@alphabet_bubbles_collection'/);
  });
});

describe('bubbles: кнопка «Малыши» в шапке (страж C, правка владельца 2026-11-17)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'bubbles.tsx'), 'utf8');

  it('кнопка-переключатель: accessibilityRole button, onPress toggleToddler, selected-состояние', () => {
    expect(src).toMatch(/styles\.modeBadge/);
    expect(src).toMatch(/onPress=\{toggleToddler\}/);
    expect(src).toMatch(/accessibilityRole="button"/);
    expect(src).toMatch(/accessibilityLabel=\{toddler \? 'Режим малышей включён' : 'Режим малышей выключен'\}/);
    expect(src).toMatch(/accessibilityState=\{\{ selected: toddler \}\}/);
    // тап-зона ≥ 44 даже на маленьких ролях
    expect(src).toMatch(/height: Math\.max\(44, topBarBtnH\)/);
  });

  it('кнопка в одном ряду с целевой буквой (внутри headerTask), справа от неё', () => {
    const row = src.match(/headerTask[\s\S]{0,2400}/)?.[0] ?? '';
    const letter = row.indexOf('headerLetterBox');
    const badge = row.indexOf('styles.modeBadge');
    expect(letter).toBeGreaterThan(-1);
    expect(badge).toBeGreaterThan(letter);
  });

  it('портрет: ряд задания - отдельная строка под шапкой (в потоке, не абсолютно), на ландшафте - в шапке', () => {
    expect(src).toMatch(/const portraitPhone = r\.isMobilePhone && r\.height > r\.width/);
    expect(src).toMatch(/\{!portraitPhone && taskRowNode\}/);
    expect(src).toMatch(/\{portraitPhone && taskRowNode\}/);
    expect(src).toMatch(/headerTaskFlow: \{\s*position: 'relative'/);
  });

  it('облегчённый режим только при клике (по умолчанию - полный объём игры)', () => {
    expect(src).toMatch(/const \[toddler, setToddler\] = useState\(false\)/);
    expect(src).toMatch(/const TODDLER_KEY = '@alphabet_bubbles_toddler'/);
    expect(src).toMatch(/saveJson\(TODDLER_KEY, next\)/);
    expect(src).toMatch(/const TODDLER_COUNT = 4/);
    expect(src).toMatch(/const TODDLER_SIZE_SCALE = 1\.15/);
    // исходные ветки оригинала возвращены; Android-объём (2026-12-10):
    // один шарик меньше в обычном режиме (решение владельца, натив-only)
    expect(src).toMatch(
      /const androidCountTrim = Platform\.OS === 'android' && !toddler \? 1 : 0/,
    );
    expect(src).toMatch(
      /const baseCount = toddler\s*\?\s*TODDLER_COUNT\s*: r\.isSmall\s*\?\s*7\s*: r\.isTablet\s*\?\s*14 - androidCountTrim\s*: 10 - androidCountTrim/,
    );
    expect(src).toMatch(/allowEnemy: !toddler/);
    expect(src).toMatch(/allowLightning: !toddler/);
    expect(src).toMatch(/const count = cfg\.toddler \? cfg\.baseCount : cfg\.baseCount \+ \(levelRef\.current - 1\) \* 2/);
  });

  it('стиль состояний - тёплые токены и SIZES (вкл) / стеклянная (выкл)', () => {
    expect(src).toMatch(/modeBadgeActive: \{[\s\S]*?backgroundColor: APP_THEME\.accentYellow/);
    expect(src).toMatch(/modeBadgeActive: \{[\s\S]*?borderColor: APP_THEME\.accentGold/);
    expect(src).toMatch(/modeBadgeIdle: \{[\s\S]*?backgroundColor: APP_THEME\.glassLight/);
    expect(src).toMatch(/modeBadge: \{[\s\S]*?borderRadius: SIZES\.radiusMd/);
    expect(src).toMatch(/modeBadge: \{[\s\S]*?paddingHorizontal: SIZES\.paddingMd/);
  });
});

describe('bubbles: воздух в шапке и высота поля (страж D + E)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'bubbles.tsx'), 'utf8');
  const backButton = fs.readFileSync(
    path.join(__dirname, '..', '..', 'components', 'BackButton.tsx'),
    'utf8',
  );
  const musicButton = fs.readFileSync(
    path.join(__dirname, '..', '..', 'components', 'MusicButton.tsx'),
    'utf8',
  );

  it('topBar с padTop/padBottom: высота = воздух + кнопка + воздух', () => {
    expect(src).toMatch(/const topBarPadTop = r\.s\(isPhone \? 6 : 10\)/);
    expect(src).toMatch(/const topBarH = topBarPadTop \+ topBarBtnH \+ r\.s\(6\)/);
    expect(src).toMatch(/paddingTop: topBarPadTop/);
    expect(src).toMatch(/paddingBottom: r\.s\(6\)/);
  });

  it('общие BackButton/MusicButton центрированы и ≥ 44 (не тронуты, страж от регресса)', () => {
    expect(backButton).toMatch(/justifyContent: 'center'/);
    expect(backButton).toMatch(/alignItems: 'center'/);
    expect(musicButton).toMatch(/justifyContent: 'center'/);
    expect(musicButton).toMatch(/alignItems: 'center'/);
    expect(musicButton).toMatch(/const MIN_TAP = 44/);
  });

  it('резерв панели режимов убран из формулы высоты поля', () => {
    expect(src).not.toMatch(/modeBarH/);
    expect(src).toMatch(/const fieldH = measuredFieldH \|\| Math\.max\(160, r\.height - topBarH - taskRowH - bannerHeight - rsyAreaH\)/);
    // поле - flex:1 и без потолка высоты
    expect(src).toMatch(/field: \{ flex: 1, overflow: 'hidden' \}/);
    expect(src).not.toMatch(/field[\s\S]{0,60}maxHeight/);
  });
});
