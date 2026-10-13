import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';

type Props = {
  /** Дополнительный размер (например, для маленьких экранов) */
  size?: number;
};

/**
 * Кнопка "Назад" — круглая синяя кнопка с белой стрелкой.
 * Возвращает на предыдущий экран через router.back().
 */
export default function BackButton({ size }: Props) {
  const router = useRouter();
  const r = useResponsive();

  const btnSize = size ?? r.s(r.isSmall ? 44 : 52);
  const arrowSize = btnSize * 0.5;

  return (
    <TouchableOpacity
      onPress={() => router.back()}
      activeOpacity={0.7}
      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      style={[
        styles.button,
        {
          width: btnSize,
          height: btnSize,
          borderRadius: btnSize / 2,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel="Назад"
    >
      {/* Внутренний круг для эффекта "вдавленности" */}
      <View
        style={[
          styles.inner,
          {
            width: btnSize - 4,
            height: btnSize - 4,
            borderRadius: (btnSize - 4) / 2,
          },
        ]}
      />
      {/* Белая стрелка */}
      <Svg
        width={arrowSize}
        height={arrowSize}
        viewBox="0 0 24 24"
        style={styles.arrow}
      >
        <Path
          d="M15 4 L7 12 L15 20"
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  inner: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  arrow: {
    position: 'relative',
    zIndex: 2,
  },
});
