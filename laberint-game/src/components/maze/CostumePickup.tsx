import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { CatPickupKind, CatSkinId } from '../../data/catSkins';
import EffectIcon, { type EffectIconKind } from './EffectIcon';

const PICKUP_ICON: Record<CatPickupKind, EffectIconKind> = {
  gem: 'gem',
  wand: 'wand',
  parrot: 'parrot',
  star: 'star',
  coin: 'coin',
  heart: 'heart',
  snowflake: 'freeze',
};

/**
 * Костюмный предмет на поле (палочка волшебника, звёздочка космонавта,
 * попугай пирата и т.д.): парит в светящемся кружке. Подбор включает
 * магнит для нужной буквы.
 */
export default function CostumePickup({
  x,
  y,
  cell,
  kind,
  skin,
  reduceMotion,
}: {
  x: number;
  y: number;
  cell: number;
  kind: CatPickupKind;
  skin: CatSkinId;
  reduceMotion: boolean;
}) {
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      bob.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, reduceMotion]);

  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.1] });
  const scale = bob.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });
  const ringColor =
    skin === 'wizard'
      ? APP_THEME.accentViolet
      : skin === 'astro' || skin === 'crown' || skin === 'tophat'
        ? APP_THEME.accentGold
        : skin === 'pirate'
          ? APP_THEME.accentRed
          : skin === 'bow'
            ? APP_THEME.accentPink
            : skin === 'scarf'
              ? APP_THEME.accentCyan
              : APP_THEME.accentGold;
  const size = cell * 0.68;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          left: x * cell,
          top: y * cell,
          width: cell,
          height: cell,
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      <View
        style={[
          styles.bubble,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: ringColor,
            backgroundColor: APP_THEME.surfaceLight,
          },
          SIZES.shadowSm,
        ]}
      >
        <View
          style={[
            styles.halo,
            {
              width: size * 0.78,
              height: size * 0.78,
              borderRadius: size * 0.39,
              backgroundColor: ringColor,
            },
          ]}
        />
        <EffectIcon kind={PICKUP_ICON[kind]} size={cell * 0.4} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    overflow: 'hidden',
  },
  halo: {
    position: 'absolute',
    opacity: 0.16,
  },
});
