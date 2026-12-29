import { useCallback, useRef, useState, type RefObject } from 'react';
import type { AlphabetData } from '../data/alphabetByLang';
import { playSfx } from '../utils/sounds';
import type { DisplayCardHandle } from '../components/study/DisplayCard';
import type { Schedule } from '../utils/studyHelpers';

type Params = {
  schedule: Schedule;
  variantsByLetter: AlphabetData['LETTER_VARIANTS'];
  cardRef: RefObject<DisplayCardHandle | null>;
  activeLetterRef: { current: string | null };
  hideWelcome: () => void;
  /** Вызывается, когда смена варианта доиграла (слово + подсветка фона). */
  onCycleDone: (letter: string, next: number) => void;
};

/**
 * Смена варианта слова по тапу на карточку (P2-2, 2026-11-12).
 * Тап во время анимации не теряется, а становится ОДНИМ отложенным переходом:
 * 3 быстрых тапа → 2 перехода (не 1, как раньше; не 3 - очередь макс 1).
 * DisplayCard.cycle не идемпотентен (перезапуск тех же Animated.Value даёт
 * двойной колбэк), поэтому отложенный переход стартует по страховочному
 * таймеру цикла (700 мс), когда анимации уже успокоились, - не сразу в onDone.
 */
export function useCardTapQueue({ schedule, variantsByLetter, cardRef, activeLetterRef, hideWelcome, onCycleDone }: Params) {
  // DisplayCard.cycle не идемпотентен: второй вызов во время анимации
  // перезапускает те же Animated.Value, оба колбэка срабатывают и слово
  // озвучивается дважды. Гард живёт здесь, компонент не трогаем.
  const cardBusyRef = useRef(false);
  const pendingVariantTapRef = useRef<1 | -1 | null>(null);
  const [variantIndices, setVariantIndices] = useState<Record<string, number>>({});
  const variantIndicesRef = useRef<Record<string, number>>({});
  const variantCycleIdRef = useRef(0);
  const variantCycleRef = useRef<(direction: 1 | -1) => void>(() => {});

  const setVariantIdx = useCallback((letter: string, idx: number) => {
    variantIndicesRef.current = { ...variantIndicesRef.current, [letter]: idx };
    setVariantIndices(variantIndicesRef.current);
  }, []);

  const cancelQueuedTap = useCallback(() => {
    pendingVariantTapRef.current = null;
  }, []);

  const getVariantIdx = useCallback(
    (letter: string) => variantIndicesRef.current[letter] ?? 0,
    [],
  );

  const handleVariantPress = useCallback((direction: 1 | -1 = 1) => {
    hideWelcome();
    const letter = activeLetterRef.current;
    if (!letter) return;
    const variants = variantsByLetter[letter] ?? [];
    if (variants.length <= 1) return;
    if (cardBusyRef.current) {
      // Очередь макс 1: повторный тап только ставит флаг
      pendingVariantTapRef.current = direction;
      return;
    }
    variantCycleRef.current(direction);
  }, [hideWelcome, activeLetterRef, variantsByLetter]);

  // Выполняет один цикл смены варианта (busy-проверки уже пройдены).
  // Держится в ref: onDone → отложенный тап → новый цикл образует цикл
  // в зависимостях useCallback.
  variantCycleRef.current = (direction) => {
    const letter = activeLetterRef.current;
    if (!letter) return;
    const variants = variantsByLetter[letter] ?? [];
    if (variants.length <= 1) return;

    playSfx('click');
    const next = ((variantIndicesRef.current[letter] ?? 0) + direction + variants.length) % variants.length;
    const cycleId = ++variantCycleIdRef.current;

    cardBusyRef.current = true;
    // 220 мс «уход» + 280 мс «приход». Страховка на случай, если onDone
    // не придёт (анимация прервана) - карточка не должна залипнуть. Здесь же
    // выполняется отложенный тап (P2-2), если он накопился. Token не даёт
    // страховке прошлого цикла сбить busy уже начавшегося следующего
    // (отложенный тап мог стартовать новый цикл между onDone и таймером).
    schedule(() => {
      if (variantCycleIdRef.current !== cycleId) return;
      cardBusyRef.current = false;
      if (pendingVariantTapRef.current && !cardBusyRef.current) {
        const queued = pendingVariantTapRef.current;
        pendingVariantTapRef.current = null;
        variantCycleRef.current(queued);
      }
    }, 700);

    cardRef.current?.cycle(
      () => setVariantIdx(letter, next),
      () => {
        if (variantCycleIdRef.current !== cycleId) return;
        cardBusyRef.current = false;
        if (activeLetterRef.current !== letter) return;
        onCycleDone(letter, next);
      },
    );
  };

  return {
    variantIndices,
    getVariantIdx,
    handleVariantPress,
    cancelQueuedTap,
  };
}
