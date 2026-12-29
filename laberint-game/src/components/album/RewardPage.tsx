import { BadgeIcon, BadgeLabel } from '../BadgeIcon';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AWARDS } from '../../data/awards';
import { STAGES, STAGE_SIZE, stageDoneCount } from '../../data/levels';
import { SECRET_WORDS, SECRETS_PER_WORD, secretWordsUnlocked } from '../../data/secretWords';
import { SIZES } from '../../utils/sharedStyles';
import type { AwardId } from '../../utils/storage';
import { ALBUM_THEME as BOOK, APP_THEME } from '../../utils/theme';

type Props = {
  completed: ReadonlySet<string>;
  awards: AwardId[];
  fish: number;
  shields: number;
  secrets: number;
  showStage: (index: number) => void;
};

export default function RewardPage({ completed, awards, fish, shields, secrets, showStage }: Props) {
  const unlocked = secretWordsUnlocked(secrets);
  const counters = [
    { icon: '🐟', name: 'Рыбки', count: fish },
    { icon: '🫧', name: 'Щиты', count: shields },
    { icon: '✨', name: 'Секреты', count: secrets },
    { icon: '🌟', name: 'Супернаклейка', count: completed.size >= 10 ? '✓' : `${completed.size}/10` },
  ];

  return (
    <View style={styles.page}>
      <View style={styles.row}>
        {counters.map(({ icon, name, count }) => (
          <View key={name} style={styles.stat}>
            <BadgeLabel symbol={icon} size={23} style={styles.heading}>{count}</BadgeLabel>
            <Text style={styles.label}>{name}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.heading}>Наклейки миров</Text>
      <View style={styles.row}>
        {STAGES.map(stage => {
          const done = stageDoneCount(completed, stage.index);
          const collected = done === STAGE_SIZE;
          return (
            <Pressable
              key={stage.index}
              style={[styles.sticker, collected && styles.gold]}
              onPress={() => showStage(stage.index)}
              accessibilityRole="button"
              accessibilityLabel={`${stage.name}, ${done} из ${STAGE_SIZE}${collected ? ', наклейка получена' : ''}. Открыть слова`}
            >
              <BadgeIcon symbol={collected ? stage.sticker : stage.icon} size={28} />
              <Text style={styles.label}>{collected ? '✓' : `${done}/${STAGE_SIZE}`}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.heading}>Награды</Text>
      <View style={styles.row}>
        {AWARDS.map(award => {
          // На старых сохранениях медаль за число слов могла появиться до реестра наград.
          const on = awards.includes(award.id) ||
            (award.id.startsWith('words_') && completed.size >= Number(award.id.slice(6)));
          return (
            <View key={award.id} style={[styles.badge, on && styles.gold]}>
              <View style={!on && styles.faded}><BadgeIcon symbol={award.icon} size={29} /></View>
              <Text style={styles.label}>{on ? '✓ ' : ''}{award.title}</Text>
              <Text style={styles.detail}>{award.sub}</Text>
            </View>
          );
        })}
      </View>
      <Text style={styles.heading}>Секретные слова</Text>
      <Text style={styles.detail}>Каждые {SECRETS_PER_WORD} секретика в тупиках открывают слово</Text>
      <View style={styles.row}>
        {SECRET_WORDS.map((item, index) => {
          const open = index < unlocked;
          const need = (index + 1) * SECRETS_PER_WORD - secrets;
          return (
            <View key={item.word} style={[styles.secret, open && styles.gold]}>
              <BadgeIcon symbol={open ? item.emoji : '🔒'} size={29} />
              <Text style={styles.label}>{open ? item.word : `Ещё ${need}`}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { alignItems: 'center', gap: 12, paddingVertical: 6 },
  heading: { fontWeight: '900', color: BOOK.ink, fontSize: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', justifyContent: 'center', gap: 6 },
  label: { fontWeight: '800', color: BOOK.ink, textAlign: 'center', fontSize: 14 },
  detail: { color: APP_THEME.textPrimary, textAlign: 'center', fontSize: 13 },
  faded: { opacity: 0.4 },
  stat: { flexGrow: 1, flexBasis: 124, alignItems: 'center', paddingVertical: 8, backgroundColor: BOOK.mint, borderRadius: SIZES.radiusMd },
  sticker: {
    flex: 1, minWidth: 44, maxWidth: 104, alignItems: 'center', borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.surface, paddingVertical: 6, ...SIZES.shadowSm,
  },
  badge: {
    alignItems: 'center', justifyContent: 'center', flexGrow: 1, flexBasis: '29%', minWidth: 120, gap: 3,
    borderRadius: SIZES.radiusMd, backgroundColor: APP_THEME.surfaceMuted, padding: 8,
  },
  secret: { flexBasis: '22%', alignItems: 'center', paddingVertical: 6, borderRadius: SIZES.radiusSm },
  gold: { backgroundColor: BOOK.tape },
});
