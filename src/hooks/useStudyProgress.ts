import { petWin } from '../utils/petRewards';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { addStars } from '../utils/storage';
import { reportError } from '../utils/errors';
import { saveJson } from '../utils/studyHelpers';
import { alphabetFor } from '../data/alphabetByLang';
import { useLang } from '../i18n/language';

const STUDIED_KEY = '@alphabet_studied_letters';
// EN-буквы учатся отдельно: иначе RU и EN наборы смешивались бы в одном счётчике
const STUDIED_KEY_EN = '@alphabet_en_studied_letters';

export function useStudyProgress() {
  const lang = useLang();
  const storageKey = lang === 'en' ? STUDIED_KEY_EN : STUDIED_KEY;
  const [studied, setStudied] = useState<Set<string>>(new Set());
  const studiedRef = useRef<Set<string>>(studied);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) {
          const next = new Set(JSON.parse(raw) as string[]);
          studiedRef.current = next;
          setStudied(next);
        } else {
          studiedRef.current = new Set();
          setStudied(new Set());
        }
      } catch {}
    })();
  }, [storageKey]);

  // Возвращает новый набор, если буква изучена впервые; иначе null.
  const markStudied = useCallback((letter: string): Set<string> | null => {
    if (studiedRef.current.has(letter)) {
      // A child who finished the alphabet before the mailbox was added can replay a letter.
      if (lang === 'ru') petWin('study', 'letter', letter, true);
      return null;
    }
    const next = new Set(studiedRef.current);
    next.add(letter);
    studiedRef.current = next;
    setStudied(next);
    saveJson(storageKey, [...next]);
    if (lang === 'ru') petWin('study', 'letter', letter);
    // Звёзды за изучение (решение владельца 2026-11-26): +1 ⭐ за каждые
    // 5 новых букв и +1 ⭐ за весь алфавит (33). Начисляется только в ветке
    // «буква новая» (guard выше). Не await: UI уже обновлён, сбой хранилища
    // уходит в reportError, экран продолжается без звезды.
    const reward = (next.size % 5 === 0 ? 1 : 0) + (next.size === alphabetFor(lang).ALPHABET.length ? 1 : 0);
    if (reward === 0) return next;
    addStars(reward).catch((e: unknown) => {
      reportError({
        message: e instanceof Error ? e.message : String(e),
        severity: 'warning',
        context: { context: 'study:addStars-for-learned-letter', letter },
      });
    });
    return next;
  }, [lang, storageKey]);

  return { studied, markStudied };
}
