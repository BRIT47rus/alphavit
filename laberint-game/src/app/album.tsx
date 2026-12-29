import { BadgeIcon, BadgeLabel, StarMeter } from '../components/BadgeIcon';
import { ymReachGoal } from '../utils/metrikaGame';
import MenuBanner from '../components/ads/MenuBanner';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import PictureQuiz, { dealPictures } from '../components/album/PictureQuiz';
import RewardPage from '../components/album/RewardPage';
import WordPage from '../components/album/WordPage';
import WordPicture from '../components/album/WordPicture';
import { LEVELS, STAGES, firstIncompleteStage, stageLevels, type LevelInfo } from '../data/levels';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import {
  loadCompleted,
  loadBonusFishTotal,
  loadBonusShieldTotal,
  loadSecretTotal,
  loadStars,
  loadBestTimes,
  loadAwards,
  loadMazeParams,
  mazeRouteParams,
} from '../utils/storage';
import { stopAllSounds } from '../utils/audioEngine';
import { playSfx } from '../utils/sounds';
import { playWordVoice, stopVoicePlayback } from '../utils/voice';
import { APP_THEME, ALBUM_THEME as BOOK } from '../utils/theme';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

const TABS = [
  { id: 'words', text: 'Слова', icon: '📖' },
  { id: 'awards', text: 'Награды', icon: '🏆' },
  { id: 'quiz', text: 'Игра', icon: '🎯' },
] as const;
type Page = (typeof TABS)[number]['id'];

async function readAlbum() {
  const [slugs, fish, shields, secrets, stars, awards, times, settings] = await Promise.all([
    loadCompleted(), loadBonusFishTotal(), loadBonusShieldTotal(), loadSecretTotal(),
    loadStars(), loadAwards(), loadBestTimes(), loadMazeParams(),
  ]);
  const completed = new Set(LEVELS.filter(level => slugs.includes(level.slug)).map(level => level.slug));
  return { completed, fish, shields, secrets, stars, awards, times, settings };
}

function stopReading() {
  stopVoicePlayback();
  stopAllSounds();
}

