import { type RefObject } from 'react';
import { Text, TouchableOpacity, View, type ViewStyle } from 'react-native';
// expo-image: картинка на карточке победы без «дыры»
import { Image } from 'expo-image';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SNAKE_STYLES as styles } from './snakeStyles';
import ForLiveVideo from '../ForLiveVideo';
import WordLetter from './WordLetter';
import WeatherParticle from '../weather/WeatherParticle';
import type { GameWord } from '../../data/snakeWords';
import type { SnakeWeather } from '../../data/snakeWeather';

/**
 * Карточка победы: картинка слова, крупные буквы (пружинный вылет) и +2 ⭐.
 * `cardStyle` (scale/translate) и `cardViewRef` живут в экране — из карточки
 * считается старт полёта звезды в чип шапки.
 */
export default function SnakeWinCard({
  targetWord,
  weather,
  reduceMotion,
  cardStyle,
  cardViewRef,
  onPress,
}: {
  targetWord: GameWord;
  weather: SnakeWeather | null;
  reduceMotion: boolean;
  cardStyle: AnimatedStyle<ViewStyle>;
  cardViewRef: RefObject<View | null>;
  onPress: () => void;
}) {
  const r = useResponsive();
  const imageSize = Math.min(r.s(r.isSmall ? 170 : 220), Math.floor(r.height * 0.42));

  return (
    <TouchableOpacity
      style={styles.cardOverlay}
      activeOpacity={1}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Следующее слово"
    >
      <Animated.View ref={cardViewRef} style={[styles.card, cardStyle]}>
        {/* Этап 5: след погоды на карточке победы — маленький уголок;
            картинный погодный глиф с эмодзи-фолбэком (часть H) */}
        {weather && (
          <View
            style={{ position: 'absolute', top: r.s(8), right: r.s(10), opacity: 0.6 }}
          >
            <WeatherParticle emoji={weather.emoji} size={r.s(28)} />
          </View>
        )}
        {/* «Живая награда»: видео-петля вместо картинки (если слово покрыто),
            размер — как у старой Image; слово ниже остаётся WordLetter-ом */}
        <ForLiveVideo
          word={targetWord.word}
          width={imageSize}
          height={imageSize}
          fallback={
            <Image
              source={targetWord.image}
              style={{ width: imageSize, height: imageSize }}
              contentFit="contain"
              placeholder={APP_THEME.surfaceMuted}
              // Карточка въезжает Reanimated-транформом — fade картинки не нужен
              transition={0}
            />
          }
        />
        {/* 2.9: слово целиком — КРУПНЫЕ буквы, каждая вылетает пружиной
            (stagger 60 мс); эмодзи — в конце той же строки */}
        <View style={styles.cardWordRow}>
          {targetWord.word.split('').map((ch, i) => (
            <WordLetter
              key={`${ch}-${i}`}
              ch={ch}
              index={i}
              size={r.s(r.isSmall ? 44 : 56)}
              reduceMotion={reduceMotion}
            />
          ))}
          <Text style={{ fontSize: r.s(r.isSmall ? 36 : 44) }}>{targetWord.emoji}</Text>
        </View>
        <Text
          style={{
            fontSize: r.s(18),
            marginTop: r.s(12),
            // gold на белом давал 1.73:1; цвет звезды несёт эмодзи ⭐
            color: APP_THEME.textPrimary,
            fontWeight: 'bold',
          }}
        >
          +2 ⭐
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}
