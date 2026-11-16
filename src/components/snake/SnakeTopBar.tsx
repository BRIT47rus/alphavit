import { type RefObject } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import SnakeHeaderButtons from './SnakeHeaderButtons';
import { DEEP_LETTER_COLORS } from '../../utils/studyColors';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { SNAKE_STYLES as styles } from './snakeStyles';
import type { GameWord } from '../../data/snakeWords';

/**
 * Шапка змейки: две строки.
 * Верхняя — 3 зоны: назад | «живот» (прогресс слова) | счётчики + музыка.
 * Нижняя — центрированные кнопки «Заново» / «Пропустить».
 * Три зоны верхней строки имеют равную ширину (flex:1), поэтому появление/
 * исчезновение кнопок в нижнем ряду не сдвигает счётчики и бейджи.
 */
export default function SnakeTopBar({
  targetWord,
  collectedCount,
  sessionCount,
  bestScore,
  stars,
  starChipRef,
  starPop,
  statFontSize,
  onShuffle,
  onSkip,
  buttonsDisabled,
}: {
  targetWord: GameWord;
  collectedCount: number;
  sessionCount: number;
  bestScore: number;
  stars: number;
  starChipRef: RefObject<View | null>;
  starPop: SharedValue<number>;
  /** Размер мелкого текста счётчика (нужен и строке прогресса в экране) */
  statFontSize: number;
  onShuffle: () => void;
  onSkip: () => void;
  buttonsDisabled: boolean;
}) {
  const r = useResponsive();
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const bellyFontSize = r.s(r.isSmall ? 16 : 22);

  return (
    <View style={styles.headerContainer}>
      <View style={[styles.headerTopBar, { height: topBarH, paddingHorizontal: r.isSmall ? 8 : r.padding }]}>
        {/* Левая зона */}
        <View style={[styles.headerZone, styles.headerZoneLeft]}>
          <BackButton />
        </View>

        {/* Центр — прогресс слова БЕЗ текста: [🐱] [К][О][_] 2/3 */}
        <View style={[styles.headerZone, styles.headerZoneCenter]}>
          <View style={styles.belly}>
            <Text style={{ fontSize: r.s(r.isSmall ? 16 : 20), marginRight: SIZES.paddingXs }}>
              {targetWord.emoji}
            </Text>
            {targetWord.word.split('').map((ch, i) => (
              <Text
                key={`${ch}-${i}`}
                style={{
                  fontSize: bellyFontSize,
                  fontWeight: 'bold',
                  marginHorizontal: r.s(2),
                  color:
                    i < collectedCount
                      ? DEEP_LETTER_COLORS[ch] ?? APP_THEME.textPrimary
                      : APP_THEME.textMuted,
                }}
              >
                {i < collectedCount ? ch : '_'}
              </Text>
            ))}
            <Text
              style={{
                fontSize: statFontSize,
                fontWeight: 'bold',
                marginLeft: SIZES.paddingXs,
                color: APP_THEME.textSecondary,
              }}
              accessibilityLabel={`Собрано ${collectedCount} из ${targetWord.word.length} букв`}
            >
              {collectedCount}/{targetWord.word.length}
            </Text>
          </View>
        </View>

        {/* Правая зона — счётчики и музыка */}
        <View style={[styles.headerZone, styles.headerZoneRight]}>
          <View style={styles.statsRow}>
            <View style={[styles.statBadge, { backgroundColor: APP_THEME.accentGreen }]}>
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.textDark }]}>
                ✅ {sessionCount}
              </Text>
            </View>
            <View style={[styles.statBadge, { backgroundColor: APP_THEME.accentGold }]}>
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.textDark }]}>
                🏅 {bestScore}
              </Text>
            </View>
            <Animated.View
              ref={starChipRef}
              style={[
                styles.statBadge,
                { backgroundColor: APP_THEME.surfaceLight },
                useAnimatedStyle(() => ({
                  transform: [{ scale: starPop.value }],
                })),
              ]}
            >
              <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.starDark }]}>
                ⭐ {stars}
              </Text>
            </Animated.View>
          </View>
          <MusicButton />
        </View>
      </View>

      {/* Кнопки шапки — отдельный центрированный ряд */}
      <View style={styles.headerButtonRow}>
        <SnakeHeaderButtons
          onShuffle={onShuffle}
          onSkip={onSkip}
          disabled={buttonsDisabled}
        />
      </View>
    </View>
  );
}
