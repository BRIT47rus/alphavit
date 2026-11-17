/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна «Шарики» (bubbles) A–E, 2026-11-16 — стражи шапки и поля:
 *
 * A — режим «А→Я» (A-Z) удалён полностью (сегмент, порядок букв,
 *     alphabetIndexRef, экспорт ALPHABET_ORDER);
 * B — фильтры «Все»/«Гласные» удалены (state mode, switchMode, BubbleMode,
 *     ветка VOWELS в bubblePhysics);
 * C — режим «Малыши» — единственный, включён всегда; в шапке показан
 *     бейджем-индикатором (не кнопкой) справа от целевой буквы;
 * D — воздух в шапке: padTop/padBottom, кнопки «Назад»/«Музыка» не прилепают;
 * E — резерв высоты панели режимов убран из формулы поля.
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
    // кнопка-переключатель режима (низ экрана) тоже удалена
    expect(src).not.toMatch(/toggleToddler/);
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

  it('набор букв — полный алфавит (33 буквы) для задания и обманщиков', () => {
    expect(physics).toMatch(/import \{ ALPHABET \} from '\.\.\/data\/alphabet'/);
    expect(physics).not.toMatch(/mode === 'vowels'/);
  });

  it('ключи прогресса не тронуты', () => {
    expect(src).toMatch(/COLLECTION_KEY = '@alphabet_bubbles_collection'/);
  });
});

describe('bubbles: бейдж «Малыши» в шапке (страж C)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'bubbles.tsx'), 'utf8');

  it('бейдж — индикатор: accessibilityRole text, метка «Режим Малыши», не кнопка', () => {
    expect(src).toMatch(/styles\.modeBadge/);
    expect(src).toMatch(/accessibilityRole="text"/);
    expect(src).toMatch(/accessibilityLabel="Режим Малыши"/);
    // у бейджа нет onPress / Touchable — не кликается
    expect(src.match(/modeBadge[\s\S]{0,700}/)?.[0] ?? '').not.toMatch(/onPress/);
  });

  it('бейдж в одном ряду с целевой буквой (внутри headerTask), справа от неё', () => {
    const row = src.match(/headerTask[\s\S]{0,2400}/)?.[0] ?? '';
    const letter = row.indexOf('headerLetterBox');
    const badge = row.indexOf('styles.modeBadge');
    expect(letter).toBeGreaterThan(-1);
    expect(badge).toBeGreaterThan(letter);
  });

  it('режим «Малыши» включён всегда (отдельной настройки больше нет)', () => {
    expect(src).not.toMatch(/TODDLER_KEY/);
    expect(src).toMatch(/const TODDLER_COUNT = 4/);
    expect(src).toMatch(/const TODDLER_SIZE_SCALE = 1\.15/);
    expect(src).toMatch(/const baseCount = TODDLER_COUNT/);
    // враги и молния в «Малыши» выключены, как раньше
    expect(src).toMatch(/allowEnemy: false/);
    expect(src).toMatch(/allowLightning: false/);
  });

  it('стиль бейджа — тёплые токены и SIZES', () => {
    expect(src).toMatch(/modeBadge: \{[\s\S]*?backgroundColor: APP_THEME\.accentYellow/);
    expect(src).toMatch(/modeBadge: \{[\s\S]*?borderColor: APP_THEME\.accentGold/);
    expect(src).toMatch(/modeBadge: \{[\s\S]*?borderRadius: SIZES\.radiusMd/);
    expect(src).toMatch(/modeBadge: \{[\s\S]*?paddingHorizontal: SIZES\.paddingSm/);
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
    expect(src).toMatch(/const fieldH = measuredFieldH \|\| Math\.max\(160, r\.height - topBarH - bannerHeight\)/);
    // поле — flex:1 и без потолка высоты
    expect(src).toMatch(/field: \{ flex: 1, overflow: 'hidden' \}/);
    expect(src).not.toMatch(/field[\s\S]{0,60}maxHeight/);
  });
});
