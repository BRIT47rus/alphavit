import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import BackButton from '../BackButton';
import PlayIcon from './PlayIcon';
import ToyIcon from './ToyIcon';
import MusicButton from '../MusicButton';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';

// ─────────────────────────────────────────────────────────
// Общая шапка обоих режимов: назад · «кто я» · сердечки · пауза ·
// музыка · добавка. Раньше экраны расходились порядком и размером
// кнопки паузы (36 px в лабиринте против 48 в забеге) - теперь один
// компонент, одна сетка и один тап-размер (44+).
// ─────────────────────────────────────────────────────────

const symbols = { '🫧': 'shield', '🐟': 'fish', '❄️': 'freeze', '⏳': 'slow' } as const;

export default function MazeHud({
  identity,
  power,
  hearts,
  badges = [],
  paused,
  canPause = true,
  onPause,
  extra,
  height,
}: {
  /** Кто я в этом режиме: буква уровня (лабиринт) или чип «Слоги n/m» (забег). */
  identity: React.ReactNode;
  power?: React.ReactNode;
  /** Сколько сердечек осталось (из 3). */
  hearts?: number;
  /** Активные бонусы: 🫧 щит, 🐟 рывок, ❄️ заморозка, ⏳ замедление. */
  badges?: readonly string[];
  paused: boolean;
  canPause?: boolean;
  onPause: () => void;
  /** Добавка справа: слоты слова в классическом режиме. */
  extra?: React.ReactNode;
  /** Высота шапки (у экранов свои замеры). */
  height: number;
}) {
  const r = useResponsive();
  const compact = !!power && r.width < 400;
  const icon = compact ? 16 : 19;
  return (
    <View style={[styles.topBar, { height, paddingHorizontal: compact ? 4 : SIZES.paddingSm }, compact && { gap: 4 }]}>
      <BackButton size={Math.max(44, r.s(46))} />
      {identity}
      <View style={styles.hearts} accessibilityLabel={hearts === undefined ? undefined : `Жизни: ${hearts} из 3`}>
        {hearts !== undefined && [0, 1, 2].map((i) => (
          <PlayIcon key={i} size={icon} kind={i < hearts ? 'heart' : 'empty'} />
        ))}
        {badges.slice(0, compact ? r.width < 340 ? 1 : 2 : 4).map((badge, i) => {
          const kind = symbols[badge as keyof typeof symbols];
          return kind ? <ToyIcon key={i} kind={kind} size={icon} /> : <PlayIcon key={i} kind="magnet" size={icon} />;
        })}
      </View>
      <View style={{ flex: 1 }} />
      {power}
      {canPause && <Pressable
        onPress={onPause}
        hitSlop={{ top: 3, bottom: 3, left: 2, right: 2 }}
        accessibilityRole="button"
        accessibilityLabel={paused ? 'Продолжить' : 'Пауза'}
        style={({ pressed }) => [styles.pauseBtn, pressed && styles.pauseBtnPressed]}
      >
        <PlayIcon kind={paused ? 'play' : 'pause'} size={23} />
      </Pressable>}
      <MusicButton size={Math.max(44, r.s(42))} />
      {extra}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingXs,
    backgroundColor: APP_THEME.frosted,
  },
  hearts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 2,
    marginRight: 2,
    flexShrink: 0,
  },
  pauseBtn: {
    width: 44,
    height: 44,
    borderRadius: SIZES.radiusRound,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    flexShrink: 0,
  },
  pauseBtnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.9,
  },
  pauseText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 16,
  },
});
