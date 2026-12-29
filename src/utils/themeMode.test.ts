/// <reference types="jest" />
import { acquireNightTheme, getThemeMode, setThemeMode } from './themeMode';

describe('Ночь на время чтения', () => {
  afterEach(() => setThemeMode('light'));

  it('возвращает дневную тему после выключения последнего фонарика', () => {
    setThemeMode('light');
    const first = acquireNightTheme();
    const second = acquireNightTheme();
    expect(getThemeMode()).toBe('night');
    first();
    first();
    expect(getThemeMode()).toBe('night');
    second();
    expect(getThemeMode()).toBe('light');
  });

  it('сохраняет выбранную вручную ночь', () => {
    setThemeMode('night');
    const release = acquireNightTheme();
    release();
    expect(getThemeMode()).toBe('night');
  });

  it('применяет новый выбор пользователя после выхода из сказки', () => {
    setThemeMode('night');
    const release = acquireNightTheme();
    setThemeMode('light');
    expect(getThemeMode()).toBe('night');
    release();
    expect(getThemeMode()).toBe('light');
  });
});
