/**
 * Источник штампа в палитре рисовалки trace-letter: тап - поставить в центр
 * холста, перетаскивание - бросить на холст в точке отпускания.
 * height не задан - кнопка растягивается на высоту ряда (авто-заполнение панели).
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import { useMemo, useRef, type ReactNode } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

// Стиль, который кнопка использовала из StyleSheet экрана (те же токены)
const styles = StyleSheet.create({
  stampSource: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: 'transparent',
    ...SIZES.shadowSm,
  },
});

export default function StampSource({ preview, label, height, disabled, onTap, onDragStart, onDragMove, onDrop, onDragCancel }: {
  preview: ReactNode;
  label: string;
  height?: number;
  disabled: boolean;
  onTap: () => void;
  onDragStart: () => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDrop: (pageX: number, pageY: number, moved: boolean) => void;
  onDragCancel: () => void;
}) {
  const movedRef = useRef(false);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: () => !disabled,
        onMoveShouldSetPanResponderCapture: () => !disabled,
        onPanResponderGrant: () => {
          movedRef.current = false;
          if (!disabled) onDragStart();
        },
        onPanResponderMove: (evt, g) => {
          if (disabled) return;
          if (Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6) movedRef.current = true;
          if (movedRef.current) onDragMove(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
        },
        onPanResponderRelease: (evt) => {
          onDrop(evt.nativeEvent.pageX, evt.nativeEvent.pageY, movedRef.current);
        },
        onPanResponderTerminate: () => {
          onDragCancel();
        },
      }),
    [disabled, onDragStart, onDragMove, onDrop, onDragCancel],
  );

  return (
    <View
      {...panResponder.panHandlers}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.stampSource, { height, opacity: disabled ? 0.6 : 1 }]}
    >
      {/* Превью статично - без пульсации */}
      {preview}
    </View>
  );
}
