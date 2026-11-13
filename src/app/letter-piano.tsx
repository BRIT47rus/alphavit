/**
 * «Пианино» (letter-piano, 2026-11-13) — 8 клавиш с гласными на одной
 * октаве C4–C5. Тап по клавише: нота (синтез playTone, triangle) →
 * через 100 мс имя буквы (mp3 LETTER_AUDIO) → нота ♪ взлетает.
 *
 * Режимы:
 *  • «Свободно» (default) — бренчим любые клавиши; 10 нот подряд
 *    (без паузы > 2 с) — «ты музыкант»: win + конфетти + ⭐ (раз за сессию).
 *  • «Сыграй» — задание из 3 гласных; верный тап — нота + буква +
 *    прогресс ✅ N/3; неверный — wrong + тряска клавиши, после 3 ошибок —
 *    пульс-подсказка правильной. 3/3 — «Молодец!», конфетти, ⭐, рекорд.
 *
 * Звук — записи (playLetterSound) + синтез (playTone) + SFX; на монтировании
 * экран молчит (правило «запуск молча», default — свободная игра без голоса).
 */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { playTone } from '../utils/audioEngine';
import { Speech } from '../utils/speech';
import {
  playSfx,
  refreshSoundSettings,
  playLetterSound,
  playActionSound,
  stopActionSound,
  stopLetterSound,
} from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { hasUserGesture } from '../utils/firstGesture';
import { addStars, getStars, getBestScores, incrementBestScore } from '../utils/storage';
import { buildSequence, MUSICIAN_STREAK, PIANO_KEYS, PIANO_KEY_BY_LETTER, type PianoKeyData } from '../data/letterPianoData';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import PianoKey from '../components/letterPiano/PianoKey';
import FloatingNote from '../components/letterPiano/FloatingNote';
import Confetti from '../components/study/Confetti';
import CelebrateIcon from '../components/CelebrateIcon';

// ─── Константы геймплея ──────────────────────────────────
/** Нота играет перед буквой; буква — через этот зазор (R4: последовательно). */
const LETTER_DELAY_MS = 100;
const TONE_MS = 200;
/** Пауза «играем подряд» для «ты музыкант». */
const STREAK_GAP_MS = 2000;
/** Idle-подсказка свободной игры. */
const IDLE_HINT_MS = 10000;
/** Первая подсказка 👇 над первой клавишей. */
const FIRST_HINT_MS = 5000;
const HINT_FLAGS_KEY = '@alphabet_hints_shown';
/** Максимум взлетающих нот одновременно (пул — не «каша»). */
const MAX_NOTES = 4;

type Note = { id: number; x: number; y: number; color: string };
type Mode = 'free' | 'task';

