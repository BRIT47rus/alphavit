import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { addStars } from '../utils/storage';
import { reportError } from '../utils/errors';
import { saveJson } from '../utils/studyHelpers';

const STUDIED_KEY = '@alphabet_en_studied_letters';

export function useStudyProgress() {
  const [studied, setStudied] = useState<Set<string>>(new Set());
  const studiedRef = useRef<Set<string>>(studied);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STUDIED_KEY);
        if (raw) {
          const next = new Set(JSON.parse(raw) as string[]);
          studiedRef.current = next;
          setStudied(next);
        }
      } catch {}
    })();
  }, []);

  // Возвращает новый набор, если буква изучена впервые; иначе null.
  const markStudied = useCallback((letter: string): Set<string> | null => {
    if (studiedRef.current.has(letter)) return null;
    const next = new Set(studiedRef.current);
    next.add(letter);
    studiedRef.current = next;
    setStudied(next);
    saveJson(STUDIED_KEY, [...next]);
    // P2-8 (решение владельца 2026-11-12): +1 ⭐ в копилку при ПЕРВОМ
    // изучении буквы - только здесь, в ветке «буква новая» (guard выше),
    // поэтому повторный тап по изученной не начисляет ничего. Визуального
    // полёта звезды нет (удалён 0ef4f0a) - индикатор «изучена» это ⭐-бейдж
    // клетки. Не await: UI (setStudied) уже обновлён, тап не ждёт
    // AsyncStorage; сбой хранилища не откатывает изучение - ошибка
    // уходит в reportError, экран продолжается без звезды.
    addStars(1).catch((e: unknown) => {
      reportError({
        message: e instanceof Error ? e.message : String(e),
        severity: 'warning',
        context: { context: 'study:addStars-for-learned-letter', letter },
      });
    });
    return next;
  }, []);

  return { studied, markStudied };
}
