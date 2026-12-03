import { useCallback, useRef, useState } from 'react';
import { Speech } from '../utils/speech';
import { playLetterSound, stopWordSound, playWordSound } from '../utils/sounds';
import { hasLetterAudio, LETTER_DURATIONS_MS } from '../utils/letterAudio';
import { type LetterVariant } from '../data/alphabet';
import { alphabetFor } from '../data/alphabetByLang';
import { useLang } from '../i18n/language';
import { reportMissingVoice, type Schedule } from '../utils/studyHelpers';

// Задержка TTS-слова после аудио буквы: записи в bukvi/ - 0.40–1.28 с
// (медиана 0.64, ffprobe 2026-10-29), TTS «заводится» ещё ~100–200 мс.
// Константа - fallback: реальная задержка считается из LETTER_DURATIONS_MS
// (старые 31 файл были 0.5–1.1 с, медиана 0.65 - отсюда прежние 700 мс).
const LETTER_WORD_DELAY_MS = 700; // fallback, если буквы нет в LETTER_DURATIONS_MS
const WORD_AFTER_LETTER_GAP_MS = 200; // пауза между концом записи буквы и словом

/**
 * Озвучка букв и слов экрана «Азбука». Буква играет записью из bukvi/, слово -
 * записью из bukvi/words/ через (длительность буквы + 200 мс); если записи слова
 * нет - тишина + reportMissingVoice. seq и таймер не дают «хвосту» прошлой
 * буквы/слова прозвучать после тапа по следующей (быстрые тапы - слышна только
 * последняя; паттерн dropTokenRef из mosaic). Всю цепочку рвёт cancelPending.
 */
export function useLetterSpeech(schedule: Schedule) {
  const lang = useLang();
  const [wordText, setWordText] = useState('');
  const [wordKey, setWordKey] = useState(0);

  const speakSeqRef = useRef(0);
  const wordSpeakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPending = useCallback(() => {
    if (wordSpeakTimerRef.current) {
      clearTimeout(wordSpeakTimerRef.current);
      wordSpeakTimerRef.current = null;
    }
    speakSeqRef.current++;
    // Глушим то, что уже звучит: TTS и запись слова (каналы разные -
    // stopWordSound не трогает играющую букву).
    Speech.stop();
    stopWordSound();
  }, []);

  const startWord = useCallback((text: string) => {
    setWordText(text);
    setWordKey((k) => k + 1);
  }, []);

  const speakWord = useCallback(
    (letter: string, variantIdx: number): string => {
      const variants = alphabetFor(lang).LETTER_VARIANTS[letter] ?? [];
      const data: LetterVariant = variants[variantIdx] ?? {
        sound: letter,
        word: letter,
        emoji: '❓',
      };

      // Обрываем предыдущую цепочку: таймер слова, TTS, играющее слово.
      cancelPending();
      const seq = speakSeqRef.current;

      // Слово: записью, если она есть, иначе тишина (reportMissingVoice).
      const speakWordAloud = () => {
        if (seq !== speakSeqRef.current) return;
        void playWordSound(data.word).then((played) => {
          // Пока декодировали, тапнули другую букву - слово уже не нужно.
          if (played) return;
          if (seq !== speakSeqRef.current) return;
          reportMissingVoice('word', data.word);
        });
      };

      // Букв без записи больше нет (33/33), ветка оставлена на случай,
      // если файл уберут: тогда - тишина + reportMissingVoice.
      if (!hasLetterAudio(letter)) {
        reportMissingVoice('letter', letter);
        return `${letter} - ${data.word}`;
      }

      void playLetterSound(letter).then((played) => {
        // Пока декодировали/играли файл, тапнули другую букву -
        // слово прошлой уже не говорим.
        if (seq !== speakSeqRef.current) return;
        if (played) {
          // Дать аудио буквы прозвучать (длительность из LETTER_DURATIONS_MS -
          // ffprobe 2026-10-29), затем озвучить слово.
          wordSpeakTimerRef.current = schedule(() => {
            wordSpeakTimerRef.current = null;
            speakWordAloud();
          }, (LETTER_DURATIONS_MS[letter] ?? LETTER_WORD_DELAY_MS) + WORD_AFTER_LETTER_GAP_MS);
        } else {
          // Файл не заиграл (нет движка/пауза/ошибка декода) - тишина.
          reportMissingVoice('letter', letter);
        }
      });
      return `${letter} - ${data.word}`;
    },
    [cancelPending, schedule],
  );

  /**
   * Озвучить только СЛОВО (смена варианта на карточке): букву повторно не
   * называем - её уже назвали при выборе буквы. Запись слова, если она есть,
   * иначе тишина + reportMissingVoice.
   */
  const speakVariantWord = useCallback(
    (letter: string, variantIdx: number): string => {
      const data = (alphabetFor(lang).LETTER_VARIANTS[letter] ?? [])[variantIdx];
      if (!data) return `${letter} - `;

      cancelPending();
      const seq = speakSeqRef.current;
      void playWordSound(data.word).then((played) => {
        if (played) return;
        if (seq !== speakSeqRef.current) return;
        reportMissingVoice('word', data.word);
      });
      return `${letter} - ${data.word}`;
    },
    [cancelPending],
  );

  const showLetterWord = useCallback(
    (letter: string, variantIdx: number) => startWord(speakWord(letter, variantIdx)),
    [startWord, speakWord],
  );

  const showVariantWord = useCallback(
    (letter: string, variantIdx: number) => startWord(speakVariantWord(letter, variantIdx)),
    [startWord, speakVariantWord],
  );

  return { wordText, wordKey, showLetterWord, showVariantWord, cancelPending };
}
