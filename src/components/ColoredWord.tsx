import { forwardRef } from 'react';
import { Text, View, type StyleProp, type TextStyle } from 'react-native';

import { APP_THEME } from '../utils/theme';
import { textShadowStyle } from '../utils/sharedStyles';

/**
 * Слово/заголовок, раскрашенный по буквам цветом «Буквоши» - как «БУКВОША»
 * в шапке меню (index.tsx, TITLE_LETTERS) и как акцентные слова на витрине.
 *
 * Паттерн «по одному <Text> на букву» - решение владельца 2026-11-09:
 * вложенный <Text> с разными цветами на web рисуется нестабильно.
 * Цвета - существующие акцентные токены APP_THEME (hex только в theme.ts).
 *
 * Не-буквенные символы (эмодзи, пробелы, дефисы) не красятся - идут цветом
 * родительского стиля. Порядок цветов - по позиции букв, как на витрине:
 * у слова «Буквоша» он совпадает с шапкой игры (7 букв = полный цикл).
 */
const LETTER_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentGreen,
  APP_THEME.accentOrange,
  APP_THEME.accentViolet,
  APP_THEME.accentRose,
  APP_THEME.accentPink,
  APP_THEME.accentCyan,
];

type ColoredWordProps = {
  text: string;
  style?: StyleProp<TextStyle>;
  /** Тень под буквами - пастель нуждается в ней на светлом/пёстром фоне (как в меню). */
  withShadow?: boolean;
  accessibilityRole?: 'text' | 'header';
};

const ColoredWord = forwardRef<View, ColoredWordProps>(function ColoredWord(
  { text, style, withShadow = false, accessibilityRole = 'text' },
  ref,
) {
  const shadow = withShadow ? [textShadowStyle(0, 1, 3, APP_THEME.overlayDeep)] : [];
  let colorIndex = 0;
  return (
    <View
      ref={ref}
      accessible
      accessibilityRole={accessibilityRole}
      accessibilityLabel={text}
      style={{ flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {Array.from(text).map((char, i) => {
        // /[a-zа-яё]/i без флага unicode: латиница + кириллица (буквы красим)
        if (/[a-zа-яё]/i.test(char)) {
          const color = LETTER_COLORS[colorIndex % LETTER_COLORS.length];
          colorIndex += 1;
          return (
            <Text key={`${i}-${char}`} style={[style, { color }, ...shadow]}>
              {char}
            </Text>
          );
        }
        // Эмодзи/пробелы/дефисы - без перекраски, но с той же тенью
        return (
          <Text key={`${i}-${char}`} style={[style, ...shadow]}>
            {char}
          </Text>
        );
      })}
    </View>
  );
});

export default ColoredWord;
