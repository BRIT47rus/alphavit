import { BadgeIcon, BadgeLabel, StarMeter } from '../BadgeIcon';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { LevelInfo } from '../../data/levels';
import { stopAllSounds } from '../../utils/audioEngine';
import { formatClock } from '../../utils/format';
import { openExternal, printSheetUrl } from '../../utils/links';
import { useReduceMotion } from '../../utils/motion';
import { useResponsive } from '../../utils/responsive';
import { hasWordRhymeVoice, playRhymeVoice, playWordRhymeVoice } from '../../utils/rhymeAudio';
import { SIZES } from '../../utils/sharedStyles';
import { ALBUM_THEME as BOOK, APP_THEME } from '../../utils/theme';
import { playWordVoice, stopVoicePlayback } from '../../utils/voice';
import { splitSyllables } from '../../utils/wordMazeEngine';
import WordPicture from './WordPicture';

type Props = {
  level: LevelInfo;
  stars: number;
  best?: number;
  voiceOn: boolean;
  onClose: () => void;
  onPlay: () => void;
};

export default function WordPage({ level, stars, best, voiceOn, onClose, onPlay }: Props) {
  const { width, height } = useResponsive();
  const wide = width >= 480 && height < 520;
  const reduceMotion = useReduceMotion();
  const size = wide ? 108 : Math.min(148, Math.floor(height * 0.21));
  const hasVerse = hasWordRhymeVoice(level.slug);

  const read = (verse: boolean) => {
    if (!voiceOn) return;
    stopVoicePlayback();
    stopAllSounds();
    if (!verse) playWordVoice(level.slug);
    else if (hasVerse) playWordRhymeVoice(level.slug);
    else playRhymeVoice(level.letter);
  };

  return (
    <Modal visible transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
          importantForAccessibility="no"
        />
        <View style={[styles.card, { maxWidth: wide ? 580 : 390 }]}>
          <View style={styles.header}>
            <Text style={styles.letter}>{level.letter}</Text>
            <StarMeter value={Math.min(stars, 4)} size={23} label={`${stars} из 4 звёзд`} />
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Закрыть" style={styles.close}>
              <BadgeIcon symbol="✕" size={23} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={[styles.content, wide && styles.wide]}>
            <View style={styles.column}>
              <WordPicture slug={level.slug} size={size} />
              <Text style={styles.heading}>{level.word}</Text>
              <Text style={styles.syllables}>{splitSyllables(level.word).join(' · ')}</Text>
            </View>
            <View style={styles.column}>
              {best ? <BadgeLabel symbol="🏁" style={styles.label}>Рекорд {formatClock(best)}</BadgeLabel> : null}
              <View style={styles.row}>
                <Pressable
                  onPress={() => read(false)}
                  disabled={!voiceOn}
                  accessibilityRole="button"
                  accessibilityLabel={voiceOn ? `Услышать слово ${level.word}` : 'Голос выключен'}
                  style={[styles.button, !voiceOn && styles.muted]}
                >
                  <BadgeLabel symbol={voiceOn ? '🔊' : '🔇'} style={styles.label}>{voiceOn ? 'Слово' : 'Без звука'}</BadgeLabel>
                </Pressable>
                <Pressable
                  onPress={() => read(true)}
                  disabled={!voiceOn}
                  accessibilityRole="button"
                  accessibilityLabel={hasVerse ? `Стих про ${level.word}` : `Стих про букву ${level.letter}`}
                  style={[styles.button, !voiceOn && styles.muted]}
                >
                  <BadgeLabel symbol="🎵" style={styles.label}>Стих</BadgeLabel>
                </Pressable>
              </View>
              <Pressable
                onPress={onPlay}
                accessibilityRole="button"
                accessibilityLabel={`Играть уровень ${level.word}`}
                style={[styles.button, styles.play]}
              >
                <BadgeLabel symbol="▶" style={styles.label}>Играть снова</BadgeLabel>
              </Pressable>
              <Pressable
                onPress={() => openExternal(printSheetUrl(level.slug))}
                accessibilityRole="link"
                accessibilityLabel="Напечатать этот лабиринт на сайте Буквоша"
                style={styles.print}
              >
                <BadgeLabel symbol="🖨️" style={styles.label}>Напечатать лабиринт</BadgeLabel>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1, backgroundColor: APP_THEME.overlaySoft, alignItems: 'center', justifyContent: 'center', padding: 10,
  },
  card: {
    maxHeight: '100%', width: '100%', borderRadius: SIZES.radiusXl, backgroundColor: BOOK.paper,
    borderWidth: 4, borderColor: BOOK.edge, padding: 8, ...SIZES.shadowLg,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  letter: { color: BOOK.binding, width: 44, textAlign: 'center', fontSize: 28, fontWeight: '900' },
  close: { width: 44, height: 44, borderRadius: SIZES.radiusRound, alignItems: 'center', justifyContent: 'center', backgroundColor: BOOK.tape },
  content: { alignItems: 'center', gap: 8 },
  wide: { flexDirection: 'row', justifyContent: 'space-evenly' },
  column: { alignItems: 'center', gap: 4 },
  heading: { fontWeight: '900', fontSize: 24, color: BOOK.ink },
  syllables: { fontSize: 18, fontWeight: '800', color: BOOK.bronze },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  label: { color: BOOK.ink, fontWeight: '800', fontSize: 16 },
  button: {
    borderRadius: SIZES.radiusMd, minHeight: 46, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 10, backgroundColor: APP_THEME.surface, borderBottomWidth: 3, borderColor: BOOK.edge,
  },
  muted: { opacity: 0.65 },
  play: { alignSelf: 'stretch', backgroundColor: BOOK.mint, borderColor: BOOK.cover },
  print: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
