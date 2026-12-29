import React from 'react';
import { BadgeIcon } from '../BadgeIcon';
import { Image } from 'react-native';
import { WORD_ART } from '../../data/wordImages';

/** Картинка на карточке. Доступное имя задаёт кнопка целиком. */
export default function WordPicture({ slug, size }: { slug: string; size: number }) {
  const art = WORD_ART[slug];
  return art?.image ? (
    <Image source={art.image} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />
  ) : (
    <BadgeIcon symbol={art?.emoji ?? '🌟'} size={size} />
  );
}
