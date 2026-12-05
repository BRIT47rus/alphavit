import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text } from 'react-native';
import { APP_THEME } from '../../utils/theme';

/** Всплывающая собранная буква: поднимается и тает над клеткой. */
export type FloatLetter = { char: string; x: number; y: number; key: number };

/** Всплывающая буква над клеткой собранной буквы. */
export default function FloatChar({ item, cell }: { item: FloatLetter; cell: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- одноразовая анимация по key
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: item.x * cell,
        top: item.y * cell,
        width: cell,
        height: cell,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [
          { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.9] }) },
        ],
      }}
    >
      <Text style={{ fontSize: cell * 0.6, fontWeight: 'bold', color: APP_THEME.accentBlueDark }}>
        {item.char}
      </Text>
    </Animated.View>
  );
}
