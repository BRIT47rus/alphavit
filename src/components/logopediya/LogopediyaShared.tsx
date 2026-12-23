/**
 * Общие элементы мини-игры «Тренажёр. Задания по буквам» (2026-12-22).
 * Картинки слов — из assets/images/logopediya/ (перенесены с витрины),
 * эмодзи — фолбэк. Озвучка — только playVoiceSequence (записи/ TTS + гейт
 * первого жеста и тумблер «Включить озвучку»).
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReduceMotion } from '../../utils/motion';
import { Image } from 'expo-image';
import { LOGOPEDIYA_WORD_ART, type LogopediyaColor } from '../../data/logopediyaBukvy';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { isRsySurfaceEnabled, sideBannersFit } from '../../utils/rsyLayout';
import { RSY_SIDE_ID } from '../../utils/rsyConfig';
import { useSubscriptionActive } from '../../utils/subscription';
import RsyPlaceholder from '../ads/RsyPlaceholder';
import { SkiaConfettiOnDemand } from '../skia/SkiaEffects';
import SideAdBanners from '../ads/SideAdBanners';

export const LOGO_FILL: Record<LogopediyaColor, string> = {
  red: APP_THEME.accentRed,
  blue: APP_THEME.accentBlue,
  green: APP_THEME.accentGreen,
};

/** Раскладка заданий: все в сетку 2 в ряд (место есть) или по одному (узко). */
export const taskLayout = StyleSheet.create({
  grid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  half: { width: '48%' },
  single: { width: '100%' },
});

/** Прогресс в шапке вместо названия игры/выпуска: освобождает место по высоте. */
export function HeaderProgress({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`Разгадано ${done} из ${total}`}
      accessibilityValue={{ min: 0, max: total, now: done }}
      style={styles.headerProgress}
    >
      <View style={styles.hpTrack}>
        <View style={[styles.hpFill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.hpText}>Разгадано {done} из {total}</Text>
    </View>
  );
}

/** Конфетти на победу: вспыхивает один раз, когда done становится true (Skia или RN-фолбэк). */
export function WinConfetti({ done }: { done: boolean }) {
  const reduceMotion = useReduceMotion();
  return <SkiaConfettiOnDemand trigger={done ? 1 : 0} reduceMotion={reduceMotion} count={40} />;
}

/** Всплывающее «Молодец!»: пружинкой выскакивает и тает. trigger растёт - показ заново. */
export function Praise({ trigger, text }: { trigger: number; text: string }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(0.4)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger || reduceMotion) return;
    scale.setValue(0.4);
    opacity.setValue(1);
    Animated.sequence([
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }),
      Animated.delay(450),
      Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [trigger, reduceMotion, scale, opacity]);
  if (!trigger || reduceMotion) return null;
  return (
    <View pointerEvents="none" style={styles.praiseWrap}>
      <Animated.View style={[styles.praise, { opacity, transform: [{ scale }] }]}>
        <Text style={styles.praiseText}>{text}</Text>
      </Animated.View>
    </View>
  );
}

const BURST_COLORS = [APP_THEME.accentYellow, APP_THEME.accentBlue, APP_THEME.accentGreen, APP_THEME.accentOrange, APP_THEME.accentViolet, APP_THEME.accentRose];

