/**
 * Спрайт кота на сцене «Найди котика».
 * Позиция/размер приходят уже в пикселях слоя сцены (масштабируются
 * вместе с зумом). Тапы ловит общий PanResponder сцены, поэтому слой
 * спрайта декоративный (`pointerEvents="none"`).
 */
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { CAT_SPRITES, type CatPlacement } from '../../data/catsScenes';

type Props = {
  placement: CatPlacement;
  left: number;
  top: number;
  width: number;
  height: number;
  found: boolean;
  /** Тик «горячо»: кот дёрнулся, когда тапнули рядом. */
  nudgeTick: number;
  reduceMotion: boolean;
};

export default function CatSprite({ placement, left, top, width, height, found, nudgeTick, reduceMotion }: Props) {
  const sprite = CAT_SPRITES[placement.sprite];
  const pop = useRef(new Animated.Value(1)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const wiggle = useRef(new Animated.Value(0)).current;
  const wasFound = useRef(false);

  useEffect(() => {
    if (found && !wasFound.current) {
      if (reduceMotion) {
        pop.setValue(1);
        hop.setValue(0);
      } else {
        pop.setValue(1.24);
        hop.setValue(-14);
        Animated.parallel([
          Animated.spring(pop, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }),
          Animated.spring(hop, { toValue: 0, friction: 5, tension: 160, useNativeDriver: true }),
        ]).start();
      }
    }
    wasFound.current = found;
  }, [found, hop, pop, reduceMotion]);

  useEffect(() => {
    if (nudgeTick <= 0 || reduceMotion) return;
    wiggle.setValue(0);
    Animated.sequence([
      Animated.timing(wiggle, { toValue: 1, duration: 65, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: -1, duration: 65, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 1, duration: 65, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 0, duration: 65, useNativeDriver: true }),
    ]).start();
  }, [nudgeTick, reduceMotion, wiggle]);

  const wiggleX = wiggle.interpolate({ inputRange: [-1, 0, 1], outputRange: [-5, 0, 5] });
  const badgeSize = Math.max(15, Math.min(28, height * 0.22));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.sprite,
        {
          left,
          top,
          width,
          height,
          zIndex: found ? 30 : 10,
          transform: [{ translateY: hop }, { translateX: wiggleX }, { scale: pop }],
        },
      ]}
    >
      <Image source={sprite.source} style={styles.image} contentFit="contain" />
      {found ? (
        <View style={[styles.foundBadge, { right: -2, top: -2 }]}>
          <Text style={{ fontSize: badgeSize, lineHeight: badgeSize * 1.15 }}>✨</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sprite: {
    position: 'absolute',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  foundBadge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
