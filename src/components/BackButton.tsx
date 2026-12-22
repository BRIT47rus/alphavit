import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SIZES } from '../utils/sharedStyles';
import Svg, { Path } from 'react-native-svg';
import { usePathname, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { categoryLabelForRoute } from '../data/menuGames';

type Props = {
  /** Дополнительный размер (например, для маленьких экранов) */
  size?: number;
  /** Дополнительный callback при нажатии (вызывается перед router.back()) */
  onPress?: () => void;
  /** Обработать нажатие самостоятельно: router.back() НЕ вызывается
   *  (кнопка «← Категории» на втором уровне главного меню). */
  noBack?: boolean;
  /** Скринридер-подпись (по умолчанию - «Назад»). */
  label?: string;
};

/**
 * Кнопка "Назад" - круглая пилюля с градиентом букв «БУКВОШИ» (стиль сайта
 * bukwosha.ru, 2026-12-09) и тёмной стрелкой (--on-letter).
 * Ховер (web): подъём translateY(-1px), как .btn:hover на сайте.
 * По умолчанию возвращает на предыдущий экран через router.back(); если истории
 * нет (прямой заход по ссылке) - в главное меню через router.replace('/').
 * С prop noBack нажатие отдаётся в onPress без навигации.
 */
export default function BackButton({ size, onPress, noBack, label }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const r = useResponsive();
  const [hovered, setHovered] = useState(false);

  const btnSize = size ?? r.s(r.isSmall ? 44 : 52);
  const arrowSize = btnSize * 0.5;

  return (
    <Pressable
      onPress={() => {
        onPress?.();
        if (noBack) return;
        // Прямой заход по ссылке/перезагрузка: истории нет - back() ничего не делает.
        if (router.canGoBack()) router.back();
        else {
          const cat = categoryLabelForRoute(pathname);
          router.replace(cat ? { pathname: '/', params: { cat } } : '/');
        }
      }}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.button,
        {
          width: btnSize,
          height: btnSize,
          borderRadius: btnSize / 2,
          opacity: pressed ? 0.7 : 1,
          transform: [{ translateY: hovered ? -1 : 0 }],
        },
      ]}
      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      accessibilityRole="button"
      accessibilityLabel={label ?? 'Назад'}
    >
      {/* Градиент букв - слоем под стрелкой (крайние стопы равны, без шва) */}
      <LinearGradient
        pointerEvents="none"
        colors={APP_THEME.LETTER_FLOW}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[StyleSheet.absoluteFill, { borderRadius: btnSize / 2 }]}
      />
      {/* Внутренний круг для эффекта "вдавленности" */}
      <View
        style={[
          styles.inner,
          {
            width: btnSize - 4,
            height: btnSize - 4,
            borderRadius: (btnSize - 4) / 2,
          },
        ]}
      />
      {/* Тёмная стрелка (--on-letter): белая на пастели читается хуже */}
      <Svg
        width={arrowSize}
        height={arrowSize}
        viewBox="0 0 24 24"
        style={styles.arrow}
      >
        <Path
          d="M15 4 L7 12 L15 20"
          stroke={APP_THEME.textOnLetter}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    ...SIZES.shadowLg,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  inner: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  arrow: {
    position: 'relative',
    zIndex: 2,
  },
});
