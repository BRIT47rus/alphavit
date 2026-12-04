/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * VK mobile: системные кнопки платформы (свернуть/закрыть) живут в правом
 * верхнем углу окна. Крестик шторки настроек обязан быть слева, иначе он
 * перекрывает управление ВК.
 */
const src = fs.readFileSync(path.join(__dirname, 'HeaderSheet.tsx'), 'utf8');

describe('HeaderSheet: крестик закрытия слева', () => {
  it('кнопка закрытия стоит в разметке до заголовка', () => {
    const close = src.indexOf('accessibilityLabel="Закрыть"');
    const title = src.indexOf('accessibilityRole="header"');
    expect(close).toBeGreaterThan(0);
    expect(title).toBeGreaterThan(0);
    expect(close).toBeLessThan(title);
  });

  it('шапка прижата к левому краю, а не space-between', () => {
    expect(src).not.toMatch(/justifyContent: 'space-between'/);
    expect(src).toMatch(/justifyContent: 'flex-start'/);
  });
});
