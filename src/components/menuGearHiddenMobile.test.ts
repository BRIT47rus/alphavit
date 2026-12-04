/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * VK mobile: правый верхний угол занят системными кнопками ВК.
 * На главной (выбор категорий) шестерёнка на телефоне возвращена, но слева -
 * в зарезервированном месте под BackButton (логотип не сдвигается). На уровне
 * игр на телефоне шестерёнка скрыта (слева уже «Назад»). Планшет/десктоп - справа.
 */
const src = fs.readFileSync(path.join(__dirname, '../app/index.tsx'), 'utf8');

describe('главное меню: шестерёнка на телефоне', () => {
  it('на телефоне/категориях рендерится слева, в правой группе только не-phoneRole', () => {
    expect(src).toMatch(/const gearOnLeft = phoneRole && view === 'categories';/);
    expect(src).toMatch(/\{gearOnLeft && \(/);
    expect(src).toMatch(/\{!phoneRole && gearButton\}/);
  });

  it('левый слот absolute и не сдвигает логотип', () => {
    const style = src.slice(src.indexOf('gearLeft: {'), src.indexOf('headerLeft: {'));
    expect(style).toMatch(/position: 'absolute'/);
    expect(style).toMatch(/left: 0/);
  });
});
