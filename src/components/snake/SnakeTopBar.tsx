import { Text, View } from 'react-native';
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
 * Шапка змейки: одна строка, 3 зоны — назад | «живот» (прогресс слова) |
 * кнопки «Заново»/«Пропустить» + музыка.
 * Волна v2 (2026-11-16): счётчики ✅/🏅/⭐ убраны из шапки (данные в
 * AsyncStorage продолжают писаться), кнопки переехали из нижнего ряда
 * в правую зону — освободившаяся высота отдана полю.
 */
export default function SnakeTopBar({
  targetWord,
  collectedCount,
  statFontSize,
  onShuffle,
  onSkip,
  buttonsDisabled,
}: {
  targetWord: GameWord;
  collectedCount: number;
  /** Размер мелкого текста счётчика N/M (нужен и строке прогресса в экране) */
  statFontSize: number;
  onShuffle: () => void;
  onSkip: () => void;
  buttonsDisabled: boolean;
}) {
  const r = useResponsive();
  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
    // Портрет телефона: левая и правая зоны — по содержимому, центр («живот») — остаток.
  // Иначе правая зона (кнопки + музыка ~140 px) заезжает на центр и счётчик лезет на «Начать заново».
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const portraitZone = portraitPhone ? { flex: 0 } : undefined;
  const portraitCenter = portraitPhone ? { flex: 1, minWidth: 0, overflow: 'hidden' as const } : undefined;
  const bellyFontSize = r.s(r.isSmall || portraitPhone ? 16 : 22);

  return (
    <View style={[styles.headerTopBar, { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: r.isSmall ? 8 : r.padding }]}>
      {/* Левая зона */}
      <View style={[styles.headerZone, styles.headerZoneLeft, portraitZone]}>
        <BackButton />
      </View>

      {/* Центр — прогресс слова БЕЗ текста: [🐱] [К][О][_ 2/3 */}
      <View style={[styles.headerZone, styles.headerZoneCenter, portraitCenter]}>
        <View style={styles.belly}>
          <Text
            numberOfLines={1}
            style={{ fontSize: r.s(r.isSmall ? 16 : 20), marginRight: SIZES.paddingXs }}
          >
            {targetWord.emoji}
          </Text>
          {targetWord.word.split('').map((ch, i) => (
            <Text
              key={`${ch}-${i}`}
              numberOfLines={1}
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
            numberOfLines={1}
            ellipsizeMode="tail"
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

      {/* Правая зона — кнопки раунда + музыка */}
      <View style={[styles.headerZone, styles.headerZoneRight, portraitZone]}>
        <SnakeHeaderButtons onShuffle={onShuffle} onSkip={onSkip} disabled={buttonsDisabled} />
        <MusicButton />
      </View>
    </View>
  );
}
