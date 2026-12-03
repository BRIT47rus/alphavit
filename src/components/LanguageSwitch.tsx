import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { setLang, type Lang } from '../i18n/language';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

const OPTIONS: { lang: Lang; label: string }[] = [
  { lang: 'ru', label: 'РУ' },
  { lang: 'en', label: 'EN' },
];

/**
 * Переключатель языка РУ ↔ EN в шапке главного экрана. Одна сборка: переключение
 * меняет язык внутри приложения (без перезагрузки), текущий язык - выделенная подпись.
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
            onPress={() => setLang(o.lang)}
            activeOpacity={0.7}
            accessibilityRole="button"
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
    backgroundColor: APP_THEME.accentSky,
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
