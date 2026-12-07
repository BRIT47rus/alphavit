import React, { useCallback, useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import TwoLineCaption from '../components/common/TwoLineCaption';
import WordOption, { type WordOptionState } from '../components/words/WordOption';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { addStars, incrementBestScore } from '../utils/storage';
import type { VocabWord } from '../data/trainerWords';
import {
  buildRoundCards,
  loadSelectedWordIds,
  poolForMode,
  TRAINER_MIN_CUSTOM,
  TRAINER_ROUNDS,
  type TrainerCard,
  type TrainerMode,
} from '../utils/wordsTrainer';

/** Минимальная пауза после верного ответа: праздник виден, даже без озвучки. */
const RIGHT_MIN_PAUSE_MS = 1200;
/** Хвост после конца цепочки «похвала → EN → RU» перед следующей карточкой. */
const VOICE_TAIL_MS = 300;

type Phase = 'play' | 'roundEnd' | 'finished' | 'empty';
type Picked = { id: string; right: boolean };

function parseMode(raw: string | string[] | undefined): TrainerMode {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === 'ru' || value === 'custom' ? value : 'en';
}

export default function WordsPlayScreen() {
  const r = useResponsive();
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = parseMode(params.mode);

  const [pool, setPool] = useState<VocabWord[]>([]);
  const [cards, setCards] = useState<TrainerCard[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [phase, setPhase] = useState<Phase>('play');

  /** Один ответ на карточку: второй тап и тапы в переходе игнорируются. */
  const lockRef = useRef(false);
  const voiceRef = useRef<VoiceSequenceHandle | null>(null);

  const cancelVoice = useCallback(() => {
    voiceRef.current?.cancel();
    voiceRef.current = null;
  }, []);

  /** Задание: en-режим - слово по-русски, ru-режим - слово по-английски. */
  const playPrompt = useCallback(
    (card: TrainerCard) => {
      cancelVoice();
      voiceRef.current = playVoiceSequence(
        card.direction === 'en'
          ? [{ kind: 'ru', word: card.word.en }]
          : [{ kind: 'word', word: card.word.en }],
      );
    },
    [cancelVoice],
  );

  /** После ответа: английское слово, затем русский перевод. */
  const playReveal = useCallback(
    (word: VocabWord) => {
      cancelVoice();
      voiceRef.current = playVoiceSequence([
        { kind: 'word', word: word.en },
        { kind: 'ru', word: word.en },
      ]);
    },
    [cancelVoice],
  );

  const startRound = useCallback(
    (source: VocabWord[]) => {
      const deck = buildRoundCards(source, mode);
      lockRef.current = false;
      setCards(deck);
      setCardIndex(0);
      setRoundCorrect(0);
      setPicked(null);
      setPhase('play');
      if (deck.length > 0) playPrompt(deck[0]);
    },
    [mode, playPrompt],
  );

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void (async () => {
        await refreshSoundSettings();
        const ids = mode === 'custom' ? await loadSelectedWordIds() : [];
        if (!alive) return;
        const source = poolForMode(mode, ids);
        if (mode === 'custom' && source.length < TRAINER_MIN_CUSTOM) {
          setPhase('empty');
          return;
        }
        setPool(source);
        setRoundIndex(0);
        startRound(source);
      })();
      return () => {
        alive = false;
        clearAll();
        cancelVoice();
        lockRef.current = false;
      };
    }, [mode, startRound, cancelVoice, clearAll]),
  );

  /** Переход к следующей карточке, а в конце раунда - экран итогов раунда. */
  const advance = (index: number, correct: number) => {
    cancelVoice();
    setPicked(null);
    lockRef.current = false;
    if (index + 1 < cards.length) {
      setCardIndex(index + 1);
      playPrompt(cards[index + 1]);
      return;
    }
    lockRef.current = true;
    setRoundCorrect(correct);
    void addStars(1);
    void incrementBestScore('wordsRounds', 1);
    setPhase(roundIndex + 1 >= TRAINER_ROUNDS ? 'finished' : 'roundEnd');
  };

  const onPick = (card: TrainerCard, optionId: string) => {
    if (lockRef.current || picked) return;
    lockRef.current = true;
    const right = optionId === card.word.id;
    const nextCorrect = roundCorrect + (right ? 1 : 0);
    setPicked({ id: optionId, right });
    setRoundCorrect(nextCorrect);
    if (right) {
      playSfx('correct');
      cancelVoice();
      voiceRef.current = playVoiceSequence([
        { kind: 'action', key: 'molodec' },
        { kind: 'word', word: card.word.en },
        { kind: 'ru', word: card.word.en },
      ]);
      const wait = Math.max(RIGHT_MIN_PAUSE_MS, voiceRef.current.totalMs + VOICE_TAIL_MS);
      schedule(() => advance(cardIndex, nextCorrect), wait);
    } else {
      playSfx('wrong');
      playReveal(card.word);
    }
  };

  const replay = () => {
    const card = cards[cardIndex];
    if (!card || phase !== 'play') return;
    playSfx('click');
    if (picked) playReveal(card.word);
    else playPrompt(card);
  };

  const nextRound = () => {
    playSfx('click');
    setRoundIndex((n) => n + 1);
    startRound(pool);
  };

  const restart = () => {
    playSfx('click');
    setRoundIndex(0);
    startRound(pool);
  };

  const goMenu = () => {
    playSfx('click');
    router.back();
  };

  const card = cards[cardIndex];
  const isPhone = r.isSmall || r.isMobilePhone;
  const portrait = r.height > r.width;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const bottomBarH = r.s(isPhone ? 52 : 60);
  const contentH = r.height - topBarH - bottomBarH - r.s(8);
  const pad = r.padding;

  const picSize = portrait
    ? Math.round(Math.min(r.width * 0.6, contentH * 0.5))
    : Math.round(Math.min(r.width * 0.34, contentH * 0.6));
  const optionH = r.s(portrait ? (isPhone ? 54 : 64) : isPhone ? 46 : 56);
  const optionFont = r.s(isPhone ? 20 : 26);
  const captionH = r.s(isPhone ? 54 : 66);
  const enSize = r.s(isPhone ? 20 : 26);
  const ruSize = r.s(isPhone ? 15 : 19);
  const replayBtn = Math.max(44, r.s(isPhone ? 44 : 48));
  const barBtnW = r.s(isPhone ? 130 : 160);

  const renderPicture = (c: TrainerCard) => (
    <View
      style={[
        styles.pictureCard,
        { padding: r.s(10), borderRadius: SIZES.radiusXl },
      ]}
    >
      {c.word.image !== null ? (
        <Image
          source={c.word.image}
          style={{ width: picSize, height: picSize }}
          contentFit="contain"
          transition={reduceMotion ? 0 : 150}
          accessibilityLabel={c.word.en}
        />
      ) : (
        <Text style={{ fontSize: Math.round(picSize * 0.7), lineHeight: Math.round(picSize * 0.85) }}>
          {c.word.emoji}
        </Text>
      )}
    </View>
  );

  const renderCaption = (c: TrainerCard) => (
    <View style={[styles.captionBox, { height: captionH }]}>
      {picked ? (
        <TwoLineCaption en={c.word.en} ru={c.word.ru} enSize={enSize} ruSize={ruSize} align="center" />
      ) : null}
    </View>
  );

  const renderOptions = (c: TrainerCard) => (
    <View style={styles.options}>
      {c.options.map((opt) => {
        let state: WordOptionState = 'idle';
        if (picked) {
          if (opt.id === c.word.id) state = 'right';
          else if (opt.id === picked.id) state = 'wrong';
          else state = 'dim';
        }
        return (
          <WordOption
            key={opt.id}
            label={c.direction === 'en' ? opt.en : opt.ru}
            state={state}
            disabled={picked !== null}
            onPress={() => onPick(c, opt.id)}
            fontSize={optionFont}
            height={optionH}
            reduceMotion={reduceMotion}
          />
        );
      })}
    </View>
  );

  const showBarButtons = phase === 'play' && picked !== null && !picked.right;

  const renderBody = () => {
    if (phase === 'play' && card) {
      if (portrait) {
        return (
          <View style={[styles.portrait, { paddingHorizontal: pad }]}>
            <View style={styles.pictureArea}>{renderPicture(card)}</View>
            {renderCaption(card)}
            {renderOptions(card)}
          </View>
        );
      }
      return (
        <View style={[styles.landscape, { paddingHorizontal: pad, gap: r.s(16) }]}>
          <View style={styles.landscapeLeft}>
            {renderPicture(card)}
            <View style={{ width: picSize }}>{renderCaption(card)}</View>
          </View>
          <View style={styles.landscapeRight}>{renderOptions(card)}</View>
        </View>
      );
    }
    if (phase === 'empty') {
      return (
        <ResultPanel
          title="Выбери слова"
          text={`Отметь минимум ${TRAINER_MIN_CUSTOM} слова в «Моём списке»`}
          primary={{ label: 'К списку', onPress: () => router.replace('/words-custom' as Href) }}
          secondary={{ label: 'Назад', onPress: goMenu }}
          width={r.width - pad * 2}
        />
      );
    }
    if (phase === 'roundEnd') {
      return (
        <ResultPanel
          title={`Раунд ${roundIndex + 1} из ${TRAINER_ROUNDS} готов!`}
          big={`⭐ ${roundCorrect} из ${cards.length}`}
          text="сразу правильно"
          primary={{ label: 'Дальше →', onPress: nextRound, color: APP_THEME.accentGreen }}
          width={r.width - pad * 2}
        />
      );
    }
    if (phase === 'finished') {
      return (
        <ResultPanel
          title="🎉 Молодец!"
          text={`Все ${TRAINER_ROUNDS} раундов пройдены`}
          primary={{ label: '🔁 Ещё раз', onPress: restart, color: APP_THEME.accentGreen }}
          secondary={{ label: '🏠 В меню', onPress: goMenu }}
          width={r.width - pad * 2}
        />
      );
    }
    return null;
  };

  return (
    <ScreenBackground preset="game">
      <SafeAreaView style={styles.safeArea}>
        <View
          style={[
            styles.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingHorizontal: pad },
          ]}
        >
          <View style={styles.topZone}>
            <BackButton />
          </View>
          <View style={styles.topZoneCenter}>
            <View
              style={[
                styles.roundPill,
                { paddingHorizontal: r.s(12), paddingVertical: r.s(4), borderRadius: r.s(12) },
              ]}
              accessibilityRole="text"
              accessibilityLabel={`Раунд ${roundIndex + 1} из ${TRAINER_ROUNDS}`}
            >
              <Text style={[styles.roundText, { fontSize: r.s(isPhone ? 15 : 19) }]}>
                Раунд {roundIndex + 1}/{TRAINER_ROUNDS}
                {phase === 'play' && card ? `  ·  ${cardIndex + 1}/${cards.length}` : ''}
              </Text>
            </View>
          </View>
          <View style={styles.topZoneRight}>
            <View style={styles.topActions}>
              <TouchableOpacity
                onPress={replay}
                disabled={phase !== 'play'}
                style={[
                  styles.replayBtn,
                  { width: replayBtn, height: replayBtn, borderRadius: replayBtn / 2 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Повторить задание"
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              >
                <Text style={{ fontSize: Math.round(replayBtn * 0.45) }}>🔊</Text>
              </TouchableOpacity>
              <MusicButton hideOnPhone />
            </View>
          </View>
        </View>

        <View style={styles.main}>{renderBody()}</View>

        <View style={[styles.bottomBar, { height: bottomBarH, gap: r.s(10), paddingHorizontal: pad }]}>
          {showBarButtons && card ? (
            <>
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  playReveal(card.word);
                }}
                style={[styles.repeatBtn, { width: barBtnW, height: bottomBarH - r.s(10), borderRadius: SIZES.radiusMd }]}
                accessibilityRole="button"
                accessibilityLabel="Повторить слово"
              >
                <Text style={[styles.barBtnText, { fontSize: r.s(isPhone ? 16 : 20), color: APP_THEME.textPrimary }]}>
                  🔁 Повтор
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  advance(cardIndex, roundCorrect);
                }}
                style={[styles.nextBtn, { width: barBtnW, height: bottomBarH - r.s(10), borderRadius: SIZES.radiusMd }]}
                accessibilityRole="button"
                accessibilityLabel="Дальше, следующая карточка"
              >
                <Text style={[styles.barBtnText, { fontSize: r.s(isPhone ? 16 : 20), color: APP_THEME.textDark }]}>
                  Дальше →
                </Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function ResultPanel({
  title,
  big,
  text,
  primary,
  secondary,
  width,
}: {
  title: string;
  big?: string;
  text?: string;
  primary: { label: string; onPress: () => void; color?: string };
  secondary?: { label: string; onPress: () => void };
  width: number;
}) {
  return (
    <View style={styles.panelWrap}>
      <View style={[styles.panel, { width: Math.min(width, 420) }]}>
        <Text style={styles.panelTitle}>{title}</Text>
        {big ? <Text style={styles.panelBig}>{big}</Text> : null}
        {text ? <Text style={styles.panelText}>{text}</Text> : null}
        <TouchableOpacity
          onPress={primary.onPress}
          style={[styles.panelBtn, { backgroundColor: primary.color ?? APP_THEME.accentBlue }]}
          accessibilityRole="button"
          accessibilityLabel={primary.label}
        >
          <Text style={styles.panelBtnText}>{primary.label}</Text>
        </TouchableOpacity>
        {secondary ? (
          <TouchableOpacity
            onPress={secondary.onPress}
            style={[styles.panelBtn, { backgroundColor: APP_THEME.surfaceMuted }]}
            accessibilityRole="button"
            accessibilityLabel={secondary.label}
          >
            <Text style={[styles.panelBtnText, { color: APP_THEME.textPrimary }]}>{secondary.label}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar, flexDirection: 'row', alignItems: 'center' },
  topZone: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  topZoneCenter: { flex: 2, alignItems: 'center', justifyContent: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: SIZES.paddingSm },
  roundPill: {
    backgroundColor: APP_THEME.accentBlue,
    ...SIZES.shadowSm,
  },
  roundText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  replayBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  main: { flex: 1 },
  portrait: { flex: 1, paddingVertical: SIZES.paddingSm },
  pictureArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pictureCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  captionBox: { alignSelf: 'stretch', justifyContent: 'center' },
  options: { gap: SIZES.paddingSm, paddingVertical: SIZES.paddingSm },
  landscape: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  landscapeLeft: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  landscapeRight: { flex: 1, maxWidth: 360, justifyContent: 'center' },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 3,
    borderColor: APP_THEME.accentBlue,
    ...SIZES.shadowSm,
  },
  nextBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
  barBtnText: { fontWeight: 'bold' },
  panelWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  panel: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingLg,
    alignItems: 'center',
    gap: SIZES.paddingSm,
    ...SIZES.shadowLg,
  },
  panelTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  panelBig: {
    fontSize: 40,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  panelText: {
    fontSize: 17,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  panelBtn: {
    alignSelf: 'stretch',
    paddingVertical: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
    marginTop: SIZES.paddingXs,
  },
  panelBtnText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
});
