import { BadgeIcon } from '../BadgeIcon';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

// ─────────────────────────────────────────────────────────
// «Как играть» в паузе: короткая памятка для ребёнка и родителя.
// Один компонент на оба режима - правила не расходятся.
// ─────────────────────────────────────────────────────────

type Mode = 'maze' | 'run';

export default function HowToPlay({
  mode,
  gesture,
  worldTip,
  dog = false,
  magnet = true,
  hints = true,
  sniff = true,
}: {
  mode: Mode;
  gesture?: string;
  worldTip?: string;
  /** На поле есть пёсик (строка про него). */
  dog?: boolean;
  /** Показывать строку про магнит (только если он включён в настройках). */
  magnet?: boolean;
  /** Показывать строку про «Путь» (тумблер подсказок). */
  hints?: boolean;
  /** Показывать строку про «Нюх». */
  sniff?: boolean;
}) {
  const rows: { icon: string; text: string }[] =
    mode === 'maze'
      ? [
          { icon: '👆', text: gesture ?? 'Веди котёнка пальцем или мышкой' },
          { icon: '🔤', text: 'Собирай буквы слова по порядку - они золотые' },
          { icon: '⭐', text: 'Собрал слово - иди к звезде' },
          ...(worldTip ? [{ icon: '💡', text: worldTip }] : []),
          { icon: '🐾', text: 'Нажми «Прыжок» и выбери стрелку. Лапка на поле даёт ещё один прыжок' },
          // Строки про выключенные настройки вводят в заблуждение: в паузе
          // памятка должна обещать только то, что реально работает сейчас.
          ...(magnet ? [{ icon: '🧲', text: 'Магнит подтягивает близкую цель' }] : []),
          ...(hints ? [{ icon: '💡', text: '«Путь» позовёт привидение до следующей буквы. Первая подсказка бесплатная' }] : []),
          ...(sniff ? [{ icon: '🐽', text: '«Нюх» покажет дорогу на пять шагов' }] : []),
          ...(dog
            ? [
                { icon: '🐶', text: 'Пёсика можно отвлечь костью' },
                { icon: '🐾', text: 'В коробке можно спрятаться от щенка' },
                { icon: '⏸', text: 'Пауза в шапке' },
              ]
            : [{ icon: '⏸', text: 'Пауза - кнопка в шапке' }]),
        ]
      : [
          { icon: '👉', text: 'Веди пальцем или мышкой вправо и влево' },
          { icon: '👆', text: 'Веди вверх или коснись поля для прыжка' },
          { icon: '🔤', text: 'Собирай слоги по порядку - получится слово' },
          { icon: '⭐', text: 'Все слоги собраны - беги к звезде' },
          { icon: '🐟', text: 'Рыбка ускоряет, пузырь даёт щит, лёд замораживает псов' },
          ...(dog
            ? [
                { icon: '🐶', text: 'На пса можно прыгнуть сверху' },
                { icon: '🐕', text: 'Освободишь щенка - он отпугнёт пса' },
              ]
            : []),
          { icon: '⏸', text: 'Пауза - кнопка в шапке' },
        ];

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.list}>
      {rows.map((row) => (
        <View key={row.text} style={styles.row}>
          <BadgeIcon symbol={row.icon} size={22} />
          <Text style={styles.text}>{row.text}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
    flexGrow: 0,
    flexShrink: 1,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 1,
    borderColor: APP_THEME.borderWarm,
  },
  list: { gap: SIZES.paddingSm, padding: SIZES.paddingMd },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  text: {
    flex: 1,
    color: APP_THEME.textPrimary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
