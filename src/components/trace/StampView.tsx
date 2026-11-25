/**
 * Штамп на холсте рисовалки trace-letter: формочка или эмодзи.
 * Активный (editing) перетаскивается; панель редактирования теперь
 * вынесена в `StampEditPanel` внизу экрана (не перекрывает штамп).
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import { useEffect, useMemo, useRef } from 'react';
import { PanResponder, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import ShapeGlyph from './ShapeGlyph';
import { SHAPE_LABELS, type ShapeKind, type Stamp } from '../../data/traceStamps';

export default function StampView({ stamp, boardW, boardH, reduceMotion, disabled, onChange, onDelete }: {
  stamp: Stamp;
  boardW: number;
  boardH: number;
  reduceMotion: boolean;
  disabled: boolean;
  onChange: (id: number, x: number, y: number) => void;
  onDelete: (id: number) => void;
}) {
  const posRef = useRef({ x: stamp.x, y: stamp.y });
  posRef.current = { x: stamp.x, y: stamp.y };
  const startRef = useRef({ x: stamp.x, y: stamp.y });
  // Палец вышел за пределы холста - штамп помечен на удаление
  const dragOutRef = useRef(false);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Тащить можно только активный (editing) штамп
        onStartShouldSetPanResponder: () => !disabled && stamp.editing,
        onMoveShouldSetPanResponder: () => !disabled && stamp.editing,
        // Жест не отдаём холсту - иначе штрих начнётся под наклейкой
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startRef.current = { ...posRef.current };
          dragOutRef.current = false;
        },
        onPanResponderMove: (_, g) => {
          if (disabled || !stamp.editing) return;
          const rawX = startRef.current.x + g.dx;
          const rawY = startRef.current.y + g.dy;
          // Отпустил за краем холста - штамп будет удалён
          dragOutRef.current = rawX < 0 || rawX > boardW || rawY < 0 || rawY > boardH;
          const half = stamp.size / 2;
          const x = Math.min(Math.max(rawX, half), Math.max(half, boardW - half));
          const y = Math.min(Math.max(rawY, half), Math.max(half, boardH - half));
          onChange(stamp.id, x, y);
        },
        onPanResponderRelease: () => {
          if (dragOutRef.current) onDelete(stamp.id);
          dragOutRef.current = false;
        },
      }),
    [stamp.id, stamp.size, stamp.editing, boardW, boardH, disabled, onChange, onDelete],
  );

  // Появление штампа - одноразовая пружинка.
  // ВАЖНО: запускается только в эффекте при монтировании, иначе каждый
  // re-render (например, во время drag) перезапускал анимацию и штамп
  // выглядел как непрерывная пульсация.
  const enterScale = useSharedValue(reduceMotion ? 1 : 0.3);
  useEffect(() => {
    if (reduceMotion) {
      enterScale.value = 1;
    } else {
      enterScale.value = withSequence(
        withTiming(1.15, { duration: 180, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 8, stiffness: 200 }),
      );
    }
  }, [reduceMotion, enterScale]);

  const enterStyle = useAnimatedStyle(() => ({ transform: [{ scale: enterScale.value }] }));

  return (
    <View
      style={{
        position: 'absolute',
        left: stamp.x - stamp.size / 2,
        top: stamp.y - stamp.size / 2,
        width: stamp.size,
        height: stamp.size,
        // Активный штамп - поверх остальных
        zIndex: stamp.editing ? 100 : 1,
      }}
    >
      {/* Сам штамп - появляется с пружинкой, вращается, перетаскивается */}
      <Animated.View style={[{ flex: 1 }, enterStyle]}>
        <View
          {...panResponder.panHandlers}
          accessibilityLabel={
            stamp.kind === 'emoji'
              ? `Эмодзи ${stamp.value}`
              : `Формочка ${SHAPE_LABELS[stamp.value as ShapeKind]}`
          }
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: `${stamp.rotation}deg` }],
          }}
        >
          {stamp.kind === 'emoji' ? (
            <Text style={{ fontSize: stamp.size * 0.92, lineHeight: stamp.size, textAlign: 'center' }}>
              {stamp.value}
            </Text>
          ) : (
            <ShapeGlyph
              shape={stamp.value as ShapeKind}
              size={stamp.size}
              color={stamp.color}
              strokeWidth={stamp.width}
            />
          )}
        </View>
      </Animated.View>
    </View>
  );
}
