/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Регресс-гард бага «буквы чужой версии после смены РУ↔EN» (2026-12-04).
 *
 * На вебе prefetch монтирует экраны заранее и Stack переиспользует их состояние,
 * поэтому смена языка обязана пересоздавать содержимое каждого экрана. Без
 * `screenLayout` + `key={lang}` мини-игры (Мемори, 3 в ряд, Найди букву) снова
 * начнут показывать буквы/слова прежнего языка.
 */
const layout = fs.readFileSync(path.join(__dirname, '../app/_layout.tsx'), 'utf8');

describe('_layout: смена языка пересоздаёт экраны', () => {
  it('Stack получает screenLayout с LanguageScreenLayout', () => {
    expect(layout).toMatch(
      /screenLayout=\{\(\{ children \}\) => <LanguageScreenLayout>\{children\}<\/LanguageScreenLayout>\}/,
    );
  });

  it('LanguageScreenLayout подписан на useLang и меняет key по языку', () => {
    const block = layout.slice(
      layout.indexOf('function LanguageScreenLayout'),
      layout.indexOf('/**', layout.indexOf('function LanguageScreenLayout')),
    );
    expect(block).toMatch(/useLang\(\)/);
    expect(block).toMatch(/key=\{lang\}/);
  });
});
