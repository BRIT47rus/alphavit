/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Страж волны «snake-header-overflow» (2026-11-18): шапка змейки не должна
 * наезжать на «Назад»/правую группу.
 *
 * Корень симптома (замеры live 2026-11-18, 320×568): портретный приём
 * `flex: 0` на вебе превращается в CSS-шорткат `flex: 0 1 0%` - зоны
 * «Назад»/правая схлопываются в нулевую ширину, центральная занимает всю
 * строку: belly.right 284 > buttons.left 157 (+127 px), back.right 68 >
 * belly.left 36 (+32 px). Запрещаем `flex: 0` в шапке и требуем
 * flexShrink/minWidth-контракт + чистую функцию раскладки.
 */
describe('шапка snake не наезжает на соседние зоны (волна 2026-11-18)', () => {
  const topBarSrc = fs.readFileSync(path.join(__dirname, 'SnakeTopBar.tsx'), 'utf8');
  const stylesSrc = fs.readFileSync(path.join(__dirname, 'snakeStyles.ts'), 'utf8');
  const layoutSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'utils', 'snakeHeader.ts'),
    'utf8',
  );

  // Код без комментариев: пояснения в докстрингах сами упоминают `flex: 0`.
  const code = (src: string): string =>
    src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/(?<=[\s{(])\/\/.*$/gm, '');

  it('в шапке и её стилях нет `flex: 0` - на вебе он схлопывает зоны', () => {
    expect(code(topBarSrc)).not.toMatch(/flex:\s*0\b/);
    expect(code(stylesSrc)).not.toMatch(/flex:\s*0\b/);
  });

  it('боковые зоны - flexShrink 0, центр - flex 1 + minWidth 0 + overflow hidden', () => {
    expect(stylesSrc).toMatch(/headerZoneLeft:\s*\{[^}]*flexShrink: 0/s);
    expect(stylesSrc).toMatch(/headerZoneRight:\s*\{[^}]*flexShrink: 0/s);
    expect(stylesSrc).toMatch(/headerZoneCenter:\s*\{[^}]*flex: 1,/s);
    expect(stylesSrc).toMatch(/headerZoneCenter:\s*\{[^}]*minWidth: 0/s);
    expect(stylesSrc).toMatch(/headerZoneCenter:\s*\{[^}]*overflow: 'hidden'/s);
  });

  it('«живот» сжимается (flexShrink 1 + minWidth 0), marginHorizontal убран', () => {
    expect(stylesSrc).toMatch(/belly:\s*\{[^}]*flexShrink: 1/s);
    expect(stylesSrc).toMatch(/belly:\s*\{[^}]*minWidth: 0/s);
    expect(stylesSrc).not.toMatch(/marginHorizontal: SIZES\.paddingMd/);
  });

  it('размеры «живота» считает чистая computeSnakeHeaderLayout', () => {
    expect(topBarSrc).toMatch(
      /import \{ computeSnakeHeaderLayout \} from '\.\.\/\.\.\/utils\/snakeHeader';/,
    );
    expect(topBarSrc).toMatch(/computeSnakeHeaderLayout\(/);
  });

  it('ширина правой группы учитывает VK-инсет скрытой MusicButton', () => {
    expect(topBarSrc).toMatch(/const vkTopInset = IS_VK_BUILD/);
    expect(topBarSrc).toMatch(/rightGroupW = [^;]*vkTopInset/);
  });

  it('слово в «животе» - один Text c numberOfLines 1 + tail (ellipsis-страховка)', () => {
    expect(topBarSrc).toMatch(/ellipsizeMode="tail"/);
    expect(topBarSrc).toMatch(/numberOfLines=\{1\}/);
  });

  it('a11y-метка «Собрано X из Y» не потерялась (на счётчике или на слове)', () => {
    expect(topBarSrc).toMatch(/Собрано \$\{collectedCount\} из \$\{wordLength\} букв/);
    expect(topBarSrc).toMatch(/accessibilityLabel=\{layout\.showNM \? undefined : counterLabel\}/);
  });

  it('зазор между зонами - токен (SIZES.paddingSm), не magic number', () => {
    expect(stylesSrc).toMatch(/gap: SIZES\.paddingSm/);
    expect(layoutSrc).toMatch(/SIZES\.paddingSm/);
  });

  it('бывший портретный приём убран (portraitZone/portraitCenter - мёртвый код)', () => {
    expect(topBarSrc).not.toMatch(/portraitZone|portraitCenter/);
  });
});
