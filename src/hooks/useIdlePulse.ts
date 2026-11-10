// ─── Idle-пульсация главного меню (унификация, 2026-11-10) ──────────────
// До этой волны «дыхание» карточек реализовывалось тремя независимыми
// кусками кода: треггер-стейт в index.tsx (idleWave, 4.5 с) + дублированный
// effect в CategoryButton/GameButton (600+600 мс, scale 1.03) + отдельный
// adPulse у 🎬 (3 цикла). Здесь — один экранный триггер (useIdlePulse) и
// один пер-элементный аниматор (useIdleBreathScale), который масштабирует
// скорость/амплитуду и волну параметрами вместо хардкодов.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { useReduceMotion } from '../utils/motion';

/**
 * Экранный триггер idle-пульсации: после `triggerMs` без касания становится
 * активной, любое касание (reset) гасит её и перезапускает отсчёт.
 * «Уменьшить движение» гасит триггер целиком (reduceMotion внутри).
 * Пульсация стартует не раньше конца перехода уровня: любое касание
 * (в т.ч. тап по категории) зовёт reset, а триггер (6/8 с) существенно
 * длиннее перехода (0.4 с) — анимации не накладываются.
 */
export function useIdlePulse({
  triggerMs,
  enabled = true,
}: {
  /** Пауза бездействия до старта пульсации (мс). */
  triggerMs: number;
  /** Внешнее условие (например, «реклама доступна»). */
  enabled?: boolean;
}): { active: boolean; reset: () => void } {
  const reduceMotion = useReduceMotion();
  // Держим reset стабильно-идентичным при неизменном triggerMs — от него
  // зависят колбэки-обработчики касаний в экранах.
  const [rawActive, setActive] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Пульсация вообще возможна: внешнее условие + «Уменьшить движение». */
  const run = enabled && !reduceMotion;

  const reset = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActive(false);
    // Выключенное состояние (внешнее условие/reduceMotion) — таймер не нужен:
    // активность выводится на выходе, setState в эффекте не обязательна.
    if (!run) return;
    timerRef.current = setTimeout(() => setActive(true), triggerMs);
  }, [run, triggerMs]);

  useEffect(() => {
    if (!run) {
      // Активность выводится (active = run && rawActive) — синхронный
      // setState здесь не нужен; таймер от включённого состояния чистит
      // cleanup предыдущего прогона.
      return;
    }
    timerRef.current = setTimeout(() => setActive(true), triggerMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [run, triggerMs]);

  return { active: run && rawActive, reset };
}

/**
 * «Дыхание» одного элемента: scale 1↔maxScale (полный цикл cycleMs), старт
 * через delayMs после включения — так строится волна (пауза = длина волны ×
 * порядковый номер элемента). Отдельный RN-Animated-слой СНАРУЖИ пружинного
 * нажатия (Reanimated) — как раньше: обе анимации не пишут в один value.
 * «Уменьшить движение» — статичное значение 1 (без анимации).
 */
export function useIdleBreathScale({
  active,
  delayMs = 0,
  cycleMs = 2400,
  maxScale = 1.04,
  reduceMotion,
}: {
  /** Пульсация включена (триггер экрана + локальные условия). */
  active: boolean;
  /** Задержка своего «дыхания» в волне (мс). */
  delayMs?: number;
  /** Полный цикл 1→maxScale→1 (мс). */
  cycleMs?: number;
  /** Амплитуда (верхняя точка scale). */
  maxScale?: number;
  reduceMotion: boolean;
}): Animated.Value {
  const scale = React.useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active || reduceMotion) {
      scale.setValue(1);
      return;
    }
    const half = Math.round(cycleMs / 2);
    const anim = Animated.sequence([
      Animated.delay(delayMs),
      Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { toValue: maxScale, duration: half, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1, duration: half, useNativeDriver: true }),
        ]),
        { iterations: -1 },
      ),
    ]);
    anim.start();
    return () => {
      anim.stop();
      scale.setValue(1);
    };
  }, [active, delayMs, cycleMs, maxScale, reduceMotion, scale]);

  return scale;
}
