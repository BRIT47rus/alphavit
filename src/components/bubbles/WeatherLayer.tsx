import React from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import type { Weather } from '../../data/bubbles';
import type { WeatherFx } from './useWeatherFx';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

type Props = {
  weather: Weather;
  fieldH: number;
  screenW: number;
  fade: Animated.Value;
  fx: WeatherFx;
  s: (n: number) => number;
};

export default function WeatherLayer({ weather, fieldH, screenW, fade, fx, s }: Props) {
  const { particles, nightStars, fogBlobs, sunAnim, flashAnim } = fx;

  return (
    <Animated.View style={[styles.overlay, { opacity: fade }]} pointerEvents="none">
      {weather.key === 'sun' && (
        <Animated.Text
          style={[
            styles.sun,
            {
              fontSize: s(54),
              transform: [{ scale: sunAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) }],
              opacity: sunAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }),
            },
          ]}
        >
          ☀️
        </Animated.Text>
      )}

      {particles.map((p) =>
        p.emoji ? (
          <Animated.Text
            key={p.id}
            style={[
              styles.particle,
              {
                left: `${p.xPct}%`,
                fontSize: s(16),
                transform: [
                  {
                    translateY: p.anim.interpolate({ inputRange: [0, 1], outputRange: [-40, fieldH + 40] }),
                  },
                ],
              },
            ]}
          >
            {p.emoji}
          </Animated.Text>
        ) : (
          <Animated.View
            key={p.id}
            style={[
              styles.particle,
              weather.key === 'snow'
                ? {
                    width: p.size,
                    height: p.size,
                    borderRadius: p.size / 2,
                    backgroundColor: APP_THEME.snowFlake,
                    borderColor: APP_THEME.snowEdge,
                    borderWidth: 1,
                  }
                : {
                    width: s(3),
                    height: s(14),
                    borderRadius: SIZES.radiusRound,
                    backgroundColor: APP_THEME.rainDrop,
                  },
              {
                left: `${p.xPct}%`,
                transform: [
                  {
                    translateY: p.anim.interpolate({ inputRange: [0, 1], outputRange: [-40, fieldH + 40] }),
                  },
                ],
              },
            ]}
          />
        ),
      )}

      {weather.key === 'storm' && <Animated.View style={[styles.flash, { opacity: flashAnim }]} />}

      {(weather.key === 'winter' || weather.key === 'snow' || weather.key === 'autumn') && (
        <Text style={styles.trees} numberOfLines={1}>
          🌲 🌳 🌲 🌳 🌲 🌳 🌲 🌳 🌲
        </Text>
      )}

      {nightStars.map((st) => (
        <Animated.View
          key={st.id}
          style={[
            styles.nightStar,
            {
              left: `${st.xPct}%`,
              top: `${st.yPct}%`,
              width: st.size,
              height: st.size,
              borderRadius: st.size / 2,
              opacity: st.anim.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }),
            },
          ]}
        />
      ))}

      {fogBlobs.map((f) => (
        <Animated.View
          key={f.id}
          style={[
            styles.fog,
            {
              width: f.size,
              height: f.size,
              borderRadius: f.size / 2,
              top: `${f.topPct}%`,
              transform: [
                {
                  translateX: f.anim.interpolate({ inputRange: [0, 1], outputRange: [-160, screenW + 160] }),
                },
              ],
            },
          ]}
        />
      ))}

    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sun: { position: 'absolute', top: 8, right: 16 },
  particle: { position: 'absolute' },
  flash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.flashWhite,
  },
  trees: {
    position: 'absolute',
    bottom: 2,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 20,
    opacity: 0.85,
  },
  nightStar: { position: 'absolute', backgroundColor: APP_THEME.surface },
  fog: { position: 'absolute', backgroundColor: APP_THEME.fogCloud },
});
