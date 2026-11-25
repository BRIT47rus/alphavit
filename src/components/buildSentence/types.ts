// Общие типы экрана «Собери предложение» (2026-11-09, разнесено из
// build-sentence.tsx; поведение не изменено). RoundState остаётся в экране -
// это оркестрация раунда, здесь только то, что нужно компонентам.
import * as React from 'react';
import { TouchableOpacity } from 'react-native';

/** Слово раунда после раздачи: id ведёт кнопки/слоты, originalIndex - его место */
export type ShuffledWord = {
  id: number;
  text: string;
  sound: string;
  originalIndex: number;
  used: boolean;
};

/** ref кнопки-слота/карточки для measureInWindow при полёте */
export type TouchableOpacityRef = React.ComponentRef<typeof TouchableOpacity>;
