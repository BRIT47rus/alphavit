import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { Speech } from '../utils/speech';
import {
  playSfx,
  refreshSoundSettings,
  playWordSound,
  playActionSound,
  stopLetterSound,
  stopWordSound,
  stopActionSound,
} from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { preloadForRoute } from '../utils/mediaPreloader';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import Confetti from '../components/study/Confetti';
import SpotObject from '../components/spotIt/SpotObject';
import SpotTaskBar from '../components/spotIt/SpotTaskBar';
import { buildRound, type SpotRound, type SpotObject as SpotObjectType } from '../data/spotItData';
import { computeGridLayout } from '../utils/spotItLayout';

/** Обычная пауза после верного тапа (без удлинения праздника). */
const ANSWER_LOCK_MS = 1200;
/** Подсказка после 3 ошибок подряд. */
const HINT_AFTER_ERRORS = 3;

/** DEV-предупреждение: записи нет — тишина, без TTS-подмены. */
function reportMissingVoice(kind: 'letter' | 'word' | 'action', key: string): void {
  if (__DEV__) console.warn(`[spot-it] нет mp3: ${kind}/${key}`);
}

export default function SpotItScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  const [round, setRound] = useState<SpotRound>(() => buildRound(0));
  const [foundIds, setFoundIds] = useState<Set<string>>(new Set());
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [hintId, setHintId] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [bestRounds, setBestRounds] = useState(0);
  const [sessionRound, setSessionRound] = useState(0);
  const [celebration, setCelebration] = useState<{ text: string } | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });

  const answerLockRef = useRef(false);
  const wrongStreakRef = useRef(0);
  const noErrorStreakRef = useRef(0);
  const hadErrorInRoundRef = useRef(false);
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  /** Счётчик раундов сессии для озвучки задания (не state — не перерисовывает). */
  const roundCountRef = useRef(0);
  /** Полная фраза «Найди картинку на букву» в текущем раунде (1-й и каждый 4-й). */
  const fullTaskRef = useRef(true);
  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const celebrateScale = useRef(new Animated.Value(0)).current;
  const celebrateOpacity = useRef(new Animated.Value(0)).current;

  const announce = (text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  };

  const beginTaskRound = useCallback(() => {
    roundCountRef.current += 1;
    fullTaskRef.current = roundCountRef.current % 4 === 1;
  }, []);

  /** Полная фраза — «Найди картинку на букву» + буква; иначе только буква. */
  const speakTask = useCallback((letter: string, full: boolean) => {
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = playVoiceSequence(
      full
        ? [
            { kind: 'action', key: 'naydikarinkunabukvu' },
            { kind: 'letter', letter },
          ]
        : [{ kind: 'letter', letter }],
    );
  }, []);

  const startRound = useCallback(
    (nextIndex: number) => {
      const next = buildRound(nextIndex);
      setRound(next);
      setFoundIds(new Set());
      setWrongId(null);
      setHintId(null);
      setCelebration(null);
      wrongStreakRef.current = 0;
      hadErrorInRoundRef.current = false;
      answerLockRef.current = false;
      beginTaskRound();
      const full = fullTaskRef.current;
      const t = setTimeout(() => speakTask(next.targetLetter, full), 300);
      roundTimerRef.current = t;
    },
    [speakTask, beginTaskRound],
  );

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('spot-it');
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setBestRounds(b.spotItRounds ?? 0));

      // Озвучка задания при входе / возврате на экран. Первый раунд сессии
      // считается здесь; возврат на экран повторяет форму текущего раунда.
      // playVoiceSequence сам гейтит prefetch-монтирование (web), поэтому
      // звук не звучит без настоящего жеста.
      if (roundCountRef.current === 0) beginTaskRound();
      const t = setTimeout(() => speakTask(round.targetLetter, fullTaskRef.current), 300);

      return () => {
        clearTimeout(t);
        clearAll();
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        cancelVoiceSequence();
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        if (roundTimerRef.current) {
          clearTimeout(roundTimerRef.current);
          roundTimerRef.current = null;
        }
        if (wrongTimerRef.current) {
          clearTimeout(wrongTimerRef.current);
          wrongTimerRef.current = null;
        }
        answerLockRef.current = false;
      };
    }, [clearAll, round.targetLetter, speakTask, beginTaskRound]),
  );

  const showCelebration = useCallback(
    (text: string) => {
      setCelebration({ text });
      if (reduceMotion) {
        celebrateScale.setValue(1);
        celebrateOpacity.setValue(1);
        return;
      }
      celebrateScale.setValue(0);
      celebrateOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(celebrateOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(celebrateScale, { toValue: 1.1, duration: 220, useNativeDriver: true }),
          Animated.timing(celebrateScale, { toValue: 1, duration: 160, useNativeDriver: true }),
        ]),
      ]).start();
    },
    [reduceMotion, celebrateScale, celebrateOpacity],
  );

  const handleWin = useCallback(
    (lastObject: SpotObjectType) => {
      answerLockRef.current = true;
      playSfx('win');
      // Голос победы: «Молодец!» → слово картинки (решение владельца
      // 2026-11-12: буква на верном тапе не звучит; в конце раунда сначала
      // «Молодец!», дожидаемся, потом слово, потом следующий раунд).
      // playVoiceSequence гасит предыдущий голосовой поток (задание) сам.
      const winVoice = playVoiceSequence([
        { kind: 'action', key: 'molodec' },
        { kind: 'word', word: lastObject.word },
      ]);
      taskVoiceRef.current = winVoice;
      setConfettiTrigger((c) => c + 1);

      // Ребаланс звёзд (2026-11-13): звезда — за каждый второй раунд (+1 за 2
      // раунда, было за каждый); серия без ошибок ×5 — +1 ⭐ (было ×3 → +1,
      // ×5 → +2). В раунде без награды праздник остаётся, но без «+N ⭐».
      let roundStars = (sessionRound + 1) % 2 === 0 ? 1 : 0;
      let bonusStars = 0;
      if (!hadErrorInRoundRef.current) {
        const streak = noErrorStreakRef.current + 1;
        noErrorStreakRef.current = streak;
        if (streak === 5) {
          bonusStars = 1;
          playSfx('star');
          noErrorStreakRef.current = 0;
        }
      } else {
        noErrorStreakRef.current = 0;
      }
      const totalStars = roundStars + bonusStars;

      showCelebration(totalStars > 0 ? `Молодец! +${totalStars} ⭐` : 'Молодец! 🔥');
      announce(
        totalStars > 0
          ? `Правильно, ${lastObject.word}, +${totalStars} звезда!`
          : `Правильно, ${lastObject.word}`,
      );

      (async () => {
        const total = await addStars(totalStars);
        setStars(total);
        const next = await incrementBestScore('spotItRounds', 1);
        setBestRounds(next);
      })();

      // Новый раунд — после конца цепочки «Молодец!→слово» + 200 мс буфер.
      // Cap 5000 мс (минимум 1200): если totalMs неточен или буферы не
      // декодировались — праздник не «зависает». reduceMotion на озвучку
      // не влияет (звук — контент, не анимация).
      const nextRoundMs = Math.min(5000, Math.max(1200, winVoice.totalMs + 200));
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      roundTimerRef.current = schedule(() => {
        const nextIndex = sessionRound + 1;
        setSessionRound(nextIndex);
        startRound(nextIndex);
      }, nextRoundMs);
    },
    [schedule, sessionRound, startRound, showCelebration],
  );

  const handlePress = useCallback(
    (object: SpotObjectType) => {
      if (answerLockRef.current) return;
      if (foundIds.has(object.id)) return;

      const isTarget = round.targetObjects.some((o) => o.id === object.id);

      if (isTarget) {
        answerLockRef.current = true;
        setFoundIds((prev) => new Set([...prev, object.id]));
        wrongStreakRef.current = 0;
        setWrongId(null);
        setHintId(null);

        playSfx('correct');
        // Только название предмета (решение владельца 2026-11-12): буква
        // на верном тапе не произносится. Записи есть у всех слов пула;
        // если записи нет — тишина + DEV-предупреждение (политика проекта).
        void playWordSound(object.word).then((played) => {
          if (!played) reportMissingVoice('word', object.word);
        });
        announce(`${object.word}`);

        const newFoundCount = foundIds.size + 1;
        if (newFoundCount >= round.targetCount) {
          handleWin(object);
        } else {
          const t = setTimeout(() => {
            answerLockRef.current = false;
          }, ANSWER_LOCK_MS);
          roundTimerRef.current = t;
        }
      } else {
        playSfx('wrong');
        setWrongId(object.id);
        wrongStreakRef.current += 1;
        hadErrorInRoundRef.current = true;
        noErrorStreakRef.current = 0;

        if (wrongStreakRef.current >= HINT_AFTER_ERRORS) {
          const undiscovered = round.targetObjects.find((o) => !foundIds.has(o.id));
          if (undiscovered) {
            setHintId(undiscovered.id);
          }
          void playActionSound('poprobuiwshevotetabukva').then((played) => {
            if (!played) reportMissingVoice('action', 'poprobuiwshevotetabukva');
          });
        } else {
          void playActionSound('poprobuiwshe').then((played) => {
            if (!played) reportMissingVoice('action', 'poprobuiwshe');
          });
        }

        if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = setTimeout(() => {
          setWrongId(null);
          wrongTimerRef.current = null;
        }, 700);
      }
    },
    [foundIds, round, handleWin],
  );

  const repeatTask = useCallback(() => {
    playSfx('click');
    speakTask(round.targetLetter, true);
  }, [round.targetLetter, speakTask]);

  const paddingH = r.padding;
  const isPhoneLike = r.isSmall || r.isMobilePhone || r.width < 768;
  const topBarH = r.s(isPhoneLike ? 44 : 52);
  const taskBarH = r.s(isPhoneLike ? 72 : 84);
  const bottomPadding = r.s(8);

  const availW = r.width - paddingH * 2;
  const availH = r.height - topBarH - taskBarH - bottomPadding;

  const { cols, rows, cellSize, gap } = useMemo(
    () => computeGridLayout(round.totalCount, availW, availH, SIZES.paddingSm),
    [round.totalCount, availW, availH],
  );
  // Подписи под объектом нет (решение владельца 2026-11-12) — эмодзи
  // занимает ~3/4 ячейки; размер ячейки — из computeGridLayout.
  const emojiSize = Math.floor(cellSize * 0.75);

  const scoreBoxMinW = r.s(isPhoneLike ? 60 : 75);
  const scoreValueSize = r.s(isPhoneLike ? 17 : 21);
  const rowsArray: SpotObjectType[][] = [];
  for (let i = 0; i < rows; i++) {
    rowsArray.push(round.allObjects.slice(i * cols, (i + 1) * cols));
  }

  return (
    <ScreenBackground preset="spotIt">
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
          >
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textOnAccent }]}
            >
              ✅ {foundIds.size}/{round.targetCount}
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
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textDark }]}
            >
              🏅 {bestRounds}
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
            <Text
              style={[styles.scoreValue, { fontSize: scoreValueSize, color: APP_THEME.textDark }]}
            >
              ⭐ {stars}
            </Text>
          </View>

          <MusicButton />
        </View>

        <View style={[styles.taskBar, { height: taskBarH }]}>
          <SpotTaskBar letter={round.targetLetter} />
          <TouchableOpacity
            style={[
              styles.repeatButton,
              {
                paddingHorizontal: r.s(r.isSmall ? 10 : 14),
                paddingVertical: r.s(r.isSmall ? 4 : 6),
                borderRadius: r.s(22),
                marginTop: r.s(4),
              },
            ]}
            onPress={repeatTask}
            accessibilityRole="button"
            accessibilityLabel="Повторить задание"
            hitSlop={{ top: 6, bottom: 6 }}
          >
            <Text style={{ fontSize: r.s(r.isSmall ? 14 : 16), marginRight: r.s(5) }}>🔊</Text>
            <Text
              style={{
                fontSize: r.s(r.isSmall ? 12 : 14),
                color: APP_THEME.textPrimary,
                fontWeight: '600',
              }}
            >
              Повторить
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.grid,
            {
              paddingHorizontal: paddingH,
              paddingBottom: bottomPadding,
            },
          ]}
        >
          {rowsArray.map((row, ri) => (
            <View key={ri} style={[styles.row, { gap, marginBottom: gap }]}>
              {row.map((obj) => (
                <SpotObject
                  key={obj.id}
                  object={obj}
                  found={foundIds.has(obj.id)}
                  wrong={wrongId === obj.id}
                  hint={hintId === obj.id}
                  reduceMotion={reduceMotion}
                  onPress={() => handlePress(obj)}
                  containerStyle={{ width: cellSize, height: cellSize }}
                  emojiSize={emojiSize}
                />
              ))}
            </View>
          ))}
        </View>

        {celebration && (
          <View style={styles.celebrationOverlay} pointerEvents="none">
            <Animated.View
              style={[
                styles.celebrationBanner,
                {
                  paddingHorizontal: r.s(30),
                  paddingVertical: r.s(20),
                  borderRadius: r.s(30),
                  opacity: celebrateOpacity,
                  transform: [{ scale: celebrateScale }],
                },
              ]}
            >
              <Text style={[styles.celebrationText, { fontSize: r.s(isPhoneLike ? 22 : 28) }]}>
                {celebration.text}
              </Text>
            </Animated.View>
          </View>
        )}

        {!reduceMotion && foundIds.size >= round.targetCount && (
          <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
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
  taskBar: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  repeatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  grid: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationBanner: {
    backgroundColor: APP_THEME.accentGold,
    ...SIZES.shadowXl,
  },
  celebrationText: {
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
