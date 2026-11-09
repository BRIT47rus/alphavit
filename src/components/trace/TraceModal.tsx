/**
 * Модалка «Обведи букву» рисовалки trace-letter — тренировка формы буквы.
 * Упрощённая версия: бледная буква-шаблон + рисование поверх (без проверки).
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import { Modal, PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { hexToRgba } from '../../utils/studyColors';
import { strokePath } from '../../utils/traceShapes';

export default function TraceModal({ visible, letter, color, reduceMotion, onClose }: {
  visible: boolean;
  letter: string;
  color: string;
  reduceMotion: boolean;
  onClose: () => void;
}) {
  const [strokes, setStrokes] = useState<number[][][]>([]);
  const [live, setLive] = useState<number[][] | null>(null);
  const liveRef = useRef<number[][] | null>(null);
  const areaRef = useRef<View | null>(null);
  const sizeRef = useRef({ w: 1, h: 1 });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const { w, h } = sizeRef.current;
          const pts = [[locationX / w, locationY / h]];
          liveRef.current = pts;
          setLive(pts);
        },
        onPanResponderMove: (evt) => {
          const liveNow = liveRef.current;
          if (!liveNow) return;
          const { w, h } = sizeRef.current;
          const { locationX, locationY } = evt.nativeEvent;
          const last = liveNow[liveNow.length - 1];
          const nx = locationX / w;
          const ny = locationY / h;
          if (last && Math.hypot(nx - last[0], ny - last[1]) < 0.01) return;
          const pts = [...liveNow, [nx, ny]];
          liveRef.current = pts;
          setLive(pts);
        },
        onPanResponderRelease: () => {
          const liveNow = liveRef.current;
          if (liveNow && liveNow.length > 1) {
            setStrokes((prev) => [...prev, liveNow]);
          }
          liveRef.current = null;
          setLive(null);
        },
      }),
    [],
  );

  const reset = useCallback(() => {
    setStrokes([]);
    setLive(null);
    liveRef.current = null;
  }, []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: APP_THEME.overlayLight,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: '86%',
            maxWidth: 460,
            backgroundColor: APP_THEME.surface,
            borderRadius: 24,
            padding: 14,
            alignItems: 'center',
            ...SIZES.shadowLg,
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.textSecondary }}>
            Обведи букву
          </Text>

          {/* Область буквы: бледный шаблон + штрихи поверх */}
          <View
            ref={areaRef}
            {...panResponder.panHandlers}
            accessibilityLabel={`Шаблон буквы ${letter}. Обведи её пальцем`}
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              sizeRef.current = { w: Math.max(1, width), h: Math.max(1, height) };
            }}
            style={{
              width: '100%',
              height: 240,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 8,
              borderRadius: 16,
              backgroundColor: APP_THEME.surfaceLight,
              overflow: 'hidden',
            }}
          >
            <Text
              style={{
                fontSize: 190,
                lineHeight: 210,
                fontWeight: 'bold',
                color: hexToRgba(color, 0.25),
              }}
            >
              {letter}
            </Text>
            <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
              {[...strokes, ...(live ? [live] : [])].map((pts, i) => (
                <Path
                  key={i}
                  d={strokePath(pts, sizeRef.current.w, sizeRef.current.h)}
                  stroke={color}
                  strokeWidth={8}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </Svg>
          </View>

          {/* Кнопки */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <TouchableOpacity
              onPress={reset}
              accessibilityRole="button"
              accessibilityLabel="Стереть всё"
              style={{
                paddingVertical: 8,
                paddingHorizontal: 18,
                borderRadius: 14,
                backgroundColor: APP_THEME.surfaceMuted,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.textPrimary }}>
                🧽 Сначала
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Готово, закрыть тренировку"
              style={{
                paddingVertical: 8,
                paddingHorizontal: 18,
                borderRadius: 14,
                backgroundColor: APP_THEME.accentGreen,
                ...SIZES.shadowSm,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.textDark }}>
                ✓ Готово
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
