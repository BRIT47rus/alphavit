import { useCallback, useRef, useState } from 'react';
import { Speech } from '../utils/speech';
import { playSfx, playRhymeSound, stopRhymeSound } from '../utils/sounds';
import { RHYME_DURATIONS_MS } from '../utils/rhymeAudio';
import { RHYMES } from '../data/alphabet';
import { reportMissingVoice } from '../utils/studyHelpers';

// Подсветка строк стиха БЕЗ записи - приблизительная (fallback, P2-3:
// с записью длительность берётся из RHYME_DURATIONS_MS). Оценка символов
// откалибрована под TTS rate 0.85: речь ~на 6% медленнее, чем была на 0.9
// → 75 мс/символ стало 80.
const RHYME_MS_PER_CHAR = 80;
const RHYME_PAUSE_MS = 250;

export function useRhymeModal() {
  const [showRhymeModal, setShowRhymeModal] = useState(false);
  const [isRhymePlaying, setIsRhymePlaying] = useState(false);
  const [rhymeLetter, setRhymeLetter] = useState('');
  const [currentRhyme, setCurrentRhyme] = useState('');
  const [activeLine, setActiveLine] = useState(-1);
  const rhymeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearRhymeTimers = useCallback(() => {
    rhymeTimersRef.current.forEach(clearTimeout);
    rhymeTimersRef.current = [];
  }, []);

  const finishRhyme = useCallback(() => {
    clearRhymeTimers();
    setIsRhymePlaying(false);
    setActiveLine(-1);
  }, [clearRhymeTimers]);

  const playRhyme = useCallback(
    (letter: string) => {
      const rhyme = RHYMES[letter];
      if (!rhyme) return;
      playSfx('click');
      Speech.stop();
      stopRhymeSound(); // тап по «Стих» другой буквы - предыдущий mp3 гасим (TTS очередь не встаёт, mp3 на своём канале)
      clearRhymeTimers();

      setRhymeLetter(letter);
      setCurrentRhyme(rhyme);
      setShowRhymeModal(true);
      setIsRhymePlaying(true);
      setActiveLine(0);

      let start = 0;
      // P2-3 (2026-11-12): если у стиха есть запись, длительность берём
      // ТОЧНУЮ (RHYME_DURATIONS_MS, ffprobe 2026-10-29) и делим её между
      // строками пропорционально длине строки - подсветка заканчивается
      // вместе с записью, а не «Й: подсветка длиннее на 1.3 с» / «Ы:
      // короче на 1.7 с» (замер ревью). Кнопка «Играет...» (isRhymePlaying)
      // отпускается через запись + 100 мс запаса. Без записи - оценка по
      // символам и тишина + reportMissingVoice; состояние гасит таймер.
      const lines = rhyme.split('\n');
      const totalChars = lines.reduce((s, l) => s + l.length, 0) || 1;
      const recordMs = RHYME_DURATIONS_MS[letter];
      lines.forEach((line, i) => {
        if (i > 0) {
          const at = start;
          rhymeTimersRef.current.push(setTimeout(() => setActiveLine(i), at));
        }
        start += recordMs
          ? (line.length / totalChars) * recordMs
          : line.length * RHYME_MS_PER_CHAR + RHYME_PAUSE_MS;
      });
      // Конец подсветки: у TTS финал приходит в onDone (и гасит таймеры),
      // у файла onEnded не слушается - гасим таймером по суммарной длине.
      const endTimer = setTimeout(() => {
        setActiveLine(-1);
        setIsRhymePlaying(false);
      }, recordMs ? recordMs + 100 : start);
      rhymeTimersRef.current.push(endTimer);

      // Стих - файлом из styhi/, если запись есть; иначе тишина (reportMissingVoice).
      // С записью подсветка синхронна её длительности (P2-3); без записи
      // подсветка остаётся приблизительной (правило 10 AGENTS).
      void playRhymeSound(letter).then((played) => {
        if (played) {
          // Файл не попадает в очередь TTS и не вызывает onDone - финал
          // списка подсветки по таймерам уже запланирован выше
          return;
        }
        reportMissingVoice('rhyme', letter);
      });
    },
    [clearRhymeTimers],
  );

  const closeRhyme = useCallback(() => {
    Speech.stop();
    stopRhymeSound();
    finishRhyme();
    setShowRhymeModal(false);
  }, [finishRhyme]);

  return {
    showRhymeModal,
    rhymeLetter,
    currentRhyme,
    activeLine,
    isRhymePlaying,
    playRhyme,
    closeRhyme,
    clearRhymeTimers,
  };
}
