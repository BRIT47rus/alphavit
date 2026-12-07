import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';

export type WordOptionState = 'idle' | 'right' | 'wrong' | 'dim';

/**
 * Вариант ответа «Слова с картинками»: широкая кнопка с одним словом.
 * right - зелёная вспышка, wrong - красная с тряской, dim - приглушённая
 * (остальные варианты после ответа). reduceMotion - без тряски и пружинки.
 */
export default function WordOption({
  label,
  state,
  disabled,
  onPress,
  fontSize,
  height,
  reduceMotion,
}: {
  label: string;
  state: WordOptionState;
  disabled: boolean;
  onPress: () => void;
  fontSize: number;
  height: number;
  reduceMotion: boolean;
}) {
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) return;
    if (state === 'wrong') {
      shake.setValue(0);
      Animated.sequence([
        Animated.timing(shake, { toValue: -8, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 8, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -6, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 55, useNativeDriver: true }),
      ]).start();
    } else if (state === 'right') {
      pop.setValue(1);
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.06, duration: 130, useNativeDriver: true }),
        Animated.timing(pop, { toValue: 1, duration: 130, useNativeDriver: true }),
      ]).start();
    }
  }, [state, reduceMotion, shake, pop]);

  const backgroundColor =
    state === 'right' ? APP_THEME.accentGreen : state === 'wrong' ? APP_THEME.accentRed : APP_THEME.surface;
  const textColor = state === 'right' || state === 'wrong' ? APP_THEME.textOnAccent : APP_THEME.textPrimary;

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={() => playSfx('click')}
      disabled={disabled}
      activeOpacity={0.8}
      style={[
        styles.box,
        {
          height,
          borderRadius: SIZES.radiusLg,
          backgroundColor,
          opacity: state === 'dim' ? 0.5 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: state === 'right' }}
    >
      <Animated.View
        style={[
          styles.inner,
          { transform: [{ translateX: shake }, { scale: pop }] },
        ]}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.text, { fontSize, color: textColor }]}
        >
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  box: {
    alignSelf: 'stretch',
    borderWidth: 3,
    borderColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingMd,
  },
  text: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
