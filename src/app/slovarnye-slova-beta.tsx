/**
 * Fallback маршрута /slovarnye-slova-beta для нативных платформ.
 *
 * Expo Router (SDK 57): платформенные расширения в src/app живут только
 * в паре с non-platform файлом (docs.expo.dev/router/advanced/platform-
 * specific-modules). ВЕБ-версия маршрута - slovarnye-slova-beta.web.tsx
 * (полная бета-игра), сюда попадает всё, что не веб.
 *
 * Решение владельца (2026-12-10, задача RuStore): бета «Словарных слов»
 * остаётся на вебе, в нативное меню игра не выводится. Нативный вариант
 * маршрута нужен только чтобы угасить глубокие ссылки: тихо возвращаем
 * на главный экран. Кода игры здесь нет и не должно быть - иначе
 * RuStore-бандл снова её получит.
 *
 * Редирект только когда /slovarnye-slova-beta - активный маршрут:
 * prefetch-монтирование не должно уводить с текущего места (правило 16
 * AGENTS, та же ловушка, что описана в labyrinth.web.tsx).
 */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'expo-router';

export default function SlovarnyeBetaNativeFallback() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Префetch-монтирование: активный маршрут ещё не этот - не уходим.
    if (pathname !== '/slovarnye-slova-beta') return;
    router.replace('/');
  }, [pathname, router]);

  // Мгновенный редирект: экран на миг без содержимого - это нормально.
  return null;
}
