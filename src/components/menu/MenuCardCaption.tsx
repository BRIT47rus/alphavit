import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SIZES, SKY_HEADING, textShadowStyle } from '../../utils/sharedStyles';
import { APP_THEME } from '../../utils/theme';

type Props = { text: string; fontSize: number; night: boolean } & (
  | { kind: 'category'; phoneCard?: boolean }
  | { kind: 'game'; height: number; borderRadius: number }
);

/** На телефоне и в ночной теме высота подложки учитывает переносы подписи. */
export function MenuCardCaption(props: Props) {
  const { text, fontSize, night } = props;
  const category = props.kind === 'category';
  const radius = category ? SIZES.radiusXl : props.borderRadius;
  const phoneCard = category && props.phoneCard;
  const bottom = phoneCard ? SIZES.paddingSm : category ? 12 : Math.round(props.height * 0.06);
  const web = Platform.OS === 'web';
  return (
    <>
      {!night && !phoneCard && (
        <LinearGradient
          pointerEvents="none"
          colors={web ? APP_THEME.sky.captionFade : [APP_THEME.scrimTransparent, category ? APP_THEME.overlayDeep : APP_THEME.overlayLight]}
          locations={web ? [0, category ? 0.58 : 0.52, 1] : [0, 1]}
          style={{
            position: 'absolute', left: 0, right: 0, bottom: 0,
            height: category ? '45%' : Math.round(props.height * 0.45),
            borderBottomLeftRadius: radius,
            borderBottomRightRadius: radius,
          }}
        />
      )}
      <View pointerEvents="none" style={{
        position: 'absolute', left: 0, right: 0, bottom: 0,
        paddingLeft: category ? 9 : SIZES.paddingSm,
        paddingRight: category ? 7 : SIZES.paddingSm,
        paddingBottom: bottom,
      }}>
        {(night || phoneCard) && (
          <LinearGradient
            pointerEvents="none"
            colors={night ? APP_THEME.menuNight.captionFade : APP_THEME.sky.captionFade}
            locations={night && !phoneCard ? APP_THEME.menuNight.locations : [0, 0.48, 1]}
            style={[StyleSheet.absoluteFill, { top: -Math.round(fontSize * (phoneCard ? 1.35 : 1.65)) }]}
          />
        )}
        <Text style={[
          { fontSize, fontWeight: category ? '900' : 'bold', color: APP_THEME.white, textAlign: 'left' },
          SKY_HEADING ?? (!category && textShadowStyle(0, 1, 3, APP_THEME.overlayDeep)),
          night && { color: APP_THEME.nightText },
          phoneCard && { textAlign: 'center', lineHeight: Math.round(fontSize * 1.2) },
        ]}>{text}</Text>
      </View>
    </>
  );
}