export default function LetterPianoScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  const [mode, setMode] = useState<Mode>('free');
  const [sequence, setSequence] = useState<string[]>(() => buildSequence());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongEpochs, setWrongEpochs] = useState<Record<string, number>>({});
  const [hintLetter, setHintLetter] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [best, setBest] = useState(0);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [notes, setNotes] = useState<Note[]>([]);
  const [firstHint, setFirstHint] = useState(false);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });

  const notesIdRef = useRef(0);
  const streakRef = useRef(0);
  const lastNoteAtRef = useRef(0);
  const musicianAwardedRef = useRef(false);
  const wrongStreakRef = useRef(0);
  const idleHintFiredRef = useRef(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceRef = useRef<VoiceSequenceHandle | null>(null);
  /** Перевзвод idle-таймера из тапов (без пересоздания колбэка фокуса). */
  const idleArmRef = useRef<(() => void) | null>(null);
  /** Обёртки клавиш — для measureInWindow (точка взлетающей ноты). */
  const keyNodesRef = useRef(new Map<string, View>());

  const announce = useCallback((text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  const reportMissingVoice = useCallback((kind: 'letter' | 'action', key: string) => {
    if (__DEV__) console.warn(`[letter-piano] нет mp3: ${kind}/${key}`);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      getStars().then(setStars);
      getBestScores().then((b) => setBest(b.pianoRounds ?? 0));

      // Первая подсказка 👇 над первой клавишей — один раз (флаг в
      // @alphabet_hints_shown, общий JSON подсказок study).
      let alive = true;
      void (async () => {
        try {
          const raw = await AsyncStorage.getItem(HINT_FLAGS_KEY);
          const flags = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
          if (alive && !flags.piano) {
            setFirstHint(true);
            schedule(() => setFirstHint(false), FIRST_HINT_MS);
            const next = { ...flags, piano: true };
            await AsyncStorage.setItem(HINT_FLAGS_KEY, JSON.stringify(next));
            if (hasUserGesture()) {
              void playActionSound('nazhmisyuda').then((played) => {
                if (!played) reportMissingVoice('action', 'nazhmisyuda');
              });
            }
          }
        } catch {
          // флаг не критичен — подсказка просто не покажется
        }
      })();

      // Idle-подсказка свободной игры: 10 с без тапов — пульс первой клавиши.
      idleHintFiredRef.current = false;
      const armIdle = () => {
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
        idleTimerRef.current = setTimeout(() => {
          if (idleHintFiredRef.current) return;
          idleHintFiredRef.current = true;
          setHintLetter(PIANO_KEYS[0].letter);
          if (hasUserGesture()) {
            void playActionSound('nazhmisyuda').then((played) => {
              if (!played) reportMissingVoice('action', 'nazhmisyuda');
            });
          }
        }, IDLE_HINT_MS);
      };
      idleArmRef.current = armIdle;
      armIdle();

      return () => {
        alive = false;
        clearAll();
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
        voiceRef.current?.cancel();
        voiceRef.current = null;
        cancelVoiceSequence();
        Speech.stop();
        stopLetterSound();
        stopActionSound();
      };
    }, [clearAll, schedule, reportMissingVoice]),
  );

  // Ref на armIdle объявлен выше (idleArmRef) — тапы перевзводят таймер
  // без пересоздания колбэка фокуса.

  /** Взлетающая нота из центра верха клавиши. */
  const spawnNote = useCallback((letter: string) => {
    if (reduceMotion) return;
    const node = keyNodesRef.current.get(letter);
    if (!node) return;
    node.measureInWindow((x, y, w, h) => {
      if (w === 0 && h === 0) return; // ещё не измерился — без ноты
      const id = ++notesIdRef.current;
      setNotes((prev) => {
        const next = [...prev, { id, x: x + w / 2, y, color: PIANO_KEY_BY_LETTER[letter].color }];
        return next.length > MAX_NOTES ? next.slice(next.length - MAX_NOTES) : next;
      });
    });
  }, [reduceMotion]);

  const removeNote = useCallback((id: number) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  /** Нота + буква — последовательно (R4): tone 200 мс → 100 мс → mp3 буквы. */
  const playNote = useCallback(
    (letter: string) => {
      const key = PIANO_KEY_BY_LETTER[letter];
      playTone(key.frequency, TONE_MS, { type: 'triangle', volume: 0.25 });
      schedule(() => {
        void playLetterSound(letter).then((played) => {
          if (!played) reportMissingVoice('letter', letter);
        });
      }, LETTER_DELAY_MS);
      spawnNote(letter);
    },
    [schedule, spawnNote, reportMissingVoice],
  );

  /** Победа задания: похвала + последняя буква, конфетти, ⭐, рекорд. */
  const celebrate = useCallback(
    (seq: string[]) => {
      setWon(true);
      setConfettiTrigger((n) => n + 1);
      const last = seq[seq.length - 1];
      voiceRef.current = playVoiceSequence([
        { kind: 'action', key: 'molodec' },
        { kind: 'letter', letter: last },
      ]);
      announce(`Молодец! ${seq.join('-')} сыграно!`);
      void (async () => {
        const total = await addStars(1);
        setStars(total);
        const record = await incrementBestScore('pianoRounds', 1);
        setBest(record);
      })();
    },
    [announce],
  );

  const handleTap = useCallback(
    (letter: string) => {
      // Idle-таймер перевзводится любым тапом
      idleArmRef.current?.();
      setHintLetter(null);

      if (mode === 'free') {
        playNote(letter);
        // «Ты музыкант»: 10 нот подряд без паузы > 2 с — раз за сессию
        const now = Date.now();
        streakRef.current = now - lastNoteAtRef.current <= STREAK_GAP_MS ? streakRef.current + 1 : 1;
        lastNoteAtRef.current = now;
        if (streakRef.current >= MUSICIAN_STREAK && !musicianAwardedRef.current) {
          musicianAwardedRef.current = true;
          playSfx('win');
          setConfettiTrigger((n) => n + 1);
          announce('Ты музыкант!');
          void addStars(1).then(setStars);
        }
        return;
      }

      // Режим «Сыграй»
      if (won) {
        playNote(letter); // после победы клавиши продолжают звучать
        return;
      }
      const target = sequence[currentIdx];
      if (letter === target) {
        playNote(letter);
        wrongStreakRef.current = 0;
        const nextIdx = currentIdx + 1;
        setCurrentIdx(nextIdx);
        if (nextIdx >= sequence.length) celebrate(sequence);
        return;
      }
      // Неверный тап: SFX + тряска этой клавиши; после 3 ошибок — подсказка
      playSfx('wrong');
      setWrongEpochs((prev) => ({ ...prev, [letter]: (prev[letter] ?? 0) + 1 }));
      wrongStreakRef.current += 1;
      if (wrongStreakRef.current >= 3) {
        wrongStreakRef.current = 0;
        setHintLetter(target);
      }
    },
    [mode, won, sequence, currentIdx, playNote, celebrate, announce],
  );

  /** Новое задание: сброс + озвучка букв последовательности записями. */
  const newTask = useCallback(
    (voiceDelayMs: number) => {
      voiceRef.current?.cancel();
      voiceRef.current = null;
      cancelVoiceSequence();
      const seq = buildSequence();
      setSequence(seq);
      setCurrentIdx(0);
      setHintLetter(null);
      wrongStreakRef.current = 0;
      schedule(() => {
        voiceRef.current = playVoiceSequence(seq.map((l) => ({ kind: 'letter' as const, letter: l })));
      }, voiceDelayMs);
    },
    [schedule],
  );

  /** «Далее» после победы: новое задание. */
  const handleNext = useCallback(() => {
    playSfx('click');
    setWon(false);
    newTask(300);
  }, [newTask]);

  /** Смена режима: сброс задания/подсказок; вход в «Сыграй» — новое задание. */
  const switchMode = useCallback(
    (next: Mode) => {
      if (next === mode) return;
      playSfx('click');
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
      setMode(next);
      setWon(false);
      streakRef.current = 0;
      if (next === 'task') {
        newTask(300);
      } else {
        setCurrentIdx(0);
        idleArmRef.current?.();
      }
    },
    [mode, newTask],
  );

  const handleNoteDone = useCallback(
    (id: number) => removeNote(id),
    [removeNote],
  );

  // ─── Адаптив ─────────────────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const taskRowH = r.s(46);
  const isWide = r.width >= r.height;
  const keyGap = r.s(6);
  const rowGap = r.s(10);
  const availW = r.width - paddingH * 2;
  const availH = r.height - topBarH - taskRowH - r.s(12);

  // 8 клавиш: ландшафт — один ряд (66 px на 568×320), портрет — 2×4
  const perRow = isWide ? 8 : 4;
  const keyW = Math.floor((availW - keyGap * (perRow - 1)) / perRow);
  const rows = isWide ? 1 : 2;
  const keyHMax = Math.floor((availH - rowGap * (rows - 1)) / rows);
  const keyH = Math.max(90, Math.min(keyHMax, r.s(180)));
  const letterSize = Math.max(24, Math.floor(Math.min(keyW * 0.62, keyH * 0.42)));
  const noteSize = Math.max(22, Math.round(r.width / 24));

  const keyRows = useMemo(() => {
    const out: PianoKeyData[][] = [];
    for (let i = 0; i < PIANO_KEYS.length; i += perRow) {
      out.push(PIANO_KEYS.slice(i, i + perRow));
    }
    return out;
  }, [perRow]);

  const taskDone = mode === 'task' && won;
  const progress = mode === 'task' ? Math.min(currentIdx, sequence.length) : 0;

  return (
    <ScreenBackground preset="letterPiano">
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />
          <Text style={[styles.topTitle, { fontSize: r.s(r.isSmall ? 15 : 20) }]}>Пианино</Text>
          <View style={[styles.scoreBox, { backgroundColor: APP_THEME.accentGold, paddingHorizontal: r.s(8), paddingVertical: r.s(3), borderRadius: r.s(10) }]}>
            <Text style={[styles.scoreValue, { fontSize: r.s(r.isSmall ? 13 : 16), color: APP_THEME.textDark }]}>🏅 {best}</Text>
          </View>
          <View style={[styles.scoreBox, { backgroundColor: APP_THEME.accentGreen, paddingHorizontal: r.s(8), paddingVertical: r.s(3), borderRadius: r.s(10) }]}>
            <Text style={[styles.scoreValue, { fontSize: r.s(r.isSmall ? 13 : 16), color: APP_THEME.textDark }]}>⭐ {stars}</Text>
          </View>
          <MusicButton />
        </View>

        {/* Строка задания: режимы + текст/буквы + (✅ N/3 · 🔄) */}
        <View style={[styles.taskRow, { height: taskRowH, paddingHorizontal: paddingH }]}>
          <View style={styles.modeGroup}>
            <TouchableOpacity
              style={[
                styles.modeButton,
                {
                  minHeight: r.s(36),
                  paddingHorizontal: r.s(10),
                  borderRadius: r.s(12),
                  backgroundColor: mode === 'free' ? APP_THEME.accentGreen : APP_THEME.surfaceMuted,
                },
              ]}
              onPress={() => switchMode('free')}
              accessibilityRole="button"
              accessibilityLabel="Свободная игра"
              accessibilityState={{ selected: mode === 'free' }}
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            >
              <Text style={[styles.modeText, { fontSize: r.s(r.isSmall ? 12 : 14), color: mode === 'free' ? APP_THEME.textOnAccent : APP_THEME.textSecondary }]}>
                🎵 Свободно
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modeButton,
                {
                  minHeight: r.s(36),
                  paddingHorizontal: r.s(10),
                  borderRadius: r.s(12),
                  backgroundColor: mode === 'task' ? APP_THEME.accentBlue : APP_THEME.surfaceMuted,
                },
              ]}
              onPress={() => switchMode('task')}
              accessibilityRole="button"
              accessibilityLabel="Режим: сыграй задание"
              accessibilityState={{ selected: mode === 'task' }}
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            >
              <Text style={[styles.modeText, { fontSize: r.s(r.isSmall ? 12 : 14), color: mode === 'task' ? APP_THEME.textOnAccent : APP_THEME.textSecondary }]}>
                🎯 Сыграй
              </Text>
            </TouchableOpacity>
          </View>

          {/* Задание */}
          <View style={styles.taskCenter} accessibilityLabel={mode === 'task' ? `Сыграй ${sequence.join('-')}` : 'Играй на пианино'}>
            {mode === 'free' ? (
              <Text style={[styles.freeTitle, { fontSize: r.s(r.isSmall ? 13 : 17) }]}>Играй на пианино!</Text>
            ) : (
              <View style={styles.sequenceRow}>
                <Text style={[styles.taskLead, { fontSize: r.s(r.isSmall ? 13 : 17) }]}>Сыграй</Text>
                {sequence.map((letter, i) => {
                  const key = PIANO_KEY_BY_LETTER[letter];
                  const done = i < progress;
                  const current = i === progress && !taskDone;
                  return (
                    <View
                      key={`${letter}-${i}`}
                      style={[
                        styles.sequenceChip,
                        {
                          backgroundColor: key.color,
                          borderRadius: r.s(10),
                          borderWidth: current ? 3 : done ? 3 : 0,
                          borderColor: current ? APP_THEME.accentGold : APP_THEME.success,
                          width: r.s(r.isSmall ? 26 : 34),
                          height: r.s(r.isSmall ? 26 : 34),
                          opacity: done ? 0.55 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.sequenceLetter, { fontSize: r.s(r.isSmall ? 15 : 19) }]}>{letter}</Text>
                    </View>
                  );
                })}
                <View style={[styles.progressChip, { backgroundColor: APP_THEME.accentBlue, borderRadius: r.s(10), paddingHorizontal: r.s(8), paddingVertical: r.s(3) }]}>
                  <Text style={[styles.scoreValue, { fontSize: r.s(r.isSmall ? 12 : 15), color: APP_THEME.textOnAccent }]}>✅ {progress}/{sequence.length}</Text>
                </View>
              </View>
            )}
          </View>

          {mode === 'task' && !taskDone && (
            <TouchableOpacity
              style={[styles.anotherButton, { minHeight: r.s(36), paddingHorizontal: r.s(10), borderRadius: r.s(12) }]}
              onPress={() => {
                playSfx('click');
                newTask(0);
              }}
              accessibilityRole="button"
              accessibilityLabel="Другое задание"
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            >
              <Text style={{ fontSize: r.s(18) }}>🔄</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Клавиатура */}
        <View style={styles.keyboardArea}>
          {keyRows.map((row, ri) => (
            <View key={ri} style={[styles.keyboardRow, { gap: keyGap, marginBottom: ri < keyRows.length - 1 ? rowGap : 0 }]}>
              {row.map((data) => {
                const isCurrent = mode === 'task' && !taskDone && sequence[currentIdx] === data.letter;
                return (
                  <View
                    key={data.letter}
                    ref={(node) => {
                      if (node) keyNodesRef.current.set(data.letter, node);
                      else keyNodesRef.current.delete(data.letter);
                    }}
                  >
                    <PianoKey
                      data={data}
                      width={keyW}
                      height={keyH}
                      letterSize={letterSize}
                      isCurrent={isCurrent}
                      isHint={hintLetter === data.letter}
                      wrongEpoch={wrongEpochs[data.letter] ?? 0}
                      reduceMotion={reduceMotion}
                      onPress={() => handleTap(data.letter)}
                    />
                    {firstHint && data.letter === PIANO_KEYS[0].letter && (
                      <Text style={[styles.firstHintArrow, { fontSize: r.s(26) }]} pointerEvents="none">
                        👇
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {/* Взлетающие ноты (пул ≤ MAX_NOTES; reduceMotion — не рендерим) */}
        {!reduceMotion &&
          notes.map((n) => (
            <FloatingNote key={n.id} x={n.x} y={n.y} color={n.color} size={noteSize} onDone={() => handleNoteDone(n.id)} />
          ))}

        {/* Победа задания: конфетти + карточка «Молодец!» + «Далее» */}
        {taskDone && <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />}
        {taskDone && (
          <View style={styles.winOverlay} pointerEvents="box-none">
            <View
              style={[
                styles.winCard,
                {
                  paddingHorizontal: r.s(r.isSmall ? 20 : 30),
                  paddingVertical: r.s(r.isSmall ? 14 : 20),
                  borderRadius: r.s(20),
                },
              ]}
            >
              <CelebrateIcon kind="popper" size={r.s(r.isSmall ? 44 : 56)} reduceMotion={reduceMotion} animate="pop" />
              <Text style={[styles.winTitle, { fontSize: r.s(r.isSmall ? 15 : 19) }]}>🎉 Молодец! 🎉</Text>
              <Text style={[styles.winSub, { fontSize: r.s(r.isSmall ? 13 : 16) }]}>Сыграно: {sequence.join('-')}</Text>
              <TouchableOpacity
                style={[styles.winButton, { minHeight: r.s(44), paddingHorizontal: r.s(20), borderRadius: r.s(16) }]}
                onPress={handleNext}
                accessibilityRole="button"
                accessibilityLabel="Далее, новое задание"
              >
                <Text style={[styles.winButtonText, { fontSize: r.s(r.isSmall ? 14 : 17) }]}>Далее ➡</Text>
              </TouchableOpacity>
            </View>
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
    gap: SIZES.paddingSm,
  },
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  scoreBox: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  scoreValue: {
    fontWeight: 'bold',
  },

  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  modeGroup: {
    flexDirection: 'row',
    gap: SIZES.paddingXs,
  },
  modeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  modeText: {
    fontWeight: 'bold',
  },
  taskCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textSecondary,
  },
  sequenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingXs,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  taskLead: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  sequenceChip: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  sequenceLetter: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  progressChip: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  anotherButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentPurple,
    ...SIZES.shadowSm,
  },

  keyboardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  firstHintArrow: {
    position: 'absolute',
    top: -30,
    alignSelf: 'center',
  },

  winOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  winCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowXl,
  },
  winTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: SIZES.paddingXs,
  },
  winSub: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    marginVertical: SIZES.paddingXs,
  },
  winButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGreen,
    marginTop: SIZES.paddingXs,
    ...SIZES.shadowMd,
  },
  winButtonText: {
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
