import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { SpotObject } from '../../data/spotItData';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

type Props = { item: SpotObject; close: () => void; repeat: () => void; reduced: boolean };

export function InspectObject({ item, close, repeat, reduced }: Props) {
  const { width, height } = useWindowDimensions();
  const diameter = Math.min(290, width - 58, Math.max(108, height - 160));
  return (
    <Modal transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
      <View style={s.shade}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
        <View style={s.tray} accessibilityViewIsModal>
          <Pressable onPress={repeat} accessibilityRole="button" accessibilityLabel={'Послушать слово ' + item.word}>
            <LinearGradient colors={[T.accentGold, T.accentOrange]} style={[s.rim, { width: diameter, height: diameter }]}>
              <View style={s.lens}>
                {item.image != null
                  ? <Image source={item.image} contentFit="contain" style={{ width: '88%', height: '88%' }} />
                  : <Text style={{ fontSize: diameter * .52 }}>{item.emoji}</Text>}
              </View>
            </LinearGradient>
            <View style={s.speaker}><Text style={{ fontSize: 24 }}>🔊</Text></View>
          </Pressable>
          <Text style={s.word} adjustsFontSizeToFit numberOfLines={1}>
            <Text style={{ color: T.accentBlueDark }}>{item.word[0].toUpperCase()}</Text>
            {item.word.slice(1).toUpperCase()}
          </Text>
          <Pressable accessibilityRole="button" onPress={close} style={s.back} accessibilityLabel="Вернуться к поиску">
            <Text style={s.backText}>Вернуться к поиску</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.overlayLight },
  tray: { alignItems: 'center', padding: 14, maxWidth: '96%', backgroundColor: T.surface,
    borderRadius: SIZES.radiusXl, ...SIZES.shadowLg },
  rim: { borderRadius: SIZES.radiusRound, padding: 6, ...SIZES.shadowSm },
  lens: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound,
    borderWidth: 3, borderColor: T.machineEdge, backgroundColor: T.white, overflow: 'hidden' },
  speaker: { position: 'absolute', right: 0, bottom: 3, width: 48, height: 48, borderRadius: SIZES.radiusRound,
    alignItems: 'center', justifyContent: 'center', backgroundColor: T.surfaceLight, ...SIZES.shadowMd },
  word: { color: T.textPrimary, fontSize: 25, fontWeight: '900', marginVertical: 9, maxWidth: '100%' },
  back: { backgroundColor: T.accentBlueDark, borderRadius: SIZES.radiusMd, paddingHorizontal: 20,
    alignItems: 'center', minHeight: 46, justifyContent: 'center' },
  backText: { color: T.white, fontWeight: '800', fontSize: 17 },
});
