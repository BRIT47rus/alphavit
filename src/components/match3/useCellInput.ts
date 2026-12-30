import { useCallback, useEffect, useRef } from 'react';
import { Platform, type GestureResponderEvent, type PointerEvent } from 'react-native';
import type { CellPos } from '../../utils/match3Grid';

type Gesture = CellPos & { id: string | number; x: number; y: number; moved: boolean };
type Actions = {
  canStart: (r: number, c: number) => boolean;
  tap: (r: number, c: number) => void;
  lift: (r: number, c: number) => void;
  move: (r: number, c: number, dx: number, dy: number) => void;
  drop: (r: number, c: number, dx: number, dy: number) => void;
  cancel: (r: number, c: number) => void;
};

// Один указатель на всё поле. Координаты отсчитываем от нажатия, даже
// когда первое событие движения уже попало в соседнюю клетку.
export function useCellInput(size: number, actions: Actions) {
  const active = useRef<Gesture | null>(null);
  const { cancel } = actions;
  const abort = useCallback(() => {
    const g = active.current;
    active.current = null;
    if (g?.moved) cancel(g.r, g.c);
  }, [cancel]);

  useEffect(() => {
    if (Platform.OS !== 'web') return abort;
    const lost = (event: globalThis.PointerEvent) => {
      if (event.pointerId === active.current?.id) abort();
    };
    window.addEventListener('blur', abort);
    window.addEventListener('lostpointercapture', lost);
    return () => {
      window.removeEventListener('blur', abort);
      window.removeEventListener('lostpointercapture', lost);
      abort();
    };
  }, [abort, size]);

  function begin(r: number, c: number, id: Gesture['id'], x: number, y: number) {
    if (active.current || !actions.canStart(r, c)) return false;
    active.current = { r, c, id, x, y, moved: false };
    return true;
  }

  function track(id: Gesture['id'], x: number, y: number, end: boolean) {
    const g = active.current;
    if (!g || g.id !== id) return;
    if (end) active.current = null;
    const { r, c } = g;
    const dx = x - g.x;
    const dy = y - g.y;
    if (!g.moved) {
      if (!actions.canStart(r, c)) { active.current = null; return; }
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) {
        if (end) actions.tap(r, c);
        return;
      }
      g.moved = true;
      actions.lift(r, c);
    }
    if (end) actions.drop(r, c, dx, dy);
    else actions.move(r, c, dx, dy);
  }

  return (r: number, c: number) => {
    const press = () => {
      if (!active.current && actions.canStart(r, c)) actions.tap(r, c);
    };
    if (Platform.OS === 'web') {
      return {
        dataSet: { fullscreenOnRelease: 'true' },
        onPointerDown(e: PointerEvent) {
          const p = e.nativeEvent;
          if (!p.isPrimary || p.button !== 0 || !begin(r, c, p.pointerId, p.clientX, p.clientY)) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(p.pointerId);
        },
        onPointerMove({ nativeEvent: p }: PointerEvent) {
          track(p.pointerId, p.clientX, p.clientY, false);
        },
        onPointerUp({ nativeEvent: p }: PointerEvent) {
          track(p.pointerId, p.clientX, p.clientY, true);
        },
        onPointerCancel({ nativeEvent: p }: PointerEvent) {
          if (active.current?.id === p.pointerId) abort();
        },
        // Клавиатура и экранный диктор. Обычный клик уже обработан в pointerup.
        onClick(e: React.MouseEvent) { if (e.detail === 0) press(); },
        onKeyDown(e: React.KeyboardEvent) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          if (!e.repeat) press();
        },
      };
    }
    return {
      onStartShouldSetResponder: () => !active.current && actions.canStart(r, c),
      onResponderGrant({ nativeEvent: p }: GestureResponderEvent) {
        begin(r, c, p.identifier, p.pageX, p.pageY);
      },
      onResponderMove({ nativeEvent: p }: GestureResponderEvent) {
        if (p.touches.length > 1) abort();
        else track(p.identifier, p.pageX, p.pageY, false);
      },
      onResponderRelease({ nativeEvent: p }: GestureResponderEvent) {
        if (active.current?.id !== p.identifier) abort();
        else track(p.identifier, p.pageX, p.pageY, true);
      },
      onResponderTerminationRequest: () => false,
      onResponderTerminate: abort,
      onAccessibilityTap: press,
      accessibilityActions: [{ name: 'activate' }],
      onAccessibilityAction: press,
    };
  };
}

