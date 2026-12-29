import { BadgeIcon, StarMeter } from '../BadgeIcon';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LEVELS, stageLevels, type LevelInfo } from '../../data/levels';
import { LETTER_INK, LETTER_TINT } from '../../data/letterColors';
import { useResponsive } from '../../utils/responsive';
import { SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { ALBUM_THEME as BOOK, APP_THEME } from '../../utils/theme';
import { playWordVoice } from '../../utils/voice';
import WordPicture from './WordPicture';

function shuffled(items: LevelInfo[]) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Первые занятия дополняем примерами из первого мира. Они не открывают карточки. */
export function dealPictures(completed: ReadonlySet<string>) {
  const pool = shuffled(LEVELS.filter(level => completed.has(level.slug))).slice(0, 3);
  if (pool.length < 3) {
    const examples = shuffled(stageLevels(0).filter(level => !completed.has(level.slug)));
    pool.push(...examples.slice(0, 3 - pool.length));
  }
  return pool.map(target => ({ target, choices: shuffled(pool) }));
}

type Props = {
  deck: ReturnType<typeof dealPictures>;
  voiceOn: boolean;
  onReplay: () => void;
};

export default function PictureQuiz({ deck, voiceOn, onReplay }: Props) {
  const { width, height } = useResponsive();
  const [turn, setTurn] = useState(0);
  const [choice, setChoice] = useState<LevelInfo | null>(null);
  const { target, choices } = deck[turn]!;
  const solved = choice === target;
  const last = turn === deck.length - 1;
  const small = height < 400;
  const size = small ? 55 : Math.min(120, Math.floor((width - 100) / 3));

  const choose = (item: LevelInfo) => {
    if (solved || choice === item) return;
    setChoice(item);
    if (voiceOn) {
      if (item === target) playSfx(last ? 'win' : 'correct');
      else playWordVoice(target.slug);
    }
  };

  const advance = () => {
    if (!solved) return;
    setChoice(null);
    if (last) {
      setTurn(0);
      onReplay();
    } else {
      setTurn(turn + 1);
      if (voiceOn) playWordVoice(deck[turn + 1]!.target.slug);
    }
  };

  return (
    <View style={styles.quiz}>
      <View style={styles.row}>
        <Text style={styles.title} accessibilityLiveRegion="polite">
          {solved ? (last ? 'Всё найдено!' : 'Верно!') : choice ? 'Попробуй ещё' : 'Найди картинку'}
        </Text>
        <StarMeter value={turn + Number(solved)} total={deck.length} size={18} label={`Найдено ${turn + Number(solved)} из ${deck.length}`} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={voiceOn ? `Повторить слово ${target.word}` : `Найди слово ${target.word}`}
        disabled={!voiceOn}
        onPress={() => playWordVoice(target.slug)}
        style={styles.prompt}
      >
        {voiceOn && <BadgeIcon symbol="🔊" size={24} />}
        <Text style={[styles.word, { fontSize: width < 400 ? 23 : 30 }]}>
          <Text style={{ color: LETTER_INK[target.letter] }}>{target.letter}</Text>
          {target.word.slice(1)}
        </Text>
        {choice && !solved && <WordPicture slug={target.slug} size={36} />}
      </Pressable>
      <View style={styles.row}>
        {choices.map(item => (
          <Pressable
            key={item.slug}
            accessibilityRole="button"
            accessibilityLabel={item.word}
            disabled={solved || item === choice}
            onPress={() => choose(item)}
            style={({ pressed }) => [
              styles.picture,
              { borderColor: LETTER_TINT[item.letter] },
              choice === item && (solved ? styles.right : styles.retry),
              pressed && { opacity: 0.8 },
            ]}
          >
            <WordPicture slug={item.slug} size={size} />
            <Text style={[styles.title, { color: LETTER_INK[item.letter] }]}>
              {choice === item && (solved ? '✓ ' : '↺ ')}{item.letter}
            </Text>
          </Pressable>
        ))}
      </View>
      {solved && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={last ? 'Ещё раз' : 'Дальше'}
          style={styles.next}
          onPress={advance}
        >
          <Text style={styles.title}>{last ? '↻  Ещё раз' : 'Дальше  →'}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  quiz: { alignItems: 'center', gap: 8, paddingVertical: 6 },
  row: { flexDirection: 'row', width: '100%', justifyContent: 'center', alignItems: 'center', gap: 7 },
  title: { fontSize: 18, fontWeight: '800', color: BOOK.ink },
  prompt: {
    minHeight: 48, paddingHorizontal: 10, borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.surfaceLight, flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  word: { fontWeight: '900', color: BOOK.ink },
  picture: {
    flex: 1, maxWidth: 180, alignItems: 'center', backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg, paddingVertical: 8, borderWidth: 3, ...SIZES.shadowSm,
  },
  right: { backgroundColor: BOOK.mint, borderColor: BOOK.cover },
  retry: { backgroundColor: APP_THEME.surfaceMuted, borderColor: BOOK.edge },
  next: {
    minHeight: 48, paddingHorizontal: 28, borderRadius: SIZES.radiusLg, backgroundColor: BOOK.mint,
    borderBottomWidth: 4, borderColor: BOOK.cover, justifyContent: 'center', ...SIZES.shadowSm,
  },
});
