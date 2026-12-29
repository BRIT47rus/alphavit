import { forwardRef } from 'react';
import { Platform, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { APP_THEME } from '../utils/theme';
import { SIZES, SKY_HEADING, textShadowStyle } from '../utils/sharedStyles';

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
  /** На вебе переносить заголовок по границам слов, сохраняя цвет каждой буквы. */
  wrapWords?: boolean;
  accessibilityRole?: 'text' | 'header';
};

const ColoredWord = forwardRef<View, ColoredWordProps>(function ColoredWord(
  { text, style, withShadow = false, wrapWords = false, accessibilityRole = 'text' },
  ref,
) {
  const shadow = withShadow && Platform.OS !== 'web' ? [textShadowStyle(0, 1, 3, APP_THEME.overlayDeep)] : [];
  let colorIndex = 0;
  if (Platform.OS !== 'web') {
    // Native (Android/Roboto): одна строка Text с вложенными цветными Text.
    // Побуквенные блоки в flex-строке растягивали слово по метрикам букв и
    // рвали его по середине (QA-3, «заголовки растянулись»). Web - ниже.
    return (
      <View
        ref={ref}
        accessible
        accessibilityRole={accessibilityRole}
        accessibilityLabel={text}
        style={{ flexDirection: 'row', flexWrap: 'wrap' }}
      >
        <Text style={style}>
          {Array.from(text).map((char, i) => {
            if (/[a-zа-яё]/i.test(char)) {
              const color = LETTER_COLORS[colorIndex % LETTER_COLORS.length];
              colorIndex += 1;
              return (
                <Text key={`${i}-${char}`} style={[{ color }, ...shadow]}>
                  {char}
                </Text>
              );
            }
            return (
              <Text key={`${i}-${char}`} style={shadow}>
                {char}
              </Text>
            );
          })}
        </Text>
      </View>
    );
  }
  const letters = (word: string) => Array.from(word).map((char, i) => {
    // /[a-zа-яё]/i без флага unicode: латиница + кириллица (буквы красим)
    if (/[a-zа-яё!?]/i.test(char)) {
      const color = LETTER_COLORS[colorIndex++ % LETTER_COLORS.length];
      return (
        <Text key={`${i}-${char}`} style={[style, SKY_HEADING, { color }]}>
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
  });
  return (
    <View
      ref={ref}
      accessible
      accessibilityRole={accessibilityRole}
      accessibilityLabel={text}
      style={{ flexDirection: 'row', flexWrap: 'wrap',
        ...(withShadow && { backgroundColor: APP_THEME.glassSolid,
          borderRadius: SIZES.radiusLg, paddingHorizontal: SIZES.paddingSm }),
        ...(wrapWords && { justifyContent: 'center', columnGap: 5, maxWidth: '100%' }) }}
    >
      {wrapWords ? text.split(/\s+/).map((word, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>{letters(word)}</View>
      )) : letters(text)}
    </View>
  );
});

export default ColoredWord;
