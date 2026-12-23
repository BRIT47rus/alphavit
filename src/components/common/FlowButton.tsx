/**
 * Кнопка «как на сайте bukwosha.ru» (волна стиля 2026-12-09, по запросу
 * владельца - токены APP_THEME.LETTER_FLOW / textOnLetter):
 * - пилюля (radiusRound) с переливающимся градиентом из цветов букв
 *   «БУКВОШИ» (Б→А→У→А→Б, крайние стопы равны - сдвиг без шва);
 *   текст - тёмный шоколад (--on-letter, контраст 4.5-6.9:1 на стопах);
 * - hover (web): градиент «переливается» сдвигом (0.6 с, как transition
 *   background-position у сайта) + кнопка приподнимается translateY(-1px);
 * - нажатие: опускание translateY(1px) (variant primary) или рост
 *   scale 1.04 (variant outline, как .btn--outline:active сайта);
 * - variant="outline": белая кнопка с цветной обводкой 2px; на ховере/
 *   фокусе заливается тем же градиентом букв, текст темнеет;
 * - disabled: серая с пунктирной обводкой (как .btn--disabled сайта);
 * - фокус клавиатурой (web) - обводка 3px accentBlue (паттерн PressButton);
 * - «Уменьшить движение» - без анимаций (градиент и цвет статичны);
 * - ховер есть только на web (Pressable): на нативе «перелив» включается
 *   на нажатие - палец получает ту же жизнь, что и курсор.
 */
import React, { useCallback, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  Text,
  type GestureResponderEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

// Обводка фокуса - только web (нативные платформы дают фокус по-своему),
// те же 3px accentBlue, что у сайта (:focus-visible outline).
const FOCUS_RING = Platform.select({
  web: {
    // Кольцо тенью, а не outline: outline на веб-кнопках рисуется квадратными углами
    boxShadow: `0 0 0 3px ${APP_THEME.accentBlue}`,
  },
}) as unknown as ViewStyle;

// Хостинг-каркас FlowButton (внутри Pressable):
// - контейнер: пилюля, прижимает содержимое по центру;
// - текст: жирный, тёмный шоколад на градиенте букв.
const PILL: ViewStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  minHeight: 48,
  paddingHorizontal: 24,
  paddingVertical: 12,
  borderRadius: SIZES.radiusRound,
};
const TEXT_BASE: TextStyle = {
  fontWeight: '800',
  fontSize: 17,
  textAlign: 'center',
};

type Props = {
  title: string;
  onPress: () => void;
  /** primary - градиентная пилюля; outline - белая с цветной обводкой. */
  variant?: 'primary' | 'outline';
  /** Для outline: цвет обводки и текста в покое (по умолчанию
   *  accentBlueDark - как у сайта --accent-blue-dark). */
  outlineColor?: string;
  /** Градиент букв (APP_THEME.LETTER_FLOW по умолчанию; тёплый CTA -
   *  LETTER_FLOW_WARM). Список произвольной длины - он удваивается
   *  целиком (крайние стопы должны совпадать ради шва). */
  flowColors?: readonly string[];
  disabled?: boolean;
  reduceMotion?: boolean;
  accessibilityLabel?: string;
  /** Размеры/позиционирование (width, minWidth, margin...) - снаружи. */
  style?: StyleProp<ViewStyle>;
  /** Размеры самой пилюли (minHeight, paddingHorizontal, radius) - поверх
   *  каркаса; нужно, когда кнопка подгоняется под ряд экрана. */
  pillStyle?: StyleProp<ViewStyle>;
  /** Прочее оформление текста (fontSize и пр.) - снаружи. */
  textStyle?: StyleProp<TextStyle>;
};

const FLOW_IN_MS = 600; // как transition background-position 0.6s ease на сайте
const FLOW_OUT_MS = 450;

