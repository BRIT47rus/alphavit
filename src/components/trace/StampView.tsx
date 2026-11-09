/**
 * Штамп на холсте рисовалки trace-letter: формочка или эмодзи.
 * Активный (editing) перетаскивается и настраивается панелью под ним;
 * зафиксированный — статичная картинка.
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { APP_THEME, DRAW_PALETTE } from '../../utils/theme';
import ShapeGlyph from './ShapeGlyph';
import SizeSlider from './SizeSlider';
import { SHAPE_LABELS, type ShapeKind, type Stamp } from '../../data/traceStamps';

export default function StampView({ stamp, boardW, boardH, panelW, panelH, reduceMotion, disabled, onChange, onSizeChange, onRotationChange, onColorChange, onApply, onDelete, onWidthChange }: {
  stamp: Stamp;
  boardW: number;
  boardH: number;
  panelW: number;
  panelH: number;
  reduceMotion: boolean;
  disabled: boolean;
  onChange: (id: number, x: number, y: number) => void;
  onSizeChange: (id: number, size: number) => void;
  onRotationChange: (id: number, rotation: number) => void;
  onColorChange: (id: number, color: string) => void;
  onApply: (id: number) => void;
  onDelete: (id: number) => void;
  onWidthChange: (id: number, width: number) => void;
}) {
  const posRef = useRef({ x: stamp.x, y: stamp.y });
  posRef.current = { x: stamp.x, y: stamp.y };
  const startRef = useRef({ x: stamp.x, y: stamp.y });
  // Палец вышел за пределы холста — штамп помечен на удаление
  const dragOutRef = useRef(false);
  // Фактическая высота панели: оценка panelH нужна только до первого layout'а
  const [measuredPanelH, setMeasuredPanelH] = useState(0);

  // Кружки палитры: подбираем размер и зазор так, чтобы влезло целое число колонок
  // (было жёстко 20×20 без запаса — для детского пальца слишком мелко)
  const colorCols = panelW >= 160 ? 5 : 4;
  const colorGap = Math.max(4, Math.round(panelW / 30));
  const colorSize = Math.min(
    30,
    Math.floor((panelW - 16 - colorGap * (colorCols - 1)) / colorCols),
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Тащить можно только активный (editing) штамп
        onStartShouldSetPanResponder: () => !disabled && stamp.editing,
        onMoveShouldSetPanResponder: () => !disabled && stamp.editing,
        // Жест не отдаём холсту — иначе штрих начнётся под наклейкой
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startRef.current = { ...posRef.current };
          dragOutRef.current = false;
        },
        onPanResponderMove: (_, g) => {
          if (disabled || !stamp.editing) return;
          const rawX = startRef.current.x + g.dx;
          const rawY = startRef.current.y + g.dy;
          // Отпустил за краем холста — штамп будет удалён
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

  // Пределы размера штампа (для нормализации ползунка)
  const boardBase = Math.min(boardW, boardH);
  const minSize = Math.round(boardBase * 0.08);
  const maxSize = Math.round(boardBase * 0.5);

  // Пределы толщины обводки формочки: от 1px до 15% размера фигуры (минимум 8px)
  const minStrokeWidth = 1;
  const maxStrokeWidth = Math.max(8, Math.round(stamp.size * 0.15));

  // Появление штампа — пружинка (reduceMotion — сразу конечное состояние)
  const enterScale = useSharedValue(reduceMotion ? 1 : 0.3);
  useEffect(() => {
    if (reduceMotion) {
      enterScale.value = 1;
      return;
    }
    enterScale.value = withSequence(
      withTiming(1.15, { duration: 180, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 8, stiffness: 200 }),
    );
  }, [reduceMotion, enterScale]);

  const enterStyle = useAnimatedStyle(() => ({ transform: [{ scale: enterScale.value }] }));

  // Панель редактирования — slide down + fade
  const panelOpacity = useSharedValue(0);
  const panelTranslateY = useSharedValue(-10);
  useEffect(() => {
    if (!stamp.editing) return;
    if (reduceMotion) {
      panelOpacity.value = 1;
      panelTranslateY.value = 0;
      return;
    }
    panelOpacity.value = withTiming(1, { duration: 200 });
    panelTranslateY.value = withSpring(0, { damping: 12 });
  }, [stamp.editing, reduceMotion, panelOpacity, panelTranslateY]);

  const panelAnimStyle = useAnimatedStyle(() => ({
    opacity: panelOpacity.value,
    transform: [{ translateY: panelTranslateY.value }],
  }));

  // Панель под штампом; если снизу не влезает — над штампом.
  // По горизонтали зажата в границы холста, по вертикали — тоже (иначе у штампа
  // у верхнего края панель уезжала за холст и была недоступна).
  const stampLeft = stamp.x - stamp.size / 2;
  const stampTop = stamp.y - stamp.size / 2;
  const panelHeight = measuredPanelH > 0 ? measuredPanelH : panelH;
  const spaceBelow = boardH - (stampTop + stamp.size) - 8;
  const spaceAbove = stampTop - 8;
  const panelBelow = spaceBelow >= panelHeight || spaceBelow >= spaceAbove;
  const panelLeft = Math.max(4, Math.min(stamp.x - panelW / 2, boardW - panelW - 4)) - stampLeft;
  const desiredTop = panelBelow ? stamp.size + 8 : -(panelHeight + 8);
  const panelTop = Math.max(
    4 - stampTop,
    Math.min(desiredTop, boardH - stampTop - panelHeight - 4),
  );

  return (
    <View
      style={{
        position: 'absolute',
        left: stampLeft,
        top: stamp.y - stamp.size / 2,
        width: stamp.size,
        height: stamp.size,
        // Активный штамп — поверх остальных (его панель перекрывает соседей)
        zIndex: stamp.editing ? 100 : 1,
      }}
    >
      {/* Сам штамп — появляется с пружинкой, вращается, перетаскивается */}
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

      {/* Панель контролов — НЕ вращается, появляется slide-down'ом; скрыта при флипе */}
      {stamp.editing && !disabled && (
        <Animated.View
          onLayout={(e) => {
            const height = Math.round(e.nativeEvent.layout.height);
            if (height > 0 && height !== measuredPanelH) setMeasuredPanelH(height);
          }}
          style={[
            panelAnimStyle,
            {
              position: 'absolute',
              top: panelTop,
              left: panelLeft,
              width: panelW,
              backgroundColor: APP_THEME.surface,
              borderRadius: 16,
              padding: 8,
              paddingTop: 16, // запас под цветную полоску сверху
              borderWidth: 2,
              borderColor: APP_THEME.accentBlue,
              boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 16, color: APP_THEME.shadowXlColor }],
            },
          ]}
        >
          {/* Цветная полоска сверху панели */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 4,
              backgroundColor: APP_THEME.accentBlue,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
            }}
          />
          {/* Размер */}
          <Text style={{ fontSize: 10, color: APP_THEME.textSecondary, marginBottom: 2 }}>
            Размер
          </Text>
          <SizeSlider
            value={(stamp.size - minSize) / (maxSize - minSize)}
            onChange={(v) => onSizeChange(stamp.id, minSize + v * (maxSize - minSize))}
            disabled={false}
            label="Размер штампа"
            preview={null}
          />

          {/* Наклон */}
          <Text style={{ fontSize: 10, color: APP_THEME.textSecondary, marginTop: 6, marginBottom: 2 }}>
            Наклон: {Math.round(stamp.rotation)}°
          </Text>
          <SizeSlider
            value={stamp.rotation / 360}
            onChange={(v) => onRotationChange(stamp.id, v * 360)}
            disabled={false}
            label="Угол наклона"
            preview={null}
          />

          {/* Толщина обводки — только для формочек (эмодзи не имеют обводки).
              Меняется мгновенно; превью-точка растёт вместе с толщиной */}
          {stamp.kind !== 'emoji' && (
            <>
              <Text
                style={{
                  fontSize: 10,
                  color: APP_THEME.textSecondary,
                  marginTop: 6,
                  marginBottom: 2,
                  textAlign: 'center',
                }}
              >
                Толщина: {Math.round(stamp.width)} px
              </Text>
              <SizeSlider
                value={(stamp.width - minStrokeWidth) / (maxStrokeWidth - minStrokeWidth)}
                onChange={(v) =>
                  onWidthChange(stamp.id, Math.round(minStrokeWidth + v * (maxStrokeWidth - minStrokeWidth)))
                }
                disabled={false}
                label="Толщина обводки"
                preview={
                  <View
                    style={{
                      width: Math.min(26, Math.max(3, Math.round(stamp.width))),
                      height: Math.min(26, Math.max(3, Math.round(stamp.width))),
                      borderRadius: Math.min(13, Math.max(1, Math.round(stamp.width / 2))),
                      backgroundColor: stamp.color,
                    }}
                  />
                }
              />
            </>
          )}

          {/* Цвет — только для формочек, эмодзи всегда цветные.
              Меняется мгновенно, как и ползунки */}
          {stamp.kind !== 'emoji' && (
            <>
              <Text
                style={{
                  fontSize: 10,
                  color: APP_THEME.textSecondary,
                  marginTop: 6,
                  marginBottom: 4,
                  textAlign: 'center',
                }}
              >
                Цвет
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: colorGap,
                  marginBottom: 4,
                }}
              >
                {DRAW_PALETTE.map((c) => (
                  <TouchableOpacity
                    key={c.label}
                    onPress={() => onColorChange(stamp.id, c.color)}
                    hitSlop={7}
                    style={{
                      width: colorSize,
                      height: colorSize,
                      borderRadius: colorSize / 2,
                      backgroundColor: c.color,
                      // Активный цвет — рамка темнее и толще; у белого рамка видна всегда
                      borderWidth: stamp.color === c.color ? 2 : 1,
                      borderColor:
                        stamp.color === c.color ? APP_THEME.textDark : APP_THEME.hairline,
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Цвет: ${c.label}`}
                    accessibilityState={{ selected: stamp.color === c.color }}
                  />
                ))}
              </View>
            </>
          )}

          {/* Готово — зафиксировать */}
          <TouchableOpacity
            onPress={() => onApply(stamp.id)}
            style={{
              marginTop: 8,
              paddingVertical: 6,
              borderRadius: 8,
              backgroundColor: APP_THEME.accentGreen,
              alignItems: 'center',
            }}
            accessibilityRole="button"
            accessibilityLabel="Применить размер и наклон"
          >
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: APP_THEME.textDark }}>
              ✓ Готово
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}
