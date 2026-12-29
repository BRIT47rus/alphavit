import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { cardFor, zones } from '../../../catroom3d/src/post';
import type { GameEntry } from '../../data/menuGames';
import { ROOM_TOYS } from '../../data/roomToys';
import { petVisitGift } from '../../utils/petRewards';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { playVoiceSequence, type VoiceSequenceHandle } from '../../utils/voiceSequence';

type Props = {
  game: GameEntry;
  games: GameEntry[];
  delivered: string[];
  locked: boolean;
  loading: boolean;
  reduceMotion: boolean;
  onChange: (game: GameEntry) => void;
  onClose: () => void;
  onPlay: () => void;
};

export function GiftPreview({ game, games, delivered, locked, loading, reduceMotion, onChange, onClose, onPlay }: Props) {
  const { height, width } = useWindowDimensions();
  const compact = height < 490;
  const sideBySide = Platform.OS === 'web' && compact && width >= 520;
  const size = Math.max(70, Math.min(width - 144, compact ? 94 : height < 630 ? 146 : 204));
  const index = games.findIndex(entry => entry.id === game.id);
  const id = game.route.slice(1);
  const gift = cardFor(id);
  const owned = delivered.includes(id);
  const count = games.filter(entry => delivered.includes(entry.route.slice(1))).length;
  const motion = useRef(new Animated.Value(1)).current;
  const speech = useRef<VoiceSequenceHandle | null>(null);
  function stop() {
    speech.current?.cancel();
    speech.current = null;
  }
  useEffect(() => stop, []);
  useEffect(() => {
    if (reduceMotion) return;
    motion.setValue(0);
    const bounce = Animated.spring(motion, { toValue: 1, useNativeDriver: true, speed: 15, bounciness: 11 });
    bounce.start();
    return () => bounce.stop();
  }, [motion, id, reduceMotion]);

  if (!gift) return null;
  const close = () => { stop(); onClose(); };
  const turn = (step: number) => {
    stop();
    onChange(games[(index + step + games.length) % games.length]);
  };
  const listen = () => {
    stop();
    speech.current = playVoiceSequence([{ kind: 'tts', text: gift.task + '. ' + gift.name + '.' }]);
    if (reduceMotion) return;
    motion.stopAnimation();
    motion.setValue(0.35);
    Animated.spring(motion, { toValue: 1, useNativeDriver: true, bounciness: 14 }).start();
  };
  return (
    <Modal transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={close}>
      <View style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
        <View style={[s.card, sideBySide && { maxWidth: 620 }]} accessibilityViewIsModal>
          <View style={s.row}>
            <Pressable accessibilityRole="button" accessibilityLabel="Послушать задание" onPress={listen} style={button}>
              <Text style={s.icon}>🔊</Text>
            </Pressable>
            <Text style={s.counter}>Подарки · {count} из {games.length}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Закрыть подарки" onPress={close} style={button}>
              <Text style={s.icon}>×</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={[s.body, sideBySide && s.columns]} showsVerticalScrollIndicator={false}>
            <LinearGradient colors={[T.surfaceLight, T.surface]} style={[s.stage, { height: size + 12 }, sideBySide && { width: '46%' }]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Предыдущий подарок" onPress={() => turn(-1)} style={button}>
                <Text style={s.arrow}>‹</Text>
              </Pressable>
              <View pointerEvents="none" style={[s.shadow, { width: size * 0.62 }]} />
              <Text accessible={false} style={[s.spark, { left: '22%', top: '9%' }]}>✦</Text>
              <Text accessible={false} style={[s.spark, { right: '22%', bottom: '10%', fontSize: 20 }]}>✦</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={gift.name + '. Послушать задание'} onPress={listen}>
                <Animated.View style={{ transform: [
                  { rotate: motion.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '0deg'] }) },
                  { scale: motion.interpolate({ inputRange: [0, 1], outputRange: [0.74, 1] }) },
                ] }}>
                  <Image key={id} source={ROOM_TOYS[id]} contentFit="contain" style={{ width: size, height: size }} />
                </Animated.View>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Следующий подарок" onPress={() => turn(1)} style={button}>
                <Text style={s.arrow}>›</Text>
              </Pressable>
            </LinearGradient>
            <View style={sideBySide && { flex: 1 }}>
              <Text style={s.location}>{owned ? '✓ У котёнка' : 'Для котёнка'} · {zones[gift.zone]}</Text>
              <Text style={[s.title, compact && { fontSize: 20 }]}>{gift.name}</Text>
              <Text style={s.task}>{gift.task}</Text>
            </View>
          </ScrollView>
          <Pressable accessibilityRole="button" disabled={loading} onPress={() => { stop(); onPlay(); }}
            style={({ pressed }) => [s.play, { opacity: pressed || loading ? 0.8 : 1 }]}>
            <Text style={s.playText}>{locked ? 'Как открыть «' + gift.title + '»' : '▶  ' + gift.title}</Text>
          </Pressable>
          {owned && (
            <Pressable accessibilityRole="button" onPress={() => { stop(); petVisitGift(id); }} style={s.visit}>
              <Text style={s.location}>К котёнку →</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const button = ({ pressed }: { pressed: boolean }) => [s.button, pressed && { backgroundColor: T.surfaceMuted }];
const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: T.overlayLight, padding: 10 },
  card: { width: '100%', maxWidth: 414, maxHeight: '100%', borderRadius: SIZES.radiusXl, backgroundColor: T.surface,
    padding: 10, ...SIZES.shadowXl },
  body: { alignItems: 'center', paddingBottom: 12 },
  columns: { flexDirection: 'row', gap: SIZES.paddingSm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  button: { width: 44, height: 44, backgroundColor: T.surface, borderRadius: SIZES.radiusRound,
    justifyContent: 'center', alignItems: 'center' },
  counter: { fontSize: 17, fontWeight: '800', color: T.textSecondary },
  icon: { fontSize: 23, color: T.textPrimary, fontWeight: '800' },
  arrow: { fontSize: 34, color: T.textPrimary, lineHeight: 37, fontWeight: '800' },
  stage: { flexDirection: 'row', width: '100%', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: SIZES.radiusLg, paddingHorizontal: 6 },
  shadow: { position: 'absolute', bottom: 4, alignSelf: 'center', left: '50%', transform: [{ translateX: '-50%' }],
    height: 14, borderRadius: '50%', backgroundColor: T.surfaceMuted, opacity: 0.65 },
  spark: { position: 'absolute', color: T.accentGold, fontSize: 27 },
  location: { color: T.accentBlueDark, fontWeight: '800', fontSize: 15, textAlign: 'center' },
  title: { color: T.textPrimary, fontSize: 24, textAlign: 'center', fontWeight: '900', marginVertical: 5 },
  task: { color: T.textSecondary, fontSize: 17, textAlign: 'center', fontWeight: '600', paddingHorizontal: 6 },
  play: { minHeight: 50, borderRadius: SIZES.radiusMd, backgroundColor: T.accentBlueDark, justifyContent: 'center',
    paddingHorizontal: 8, paddingVertical: 6 },
  playText: { color: T.surface, textAlign: 'center', fontWeight: '800', fontSize: 18 },
  visit: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