export default function FlowButton({
  title,
  onPress,
  variant = 'primary',
  outlineColor = APP_THEME.accentBlueDark,
  flowColors = APP_THEME.LETTER_FLOW,
  disabled = false,
  reduceMotion = false,
  accessibilityLabel,
  style,
  pillStyle,
  textStyle,
}: Props) {
  // 0 = покой, 1 = наведена/нажата. Два значения отдельно: сдвиг градиента
  // живёт по максимуму из них, подъём - по разности (hover -1px, press +1px).
  const hover = useSharedValue(0);
  const press = useSharedValue(0);
  const [focused, setFocused] = useState(false);
  // Текст outline-кнопки меняет цвет при hover/press. Раньше это был
  // interpolateColor, но на вебе цвета-токены - CSS-переменные, а Reanimated
  // не умеет интерполировать var(). Держим флаг обычным состоянием: цвет
  // меняется мгновенно, градиент/подъём анимируются как прежде.
  const [textFilled, setTextFilled] = useState(false);
  const hoveredRef = useRef(false);
  const pressedRef = useRef(false);
  const syncTextFilled = useCallback(() => {
    setTextFilled(hoveredRef.current || pressedRef.current);
  }, []);
  // Ширина пилюли для сдвига градиента (градиент-слой ровно 2× ширины).
  const [pillWidth, setPillWidth] = useState(0);

  const isOutline = variant === 'outline';

  const setShift = useCallback(
    (target: number, outMs: number) => {
      if (reduceMotion) return;
      hover.value = withTiming(target, { duration: outMs });
    },
    [reduceMotion, hover],
  );

  const handleHoverIn = useCallback(() => {
    hoveredRef.current = true;
    syncTextFilled();
    setShift(1, FLOW_IN_MS);
  }, [setShift, syncTextFilled]);
  const handleHoverOut = useCallback(() => {
    hoveredRef.current = false;
    syncTextFilled();
    setShift(0, FLOW_OUT_MS);
  }, [setShift, syncTextFilled]);

  const handlePressIn = useCallback(
    (_e: GestureResponderEvent) => {
      pressedRef.current = true;
      syncTextFilled();
      if (reduceMotion) return;
      press.value = withTiming(1, { duration: FLOW_IN_MS });
    },
    [reduceMotion, press, syncTextFilled],
  );
  const handlePressOut = useCallback(
    (_e: GestureResponderEvent) => {
      pressedRef.current = false;
      syncTextFilled();
      if (reduceMotion) {
        press.value = 0;
        return;
      }
      press.value = withTiming(0, { duration: FLOW_OUT_MS });
    },
    [reduceMotion, press, syncTextFilled],
  );

  // Слой градиента: ширина 2× пилюли, сдвиг до второй половины (копия
  // градиента) - «перелив» без шва. В reduceMotion сдвига нет.
  const flowLayerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -pillWidth * Math.max(hover.value, press.value) }],
  }));
  // Подъём/опускание: hover -1px (сайт .btn:hover), press +1px (:active).
  // У outline вместо подъёма - рост scale 1.04 (:hover сайта).
  const liftStyle = useAnimatedStyle(() => ({
    transform: isOutline
      ? [{ scale: 1 + 0.04 * Math.max(hover.value, press.value) }]
      : [{ translateY: press.value - hover.value }],
  }));
  // Заливка outline на ховере (opacity 0→1): сайт переключает фон целиком,
  // мягкое появление читается так же и не требует анимировать borderColor.
  const fillStyle = useAnimatedStyle(() => ({ opacity: Math.max(hover.value, press.value) }));

  if (disabled) {
    // .btn--disabled сайта: серый фон, пунктирная обводка, без градиента.
    return (
      <Pressable
        disabled
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled: true }}
        style={[
          PILL,
          {
            backgroundColor: APP_THEME.surfaceMuted,
            borderWidth: 2,
            borderStyle: 'dashed',
            borderColor: APP_THEME.borderWarm,
          },
          style,
          pillStyle,
        ]}
      >
        <Text style={[TEXT_BASE, { color: APP_THEME.textSecondary }, textStyle]}>{title}</Text>
      </Pressable>
    );
  }

  return (
    <Reanimated.View style={[liftStyle, style]}>
      <Pressable
        onHoverIn={handleHoverIn}
        onHoverOut={handleHoverOut}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled: false }}
        onLayout={(e) => setPillWidth(e.nativeEvent.layout.width)}
        style={[
          PILL,
          isOutline
            ? {
                backgroundColor: APP_THEME.surface,
                borderWidth: 2,
                borderColor: outlineColor,
              }
            : {
                // Градиент - отдельным слоем под текстом (он же анимируется)
                backgroundColor: APP_THEME.accentBlue,
                overflow: 'hidden',
                ...SIZES.shadowMd,
              },
          focused && FOCUS_RING,
          pillStyle,
        ]}
      >
        {!isOutline && pillWidth > 0 && (
          /* Двойной градиент (крайние стопы LETTER_FLOW равны): сдвиг на
             одну ширину пилюли показывает вторую копию - перелив без шва. */
          <Reanimated.View
            pointerEvents="none"
            accessible={false}
            aria-hidden
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                height: '100%',
                width: pillWidth * 2,
              },
              flowLayerStyle,
            ]}
          >
            <LinearGradient
              colors={[...flowColors, ...flowColors] as [string, string, ...string[]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1 }}
            />
          </Reanimated.View>
        )}
        {isOutline && (
          /* Заливка обводочной кнопки градиентом букв на ховере/нажатии */
          <Reanimated.View
            pointerEvents="none"
            accessible={false}
            aria-hidden
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: SIZES.radiusRound,
                // Без clip дочерний LinearGradient показывает квадратные углы
                // градиентной заливки при ховере/нажатии (в тёмной теме особенно
                // заметно: светлый градиент на тёмной карточке).
                overflow: 'hidden',
              },
              fillStyle,
            ]}
          >
            <LinearGradient
              colors={flowColors as [string, string, ...string[]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1, borderRadius: SIZES.radiusRound }}
            />
          </Reanimated.View>
        )}
        {isOutline ? (
          <Text style={[TEXT_BASE, { color: textFilled ? APP_THEME.textOnLetter : outlineColor }, textStyle]}>
            {title}
          </Text>
        ) : (
          <Text style={[TEXT_BASE, { color: APP_THEME.textOnLetter }, textStyle]}>{title}</Text>
        )}
      </Pressable>
    </Reanimated.View>
  );
}
