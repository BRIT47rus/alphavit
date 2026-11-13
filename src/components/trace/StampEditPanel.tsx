/**
 * Панель редактирования активного штампа рисовалки trace-letter.
 * Показывается вместо инструментов в правой колонке, пока штамп выбран:
 * ползунки, цвет (для формочек), «✕ Отмена» (штамп удаляется) и «✓ Готово».
 */
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { APP_THEME, DRAW_PALETTE } from '../../utils/theme';
import SizeSlider from './SizeSlider';
import { type Stamp } from '../../data/traceStamps';

export default function StampEditPanel({
  stamp,
  boardBase,
  width,
  onSizeChange,
  onRotationChange,
  onWidthChange,
  onColorChange,
  onApply,
  onCancel,
}: {
  stamp: Stamp;
  boardBase: number;
  width: number;
  onSizeChange: (id: number, size: number) => void;
  onRotationChange: (id: number, rotation: number) => void;
  onWidthChange: (id: number, width: number) => void;
  onColorChange: (id: number, color: string) => void;
  onApply: (id: number) => void;
  onCancel: (id: number) => void;
}) {
  const minSize = Math.round(boardBase * 0.08);
  const maxSize = Math.round(boardBase * 0.5);

  const minStrokeWidth = 1;
  const maxStrokeWidth = Math.max(8, Math.round(stamp.size * 0.15));

  const isShape = stamp.kind !== 'emoji';
  const colorCols = 5;
  const colorGap = 4;
  const colorSize = Math.max(14, Math.min(22, Math.floor((width - colorGap * (colorCols - 1)) / colorCols)));

  const labelStyle = { fontSize: 10, color: APP_THEME.textSecondary, marginBottom: 2 };
  const btnBase = {
    height: 40,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  return (
    <View style={{ flex: 1, width: '100%', gap: 6 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 6 }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text style={labelStyle}>Размер</Text>
          <SizeSlider
            value={(stamp.size - minSize) / (maxSize - minSize)}
            onChange={(v) => onSizeChange(stamp.id, minSize + v * (maxSize - minSize))}
            disabled={false}
            label="Размер штампа"
            preview={null}
          />
        </View>

        <View>
          <Text style={labelStyle}>Наклон: {Math.round(stamp.rotation)}°</Text>
          <SizeSlider
            value={stamp.rotation / 360}
            onChange={(v) => onRotationChange(stamp.id, v * 360)}
            disabled={false}
            label="Угол наклона"
            preview={null}
          />
        </View>

        {isShape && (
          <View>
            <Text style={labelStyle}>Толщина</Text>
            <SizeSlider
              value={(stamp.width - minStrokeWidth) / (maxStrokeWidth - minStrokeWidth)}
              onChange={(v) =>
                onWidthChange(stamp.id, Math.round(minStrokeWidth + v * (maxStrokeWidth - minStrokeWidth)))
              }
              disabled={false}
              label="Толщина обводки"
              preview={null}
            />
          </View>
        )}

        {isShape && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: colorGap }}>
            {DRAW_PALETTE.map((c) => (
              <TouchableOpacity
                key={c.label}
                onPress={() => onColorChange(stamp.id, c.color)}
                hitSlop={4}
                style={{
                  width: colorSize,
                  height: colorSize,
                  borderRadius: colorSize / 2,
                  backgroundColor: c.color,
                  borderWidth: stamp.color === c.color ? 2 : 1,
                  borderColor: stamp.color === c.color ? APP_THEME.textDark : APP_THEME.hairline,
                }}
                accessibilityRole="button"
                accessibilityLabel={`Цвет: ${c.label}`}
                accessibilityState={{ selected: stamp.color === c.color }}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: 6 }}>
        <TouchableOpacity
          onPress={() => onCancel(stamp.id)}
          style={[
            btnBase,
            { flex: 1, backgroundColor: APP_THEME.surface, borderWidth: 2, borderColor: APP_THEME.hairline },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Отменить добавление фигуры"
        >
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: APP_THEME.textDark }}>✕</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onApply(stamp.id)}
          style={[btnBase, { flex: 2, backgroundColor: APP_THEME.accentGreen }]}
          accessibilityRole="button"
          accessibilityLabel="Применить размер и наклон"
        >
          <Text style={{ fontSize: 13, fontWeight: 'bold', color: APP_THEME.textDark }}>✓ Готово</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
