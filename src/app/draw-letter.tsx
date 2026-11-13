/**
 * «Нарисуй букву» — обведи букву пальцем по трафарету, и она оживёт:
 * превращается в предмет на ту же букву («Б — Бабочка!»).
 *
 * Механика:
 * 1. Задание: буква (голос называет её), ❓ — «какой предмет спрятался?».
 *    Предмет и слово до оживления не показываем и не называем.
 * 2. Палец ведёт по дорожке: пройденное — радугой, вдоль пути — эмодзи (каждые 10%).
 * 3. ≥ 80% → буква уходит, появляется предмет, «Молодец! Б — Бабочка!»,
 *    после озвучки — кнопка «Далее».
 * 4. «Далее» → новая буква (не повторяет предыдущую).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useSafeHaptic } from '../hooks/useSafeHaptic';
import { useTimers } from '../hooks/useTimers';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { Speech } from '../utils/speech';
import {
  playSfx,
  refreshSoundSettings,
  stopActionSound,
  stopLetterSound,
  stopWordSound,
} from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';
import { LETTER_VARIANTS, type LetterVariant } from '../data/alphabet';
import { pickDrawLetter, type DrawLetter } from '../data/drawLetterData';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import LetterTrace from '../components/drawLetter/LetterTrace';
import TransformationOverlay from '../components/drawLetter/TransformationOverlay';

/** Слово-предмет: короче 8 букв (подпись помещается в одну строку). */
const MAX_WORD_LENGTH = 8;
/** Запас после окончания озвучки до появления «Далее». */
const NEXT_BUFFER_MS = 200;

type Round = { drawLetter: DrawLetter; variant: LetterVariant };

/** Новый раунд: буква из подборки + случайный вариант с картинкой и коротким словом. */
function makeRound(prevLetter?: string): Round {
  const drawLetter = pickDrawLetter(prevLetter);
  const all = LETTER_VARIANTS[drawLetter.letter] ?? [];
  // Картинка — не строка (нативе число, на вебе объект require); эмодзи — строка
  const pool = all.filter((v) => typeof v.emoji !== 'string' && v.word.length <= MAX_WORD_LENGTH);
  const variants = pool.length > 0 ? pool : all;
  return { drawLetter, variant: variants[Math.floor(Math.random() * variants.length)] };
}

