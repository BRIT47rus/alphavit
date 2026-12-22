/**
 * Fallback маршрута /logopediya-bukvy для нативных платформ.
 * Сама мини-игра — только веб + RU (logopediya-bukvy.web.tsx) и в нативное
 * меню не входит. Expo Router требует парный файл без платформенного
 * расширения; прямой заход на нативе тихо возвращает в меню (как /labyrinth).
 */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'expo-router';

export default function LogopediyaBukvyNativeFallback() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname !== '/logopediya-bukvy') return;
    router.replace('/');
  }, [pathname, router]);

  return null;
}
