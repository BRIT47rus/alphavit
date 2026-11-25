import { useCallback, useMemo, useRef } from 'react';
import { Animated as RNAnimated } from 'react-native';
import { Easing } from 'react-native-reanimated';
import { playSparkNote, SPARK_NOTES } from '../utils/sparkSound';
import type { Schedule } from '../utils/studyHelpers';
import type { SparkState } from '../components/study/types';

const SPARKS_COUNT = 6;

/**
 * Искры вокруг буквы на тап. P2-7 (2026-11-12): ноты искр - не чаще раза в
 * 350 мс: при быстрых тапах по букве поток «нота ×6 каждые 25 мс» сливался в
 * кашу поверх речи. Визуал искр не тронут - рисуется на каждый тап, троттлится
 * только звук.
 */
export function useSparkNotes(schedule: Schedule, reduceMotion: boolean) {
  const sparks = useMemo<SparkState[]>(
    () =>
      Array.from({ length: SPARKS_COUNT }, () => ({
        progress: new RNAnimated.Value(0),
        angle: 0,
      })),
    [],
  );

  const lastSparkAtRef = useRef(0);
  const fireSparks = useCallback(() => {
    const now = Date.now();
    const playNotes = now - lastSparkAtRef.current >= 350;
    if (playNotes) lastSparkAtRef.current = now;
    sparks.forEach((spark, i) => {
      spark.angle = (i / SPARKS_COUNT) * Math.PI * 2;
      spark.progress.setValue(0);
    });
    sparks.forEach((spark, i) => {
      schedule(() => {
        if (playNotes) playSparkNote(SPARK_NOTES[i % SPARK_NOTES.length]);
        if (reduceMotion) return;
        RNAnimated.timing(spark.progress, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }, i * 25);
    });
  }, [sparks, schedule, reduceMotion]);

  return { sparks, fireSparks };
}
