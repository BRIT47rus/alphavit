import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';
import { playSfx } from '../../utils/sounds';
import type { Dir } from '../../utils/mazeEngine';

type Props = {
  /** Куда идёт котёнок. */
  onDir: (dir: Dir) => void;
  /** Вертикальная раскладка (столбик справа от поля в ландшафте). */
  vertical?: boolean;
  /** Явный размер кнопки (по умолчанию - адаптивный). */
  size?: number;
};

const BUTTONS: { dir: Dir; glyph: string; label: string }[] = [
  { dir: 'up', glyph: '▲', label: 'Вверх' },
  { dir: 'left', glyph: '◀', label: 'Налево' },
  { dir: 'down', glyph: '▼', label: 'Вниз' },
  { dir: 'right', glyph: '▶', label: 'Направо' },
];

/**
 * Экранный D-pad для самых маленьких: четыре крупные кнопки со стрелками.
 * Показывается на тач-устройствах (см. maze.tsx); свайпы и клавиатура
 * работают параллельно. Правило детских тапов: кнопки ≥ 44px + hitSlop.
 */
export default function Dpad({ onDir, vertical = false, size: sizeProp }: Props) {
  const r = useResponsive();
  const size = sizeProp ?? r.s(r.isSmall ? 50 : 58);

  return (
    <View style={[styles.pad, vertical ? styles.padVertical : styles.padRow]}>
      {BUTTONS.map((b) => (
        <Pressable
          key={b.dir}
          onPress={() => {
            playSfx('click');
            onDir(b.dir);
          }}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          accessibilityRole="button"
          accessibilityLabel={b.label}
          style={({ pressed }) => [
            styles.button,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Text style={[styles.glyph, { fontSize: size * 0.42 }]}>{b.glyph}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  padRow: {
    flexDirection: 'row',
  },
  padVertical: {
    flexDirection: 'column',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentBlue,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...SIZES.shadowMd,
  },
  glyph: {
    color: APP_THEME.surface,
    fontWeight: 'bold',
  },
});
