import React from 'react';
import { Image, Text } from 'react-native';
import {
  EMOJI_TO_WEATHER_KEY,
  WEATHER_ICONS,
  WEATHER_ICONS_AVAILABLE,
} from '../../utils/weatherIcons';
import { pickVariant } from '../../utils/pickVariant';

/**
 * Один погодный глиф (часть H). Если по эмодзи есть картинка — рисует её
 * (случайный вариант из пула: разные капли/снежинки выглядят по-разному),
 * иначе эмодзи-фолбэк. Никаких собственных анимаций — вставляется внутрь
 * существующего Animated.View/Animated.Text, где движение/вращение/мерцание
 * уже ведёт родитель.
 *
 * Правило размера: size === fontSize родителя (у картинок глиф заполняет
 * кадр целиком, проверено по превью 2026-11-06).
 */
export default function WeatherParticle({
  emoji,
  size,
}: {
  emoji: string;
  size: number;
}) {
  const key = EMOJI_TO_WEATHER_KEY[emoji];
  if (key && WEATHER_ICONS_AVAILABLE[key]) {
    return (
      <Image
        source={pickVariant(WEATHER_ICONS[key])}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    );
  }
  return <Text style={{ fontSize: size }}>{emoji}</Text>;
}