export default function AlbumScreen() {
  const router = useRouter();
  const { width, height } = useResponsive();
  const scroll = useRef<ScrollView>(null);
  const leaving = useRef(false);
  const [album, setAlbum] = useState<Awaited<ReturnType<typeof readAlbum>> | null>(null);
  const [selected, setSelected] = useState<LevelInfo | null>(null);
  const [page, setPage] = useState<Page>('words');
  const [deck, setDeck] = useState<ReturnType<typeof dealPictures>>([]);
  const [stage, setStage] = useState<number | 'all' | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      leaving.current = false;
      void readAlbum().then(data => {
        if (active) setAlbum(data);
      });
      return () => {
        active = false;
        leaving.current = true;
        stopReading();
      };
    }, []),
  );

  if (!album) return null;
  const { completed, fish, shields, secrets, stars, awards, times, settings } = album;
  const voiceOn = settings.voice;
  const filter = stage ?? firstIncompleteStage(completed);
  const world = filter === 'all' ? undefined : STAGES[filter];
  const visible = filter === 'all' ? LEVELS : stageLevels(filter);
  const next = visible.find(item => !completed.has(item.slug));
  const collected = visible.filter(item => completed.has(item.slug)).length;
  const tiny = width < 410;
  const short = height < 400;
  const sixColumns = (width >= 740 && filter === 'all') || (short && width >= 600);
  const artSize = sixColumns ? 60 : tiny ? 52 : short ? 62 : width < 640 ? 74 : 102;

  const startQuiz = () => {
    const cards = dealPictures(completed);
    setDeck(cards);
    if (voiceOn) playWordVoice(cards[0]!.target.slug);
  };

  const changePage = (to: Page, index?: number | 'all') => {
    stopReading();
    if (index !== undefined) setStage(index);
    if (to === 'quiz' && page !== 'quiz') startQuiz();
    else if (voiceOn) playSfx('click');
    ymReachGoal('album_tab', { tab: to });
    setPage(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const play = (item: LevelInfo) => {
    if (leaving.current) return;
    leaving.current = true;
    setSelected(null);
    stopReading();
    if (voiceOn) playSfx('click');
    router.push({ pathname: '/maze', params: { slug: item.slug, ...mazeRouteParams(settings) } });
  };

  const openWord = (item: LevelInfo) => {
    if (leaving.current) return;
    if (!completed.has(item.slug)) {
      play(item);
      return;
    }
    ymReachGoal('album_word', { level: item.number });
    setSelected(item);
    if (voiceOn) playWordVoice(item.slug);
  };

  return (
    <GradientBackground colors={BOOK.sky} animated={false}>
      <SafeAreaView style={SCREEN_STYLES.safeArea}>
        <View style={[SCREEN_STYLES.topBar, styles.header]}>
          <BackButton size={44} />
          <Text style={styles.title} accessibilityRole="header">Альбом слов</Text>
          <View style={styles.counter}>
            <Text style={styles.label}>{completed.size} / {LEVELS.length}</Text>
            <View
              style={styles.track}
              accessibilityRole="progressbar"
              accessibilityLabel="Слова в альбоме"
              accessibilityValue={{ min: 0, max: LEVELS.length, now: completed.size }}
            >
              <View style={[styles.fill, { width: `${100 * completed.size / LEVELS.length}%` }]} />
            </View>
          </View>
        </View>

        <ScrollView ref={scroll} contentContainerStyle={styles.content}>
          <View style={styles.tabs}>
            {TABS.map(tab => (
              <Pressable
                key={tab.id}
                onPress={() => changePage(tab.id)}
                accessibilityRole="button"
                accessibilityLabel={tab.text}
                accessibilityState={{ selected: tab.id === page }}
                style={[styles.tab, tab.id === page && styles.activeTab]}
              >
                <BadgeLabel symbol={tab.icon} size={tiny ? 16 : 21} style={[styles.label, tiny && styles.compact]}>{tab.text}</BadgeLabel>
              </Pressable>
            ))}
          </View>

          <View style={styles.cover}>
            <View style={[styles.sheet, !tiny && styles.largeSheet]}>
              <View pointerEvents="none" style={styles.spine}>
                {Array.from({ length: 5 }, (_, i) => <View key={i} style={styles.ring} />)}
              </View>
              {page === 'words' && (
                <>
                  <View style={styles.filters}>
                    {['all' as const, ...STAGES.map(s => s.index)].map(index => {
                      const option = index === 'all' ? undefined : STAGES[index];
                      const active = filter === index;
                      return (
                        <Pressable
                          key={index}
                          accessibilityRole="button"
                          accessibilityLabel={option ? `Стадия ${option.name}` : 'Показать все 30 слов'}
                          accessibilityState={{ selected: active }}
                          style={[styles.filter, active && styles.activeFilter]}
                          onPress={() => changePage('words', active ? 'all' : index)}
                        >
                          {option ? <BadgeIcon symbol={option.icon} size={25} /> : <Text style={styles.label}>Все</Text>}
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.pageTitle}>
                    <Text style={[styles.heading, tiny && styles.label]}>{world?.name ?? 'Все слова'}</Text>
                    <BadgeLabel symbol={world && !next ? world.sticker : undefined} style={styles.label}>{collected}/{visible.length}</BadgeLabel>
                  </View>
                  <View style={styles.grid}>
                    {visible.map(item => {
                      const done = completed.has(item.slug);
                      const rating = stars[item.slug] ?? 1;
                      const first = next === item;
                      return (
                        <Pressable
                          key={item.slug}
                          onPress={() => openWord(item)}
                          accessibilityRole="button"
                          accessibilityLabel={done
                            ? `Слово ${item.word}, собрано, рейтинг ${rating} из 4`
                            : `Слово ${item.word}, ещё не собрано. Пройти уровень`}
                          style={({ pressed }) => [
                            styles.card, sixColumns && styles.narrowCard,
                            done && styles.earned, first && styles.current, pressed && styles.pressed,
                          ]}
                        >
                          <View style={[styles.letter, { backgroundColor: LETTER_TINT[item.letter] }]}>
                            <Text style={[styles.heading, { color: LETTER_INK[item.letter] }]}>{item.letter}</Text>
                          </View>
                          <View style={!done && !first && styles.preview}>
                            <WordPicture slug={item.slug} size={artSize} />
                          </View>
                          <Text style={[styles.word, (tiny || sixColumns) && styles.compact]} numberOfLines={1}>
                            {item.word}
                          </Text>
                          {done ? <StarMeter value={Math.min(4, rating)} size={15} label={`Звёзды: ${rating} из 4`} />
                            : first ? <BadgeLabel symbol="▶" size={14} style={styles.status}>Играть</BadgeLabel> : <Text style={styles.status}>＋</Text>}
                        </Pressable>
                      );
                    })}
                  </View>
                  {next ? (
                    <Pressable
                      style={styles.action}
                      onPress={() => play(next)}
                      accessibilityRole="button"
                      accessibilityLabel={`Собрать слово ${next.word}`}
                    >
                      <BadgeLabel symbol="▶" style={styles.label}>Собрать «{next.word}»</BadgeLabel>
                    </Pressable>
                  ) : (
                    <Pressable
                      style={styles.action}
                      onPress={() => changePage('awards')}
                      accessibilityRole="button"
                      accessibilityLabel="Посмотреть награды"
                    >
                      <BadgeLabel symbol="🏆" style={styles.label}>Все слова собраны!</BadgeLabel>
                    </Pressable>
                  )}
                </>
              )}
              {page === 'awards' && (
                <>
                  <Pressable
                    style={styles.action}
                    onPress={() => {
                      if (leaving.current) return;
                      leaving.current = true;
                      stopReading();
                      playSfx('click');
                      router.push('/house');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Сундуки и сокровища в домике котика"
                  >
                    <BadgeLabel symbol="🏡" style={styles.label}>Сокровища в домике</BadgeLabel>
                  </Pressable>
                  <RewardPage
                    completed={completed} awards={awards} fish={fish} shields={shields} secrets={secrets}
                    showStage={index => changePage('words', index)}
                  />
                </>
              )}
              {page === 'quiz' && (
                <PictureQuiz deck={deck} voiceOn={voiceOn} onReplay={startQuiz} />
              )}
            </View>
          </View>
        </ScrollView>

        <MenuBanner contentWidth={800} />
        {selected && (
          <WordPage
            level={selected}
            stars={stars[selected.slug] ?? 1}
            best={times[selected.slug]}
            voiceOn={voiceOn}
            onClose={() => { stopReading(); setSelected(null); }}
            onPlay={() => play(selected)}
          />
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    justifyContent: 'space-between', width: '100%', maxWidth: 800, alignSelf: 'center',
    height: 52, paddingHorizontal: 10,
  },
  title: { fontWeight: '900', color: BOOK.ink, fontSize: 22 },
  counter: { alignItems: 'center', minWidth: 66, gap: 3 },
  track: { height: 7, width: '100%', borderRadius: SIZES.radiusRound, overflow: 'hidden', backgroundColor: APP_THEME.surface },
  fill: { height: '100%', backgroundColor: BOOK.cover },
  content: { alignItems: 'center', paddingHorizontal: 4, paddingBottom: 30, paddingTop: 4 },
  tabs: { flexDirection: 'row', width: '96%', maxWidth: 630, gap: 4 },
  tab: {
    flex: 1, minHeight: 46, justifyContent: 'center', alignItems: 'center',
    borderTopLeftRadius: SIZES.radiusMd, borderTopRightRadius: SIZES.radiusMd,
    backgroundColor: BOOK.mint, borderTopWidth: 3, borderColor: APP_THEME.glassLight,
  },
  activeTab: { backgroundColor: BOOK.tape, borderColor: APP_THEME.surface },
  cover: {
    width: '100%', maxWidth: 790, backgroundColor: BOOK.cover, borderRadius: SIZES.radiusXl,
    borderBottomWidth: 5, borderColor: BOOK.binding, padding: 5, ...SIZES.shadowLg,
  },
  sheet: {
    backgroundColor: BOOK.paper, paddingLeft: 18, paddingRight: 7, paddingVertical: 8,
    borderRadius: SIZES.radiusLg, borderBottomWidth: 4, borderColor: BOOK.edge, gap: 7,
  },
  largeSheet: { paddingLeft: 26, paddingRight: 14, paddingVertical: 12, gap: 10 },
  spine: {
    position: 'absolute', top: 16, bottom: 16, left: -7, justifyContent: 'space-around',
  },
  ring: {
    width: 20, height: 10, borderRadius: SIZES.radiusRound,
    borderTopWidth: 2, borderTopColor: APP_THEME.surfaceLight, backgroundColor: BOOK.tape,
    borderBottomWidth: 3, borderBottomColor: BOOK.bronze, ...SIZES.shadowSm,
  },
  filters: { flexDirection: 'row', justifyContent: 'center', gap: 2, flexWrap: 'wrap' },
  filter: {
    flex: 1, minWidth: 44, maxWidth: 76, minHeight: 44, justifyContent: 'center', alignItems: 'center',
    borderRadius: SIZES.radiusMd, borderWidth: 2, borderColor: APP_THEME.surfaceMuted,
  },
  activeFilter: { backgroundColor: BOOK.mint, borderColor: BOOK.cover },
  pageTitle: { flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
  heading: { color: BOOK.ink, fontWeight: '900', fontSize: 20 },
  label: { color: BOOK.ink, fontWeight: '800', fontSize: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  card: {
    flexBasis: '30%', flexGrow: 1, paddingTop: 12, paddingBottom: 5,
    alignItems: 'center', gap: 2, borderRadius: SIZES.radiusMd, borderWidth: 2,
    borderColor: BOOK.edge, backgroundColor: APP_THEME.mazePaper,
  },
  narrowCard: { flexBasis: '15%' },
  earned: { backgroundColor: APP_THEME.surface, borderColor: BOOK.cover, ...SIZES.shadowSm },
  current: { backgroundColor: APP_THEME.surfaceLight, borderColor: APP_THEME.accentGold, ...SIZES.shadowSm },
  pressed: { opacity: 0.8 },
  preview: { opacity: 0.52 },
  letter: {
    position: 'absolute', top: 3, left: 3, width: 27, height: 27, zIndex: 1,
    alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound,
  },
  word: { fontSize: 18, color: BOOK.ink, fontWeight: '800' },
  compact: { fontSize: 14 },
  status: { fontSize: 13, lineHeight: 17, fontWeight: '800', color: BOOK.binding },
  action: {
    alignSelf: 'center', minHeight: 46, justifyContent: 'center', alignItems: 'center',
    borderRadius: SIZES.radiusLg, borderBottomWidth: 4, borderColor: BOOK.cover,
    backgroundColor: BOOK.mint, paddingHorizontal: 18, ...SIZES.shadowSm,
  },
});
