import { useEffect } from 'react';
import { useRouter } from 'expo-router';

// ─────────────────────────────────────────────────────────
// Вход по паролю. Игра скрыта до релиза: пароль спрашивается
// КАЖДЫЙ ВИЗИТ (решение владельца 2026-12-04) - флаг живёт в памяти
// модуля, а не в AsyncStorage: перезагрузка страницы снова показывает
// экран входа, в пределах сессии SPA повторного ввода нет.
// ─────────────────────────────────────────────────────────

/** Пароль входа (владелец). */
export const GAME_PASSWORD = '11131';

let unlocked = false;

/** Введён ли пароль в этой сессии. */
export function isUnlocked(): boolean {
  return unlocked;
}

/** Пароль принят - открываем игру до перезагрузки страницы. */
export function unlock(): void {
  unlocked = true;
}

/**
 * Гейт экранов: пока пароль не введён, любой маршрут кроме `/` мгновенно
 * уводит на экран входа. Экран под гейтом возвращает false - рендерим
 * пустоту (без мелькания контента до редиректа).
 */
export function useRequireUnlock(): boolean {
  const router = useRouter();
  const ok = unlocked;

  useEffect(() => {
    if (!ok) router.replace('/');
  }, [ok, router]);

  return ok;
}
