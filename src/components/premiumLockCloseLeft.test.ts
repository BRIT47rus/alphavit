/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * VK mobile: системные кнопки ВК занимают правый верхний угол. На телефоне
 * модалка закрытой игры (PremiumLockModal) full-screen, её ✕ должна быть
 * слева, чтобы не пересекаться с кнопками платформы.
 */
const src = fs.readFileSync(path.join(__dirname, 'PremiumLockModal.tsx'), 'utf8');

describe('PremiumLockModal: ✕ слева на телефоне', () => {
  it('closeX прижат к левому краю', () => {
    const style = src.slice(src.indexOf('closeX: {'), src.indexOf('closeXText: {'));
    expect(style).toMatch(/position: 'absolute'/);
    expect(style).toMatch(/left: SIZES\.paddingMd/);
    expect(style).not.toMatch(/right: SIZES\.paddingMd/);
  });
});
