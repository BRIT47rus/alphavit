import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { EN_GAME_URL, RU_GAME_URL } from '../config';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

type Lang = 'ru' | 'en';

const OPTIONS: { lang: Lang; label: string; url: string }[] = [
  { lang: 'ru', label: 'РУ', url: RU_GAME_URL },
  { lang: 'en', label: 'EN', url: EN_GAME_URL },
];

/**
 * Переключатель языка РУ ↔ EN в шапке главного экрана. Русская и английская
 * игры — отдельные сборки: текущий язык — выделенная подпись, второй —
 * ссылка на соседний проект.
 */
export default function LanguageSwitch({ current }: { current: Lang }) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup">
      {OPTIONS.map((o) => {
        const active = o.lang === current;
        const label = <Text style={[styles.text, active && styles.textActive]}>{o.label}</Text>;
        if (active) {
          return (
            <View
              key={o.lang}
              style={[styles.segment, styles.segmentActive]}
              accessibilityRole="radio"
              accessibilityState={{ selected: true }}
              accessibilityLabel={`Язык ${o.label}, выбран`}
            >
              {label}
            </View>
          );
        }
        return (
          <TouchableOpacity
            key={o.lang}
            style={styles.segment}
            onPress={() => Linking.openURL(o.url)}
            activeOpacity={0.7}
            accessibilityRole="link"
            accessibilityLabel={`Переключить язык на ${o.label}`}
          >
            {label}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusRound,
    overflow: 'hidden',
    ...SIZES.shadowSm,
  },
  segment: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: APP_THEME.accentYellow,
  },
  text: {
    fontSize: 16,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  textActive: {
    color: APP_THEME.textDark,
  },
});
