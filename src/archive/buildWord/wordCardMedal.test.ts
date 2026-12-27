/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волны 2026-11-16 (блок D) и v2 (блок B): на карточке слова «Собери слово»
 * нет ни медали (CelebrateIcon kind="medal"), ни бейджа «🏆 +2 ⭐».
 * WordCard - компонент только этого экрана (grep по src), удалены цельно.
 * Признак «золотого» слова - пульсирующая рамка goldBorderOverlay - остаётся.
 * CelebrateIcon в других играх (mosaic/zaitsev/memory/build-sentence/game)
 * не тронут - их файлы здесь не проверяются.
 */
describe('WordCard/экран без медали и бейджа «🏆»', () => {
  const cardSrc = fs.readFileSync(path.join(__dirname, 'WordCard.tsx'), 'utf8');
  const screenSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'archive', 'build-word.tsx'),
    'utf8',
  );

  it('в карточке нет CelebrateIcon и стиля бейджа-медали goldTrophy', () => {
    expect(cardSrc).not.toMatch(/CelebrateIcon/);
    expect(cardSrc).not.toMatch(/goldTrophy/);
  });

  it('в карточке и на экране нет ни одного 🏆 (медаль и бейдж «+2 ⭐»)', () => {
    expect(cardSrc).not.toMatch(/🏆/);
    expect(screenSrc).not.toMatch(/🏆/);
  });

  it('на экране нет стилей/state бейджа золотого слова (goldBadge*)', () => {
    expect(screenSrc).not.toMatch(/goldBadge/);
    expect(screenSrc).not.toMatch(/goldenBadge/);
    expect(screenSrc).not.toMatch(/\+2 ⭐/);
  });

  it('пульс золотой рамки золотого слова остался (признак «золотого» не потерян)', () => {
    expect(cardSrc).toMatch(/goldBorderOverlay/);
    expect(cardSrc).toMatch(/interpolateColor/);
    expect(screenSrc).toMatch(/golden=\{isGolden\}/);
  });

  it('награда золотого слова в storage сохранена (+2 ⭐ пишется, UI не показывает)', () => {
    expect(screenSrc).toMatch(/isGolden \? 2 : 1/);
    expect(screenSrc).toMatch(/incrementBestScore\('buildWords'/);
  });
});
