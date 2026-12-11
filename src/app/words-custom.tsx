import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import ColoredWord from '../components/ColoredWord';
import { playSfx } from '../utils/sounds';
import { VOCAB_WORDS, type VocabWord } from '../data/trainerWords';
import {
  loadSelectedWordIds,
  saveSelectedWordIds,
  TRAINER_MIN_CUSTOM,
} from '../utils/wordsTrainer';

export default function WordsCustomScreen() {
  const r = useResponsive();
  const router = useRouter();
  const [selected, setSelected] = useState<string[] | null>(null);

  useEffect(() => {
    void loadSelectedWordIds().then(setSelected);
  }, []);

  const toggle = (id: string) => {
    if (!selected) return;
    playSfx('toggle');
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
    setSelected(next);
    void saveSelectedWordIds(next);
  };

  const setAll = (ids: string[]) => {
    playSfx('click');
    setSelected(ids);
    void saveSelectedWordIds(ids);
  };

  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarH = topBarPadTop + r.s(r.isSmall ? 44 : 52) + r.s(6);
  const columns = r.width >= 768 ? 6 : r.width >= 480 ? 4 : 3;
  const gap = r.s(8);
  const innerW = r.width - r.padding * 2;
  const tileW = Math.floor((innerW - gap * (columns - 1)) / columns);
  const picSize = Math.round(tileW * 0.6);
  const count = selected?.length ?? 0;
  const canPlay = count >= TRAINER_MIN_CUSTOM;

  const play = () => {
    if (!canPlay) return;
    playSfx('click');
    router.push('/words-play?mode=custom' as Href);
  };

  return (
    <ScreenBackground preset="wordAlbum">
      <SafeAreaView style={styles.safeArea}>
        <View
          style={[
            styles.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingHorizontal: r.padding },
          ]}
        >
          <View style={styles.topZone}>
            <BackButton />
          </View>
          <View style={styles.topZoneCenter}>
            <ColoredWord
              text="Мой список"
              accessibilityRole="header"
              style={[styles.title, { fontSize: r.s(isPhone ? 20 : 26) }]}
              withShadow
            />
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        <Text style={[styles.hint, { fontSize: r.s(isPhone ? 14 : 17), paddingHorizontal: r.padding }]}>
          Отметь слова, которые хочешь выучить (минимум {TRAINER_MIN_CUSTOM})
        </Text>

        {/* 2026-12-11 (QA-3, аудит): без flex:1 список слов выдавливает
            bottomBar с кнопкой «Играть» за нижний край на native. */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.grid, { paddingHorizontal: r.padding, gap }]}
        >
          {VOCAB_WORDS.map((w) => (
            <WordTile
              key={w.id}
              word={w}
              selected={selected?.includes(w.id) ?? false}
              width={tileW}
              picSize={picSize}
              fontSize={r.s(isPhone ? 13 : 16)}
              ruSize={r.s(isPhone ? 12 : 14)}
              onPress={() => toggle(w.id)}
            />
          ))}
        </ScrollView>

        <View style={[styles.bottomBar, { paddingHorizontal: r.padding, gap: r.s(10) }]}>
          <View style={styles.bulkButtons}>
            <TouchableOpacity
              onPress={() => setAll(VOCAB_WORDS.map((w) => w.id))}
              style={styles.bulkBtn}
              accessibilityRole="button"
              accessibilityLabel="Выбрать все слова"
            >
              <Text style={[styles.bulkText, { fontSize: r.s(isPhone ? 14 : 16) }]}>Все</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setAll([])}
              style={styles.bulkBtn}
              accessibilityRole="button"
              accessibilityLabel="Очистить список"
            >
              <Text style={[styles.bulkText, { fontSize: r.s(isPhone ? 14 : 16) }]}>Очистить</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            onPress={play}
            disabled={!canPlay}
            activeOpacity={0.85}
            style={[
              styles.playBtn,
              { backgroundColor: canPlay ? APP_THEME.accentGreen : APP_THEME.surfaceMuted },
            ]}
            accessibilityRole="button"
            accessibilityLabel={canPlay ? `Играть, выбрано слов: ${count}` : `Выбери ещё ${TRAINER_MIN_CUSTOM - count} слова`}
            accessibilityState={{ disabled: !canPlay }}
          >
            <Text style={[styles.playText, { fontSize: r.s(isPhone ? 16 : 20) }]}>
              {canPlay ? `Играть · ${count}` : `Выбери ещё ${TRAINER_MIN_CUSTOM - count}`}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function WordTile({
  word,
  selected,
  width,
  picSize,
  fontSize,
  ruSize,
  onPress,
}: {
  word: VocabWord;
  selected: boolean;
  width: number;
  picSize: number;
  fontSize: number;
  ruSize: number;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="checkbox"
      accessibilityLabel={`${word.en} — ${word.ru}`}
      accessibilityState={{ checked: selected }}
      style={[
        styles.tile,
        {
          width,
          borderColor: selected ? APP_THEME.accentGreen : APP_THEME.surface,
          borderWidth: selected ? 4 : 2,
        },
      ]}
    >
      {selected ? (
        <View style={[styles.check, { backgroundColor: APP_THEME.accentGreen }]}>
          <Text style={styles.checkText}>✓</Text>
        </View>
      ) : null}
      {word.image !== null ? (
        <Image source={word.image} style={{ width: picSize, height: picSize }} contentFit="contain" />
      ) : (
        <Text style={{ fontSize: Math.round(picSize * 0.7) }}>{word.emoji}</Text>
      )}
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tileEn, { fontSize }]}>
        {word.en}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tileRu, { fontSize: ruSize }]}>
        {word.ru}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar, flexDirection: 'row', alignItems: 'center' },
  topZone: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  topZoneCenter: { flex: 2, alignItems: 'center', justifyContent: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
    textAlign: 'center',
  },
  hint: {
    color: APP_THEME.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: SIZES.paddingXs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingBottom: SIZES.paddingSm,
  },
  tile: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SIZES.paddingXs,
    paddingHorizontal: SIZES.paddingXs,
    ...SIZES.shadowSm,
  },
  check: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  checkText: {
    color: APP_THEME.textOnAccent,
    fontWeight: 'bold',
    fontSize: 14,
  },
  tileEn: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  tileRu: {
    color: APP_THEME.textSecondary,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
  },
  bulkButtons: { flexDirection: 'row', gap: SIZES.paddingXs },
  bulkBtn: {
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.surface,
    minHeight: 44,
    justifyContent: 'center',
  },
  bulkText: {
    fontWeight: '600',
    color: APP_THEME.textPrimary,
  },
  playBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  playText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
});
