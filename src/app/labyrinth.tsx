/**
 * Fallback маршрута /labyrinth для нативных платформ.
 *
 * Expo Router (SDK 57): платформенные расширения в src/app живут только
 * в паре с non-platform файлом (docs.expo.dev/router/advanced/platform-
 * specific-modules). ВЕБ-версия маршрута - labyrinth.web.tsx (мост на
 * отдельную игру laberint), сюда попадает всё, что не веб.
 *
 * На нативе (RuStore) в меню «Лабиринтов» нет (решение владельца 2026-12-10),
 * маршрут нужен только для глубоких ссылок/старых закладок: тихо возвращаем
 * на главный экран. Тяжёлого кода игры здесь нет и не должно быть.
 *
 * Редирект только когда /labyrinth - активный маршрут: prefetch-монтирование
 * экрана не должно уводить с текущего места (правило 16 AGENTS, ловушка
 * «prefetch уводил страницу» поймана и описана в labyrinth.web.tsx).
 */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'expo-router';

export default function LabyrinthNativeFallback() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Префetch-монтирование: активный маршрут ещё не этот - не уходим.
    if (pathname !== '/labyrinth') return;
    router.replace('/');
  }, [pathname, router]);

  // Мгновенный редирект: экран на миг без содержимого - это нормально.
  return null;
}
