import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, BackHandler, Easing, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { type VideoPlayer } from 'expo-video';
// постер вместо чёрного прямоугольника, пока видео на весь экран грузится
import VideoWithPoster from '../video/VideoWithPoster';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { isPhoneRole, useResponsive } from '../../utils/responsive';

type Props = {
  player: VideoPlayer;
  /** Постер (первый кадр mp4) - виден до readyToPlay и при ошибке. */
  poster?: number;
  size: number;
  radius: number;
  closeSize: number;
  inset: number;
  reduceMotion: boolean;
  onClose: () => void;
};

export default function ExpandedVideo({
  player,
  poster,
  size,
  radius,
  closeSize,
  inset,
  reduceMotion,
  onClose,
}: Props) {
  const r = useResponsive();
  const phoneRole = isPhoneRole(r.width, r.height, r.isTablet);
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const closingRef = useRef(false);

  useEffect(() => {
    if (reduceMotion) {
      fade.setValue(1);
      scale.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 100, useNativeDriver: true }),
    ]).start();
  }, [fade, scale, reduceMotion]);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (reduceMotion) {
      onClose();
      return;
    }
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(scale, {
        toValue: 0.85,
        duration: 220,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  }, [fade, scale, onClose, reduceMotion]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, { opacity: fade }]}>
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel="Закрыть видео"
      />

      <Animated.View
        style={[
          styles.box,
          { width: size, height: size, borderRadius: radius, transform: [{ scale }] },
        ]}
      >
        <VideoWithPoster
          player={player}
          poster={poster}
          style={{ width: size, height: size, borderRadius: radius }}
          contentFit="contain"
          accessibilityLabel="Буква"
        />

        <TouchableOpacity
          style={[
            styles.closeBtn,
            {
              width: closeSize,
              height: closeSize,
              borderRadius: closeSize / 2,
              top: inset,
              // VK mobile: правый верх закрыт системными кнопками - крестик слева.
              ...(phoneRole ? { left: inset } : { right: inset }),
            },
          ]}
          onPress={close}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Закрыть видео"
        >
          <Text style={[styles.closeText, { fontSize: closeSize * 0.5 }]}>✕</Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    backgroundColor: APP_THEME.overlayDeep,
  },
  box: {
    backgroundColor: APP_THEME.playerBg,
    overflow: 'hidden',
    position: 'relative',
    ...SIZES.shadowXl,
  },
  closeBtn: {
    position: 'absolute',
    backgroundColor: APP_THEME.glassSolid,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
  closeText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
});
