import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

// ─────────────────────────────────────────────────────────
// «Как играть» в паузе: короткая памятка для ребёнка и родителя.
// Один компонент на оба режима - правила не расходятся.
// ─────────────────────────────────────────────────────────

type Mode = 'maze' | 'run';

export default function HowToPlay({
  mode,
  dog = false,
  magnet = true,
  hints = true,
  sniff = true,
}: {
  mode: Mode;
  /** На поле есть пёсик (строка про него). */
  dog?: boolean;
  /** Показывать строку про магнит (только если он включён в настройках). */
  magnet?: boolean;
  /** Показывать строку про «Путь» (тумблер подсказок). */
  hints?: boolean;
  /** Показывать строку про «Нюх». */
  sniff?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const rows: { icon: string; text: string }[] =
    mode === 'maze'
      ? [
          { icon: '👆', text: 'Веди котёнка пальцем или мышкой' },
          { icon: '🔤', text: 'Собирай буквы слова по порядку - они золотые' },
          { icon: '⭐', text: 'Собрал слово - иди к звезде' },
          // Строки про выключенные настройки вводят в заблуждение: в паузе
          // памятка должна обещать только то, что реально работает сейчас.
          ...(magnet ? [{ icon: '🧲', text: 'Магнит подтягивает близкую цель' }] : []),
          ...(hints ? [{ icon: '💡', text: '«Путь» покажет дорожку к цели' }] : []),
          ...(sniff ? [{ icon: '🐽', text: '«Нюх» оставит следы к цели' }] : []),
          ...(dog
            ? [
                { icon: '🐶', text: 'Пёсика можно отвлечь костью или прыжком' },
                { icon: '⏸', text: 'Пауза - кнопка ⏸ в шапке' },
              ]
            : [{ icon: '⏸', text: 'Пауза - кнопка ⏸ в шапке' }]),
        ]
      : [
          { icon: '👉', text: 'Свайп вправо/влево - бежать, вверх - прыжок' },
          { icon: '🔤', text: 'Собирай слоги по порядку - получится слово' },
          { icon: '⭐', text: 'Все слоги собраны - беги к звезде' },
          { icon: '🐟', text: 'Рыбка ускоряет, пузырь даёт щит, лёд замораживает псов' },
          ...(dog
            ? [
                { icon: '🐶', text: 'На пса можно прыгнуть сверху' },
                { icon: '🐕', text: 'Освободишь щенка - он отпугнёт пса' },
              ]
            : []),
          { icon: '⏸', text: 'Пауза - кнопка ⏸ в шапке' },
        ];

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={open ? 'Скрыть памятку' : 'Как играть'}
        accessibilityState={{ expanded: open }}
        style={styles.toggle}
      >
        <Text style={styles.toggleText}>{open ? '❓ Как играть ▴' : '❓ Как играть'}</Text>
      </Pressable>
      {open && (
        <View style={styles.list}>
          {rows.map((row) => (
            <View key={row.text} style={styles.row}>
              <Text style={styles.icon}>{row.icon}</Text>
              <Text style={styles.text}>{row.text}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: SIZES.paddingSm,
    gap: SIZES.paddingXs,
  },
  toggle: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingMd,
  },
  toggleText: {
    color: APP_THEME.accentBlueDark,
    fontWeight: '800',
    fontSize: 13,
  },
  list: {
    alignSelf: 'stretch',
    gap: 6,
    padding: SIZES.paddingSm,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 1,
    borderColor: APP_THEME.borderWarm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  icon: {
    fontSize: 16,
    width: 22,
    textAlign: 'center',
  },
  text: {
    flex: 1,
    color: APP_THEME.textPrimary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
