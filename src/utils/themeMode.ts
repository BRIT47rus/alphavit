/**
 * Переключатель тем оформления (2026-12-23): светлая / тёмная (как на сайте).
 * На веб-сборке тёмная тема - это класс .theme-night на <html> (CSS-переменные
 * из THEME_CSS переключают все токены приложения мгновенно, без перезагрузки).
 * Выбор хранится в localStorage под тем же ключом, что читает ранний скрипт
 * в +html.tsx (чтобы не мигал светлый сплэш).
 */
import { useSyncExternalStore } from 'react';
import { getThemePalette, type ThemePalette } from './theme';

export type ThemeMode = 'light' | 'night';

export const THEME_STORAGE_KEY = '@alphabet_theme';
const THEME_CLASS = 'theme-night';

function readStoredMode(): ThemeMode {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'night' ? 'night' : 'light';
    }
  } catch {
    // приватный режим/заблокированное хранилище - светлая тема
  }
  return 'light';
}

let preferredMode: ThemeMode = readStoredMode();
let currentMode = preferredMode;
let nightUsers = 0;
const listeners = new Set<() => void>();

function applyThemeClass(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (!root) return;
  root.classList.toggle(THEME_CLASS, mode === 'night');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const colors = getThemePalette(mode).backgroundGradient.colors;
    meta.setAttribute('content', colors[0]);
  }
}

// На клиенте применяем сразу при загрузке модуля (ранний скрипт в HTML уже
// мог добавить класс — вызов идемпотентный).
applyThemeClass(currentMode);

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getThemeMode(): ThemeMode {
  return currentMode;
}

function refreshTheme(): void {
  const mode = nightUsers ? 'night' : preferredMode;
  if (mode === currentMode) return;
  currentMode = mode;
  applyThemeClass(mode);
  listeners.forEach((listener) => listener());
}

/** Ночь на время чтения. Не записываем её в настройки семьи. */
export function acquireNightTheme(): () => void {
  nightUsers++;
  refreshTheme();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    nightUsers--;
    refreshTheme();
  };
}

export function setThemeMode(mode: ThemeMode): void {
  if (mode === preferredMode) return;
  preferredMode = mode;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    }
  } catch {
    // без сохранения - тема всё равно применится в текущей сессии
  }
  refreshTheme();
}

/**
 * Текущая тема для React-компонентов. getServerSnapshot = 'light' -
 * статическая разметка и гидратация не расходятся; после загрузки React
 * подхватит сохранённую тему.
 */
export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, getThemeMode, () => 'light' as ThemeMode);
}

/** Сырая hex-палитра текущей темы (для Skia/SVG/Reanimated, где CSS var не работает). */
export function useThemePalette(): ThemePalette {
  return getThemePalette(useThemeMode());
}
