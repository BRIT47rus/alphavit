import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * Язык алфавита: `ru` — «Азбука» (русские буквы и озвучка), `en` — English letters.
 * Одна сборка, переключение без перезагрузки: смена значения перерисовывает
 * подписанные компоненты через `useLang()`.
 */
export type Lang = 'ru' | 'en';

export const LANG_STORAGE_KEY = '@alphabet_lang';

let current: Lang = 'ru';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getLang(): Lang {
  return current;
}

export function setLang(next: Lang): void {
  if (next === current) return;
  current = next;
  emit();
  void AsyncStorage.setItem(LANG_STORAGE_KEY, next).catch(() => {});
}

/** Читает сохранённый язык при старте (до первого экрана). */
export async function loadLang(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(LANG_STORAGE_KEY);
    if ((saved === 'ru' || saved === 'en') && saved !== current) {
      current = saved;
      emit();
    }
  } catch {
    // Нет чтения — остаётся русский: ребёнок не должен ждать из-за языка.
  }
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang);
}
