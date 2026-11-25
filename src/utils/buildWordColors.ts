// Цвет слога и его слота «Собери слово» - палитра букв из study, по первой
// букве звука (2026-11-09, разнесено из build-word.tsx; поведение не изменено).
import { LETTER_COLORS } from './studyColors';
import { APP_THEME } from './theme';

/** Цвет слога (и его будущего слота) - палитра букв из study, по первой букве звука */
export function syllableColor(sound: string): string {
  return LETTER_COLORS[sound[0]?.toUpperCase() ?? ''] ?? APP_THEME.accentBlue;
}
