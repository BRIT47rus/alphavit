import { Pressable, Text, View } from 'react-native';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import SnakeHeaderButtons from './SnakeHeaderButtons';
import { DEEP_LETTER_COLORS } from '../../utils/studyColors';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { computeSnakeHeaderLayout } from '../../utils/snakeHeader';
import { SNAKE_STYLES as styles } from './snakeStyles';
import { IS_VK_BUILD } from '../../config/platform';
import type { GameWord } from '../../data/snakeWords';

/**
 * Шапка змейки: одна строка, 3 зоны - назад | «живот» (прогресс слова) |
 * кнопки «Заново»/«Пропустить» + музыка.
 * Волна v2 (2026-11-16): счётчики ✅/🏅/⭐ убраны из шапки (данные в
 * AsyncStorage продолжают писаться), кнопки переехали из нижнего ряда
 * в правую зону - освободившаяся высота отдана полю.
 * Волна «snake-header-overflow» (2026-11-18): центральная зона больше не
 * наезжает на «Назад»/правую группу. Прежний портретный приём `flex: 0`
 * на вебе превращался в CSS `flex: 0 1 0%` - зоны схлопывались в нулевую
 * ширину, центр занимал всю строку (замеры: +32 px на «Назад», +127 px на
 * правую группу на 320×568). Теперь: боковые зоны - flexShrink 0,
 * центр - flex 1 + minWidth 0; размеры «живота» считает чистая
 * computeSnakeHeaderLayout (src/utils/snakeHeader.ts): адаптивные эмодзи/
 * шрифт, на узких - слово с ellipsis и без счётчика N/M (его a11y-метка
 * переезжает на слово).
 */
export default function SnakeTopBar({
  targetWord,
  collectedCount,
  statFontSize,
  onHint,
  canHint,
  showHint,
  onShuffle,
  onSkip,
  buttonsDisabled,
}: {
  targetWord: GameWord;
  collectedCount: number;
  /** Размер мелкого текста счётчика N/M (нужен и строке прогресса в экране) */
  statFontSize: number;
  onHint: () => void;
  canHint: boolean;
  showHint: boolean;
  onShuffle: () => void;
  onSkip: () => void;
  buttonsDisabled: boolean;
}) {
  const r = useResponsive();
  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  // Суженные вьюпорты: паддинг как у нативных маленьких телефонов (isSmall
  // на вебе не срабатывает никогда - считаем по геометрии окна).
  const headerPadH = r.width < 400 ? 8 : r.isSmall ? 8 : r.padding;
  const backSize = r.s(r.isSmall ? 44 : 52);
  // Правая группа: 🔄(44) + 4 + ⏭️(44) + 6 + 🎵(r.s(44|48)) + VK-инсет - см.
  // SnakeHeaderButtons/MusicButton; ширины фиксированы, flexShrink 0.
  // VK-инсет обязателен: на телефоне MusicButton скрыта, но её спейсер
  // сохраняет и ширину кнопки, и правый отступ под системные кнопки ВК.
  const musicSize = r.s(r.isSmall ? 44 : 48);
  const vkTopInset = IS_VK_BUILD ? (r.isMobilePhone ? 56 : 48) : 0;
  const rightGroupW = 4 + 44 + 4 + 44 + 6 + musicSize + vkTopInset;
  const layout = computeSnakeHeaderLayout(r.width, backSize, rightGroupW, headerPadH);
  const wordLength = targetWord.word.length;
  const counterLabel = `Собрано ${collectedCount} из ${wordLength} букв`;

  return (
    <View
      style={[
        styles.headerTopBar,
        {
          height: topBarH,
          paddingTop: topBarPadTop,
          paddingBottom: r.s(6),
          paddingHorizontal: headerPadH,
          gap: layout.gap,
        },
      ]}
    >
      {/* Левая зона - «Назад», ширина по кнопке, не сжимается */}
      <View style={[styles.headerZone, styles.headerZoneLeft]}>
        <BackButton />
      </View>

      {/* Центр - прогресс слова БЕЗ текста: [🐱] [К][О][_ 2/3 */}
      <View style={[styles.headerZone, styles.headerZoneCenter]}>
        <Pressable
          style={({ pressed }) => [styles.belly, {
            minHeight: 44,
            minWidth: 44,
            paddingHorizontal: SIZES.paddingSm,
            borderRadius: SIZES.radiusRound,
            backgroundColor: pressed ? APP_THEME.surface : APP_THEME.glassLight,
          }]}
          onPress={onHint}
          disabled={!canHint}
          accessibilityRole="button"
          accessibilityLabel={`${counterLabel}. Показать и озвучить следующую букву`}
        >
          <Text
            numberOfLines={1}
            style={{ fontSize: layout.emojiSize, marginRight: SIZES.paddingXs, flexShrink: 0 }}
          >
            {targetWord.emoji}
          </Text>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            accessibilityLabel={layout.showNM ? undefined : counterLabel}
            style={{
              fontSize: layout.fontSize,
              fontWeight: 'bold',
              letterSpacing: layout.letterSpacing,
              color: APP_THEME.textMuted,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {targetWord.word.split('').map((ch, i) => (
              <Text
                key={`${ch}-${i}`}
                style={{
                  color:
                    i < collectedCount || (showHint && i === collectedCount)
                      ? DEEP_LETTER_COLORS[ch] ?? APP_THEME.textPrimary
                      : APP_THEME.textMuted,
                  ...(showHint && i === collectedCount && {
                    backgroundColor: APP_THEME.glowYellow,
                    color: APP_THEME.textOnAccent,
                  }),
                }}
              >
                {i < collectedCount || (showHint && i === collectedCount) ? ch : '_'}
              </Text>
            ))}
          </Text>
          {layout.showNM && (
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{
                fontSize: statFontSize,
                fontWeight: 'bold',
                marginLeft: SIZES.paddingXs,
                flexShrink: 0,
                color: APP_THEME.textSecondary,
              }}
              accessibilityLabel={counterLabel}
            >
              {collectedCount}/{wordLength}
            </Text>
          )}
        </Pressable>
      </View>

      {/* Правая зона - кнопки раунда + музыка, ширина по контенту, не сжимается */}
      <View style={[styles.headerZone, styles.headerZoneRight]}>
        <SnakeHeaderButtons onShuffle={onShuffle} onSkip={onSkip} disabled={buttonsDisabled} />
        <MusicButton hideOnPhone />
      </View>
    </View>
  );
}