/** Вспышка звёздочек при верном ответе: trigger растёт - вспышка проигрывается заново. */
export function Burst({ trigger }: { trigger: number }) {
  const reduceMotion = useReduceMotion();
  const anims = useRef(Array.from({ length: 12 }, () => new Animated.Value(0))).current;
  useEffect(() => {
    if (!trigger || reduceMotion) return;
    anims.forEach((a) => a.setValue(0));
    Animated.parallel(anims.map((a) => Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: true }))).start();
  }, [trigger, reduceMotion, anims]);
  if (!trigger || reduceMotion) return null;
  return (
    <View pointerEvents="none" style={styles.burstWrap}>
      {anims.map((a, i) => {
        const ang = (i / anims.length) * Math.PI * 2;
        const dist = 70 + (i % 3) * 14;
        return (
          <Animated.View
            key={i}
            style={[
              styles.burstDot,
              {
                backgroundColor: BURST_COLORS[i % BURST_COLORS.length],
                opacity: a.interpolate({ inputRange: [0, 0.08, 0.7, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                  { translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(ang) * dist] }) },
                  { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(ang) * dist] }) },
                  { scale: a.interpolate({ inputRange: [0, 1], outputRange: [1.2, 0.4] }) },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

/** Список выпусков: сетка 2 в ряд; в телефонной ориентации - одна строка с горизонтальным скроллом. */
export function SheetGrid({
  landscapePhone,
  compact,
  children,
}: {
  landscapePhone: boolean;
  compact: boolean;
  children: React.ReactNode;
}) {
  const itemWidth = landscapePhone ? 250 : compact ? '100%' : '48%';
  const items = React.Children.map(children, (child) => <View style={{ width: itemWidth }}>{child}</View>);
  if (landscapePhone) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sheetRow}>
        {items}
      </ScrollView>
    );
  }
  return <View style={styles.sheetGrid}>{items}</View>;
}

/** Баннер РСЯ снизу экрана, прижат к низу (вне прокрутки). */
function RsyBottom({ width }: { width: number }) {
  if (!isRsySurfaceEnabled()) return null;
  const wide = width >= 728;
  return (
    <View style={styles.rsy}>
      <RsyPlaceholder width={wide ? 728 : 320} height={wide ? 90 : 50} />
    </View>
  );
}

/**
 * Тело экрана: прокрутка контента, а реклама не уезжает за край.
 * Горизонтальный РСЯ-блок всегда прижат к нижнему краю; если в поле окна
 * влезают вертикальные баннеры (desktop/планшет) - они ещё и слева/справа.
 */
export function LogopediyaBody({
  r,
  contentStyle,
  children,
}: {
  r: { width: number; height: number; padding: number };
  contentStyle: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const subscriptionActive = useSubscriptionActive();
  const adsOn = !subscriptionActive && isRsySurfaceEnabled();
  const colW = Math.min(760, r.width - r.padding * 2);
  const sideShown = adsOn && sideBannersFit(r.width, r.height, colW);
  return (
    <>
      <ScrollView style={styles.body} contentContainerStyle={contentStyle} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
      {sideShown ? (
        <>
          <SideAdBanners side="left" contentWidth={colW} blockId={RSY_SIDE_ID} />
          <SideAdBanners side="right" contentWidth={colW} blockId={RSY_SIDE_ID} />
        </>
      ) : null}
      {adsOn ? <RsyBottom width={r.width} /> : null}
    </>
  );
}

export function sayWord(word: string): void {
  playVoiceSequence([{ kind: 'word', word }], { gapMs: 0 });
}

export function saySyllable(syl: string): void {
  playVoiceSequence([{ kind: 'syllable', text: syl }], { gapMs: 0 });
}

export function sayLetter(letter: string): void {
  playVoiceSequence([{ kind: 'letter', letter }], { gapMs: 0 });
}

export function sayText(text: string): void {
  playVoiceSequence([{ kind: 'tts', text }], { gapMs: 0 });
}

export function WordPicture({
  word,
  size,
  onPress,
  label,
  style,
  art,
}: {
  word: string;
  size: number;
  onPress?: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
  art?: { emoji: string; img?: number };
}) {
  const meta = art ?? LOGOPEDIYA_WORD_ART[word];
  const inner = meta?.img ? (
    <Image
      source={meta.img}
      style={{ width: size, height: size }}
      contentFit="contain"
      transition={150}
      accessibilityIgnoresInvertColors
    />
  ) : (
    <Text style={{ fontSize: Math.round(size * 0.68), lineHeight: size, textAlign: 'center' }}>
      {meta?.emoji ?? '🖼️'}
    </Text>
  );
  if (!onPress) {
    return <View style={[styles.wordPic, { width: size, height: size }, style]}>{inner}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.wordPic,
        { width: size, height: size, opacity: pressed ? 0.75 : 1 },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label ?? `Послушать слово ${word}`}
      hitSlop={6}
    >
      {inner}
      <View style={styles.sayBadge} pointerEvents="none">
        <Text style={{ fontSize: Math.max(10, Math.round(size * 0.16)) }}>🔊</Text>
      </View>
    </Pressable>
  );
}

export function ShakeWrapper({
  trigger,
  reduceMotion,
  style,
  children,
}: {
  trigger: number;
  reduceMotion: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger || reduceMotion) return;
    x.stopAnimation();
    x.setValue(0);
    Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 55, useNativeDriver: true }),
      Animated.timing(x, { toValue: -1, duration: 55, useNativeDriver: true }),
      Animated.timing(x, { toValue: 1, duration: 55, useNativeDriver: true }),
      Animated.timing(x, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }, [trigger, reduceMotion, x]);
  const translateX = x.interpolate({ inputRange: [-1, 1], outputRange: [-7, 7] });
  return (
    <Animated.View style={[style, { transform: [{ translateX }] }]}>{children}</Animated.View>
  );
}

export function StatusLine({
  text,
  tone,
  style,
}: {
  text: string;
  tone?: 'ok' | 'win' | 'try' | '';
  style?: StyleProp<import('react-native').TextStyle>;
}) {
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[
        styles.status,
        tone === 'win' && { color: APP_THEME.greenTextDark, fontWeight: 'bold' },
        tone === 'ok' && { color: APP_THEME.greenTextDark },
        tone === 'try' && { color: APP_THEME.redTextDark },
        style,
      ]}
    >
      {text || ' '}
    </Text>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  burstWrap: { position: 'absolute', top: 36, left: '50%', width: 0, height: 0, zIndex: 5 },
  burstDot: { position: 'absolute', left: -5, top: -5, width: 10, height: 10, borderRadius: 5 },
  praiseWrap: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', zIndex: 6 },
  praise: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 3,
    borderColor: APP_THEME.accentGreen,
    borderRadius: SIZES.radiusLg,
    paddingHorizontal: 18,
    paddingVertical: 6,
    ...SIZES.shadowMd,
  },
  praiseText: { fontSize: 24, fontWeight: '900', color: APP_THEME.greenTextDark },
  headerProgress: { width: '100%', alignItems: 'center', gap: 2 },
  hpTrack: { width: '100%', height: 10, borderRadius: 5, backgroundColor: APP_THEME.surfaceMuted, overflow: 'hidden' },
  hpFill: { height: '100%', borderRadius: 5, backgroundColor: APP_THEME.accentGreen },
  hpText: { fontSize: 12, fontWeight: '700', color: APP_THEME.textSecondary, textAlign: 'center' },
  sheetGrid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  sheetRow: { gap: 12, paddingVertical: 4, paddingRight: 8 },
  rsy: { alignItems: 'center', width: '100%', paddingVertical: 6 },
  wordPic: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sayBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  status: {
    minHeight: 22,
    fontSize: 15,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
});
