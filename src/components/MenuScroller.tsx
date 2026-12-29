import React, { useCallback, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';

import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

type Props = {
  /** x - горизонтальная прокрутка (ландшафт), y - вертикальная (портрет). */
  axis: 'x' | 'y';
  pageByScreen?: boolean;
  reduceMotion?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

const ARROW_SIZE = 44;
/** Доля видимой области, на которую сдвигает одна стрелка. */
const STEP_RATIO = 0.7;
/** Допуск на округления: стрелка пропадает, когда до края меньше пикселя. */
const EDGE_EPS = 2;

/**
 * Прокрутка меню с кнопками-стрелками по краям (детская тап-зона ≥ 44 px).
 * Стрелки видны только там, где есть что прокручивать: слева/справа в ландшафте,
 * сверху/снизу в портрете.
 */
export default function MenuScroller({ axis, style, contentContainerStyle, children, pageByScreen, reduceMotion }: Props) {
  const ref = useRef<ScrollView>(null);
  const [pos, setPos] = useState(0);
  const [viewLen, setViewLen] = useState(0);
  const [contentLen, setContentLen] = useState(0);
  const horizontal = axis === 'x';

  const maxPos = Math.max(0, contentLen - viewLen);
  const canBack = pos > EDGE_EPS;
  const canFwd = maxPos - pos > EDGE_EPS;

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const o = e.nativeEvent.contentOffset;
      setPos(horizontal ? o.x : o.y);
    },
    [horizontal],
  );

  const go = (dir: -1 | 1) => {
    const step = pageByScreen ? viewLen : viewLen * STEP_RATIO;
    const target = Math.max(0, Math.min(maxPos, pos + dir * step));
    ref.current?.scrollTo(horizontal ? { x: target, animated: !reduceMotion } : { y: target, animated: !reduceMotion });
  };

  const arrow = (dir: -1 | 1) => {
    const label = horizontal
      ? dir < 0 ? 'Прокрутить влево' : 'Прокрутить вправо'
      : dir < 0 ? 'Прокрутить вверх' : 'Прокрутить вниз';
    const glyph = horizontal ? (dir < 0 ? '◀' : '▶') : dir < 0 ? '▲' : '▼';
    const pos_ = horizontal
      ? dir < 0 ? styles.arrowLeft : styles.arrowRight
      : dir < 0 ? styles.arrowTop : styles.arrowBottom;
    return (
      <TouchableOpacity
        onPress={() => go(dir)}
        accessibilityRole="button"
        accessibilityLabel={label}
        activeOpacity={0.8}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        style={[styles.arrow, pos_, pageByScreen && !horizontal && [
          styles.arrowSide, dir < 0 ? { top: ARROW_SIZE } : { bottom: ARROW_SIZE },
        ]]}
      >
        <Text style={styles.arrowText}>{glyph}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.wrap, style]}>
      <ScrollView
        ref={ref}
        horizontal={horizontal}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onLayout={(e) => setViewLen(horizontal ? e.nativeEvent.layout.width : e.nativeEvent.layout.height)}
        onContentSizeChange={(w, h) => setContentLen(horizontal ? w : h)}
        style={styles.scroll}
        contentContainerStyle={contentContainerStyle}
      >
        {children}
      </ScrollView>
      {canBack && arrow(-1)}
      {canFwd && arrow(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  scroll: { flex: 1 },
  arrow: {
    position: 'absolute',
    width: ARROW_SIZE,
    height: ARROW_SIZE,
    borderRadius: ARROW_SIZE / 2,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...SIZES.shadowSm,
  },
  arrowText: { fontSize: 18, color: APP_THEME.textPrimary, fontWeight: '800' },
  arrowLeft: { left: 2, top: '50%', marginTop: -ARROW_SIZE / 2 },
  arrowRight: { right: 2, top: '50%', marginTop: -ARROW_SIZE / 2 },
  arrowTop: { top: 2, left: '50%', marginLeft: -ARROW_SIZE / 2 },
  arrowBottom: { bottom: 2, left: '50%', marginLeft: -ARROW_SIZE / 2 },
  arrowSide: { left: 'auto', right: 2, marginLeft: 0 },
});
