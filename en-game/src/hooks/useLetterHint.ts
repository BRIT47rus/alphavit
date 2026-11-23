import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { View } from 'react-native';
import type { BoxLayout } from '../components/study/types';
import { saveJson, type Schedule } from '../utils/studyHelpers';

const HINT_KEY = '@alphabet_en_hints_shown';
const HINT_DURATION = 3500;
const HINT_HALF = 24;
const HINT_OFFSET = 64;

type HintFlags = { letter: boolean };
type Pos = { left: number; top: number };

function measure(node: View | null): Promise<BoxLayout | null> {
  return new Promise((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

/**
 * Подсказка 👇 над первой видео-буквой (показывается один раз, флаг в
 * AsyncStorage). Координаты считаются от корня экрана через measureInWindow.
 */
export function useLetterHint(schedule: Schedule, width: number, height: number) {
  const rootRef = useRef<View>(null);
  const gridRef = useRef<View>(null);
  const cellNodesRef = useRef(new Map<string, View | null>());
  const cellLayoutsRef = useRef(new Map<string, BoxLayout>());
  const hintsRef = useRef<HintFlags>({ letter: false });

  const [hintsLoaded, setHintsLoaded] = useState(false);
  const [letterHint, setLetterHint] = useState<Pos | null>(null);
  const [letterHintVisible, setLetterHintVisible] = useState(false);
  // Размер экрана на момент замера подсказки: после поворота/ресайза координаты
  // (measureInWindow) устаревают, и 👇 висел бы не над тем элементом.
  const [hintScreen, setHintScreen] = useState({ w: 0, h: 0 });

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HINT_KEY);
        if (raw) hintsRef.current = { ...hintsRef.current, ...JSON.parse(raw) };
      } catch {}
      setHintsLoaded(true);
    })();
  }, []);

  const showLetterHintOnce = useCallback(
    (letter: string) => {
      if (!hintsLoaded || hintsRef.current.letter) return;
      const layout = cellLayoutsRef.current.get(letter);
      if (!layout) return;
      (async () => {
        const [root, grid] = await Promise.all([
          measure(rootRef.current),
          measure(gridRef.current),
        ]);
        if (!root || !grid || hintsRef.current.letter) return;
        hintsRef.current = { ...hintsRef.current, letter: true };
        saveJson(HINT_KEY, hintsRef.current);
        setLetterHint({
          left: grid.x - root.x + layout.x + layout.width / 2 - HINT_HALF,
          top: grid.y - root.y + layout.y - HINT_OFFSET,
        });
        setHintScreen({ w: width, h: height });
        setLetterHintVisible(true);
        schedule(() => setLetterHintVisible(false), HINT_DURATION);
      })();
    },
    [schedule, hintsLoaded, width, height],
  );

  const registerCell = useCallback((letter: string, node: View | null) => {
    if (node) cellNodesRef.current.set(letter, node);
    else cellNodesRef.current.delete(letter);
  }, []);

  const handleCellLayout = useCallback((letter: string, layout: BoxLayout) => {
    cellLayoutsRef.current.set(letter, layout);
  }, []);

  // Координаты подсказки валидны только на том размере экрана, где замерялись.
  const hintsPositionValid = hintScreen.w === width && hintScreen.h === height;

  return {
    rootRef,
    gridRef,
    registerCell,
    handleCellLayout,
    showLetterHintOnce,
    letterHint,
    hintVisible: letterHintVisible && hintsPositionValid,
  };
}