export default function DrawLetterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const haptic = useSafeHaptic();
  const { schedule, clearAll } = useTimers();

  const [round, setRound] = useState<Round>(() => makeRound());
  const [roundKey, setRoundKey] = useState(0);
  const [percent, setPercent] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [doneMs, setDoneMs] = useState(0);
  const [showNext, setShowNext] = useState(false);
  const [stars, setStars] = useState(0);
  const [bestCount, setBestCount] = useState(0);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });

  const voiceRef = useRef<VoiceSequenceHandle | null>(null);
  const { drawLetter, variant } = round;
  const letter = drawLetter.letter;

  const announce = (text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  };

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setBestCount(b.drawLetters ?? 0));

      return () => {
        clearAll();
        voiceRef.current?.cancel();
        voiceRef.current = null;
        cancelVoiceSequence();
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
      };
    }, [clearAll]),
  );

  // Задание: буква голосом — при входе и на каждом новом раунде
  useEffect(() => {
    schedule(() => {
      voiceRef.current = playVoiceSequence([{ kind: 'letter', letter }]);
    }, 500);
  }, [roundKey, letter, schedule]);

  const handleProgress = useCallback((p: number) => {
    setPercent(Math.round(p * 100));
  }, []);

  const handleComplete = useCallback(() => {
    setCompleted(true);
    playSfx('win');
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    // «Молодец! Б — Бабочка!»: похвала, буква, слово — одним потоком
    const voice = playVoiceSequence([
      { kind: 'action', key: 'molodec' },
      { kind: 'letter', letter: round.drawLetter.letter },
      { kind: 'word', word: round.variant.word },
    ]);
    voiceRef.current = voice;
    setDoneMs(voice.totalMs + NEXT_BUFFER_MS);
    announce(`Молодец! ${round.drawLetter.letter} — ${round.variant.word}`);

    (async () => {
      // Ребаланс звёзд (2026-11-13): +1 ⭐ за каждую вторую букву (было за
      // каждую) — по накопленному рекорду, без нового состояния.
      const next = await incrementBestScore('drawLetters', 1);
      setBestCount(next);
      if (next % 2 === 0) {
        const total = await addStars(1);
        setStars(total);
      }
    })();
  }, [haptic, round]);

  const handleOverlayDone = useCallback(() => setShowNext(true), []);

  const handleNext = useCallback(() => {
    playSfx('click');
    voiceRef.current?.cancel();
    voiceRef.current = null;
    cancelVoiceSequence();
    setRound((prev) => makeRound(prev.drawLetter.letter));
    setRoundKey((k) => k + 1);
    setPercent(0);
    setCompleted(false);
    setDoneMs(0);
    setShowNext(false);
  }, []);

  // ─── Адаптивная раскладка ───────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const vPad = r.s(8);
  const wide = r.width >= r.height;
  const gap = r.s(r.isSmall ? 8 : 12);
  const leftW = wide ? r.s(r.isSmall ? 150 : 184) : 0;
  const headerH = r.s(r.isSmall ? 56 : 72);
  const nextH = r.s(r.isSmall ? 44 : 52);
  const availW = wide ? r.width - paddingH * 2 - leftW - gap : r.width - paddingH * 2;
  const availH = wide
    ? r.height - topBarH - vPad * 2
    : r.height - topBarH - headerH - nextH - vPad * 3;
  const boardSize = Math.floor(Math.max(160, Math.min(availW, availH, r.isWeb ? 720 : 1000)));

  const scoreBoxMinW = r.s(r.isSmall ? 60 : 75);
  const scoreValueSize = r.s(r.isSmall ? 17 : 21);
  const letterSize = Math.round(Math.min(boardSize * 0.42, wide ? 220 : 120));

  const taskBlock = (
    <View style={[styles.taskBlock, wide ? styles.taskBlockWide : styles.taskBlockRow]}>
      <Text
        style={[
          styles.taskLabel,
          { fontSize: r.s(wide ? (r.isSmall ? 14 : 18) : r.isSmall ? 13 : 16) },
        ]}
      >
        Обведи букву
      </Text>
      <View style={[styles.letterRow, { gap: r.s(10) }]}>
        <Text
          style={[styles.letter, { fontSize: wide ? letterSize : Math.round(letterSize * 0.7) }]}
          accessibilityLabel={`Буква ${letter}`}
        >
          {letter}
        </Text>
        <Text style={{ fontSize: r.s(wide ? 36 : 30) }}>{completed ? '🎉' : '❓'}</Text>
      </View>
    </View>
  );

  const nextButton = (
    <TouchableOpacity
      onPress={handleNext}
      disabled={!showNext}
      style={[
        styles.nextButton,
        {
          minHeight: nextH,
          paddingHorizontal: r.s(22),
          borderRadius: r.s(20),
          opacity: showNext ? 1 : 0,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel="Далее, новая буква"
      accessibilityState={{ disabled: !showNext }}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Text numberOfLines={1} style={[styles.nextText, { fontSize: r.s(wide ? 18 : 17) }]}>
        Далее ➡
      </Text>
    </TouchableOpacity>
  );

  const board = (
    <View
      style={[
        styles.board,
        { width: boardSize, height: boardSize, borderRadius: r.s(24) },
      ]}
    >
      <LetterTrace
        key={roundKey}
        drawLetter={drawLetter}
        size={boardSize}
        reduceMotion={reduceMotion}
        revealed={completed}
        onProgress={handleProgress}
        onComplete={handleComplete}
        accessibilityLabel={`Обведи букву ${letter}`}
      />
      <TransformationOverlay
        letter={letter}
        variant={variant}
        size={boardSize}
        visible={completed}
        reduceMotion={reduceMotion}
        doneInMs={doneMs}
        onDone={handleOverlayDone}
      />
    </View>
  );

  return (
    <ScreenBackground preset="drawLetter">
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(10),
                paddingVertical: r.s(4),
                borderRadius: r.s(12),
                backgroundColor: APP_THEME.accentBlue,
              },
            ]}
            accessibilityLabel={`Пройдено ${percent} процентов`}
          >
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textOnAccent }]}>
              ✅ {percent}%
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(10),
                paddingVertical: r.s(4),
                borderRadius: r.s(12),
                backgroundColor: APP_THEME.accentGold,
              },
            ]}
          >
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textDark }]}>
              🏅 {bestCount}
            </Text>
          </View>

          <View
            style={[
              styles.scoreBox,
              {
                minWidth: scoreBoxMinW,
                paddingHorizontal: r.s(10),
                paddingVertical: r.s(4),
                borderRadius: r.s(12),
                backgroundColor: APP_THEME.accentGreen,
              },
            ]}
          >
            <Text style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textDark }]}>
              ⭐ {stars}
            </Text>
          </View>

          <MusicButton />
        </View>

        {wide ? (
          <View style={[styles.body, { paddingHorizontal: paddingH, gap, paddingBottom: vPad }]}>
            <View style={{ width: leftW, flexShrink: 0, alignItems: 'center', justifyContent: 'space-between', height: boardSize }}>
              {taskBlock}
              <View style={{ minHeight: nextH, justifyContent: 'center' }}>{nextButton}</View>
            </View>
            {board}
          </View>
        ) : (
          <View style={[styles.bodyColumn, { paddingHorizontal: paddingH, paddingBottom: vPad, gap: vPad }]}>
            <View style={{ height: headerH, justifyContent: 'center' }}>{taskBlock}</View>
            {board}
            <View style={{ minHeight: nextH, justifyContent: 'center' }}>{nextButton}</View>
          </View>
        )}

        <View style={styles.srLive} aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },
  scoreBox: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  scoreValue: {
    fontWeight: 'bold',
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskBlockWide: {
    flex: 1,
  },
  taskBlockRow: {
    flexDirection: 'row',
    gap: 12,
  },
  taskLabel: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  letterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  letter: {
    fontWeight: 'bold',
    color: APP_THEME.letterHighlightWarm,
  },
  board: {
    flexShrink: 0,
    backgroundColor: APP_THEME.surface,
    overflow: 'hidden',
    ...SIZES.shadowMd,
  },
  nextButton: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowSm,
  },
  nextText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  srLive: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
});
