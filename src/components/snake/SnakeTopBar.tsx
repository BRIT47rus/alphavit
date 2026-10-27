import { type RefObject } from 'react';
import { Text, View } from 'react-native';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { DEEP_LETTER_COLORS } from '../../utils/studyColors';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { SNAKE_STYLES as styles } from './snakeStyles';
import type { GameWord } from '../../data/snakeWords';

/**
 * Шапка змейки: назад + «живот» (иконка слова, собранные буквы, N/M)
 * + счётчики ребёнку-понятных величин (слова, рекорд, звёзды).
 * Все «родительские» индикаторы (серия/погода/скорость/буст/стены) убраны:
 * серия всплывает тостом 🔥 у холста.
 */
export default function SnakeTopBar({
  targetWord,
  collectedCount,
  sessionCount,
  bestScore,
  stars,
  starChipRef,
  statFontSize,
}: {
  targetWord: GameWord;
  collectedCount: number;
  sessionCount: number;
  bestScore: number;
  stars: number;
  starChipRef: RefObject<View | null>;
  /** Размер мелкого текста счётчика (нужен и строке прогресса в экране) */
  statFontSize: number;
}) {
  const r = useResponsive();
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const bellyFontSize = r.s(r.isSmall ? 16 : 22);

  return (
    <View style={[styles.topBar, { height: topBarH, paddingHorizontal: r.padding }]}>
      <BackButton />

      {/* 2.2: прогресс слова БЕЗ текста: [🐱] [К][О][_] 2/3 —
          ребёнок не читает подписи, эмодзи и цвет несут смысл */}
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

      {/* Счётчики (2.1: только ребёнку-понятные чипы): слова, рекорд, звёзды */}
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
        <View
          ref={starChipRef}
          style={[styles.statBadge, { backgroundColor: APP_THEME.surfaceLight }]}
        >
          <Text style={[styles.statText, { fontSize: statFontSize, color: APP_THEME.starDark }]}>
            ⭐ {stars}
          </Text>
        </View>
      </View>

      <MusicButton />
    </View>
  );
}
