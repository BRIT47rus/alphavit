/**
 * «Маскот на простое» (волна 5, 2026-12-08) - маскот-картинки владельца
 * (assets/images/mascot/: позы 1024×1024 с прозрачностью, ~20 КБ/кадр).
 * Открытый вопрос из дневника владельца - «позы маскота картинками
 * (отдельная волна)» - эта волна применяет их к ГЛАВНОМУ МЕНЮ.
 *
 * Поведение: пока ребёнок активен, маскота НЕТ - он не висит над
 * карточками и ничего не перекрывает. Когда ребёнок замер (экранный
 * триггер useIdlePulse ≥9 с без касаний) - маскот «приходит посмотреть,
 * что случилось»: проявляется (fade-in), два прыжка, каскад золотых
 * колец, быстрая проходка поз (~2.4 с - «выступление»), затем медленно
 * «дышит», перебирая позы. Любое касание меню мгновенно его убирает
 * (условное монтирование снаружи) - пиксели под ним всегда доступны.
 *
 * Молча: нового звука нет, меню на простое не озвучиваем (правило
 * «запуск молча»; голос только у осознанных действий ребёнка).
 *
 * «Уменьшить движение»: useIdlePulse экрана сам не активируется -
 * компонент не монтируется вовсе (двойная защита внутри тоже есть).
 *
 * Состав кадров - один массив MASCOT_FRAMES: семантика поз по номерам
 * файлов знает только владелец, порядок нейтральный (квадратные кадры
 * 1024×1024; нестандартные 5/17/18-webp не используются). Переназначить
 * или сократить список - правкой одного массива.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { APP_THEME } from '../../utils/theme';
import {
  MASCOT_SKIN_FRAME_IDS,
  getActiveMascotSkin,
  type MascotSkin,
} from '../../data/mascotSkins';

/** Кадры-позы активного скина (квадратные, с прозрачностью).
 *  Базовый состав - MASCOT_SKIN_FRAME_IDS (data/mascotSkins.ts):
 *  скин кампании «Путь Буквоши» меняет порядок проходки и бейдж.
 *  require - явные (Metro не любит шаблонные пути). */
const MASCOT_FRAME_BY_ID: Record<number, number> = {
  1: require('../../../assets/images/mascot/1.webp'),
  3: require('../../../assets/images/mascot/3.webp'),
  7: require('../../../assets/images/mascot/7.webp'),
  8: require('../../../assets/images/mascot/8.webp'),
  9: require('../../../assets/images/mascot/9.webp'),
  10: require('../../../assets/images/mascot/10.webp'),
  11: require('../../../assets/images/mascot/11.webp'),
  12: require('../../../assets/images/mascot/12.webp'),
  13: require('../../../assets/images/mascot/13.webp'),
  14: require('../../../assets/images/mascot/14.webp'),
};

function skinFrames(skin: MascotSkin): number[] {
  const ids = MASCOT_SKIN_FRAME_IDS[skin.id] ?? MASCOT_SKIN_FRAME_IDS.classic;
  return ids.map((n) => MASCOT_FRAME_BY_ID[n]);
}

/** Кадровая сетка «выступления» и «дыхания». */
const WAKE_FRAME_MS = 240; // первая проходка - живо
const BREATH_FRAME_MS = 700; // потом - спокойная смена поз

/**
 * План смены кадров: первая проходка быстрая («выступление»), дальше
 * медленное «дыхание». Чистая функция - покрыта тестом.
 */
export function frameDelayMs(step: number, frameCount: number): number {
  return step < frameCount ? WAKE_FRAME_MS : BREATH_FRAME_MS;
}

/** Золотое кольцо-привет вокруг маскота (локальный аналог RadialPulse,
 *  без экранных координат: центр - сам маскот). */
function Ring({ color, delayMs, size }: { color: string; delayMs: number; size: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(v, { toValue: 1, duration: 620, delay: delayMs, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
    // Кольцо живёт один салют - спецификация не меняется
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1.35] });
  const opacity = v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.55, 0] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        // центр кольца = центр картинки маскота (хост выше на «тень»)
        left: size * 0.025,
        top: size * 0.025,
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 5,
        borderColor: color,
        opacity,
        transform: [{ scale }],
      }}
    />
  );
}

type Props = {
  /** Появление по простою (монтируется снаружи - любое касание убирает). */
  visible: boolean;
  size: number;
  /** Отступ от правого края и низа окна (снаружи - над РСЯ-полосой). */
  right: number;
  bottom: number;
  reduceMotion: boolean;
};

export default function MenuMascot({ visible, size, right, bottom, reduceMotion }: Props) {
  const [frame, setFrame] = useState(0);
  // Скин кампании: читается синхронно из кэша journey (греется при старте
  // и обновляется сразу при закрытии новой буквы). Маскот монтируется
  // только на простое - смена скина подхватится следующим появлением.
  const skin = getActiveMascotSkin();
  const frames = skinFrames(skin);

  // Проявление: fade-in на монтировании (монтируем только на простое)
  const enter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(enter, { toValue: 1, duration: 280, useNativeDriver: true }).start();
  }, [reduceMotion, enter]);

  // «Дыхание»: мягкий боб вверх-вниз всё время, пока маскот на экране
  const bobY = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bobY, { toValue: -4, duration: 950, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bobY, { toValue: 0, duration: 950, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      bobY.setValue(0);
    };
  }, [reduceMotion, bobY]);

  // «Выступление»: два прыжка при появлении, потом спокойное дыхание
  const hop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.spring(hop, { toValue: -size * 0.18, friction: 3, tension: 200, useNativeDriver: true }),
      Animated.spring(hop, { toValue: 0, friction: 4, tension: 180, useNativeDriver: true }),
      Animated.spring(hop, { toValue: -size * 0.12, friction: 3, tension: 200, useNativeDriver: true }),
      Animated.spring(hop, { toValue: 0, friction: 4, tension: 180, useNativeDriver: true }),
    ]).start();
  }, [reduceMotion, hop, size]);

  // Кадры: первая проходка быстрая, дальше медленная смена поз
  useEffect(() => {
    if (!visible) return;
    let step = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tick = () => {
      step += 1;
      setFrame(step % frames.length);
      timer = setTimeout(tick, frameDelayMs(step, frames.length));
    };
    timer = setTimeout(tick, frameDelayMs(0, frames.length));
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [visible, frames]);

  if (!visible || reduceMotion) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.host, { right, bottom, width: size, height: size + 12 }]}
    >
      {/* Кольца-привет: каскад трёх, палитра скина */}
      {skin.ringColors.map((color, i) => (
        <Ring key={color} color={color} delayMs={i * 190} size={size * 0.95} />
      ))}
      <Animated.View style={{ transform: [{ translateY: hop }] }}>
        <Animated.View style={{ opacity: enter, transform: [{ translateY: bobY }] }}>
          <Image
            source={frames[frame]}
            style={{ width: size, height: size }}
            contentFit="contain"
            transition={120}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
      </Animated.View>
      {/* Тень-лужица под маскотом */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: size * 0.62,
          height: Math.max(6, size * 0.09),
          borderRadius: 999,
          backgroundColor: APP_THEME.overlayDeep,
          opacity: 0.16,
        }}
      />
      {/* Бейдж «играть!» - крупный, без текста (ребёнок не читает) */}
      <Text style={[styles.callBadge, { fontSize: Math.round(size * 0.34) }]}>{skin.emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 80,
  },
  callBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
  },
});
