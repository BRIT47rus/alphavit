import React, { useEffect } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import ReAnimated, {
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  cancelAnimation,
  useAnimatedStyle,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import type { Bubble } from '../../utils/bubblePhysics';
import { APP_THEME } from '../../utils/theme';
import { SIZES, textShadowStyle } from '../../utils/sharedStyles';
import { readableTextOn } from '../../utils/contrast';
import SoapOrb from './SoapOrb.web';

type Props = {
  soap?: boolean;
  bubble: Bubble;
  highlight: boolean;
  fontSize: number;
  /** Ночью глазки «сонные» (полуприкрыты) */
  sleepy: boolean;
  /** Доступность: активация через VoiceOver/TalkBack */
  onActivate: (bubble: Bubble) => void;
  /** Уменьшить движение (отключает анимации) */
  reduceMotion?: boolean;
};

function label(bubble: Bubble): string {
  switch (bubble.type) {
    case 'enemy':
      return 'Опасный шарик, не лопать';
    case 'bonus':
      return 'Бонусная звезда, тапай и получай очки';
    case 'magic':
      return 'Волшебный квадрат, меняет погоду';
    case 'lightning':
      return 'Молния, бьёт по шарикам внизу';
    case 'magnet':
      return 'Магнит, притягивает правильные буквы';
    default:
      return `Шарик с буквой ${bubble.letter}`;
  }
}

function emojiFor(bubble: Bubble): string | null {
  switch (bubble.type) {
    case 'enemy':
      return '👾';
    case 'bonus':
      return '⭐';
    case 'magic':
      return bubble.magicWeather?.emoji ?? '🌈';
    case 'lightning':
      return '⚡';
    case 'magnet':
      return '🧲';
    default:
      return null;
  }
}

function BubbleView({ bubble, highlight, fontSize, sleepy, onActivate, reduceMotion = false, soap }: Props) {
  const isNormal = bubble.type === 'normal';
  const emoji = emojiFor(bubble);
  const letterColor = readableTextOn(bubble.color, APP_THEME.white, APP_THEME.textDark);
  const eyeOpen = sleepy ? 5 : 10;
  const radius =
    bubble.type === 'magic'
      ? bubble.size * 0.3
      : bubble.type === 'lightning'
        ? bubble.size * 0.18
        : bubble.type === 'magnet'
          ? bubble.size * 0.25
          : bubble.size / 2;

  // Каскадная анимация появления с задержкой по индексу
  const enter = useSharedValue(0);
  const bubbleIndex = bubble.index ?? 0;

  useEffect(() => {
    if (reduceMotion) {
      enter.value = 1;
      return;
    }
    // Плавное проявление без отскока: каскад по индексу, 320 мс
    enter.value = withDelay(
      bubbleIndex * 40,
      withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) }),
    );
  }, [enter, bubbleIndex, reduceMotion]);

  const enterStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ scale: 0.6 + 0.4 * enter.value }],
  }));

  // Анимация моргания глаз (только для обычных шариков)
  const blink = useSharedValue(0);

  useEffect(() => {
    if (soap || !isNormal || reduceMotion) return;
    // Ночью моргаем медленнее
    const baseDelay = sleepy ? 3000 : 1200;
    const randomDelay = baseDelay + Math.random() * 4000;

    blink.value = withRepeat(
      withSequence(
        withDelay(randomDelay, withTiming(1, { duration: 90 })),
        withDelay(130, withTiming(0, { duration: 90 })),
      ),
      -1,
      false,
    );

    return () => cancelAnimation(blink);
  }, [blink, reduceMotion, sleepy, isNormal, soap]);

  // Моргание через scaleY: height в worklet пересчитывал бы раскладку (Yoga) каждый кадр
  const eyeStyle = useAnimatedStyle(() => ({
    height: eyeOpen,
    transform: [{ scaleY: interpolate(blink.value, [0, 1], [1, 2 / eyeOpen]) }],
  }));

  // Пульс целевого шарика: помогает ребёнку найти нужную букву
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!bubble.isTarget || (soap && !highlight) || bubble.isPopping || bubble.isInflating || reduceMotion) {
      pulse.value = 1;
      return;
    }
    // Мягкий ритм: 1 ↔ 1.04, период 1 с, старт после появления шарика
    pulse.value = withDelay(
      400,
      withRepeat(
        withSequence(
          withTiming(1.04, { duration: 500, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(pulse);
  }, [bubble.isTarget, bubble.isPopping, bubble.isInflating, reduceMotion, pulse, soap, highlight]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  // Анимация исчезновения при лопании шарика.
  // «Уменьшить движение» - исчезновение мгновенное (эффекты лопания глушатся
  // и в EffectsLayer); надувающийся шарик праздника сжимается в ноль.
  const popScale = useSharedValue(1);
  const popOpacity = useSharedValue(1);

  useEffect(() => {
    if (bubble.isPopping) {
      if (reduceMotion) {
        popScale.value = 0.01;
        popOpacity.value = 0;
        return;
      }
      if (bubble.popFade) {
        // Праздник: остальные шарики плавно уходят, без взрыва
        popScale.value = withTiming(0.6, { duration: 260, easing: Easing.out(Easing.quad) });
        popOpacity.value = withTiming(0, { duration: 260 });
        return;
      }
      // Взрыв: шарик чуть раздувается, затем сжимается и гаснет (≈300 мс)
      const end = bubble.isInflating ? 0 : 0.15;
      popScale.value = withSequence(
        withTiming(1.15, { duration: 90, easing: Easing.out(Easing.quad) }),
        withTiming(end, { duration: 210, easing: Easing.in(Easing.cubic) }),
      );
      popOpacity.value = withDelay(120, withTiming(0, { duration: 180 }));
    }
  }, [bubble.isPopping, bubble.isInflating, bubble.popFade, popScale, popOpacity, reduceMotion]);

  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: popScale.value }],
    opacity: popOpacity.value,
  }));

  // Праздник раунда: шарик «надувается» - растёт до почти весь экран и
  // переезжает в центр поля (scale и сдвиг считает bubbles.tsx). После
  // голоса «Буква X» он лопается через обычный popStyle (выше).
  const winScale = useSharedValue(1);
  const winTx = useSharedValue(0);
  const winTy = useSharedValue(0);

  useEffect(() => {
    if (!bubble.isInflating || !bubble.inflate) return;
    const { scale, dx, dy } = bubble.inflate;
    if (reduceMotion) {
      // Без анимации: сразу в победном размере и в центре
      winScale.value = scale;
      winTx.value = dx;
      winTy.value = dy;
      return;
    }
    winScale.value = withTiming(scale, { duration: 400, easing: Easing.out(Easing.cubic) });
    winTx.value = withTiming(dx, { duration: 400, easing: Easing.out(Easing.cubic) });
    winTy.value = withTiming(dy, { duration: 400, easing: Easing.out(Easing.cubic) });
  }, [bubble.isInflating, bubble.inflate, reduceMotion, winScale, winTx, winTy]);

  const winStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: winTx.value }, { translateY: winTy.value }, { scale: winScale.value }],
  }));

  return (
    <Animated.View
      accessible={!soap && !bubble.isInflating}
      accessibilityRole={soap ? undefined : 'button'}
      accessibilityLabel={soap ? undefined : label(bubble)}
      accessibilityActions={[{ name: 'activate', label: 'Лопнуть' }]}
      onAccessibilityAction={() => onActivate(bubble)}
      style={[
        styles.wrap,
        {
          width: bubble.size,
          height: bubble.size,
          zIndex: bubble.isInflating ? 1 : 0,
          transform: [...bubble.pos.getTranslateTransform()],
        },
      ]}
    >
      <ReAnimated.View style={winStyle}>
        <ReAnimated.View style={[enterStyle, popStyle]}>
        <ReAnimated.View style={pulseStyle}>
        {soap ? <SoapOrb bubble={bubble} emoji={emoji} hint={highlight} label={label(bubble)}
          onActivate={onActivate} sleepy={sleepy} still={reduceMotion} /> : (
        <View
          style={[
            styles.body,
            {
              width: bubble.size,
              height: bubble.size,
              borderRadius: radius,
            backgroundColor: bubble.color,
            borderWidth: bubble.isTarget ? 3 : 0,
            borderColor: bubble.isTarget ? APP_THEME.accentGold : 'transparent',
          },
        ]}
      >
        {highlight && <View pointerEvents="none" style={styles.hintRing} />}
        {isNormal ? (
          <Image
            source={require('../../../assets/images/playsets/bubble-glass.webp')}
            style={[StyleSheet.absoluteFill, { opacity: bubble.isInflating ? 0.55 : 0.73 }]}
            contentFit="contain"
            pointerEvents="none"
          />
        ) : <View
          pointerEvents="none"
          style={[
            styles.gloss,
            {
              width: bubble.size * 0.28,
              height: bubble.size * 0.18,
              borderRadius: bubble.size * 0.09,
              top: bubble.size * 0.14,
              left: bubble.size * 0.18,
            },
          ]}
        />}
        {isNormal && (
          <View style={styles.eyes}>
            {[0, 1].map((i) => (
              <ReAnimated.View
                key={i}
                style={[styles.eye, eyeStyle]}
              >
                <View style={styles.pupil} />
              </ReAnimated.View>
            ))}
          </View>
        )}
        {emoji ? (
          <Text style={[styles.emoji, { fontSize }]}>{emoji}</Text>
        ) : (
          <Text
            style={[
              styles.letter,
              { fontSize, color: letterColor },
              letterColor === APP_THEME.white && styles.letterShadow,
            ]}
          >
            {bubble.letter}
          </Text>
        )}
        </View>
        )}
        </ReAnimated.View>
        </ReAnimated.View>
      </ReAnimated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  body: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  hintRing: {
    position: 'absolute', top: -8, bottom: -8, left: -8, right: -8,
    borderRadius: SIZES.radiusRound, borderWidth: 4, borderColor: APP_THEME.accentBlueDark,
  },
  gloss: {
    position: 'absolute',
    backgroundColor: APP_THEME.bubbleGloss,
    transform: [{ rotate: '-25deg' }],
  },
  eyes: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 2,
  },
  eye: {
    width: 10,
    borderRadius: 5,
    backgroundColor: APP_THEME.white,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  pupil: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: APP_THEME.textDark,
  },
  letter: {
    fontWeight: 'bold',
  },
  letterShadow: {
    ...textShadowStyle(0, 1, 3, APP_THEME.inkShadow),
  },
  emoji: {
    textAlign: 'center',
  },
});

/**
 * Шарик перерисовывается ТОЛЬКО при смене «визуальных» полей: позиция (x/y)
 * идёт через pos (shared value) и не участвует в сравнении, а сам объект
 * bubble мутируется в stepBubbles - поэтому shallow-сравнение ссылок
 * недостаточно. isPopping включён обязатель: его мутация запускает
 * анимацию лопания через useEffect внутри компонента.
 */
export default React.memo(
  BubbleView,
  (prev, next) =>
    prev.soap === next.soap &&
    prev.bubble.id === next.bubble.id &&
    prev.bubble.letter === next.bubble.letter &&
    prev.bubble.color === next.bubble.color &&
    prev.bubble.size === next.bubble.size &&
    prev.bubble.type === next.bubble.type &&
    prev.bubble.isTarget === next.bubble.isTarget &&
    prev.bubble.isPopping === next.bubble.isPopping &&
    prev.bubble.isInflating === next.bubble.isInflating &&
    prev.bubble.magicWeather === next.bubble.magicWeather &&
    prev.bubble.index === next.bubble.index &&
    prev.fontSize === next.fontSize &&
    prev.highlight === next.highlight &&
    prev.sleepy === next.sleepy &&
    prev.reduceMotion === next.reduceMotion,
);
