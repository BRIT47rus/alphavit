import React, { useCallback, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import { useRequireUnlock } from '../utils/accessGate';
import { LEVELS, STAGES, isStageComplete, stageDoneCount, type LevelInfo } from '../data/levels';
import { WORD_ART } from '../data/wordImages';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import {
  loadCompleted,
  loadBonusFishTotal,
  loadBonusShieldTotal,
  loadSecretTotal,
  loadVoiceEnabled,
  loadDifficulty,
  loadDogEnabled,
  loadHintsEnabled,
  loadMagnetEnabled,
  loadMazeTheme,
  loadStars,
  loadSniffEnabled,
  loadCatSkin,
  loadFreeOrder,
} from '../utils/storage';
import { openExternal, printSheetUrl } from '../utils/links';
import { playRhymeVoice } from '../utils/rhymeAudio';
import { playSfx } from '../utils/sounds';
import { playWordVoice } from '../utils/voice';
import { APP_THEME } from '../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

export default function AlbumScreen() {
  const unlocked = useRequireUnlock();
  const router = useRouter();
  const r = useResponsive();
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [fishTotal, setFishTotal] = useState(0);
  const [shieldTotal, setShieldTotal] = useState(0);
  const [secretTotal, setSecretTotal] = useState(0);
  const [stars, setStars] = useState<Record<string, number>>({});
  const [voiceOn, setVoiceOn] = useState(true);
  const [selected, setSelected] = useState<LevelInfo | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadCompleted().then((list) => {
        if (alive) setCompleted(new Set(list));
      });
      void loadBonusFishTotal().then((n) => { if (alive) setFishTotal(n); });
      void loadBonusShieldTotal().then((n) => { if (alive) setShieldTotal(n); });
      void loadSecretTotal().then((n) => { if (alive) setSecretTotal(n); });
      void loadStars().then((map) => { if (alive) setStars(map); });
      void loadVoiceEnabled().then((v) => { if (alive) setVoiceOn(v); });
      return () => { alive = false; };
    }, []),
  );

  if (!unlocked) return null;

  const earned = completed.size;
  const wordsToSticker = Math.max(0, 10 - earned);
  const selectedArt = selected ? (WORD_ART[selected.slug] ?? {}) : null;
  const selectedStars = selected ? Math.max(1, Math.min(4, stars[selected.slug] ?? 1)) : 0;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        <View style={[styles.topBar, { paddingHorizontal: r.padding }]}>
          <BackButton size={r.s(r.isSmall ? 40 : 46)} />
          <Text style={styles.title}>🏆 Альбом слов</Text>
          <View style={{ width: r.s(r.isSmall ? 40 : 46) }} />
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: r.padding }]}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryBig}>📚 {earned}/{LEVELS.length}</Text>
            <Text style={styles.summaryText}>Собирай слова в лабиринте — и они попадут в альбом!</Text>
            <View style={styles.medalsRow}>
              {[
                { n: 5, icon: '🥉', label: '5 слов' },
                { n: 15, icon: '🥈', label: '15 слов' },
                { n: 30, icon: '🥇', label: 'Все слова' },
              ].map((m) => {
                const on = earned >= m.n;
                return (
                  <View key={m.n} style={[styles.medal, on ? styles.medalOn : styles.medalOff]}>
                    <Text style={styles.medalIcon}>{m.icon}</Text>
                    <Text style={[styles.medalText, on && styles.medalTextOn]}>{m.label}</Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.stickersRow}>
              <View style={styles.stickerCard}>
                <Text style={styles.stickerIcon}>🐟</Text>
                <Text style={styles.stickerValue}>{fishTotal}</Text>
                <Text style={styles.stickerLabel}>рыбок</Text>
              </View>
              <View style={styles.stickerCard}>
                <Text style={styles.stickerIcon}>🫧</Text>
                <Text style={styles.stickerValue}>{shieldTotal}</Text>
                <Text style={styles.stickerLabel}>щитов</Text>
              </View>
              <View style={styles.stickerCard}>
                <Text style={styles.stickerIcon}>✨</Text>
                <Text style={styles.stickerValue}>{secretTotal}</Text>
                <Text style={styles.stickerLabel}>секретиков</Text>
              </View>
              <View style={[styles.stickerCard, earned >= 10 ? styles.stickerCardOn : null]}>
                <Text style={styles.stickerIcon}>🌟</Text>
                <Text style={styles.stickerValue}>{earned >= 10 ? 'есть' : String(wordsToSticker)}</Text>
                <Text style={styles.stickerLabel}>
                  {earned >= 10 ? 'супер-наклейка' : wordsToSticker === 1 ? 'слово до наклейки' : 'слов до наклейки'}
                </Text>
              </View>
            </View>
            <View style={styles.stageShelf}>
              {STAGES.map((s) => {
                const done = stageDoneCount(completed, s.index);
                const complete = isStageComplete(completed, s.index);
                return (
                  <View
                    key={s.index}
                    style={[styles.stageSticker, complete && styles.stageStickerOn]}
                    accessibilityRole="text"
                    accessibilityLabel={`Стадия ${s.name}: ${done} из 6${complete ? ', наклейка получена' : ''}`}
                  >
                    <Text style={styles.stageStickerIcon}>{complete ? s.sticker : '🔒'}</Text>
                    <Text style={styles.stageStickerLabel}>{s.icon} {done}/6</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.grid}>
            {LEVELS.map((level) => {
              const done = completed.has(level.slug);
              const art = WORD_ART[level.slug] ?? {};
              const tint = LETTER_TINT[level.letter] ?? APP_THEME.surfaceLight;
              const ink = LETTER_INK[level.letter] ?? APP_THEME.accentBlueDark;
              const starCount = Math.max(1, Math.min(4, stars[level.slug] ?? 1));
              return (
                <Pressable
                  key={level.slug}
                  onPress={async () => {
                    playSfx('click');
                    const [voice, difficulty, dog, hints, magnet, theme, sniff, skin, free] = await Promise.all([
                      loadVoiceEnabled(),
                      loadDifficulty(),
                      loadDogEnabled(),
                      loadHintsEnabled(),
                      loadMagnetEnabled(),
                      loadMazeTheme(),
                      loadSniffEnabled(),
                      loadCatSkin(),
                      loadFreeOrder(),
                    ]);
                    if (done) {
                      setVoiceOn(voice);
                      setSelected(level);
                      if (voice) playWordVoice(level.slug);
                      return;
                    }
                    router.push({
                      pathname: '/maze',
                      params: {
                        slug: level.slug,
                        difficulty,
                        dog: dog ? '1' : '0',
                        voice: voice ? '1' : '0',
                        hints: hints ? '1' : '0',
                        magnet: magnet ? '1' : '0',
                        theme,
                        sniff: sniff ? '1' : '0',
                        skin,
                        free: free ? '1' : '0',
                      },
                    });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={done ? `Слово ${level.word}, собрано, рейтинг ${starCount} из 4` : `Слово ${level.word}, ещё не собрано. Пройти уровень`}
                  style={[CARD_STYLES.base, styles.card, !done && styles.cardLocked]}
                >
                  <View style={[styles.letterBadge, { backgroundColor: tint }]}>
                    <Text style={[styles.letterBadgeText, { color: ink }]}>{level.letter}</Text>
                  </View>
                  {done ? (
                    art.image ? (
                      <Image source={art.image} style={styles.art} resizeMode="contain" accessibilityIgnoresInvertColors />
                    ) : (
                      <Text style={styles.emoji}>{art.emoji ?? '🌟'}</Text>
                    )
                  ) : (
                    <Text style={styles.lock}>🔒</Text>
                  )}
                  <Text style={styles.word} numberOfLines={1}>{done ? level.word : '???'}</Text>
                  {done && (
                    <Text style={styles.cardStars} accessibilityLabel={`${starCount} из 4 звёзд`}>
                      {Array.from({ length: starCount }, (_, i) => (i === 3 ? '🌟' : '⭐')).join('')}
                    </Text>
                  )}
                  <Text style={styles.status}>
                    {done ? (voiceOn ? 'Нажми — услышишь' : 'Нажми — посмотреть') : 'Пройди уровень'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <Modal visible={!!selected} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
          <Pressable style={styles.modalRoot} onPress={() => setSelected(null)}>
            <Pressable style={styles.modalCard} onPress={() => {}}>
              {selected && (
                <>
                  <Text style={styles.modalLetter}>{selected.letter}</Text>
                  {selectedArt?.image ? (
                    <Image source={selectedArt.image} style={styles.modalArt} resizeMode="contain" accessibilityIgnoresInvertColors />
                  ) : (
                    <Text style={styles.modalEmoji}>{selectedArt?.emoji ?? '🌟'}</Text>
                  )}
                  <Text style={styles.modalWord}>{selected.word}</Text>
                  <Text style={styles.modalStars}>
                    {Array.from({ length: selectedStars }, (_, i) => (i === 3 ? '🌟' : '⭐')).join('')}
                  </Text>
                  <View style={styles.modalActions}>
                    <Pressable
                      onPress={() => { playSfx('click'); if (voiceOn) playWordVoice(selected.slug); }}
                      accessibilityRole="button"
                      accessibilityLabel={voiceOn ? `Услышать слово ${selected.word}` : 'Голос выключен'}
                      style={[styles.modalBtn, !voiceOn && styles.modalBtnMuted]}
                    >
                      <Text style={styles.modalBtnText}>{voiceOn ? '🔊 Услышать' : '🔇 Голос выкл.'}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => { playSfx('click'); if (voiceOn) playRhymeVoice(selected.letter); }}
                      accessibilityRole="button"
                      accessibilityLabel={`Стих про букву ${selected.letter}`}
                      style={[styles.modalBtn, !voiceOn && styles.modalBtnMuted]}
                    >
                      <Text style={styles.modalBtnText}>🎵 Стих</Text>
                    </Pressable>
                    <Pressable
                      onPress={async () => {
                        playSfx('click');
                        const [voice, difficulty, dog, hints, magnet, theme, sniff, skin, free] = await Promise.all([
                          loadVoiceEnabled(),
                          loadDifficulty(),
                          loadDogEnabled(),
                          loadHintsEnabled(),
                          loadMagnetEnabled(),
                          loadMazeTheme(),
                          loadSniffEnabled(),
                          loadCatSkin(),
                          loadFreeOrder(),
                        ]);
                        setSelected(null);
                        router.push({
                          pathname: '/maze',
                          params: {
                            slug: selected.slug,
                            difficulty,
                            dog: dog ? '1' : '0',
                            voice: voice ? '1' : '0',
                            hints: hints ? '1' : '0',
                            magnet: magnet ? '1' : '0',
                            theme,
                            sniff: sniff ? '1' : '0',
                            skin,
                            free: free ? '1' : '0',
                          },
                        });
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Играть уровень ${selected.word}`}
                      style={styles.modalBtnPrimary}
                    >
                      <Text style={styles.modalBtnPrimaryText}>▶ Играть</Text>
                    </Pressable>
                  </View>
                  <Pressable
                    onPress={() => { playSfx('click'); openExternal(printSheetUrl(selected.slug)); }}
                    accessibilityRole="link"
                    accessibilityLabel="Напечатать этот лабиринт на сайте Буквоша"
                    style={styles.printLink}
                  >
                    <Text style={styles.printLinkText}>🖨️ Напечатать этот лабиринт</Text>
                  </Pressable>
                  <Pressable onPress={() => setSelected(null)} accessibilityRole="button" accessibilityLabel="Закрыть">
                    <Text style={styles.modalClose}>Закрыть</Text>
                  </Pressable>
                </>
              )}
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SIZES.paddingSm,
  },
  title: {
    ...TEXT_STYLES.title,
    fontSize: 22,
  },
  content: {
    paddingBottom: SIZES.paddingXl,
    gap: SIZES.paddingMd,
    alignItems: 'center',
  },
  summaryCard: {
    ...CARD_STYLES.base,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingLg,
    width: '100%',
    maxWidth: 640,
    alignItems: 'center',
  },
  summaryBig: {
    fontSize: 28,
    fontWeight: 'bold',
    color: APP_THEME.goldTextDark,
  },
  summaryText: {
    marginTop: 6,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    width: '100%',
    maxWidth: 760,
  },
  card: {
    width: 108,
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingSm,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusLg,
  },
  cardLocked: {
    opacity: 0.85,
  },
  letterBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeText: { fontWeight: 'bold', fontSize: 14 },
  art: { width: 58, height: 58, marginTop: 8 },
  emoji: { fontSize: 44, marginTop: 10 },
  lock: { fontSize: 40, marginTop: 10 },
  word: { ...TEXT_STYLES.title, fontSize: 14, marginTop: 8 },
  cardStars: { fontSize: 10, lineHeight: 13, marginTop: 2, textAlign: 'center' },
  status: { color: APP_THEME.textMuted, fontSize: 11, marginTop: 2, textAlign: 'center' },
  medalsRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  medal: {
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    minWidth: 92,
  },
  medalOn: {
    backgroundColor: APP_THEME.surfaceLight,
    borderColor: APP_THEME.accentGold,
  },
  medalOff: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderColor: APP_THEME.borderWarm,
    opacity: 0.7,
  },
  medalIcon: { fontSize: 24 },
  medalText: { marginTop: 2, fontSize: 11, fontWeight: 'bold', color: APP_THEME.textMuted },
  medalTextOn: { color: APP_THEME.textPrimary },
  stickersRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  stickerCard: {
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    minWidth: 92,
  },
  stickerCardOn: {
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
  },
  stickerIcon: { fontSize: 22 },
  stickerValue: { marginTop: 2, fontSize: 16, fontWeight: 'bold', color: APP_THEME.textPrimary },
  stickerLabel: { marginTop: 2, fontSize: 11, fontWeight: '700', color: APP_THEME.textMuted, textAlign: 'center' },
  stageShelf: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  stageSticker: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 68,
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingSm,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surfaceMuted,
  },
  stageStickerOn: {
    borderColor: APP_THEME.accentGold,
    backgroundColor: APP_THEME.surfaceLight,
    ...SIZES.shadowSm,
  },
  stageStickerIcon: {
    fontSize: 26,
  },
  stageStickerLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: APP_THEME.textMuted,
    textAlign: 'center',
  },
  modalRoot: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  modalCard: {
    ...CARD_STYLES.base,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    padding: SIZES.paddingXl,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  modalLetter: {
    ...TEXT_STYLES.title,
    fontSize: 28,
    color: APP_THEME.sloganWarm,
  },
  modalArt: { width: 120, height: 120, marginTop: SIZES.paddingSm },
  modalEmoji: { fontSize: 72, marginTop: SIZES.paddingSm },
  modalWord: { ...TEXT_STYLES.title, fontSize: 30, marginTop: SIZES.paddingSm, color: APP_THEME.accentBlueDark },
  modalStars: { fontSize: 24, marginTop: SIZES.paddingSm },
  modalActions: { flexDirection: 'row', gap: SIZES.paddingSm, marginTop: SIZES.paddingLg, flexWrap: 'wrap', justifyContent: 'center' },
  modalBtn: {
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    minHeight: 44,
    justifyContent: 'center',
  },
  modalBtnMuted: { opacity: 0.7 },
  modalBtnText: { color: APP_THEME.textPrimary, fontWeight: '700', fontSize: 14 },
  modalBtnPrimary: {
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    minHeight: 44,
    justifyContent: 'center',
  },
  modalBtnPrimaryText: { color: APP_THEME.textOnColor, fontWeight: '800', fontSize: 14 },
  printLink: {
    minHeight: 44,
    paddingHorizontal: SIZES.paddingMd,
    marginTop: SIZES.paddingSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  printLinkText: {
    color: APP_THEME.accentBlueDark,
    fontWeight: '800',
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  modalClose: { color: APP_THEME.textMuted, marginTop: SIZES.paddingMd, fontSize: 14, fontWeight: '700' },
});
