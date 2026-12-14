// Цвет слова и его слота «Собери предложение» - палитра букв из study, по
// первой букве (2026-11-09, разнесено из build-sentence.tsx; поведение не изменено).
import { LETTER_COLORS } from '../utils/studyColors';
import { APP_THEME } from '../utils/theme';
import type { SentenceWord } from '../data/buildSentences';

export function wordColor(w: SentenceWord): string {
  return LETTER_COLORS[w.text[0]?.toUpperCase() ?? ''] ?? APP_THEME.accentBlue;
}
