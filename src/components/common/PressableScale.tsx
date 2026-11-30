/**
 * Кнопка-карточка с лёгким пресс-скейлом (нажал - сжалась, отпустил -
 * пружинка назад). Оборачивает Pressable + Animated.View; стили и
 * доступность пробрасываются наружу. «Уменьшить движение»: скейл
 * отключается, остаётся обычный тап.
 */
import React, { useRef } from 'react';
import { Animated, Easing, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { useReduceMotion } from '../../utils/motion';

export default function PressableScale({
  onPress,
  style,
  activeScale = 0.96,
  disabled,
  accessibilityLabel,
  children,
}: {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  activeScale?: number;
  disabled?: boolean;
  accessibilityLabel: string;
  children: React.ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (value: number) => {
    Animated.timing(scale, {
      toValue: value,
      duration: 110,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (!reduceMotion) to(activeScale);
      }}
      onPressOut={() => {
        if (!reduceMotion) to(1);
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={styles.pressable}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    alignSelf: 'auto',
  },
});
