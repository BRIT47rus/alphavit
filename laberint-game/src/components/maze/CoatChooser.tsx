import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CAT_COATS } from '../../data/catSkins';
import { ALL_COATS, BREED_COATS, saveCatCoat, useCatCoat } from '../../utils/catCoat';
import { SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { APP_THEME as t } from '../../utils/theme';
import AdventureSprite from './AdventureSprite';

export default function CoatChooser() {
  const coat = useCatCoat();
  return (
    <View style={styles.group}>
      <Text style={styles.title} accessibilityLiveRegion="polite">Шёрстка · {ALL_COATS.find(item => item.id === coat)?.label}</Text>
      <View style={styles.row}>
        {CAT_COATS.map(({ id, label }) => {
          const chosen = coat === id;
          return (
            <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: chosen }}
              accessibilityLabel={`Окрас котёнка: ${label}`}
              onPress={() => {
                playSfx('click');
                void saveCatCoat(id);
              }}
              style={({ pressed }) => [styles.tile, chosen && styles.chosen, pressed && styles.pressed]}>
              <AdventureSprite kind="cat" size={40} coat={id} reduceMotion />
              {chosen && <Text style={styles.check}>✓</Text>}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.row}>
        {BREED_COATS.map(({ id, label }) => (
          <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: coat === id }}
            accessibilityLabel={`Порода котёнка: ${label}`}
            onPress={() => {
              playSfx('click');
              void saveCatCoat(id);
            }}
            style={({ pressed }) => [styles.tile, styles.breed, id === coat && styles.chosen, pressed && styles.pressed]}>
            <AdventureSprite kind="cat" size={40} coat={id} reduceMotion />
            <Text style={styles.name}>{label}</Text>
            {id === coat && <Text style={styles.check}>✓</Text>}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { alignItems: 'center', gap: 5, paddingVertical: 6 },
  title: { color: t.lagoonEdge, fontWeight: '800', fontSize: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'center' },
  tile: {
    height: 48, width: 46, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.surface, borderRadius: SIZES.radiusMd, borderWidth: 2, borderColor: t.shell,
    ...SIZES.shadowSm,
  },
  chosen: { borderColor: t.lagoon, backgroundColor: t.brightGold },
  breed: { width: 121, flexDirection: 'row', gap: 2 },
  name: { color: t.lagoonEdge, fontWeight: '800', fontSize: 12, flexShrink: 1 },
  pressed: { opacity: 0.75 },
  check: {
    position: 'absolute', right: -2, bottom: -3, textAlign: 'center', width: 16,
    backgroundColor: t.lagoonEdge, color: t.surface, borderRadius: SIZES.radiusRound,
    lineHeight: 16, fontWeight: '900', fontSize: 12, overflow: 'hidden',
  },
});
