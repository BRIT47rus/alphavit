/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна 2026-11-16 (блок D): медаль убрана с карточки слова «Собери слово».
 * WordCard — компонент только этого экрана (grep по src), медаль удалена
 * целиком, без пропа showMedal. Страж: CelebrateIcon/goldTrophy не возвращаются
 * в разметку карточки. В других играх (mosaic/zaitsev/memory/build-sentence)
 * CelebrateIcon не тронут — их файлы здесь не проверяются.
 */
describe('WordCard без медали', () => {
  const src = fs.readFileSync(path.join(__dirname, 'WordCard.tsx'), 'utf8');

  it('в карточке нет CelebrateIcon (kind="medal")', () => {
    expect(src).not.toMatch(/CelebrateIcon/);
  });

  it('стиль бейджа-медали goldTrophy удалён', () => {
    expect(src).not.toMatch(/goldTrophy/);
  });

  it('пульс золотой рамки золотого слова остался (признак «золотого» не потерян)', () => {
    expect(src).toMatch(/goldBorderOverlay/);
    expect(src).toMatch(/interpolateColor/);
  });
});
