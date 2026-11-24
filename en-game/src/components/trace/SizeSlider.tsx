/**
 * Ползунок размера штампов рисовалки trace-letter: дорожка + ручка.
 * Тап по дорожке и перетаскивание меняют значение, превью слева растёт
 * вместе со значением — ребёнок видит результат.
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

export default function SizeSlider({ value, onChange, disabled, preview, label, trackHeight = 32 }: {
  value: number; // 0..1
  onChange: (v: number) => void;
  disabled: boolean;
  preview: ReactNode;
  label: string;
  /** Высота зоны касания трека (по умолчанию 32; на портрете trace-letter — 44) */
  trackHeight?: number;
}) {
  const KNOB = 18; // диаметр ручки, px
  const trackRef = useRef<View | null>(null);
  const [trackW, setTrackW] = useState(0);

  // Значение из координаты пальца: центр ручки следует за пальцем
  const valueFrom = (pageX: number, bx: number, bw: number): number =>
    Math.min(1, Math.max(0, (pageX - bx - KNOB / 2) / Math.max(1, bw - KNOB)));

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabled,
        onMoveShouldSetPanResponder: () => !disabled,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          trackRef.current?.measureInWindow((bx, _by, bw) => {
            onChange(valueFrom(evt.nativeEvent.pageX, bx, bw));
          });
        },
        onPanResponderMove: (evt) => {
          // Мерьём на каждом движении: дорожка может смещаться
          // (например, панель штампа сдвигается при изменении размера)
          trackRef.current?.measureInWindow((bx, _by, bw) => {
            onChange(valueFrom(evt.nativeEvent.pageX, bx, bw));
          });
        },
      }),
    [disabled, onChange],
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, width: '100%' }}>
      {/* Превью — растёт вместе со значением ползунка */}
      <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
        {preview}
      </View>
      {/* Дорожка с ручкой */}
      <View
        ref={trackRef}
        {...panResponder.panHandlers}
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
        style={{ flex: 1, height: trackHeight, justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}
      >
        <View style={{ height: 8, borderRadius: 4, backgroundColor: APP_THEME.hairline }} />
        <View
          style={{
            position: 'absolute',
            left: value * Math.max(0, trackW - KNOB),
            top: (32 - KNOB) / 2,
            width: KNOB,
            height: KNOB,
            borderRadius: KNOB / 2,
            backgroundColor: APP_THEME.surface,
            borderWidth: 3,
            borderColor: APP_THEME.accentBlue,
            ...SIZES.shadowSm,
          }}
        />
      </View>
    </View>
  );
}
