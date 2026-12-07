/**
 * «Печатная машинка» (typewriter, волна 4, 2026-12-07) - диктант для
 * старших (5-7 лет, подготовка к школе): голос называет букву, ребёнок
 * «печатает» её на большой клавиатуре из всего алфавита. Выбор из 33
 * букв (в «Найди букву» - из четырёх): карта звук → буква тренируется
 * по-настоящему.
 *
 * Задание - та же склейка, что в «Найди букву»: «Найди букву» (actions/)
 * + имя буквы (bukvi/). Верный тап - «печатание»: буква появляется на
 * бумажной ленте над клавиатурой (каретка едет), похвала → буква → слово
 * (лестница похвалы: молодец → супер), серия 10-я - звезда (+1 ⭐, как
 * в «Найди букву»). Лента - 6 букв, потом «лист» уезжает и начинается
 * новый. Ошибка: клавиша трясётся, «попробуй ещё»; с 3-й подряд -
 * подсветка правильной клавиши (полная фраза-подсказка).
 *
 * НОВЫХ звуков нет: naidybukvu/molodec/super/poprobuiwshe/poprobuiwshevotetabukva
 * + SFX click/correct/wrong/star/bonus - всё уже в ассетах. Диапазон букв
 * уважает настройку родзоны (letterRange, как «Найди букву»). Печать на
 * ленте - глубокая палитра букв (DEEP_LETTER_COLORS): буквы сохраняют
 * «свои» цвета, контраст на бумаге ≥6:1.
 *
 * Механика монтируется prefetch-ом из меню - все голосовые вызовы идут
 * через playVoiceSequence (гейт «первый тап» встроен, правило 16).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { DEEP_LETTER_COLORS } from '../utils/studyColors';
import { letterWordsFor, type WordEntry } from '../data/bubbles';
import {
  playSfx,
  refreshSoundSettings,
  playActionSound,
  stopActionSound,
  stopLetterSound,
  stopWordSound,
} from '../utils/sounds';
import { stopAllSounds } from '../utils/audioEngine';
import { getLetterDuration, getWordDuration } from '../utils/letterAudio';
import { getActionAudioDuration } from '../utils/actionAudio';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { reportMissingVoice } from '../utils/studyHelpers';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';
import { addStars, getSettings, isLetterInRange, type LetterRange } from '../utils/storage';
import { fullAlphabetFor } from '../data/gameLetters';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';

// ─── Тайминги цепочки награды (как в «Найди букву», из карт ffprobe) ──
const PRAISE_GAP_MS = 200;
const WORD_AFTER_LETTER_GAP_MS = 150;
const WORD_TAIL_GAP_MS = 200;
const WORD_TAIL_MS = 1000;
/** Пауза после конца озвучки до нового задания (клампы - простые). */
const ROUND_MIN_PAUSE_MS = 1200;
const ROUND_MAX_PAUSE_MS = 5000;
const VOICE_TAIL_BUFFER_MS = 200;
/** Букв на «листе» до отправки в печать. */
const SHEET_LETTERS = 6;
/** Подсказка: количество ошибок подряд до подсветки клавиши. */
const HINT_AFTER_WRONG = 3;

export default function TypewriterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();
  const lang = 'ru' as const;

  const fullAlphabet = useMemo(() => fullAlphabetFor(lang), [lang]);

  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [alphabet, setAlphabet] = useState<string[]>(fullAlphabet);
  const alphabetRef = useRef<string[]>(fullAlphabet);
  const [target, setTarget] = useState('');
  const [locked, setLocked] = useState(false);
  const answerLockRef = useRef(false);
  const [streak, setStreak] = useState(0);
  const [wrongStreak, setWrongStreak] = useState(0);
  const [hintOn, setHintOn] = useState(false);
  const [pressedWrong, setPressedWrong] = useState<string | null>(null);
  const [pressedRight, setPressedRight] = useState<string | null>(null);
  const [printed, setPrinted] = useState<string[]>([]);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [celebration, setCelebration] = useState<{ emoji: string; text: string } | null>(null);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });

  // Голос задания текущего раунда и цепочка награды (отменяемые).
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const rewardVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastWordIdxRef = useRef<Record<string, number>>({});

  // ─── Анимации ─────────────────────────────────────────
  // Тряска неверной клавиши (rotate-покачивание по токену pressedWrong).
  const shakeAnim = useRef(new Animated.Value(0)).current;
  // Печать буквы на ленте: пружинка появления (по токену длины массива).
  const printAnim = useRef(new Animated.Value(0)).current;
  // «Лист уезжает»: сдвиг ленты вправо с затуханием.
  const sheetSlide = useRef(new Animated.Value(0)).current;
  // Подсветка верной клавиши: мягкий пульс.
  const hintPulse = useRef(new Animated.Value(0)).current;

  const announce = useCallback((text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  /** Задание: «Найди букву» + имя (гейт prefetch внутри playVoiceSequence). */
  const speakTask = useCallback((letter: string) => {
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = playVoiceSequence([
      { kind: 'action', key: 'naidybukvu' },
      { kind: 'letter', letter },
    ]);
  }, []);

  /** Слово на букву без повтора подряд (как в «Найди букву»). */
  const pickRandomWord = useCallback((letter: string): WordEntry | null => {
    const list = letterWordsFor(lang)[letter];
    if (!list || list.length === 0) return null;
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === lastWordIdxRef.current[letter]) {
      idx = (idx + 1) % list.length;
    }
    lastWordIdxRef.current[letter] = idx;
    return list[idx];
  }, [lang]);

  const startRound = useCallback(
    (previousTarget?: string) => {
      const pool = alphabetRef.current;
      let next = pool[Math.floor(Math.random() * pool.length)];
      if (pool.length > 1) {
        while (next === previousTarget) {
          next = pool[Math.floor(Math.random() * pool.length)];
        }
      }
      setTarget(next);
      setPressedRight(null);
      setPressedWrong(null);
      setHintOn(false);
      answerLockRef.current = false;
      setLocked(false);
      speakTask(next);
    },
    [speakTask],
  );

  // Настройки (диапазон букв из родзоны) + первый раунд - один раз.
  useEffect(() => {
    let alive = true;
    (async () => {
      await refreshSoundSettings();
      const s = await getSettings();
      if (!alive) return;
      const range: LetterRange = s.letterRange;
      const filtered = fullAlphabet.filter((l) => isLetterInRange(l, range));
      const pool = filtered.length >= 4 ? filtered : fullAlphabet;
      alphabetRef.current = pool;
      setAlphabet(pool);
      setSettingsLoaded(true);
      // Первый раунд: задание молчит, пока не было тапа (гейт внутри
      // playVoiceSequence), реальный вход - pronёсся с жестом.
      startRound();
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Тряска неверной клавиши: перезапуск по факту pressedWrong.
  useEffect(() => {
    if (!pressedWrong) return;
    if (reduceMotion) return;
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -1, duration: 120, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0.5, duration: 120, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
    ]).start();
  }, [pressedWrong, reduceMotion, shakeAnim]);

  // Пульс подсказки на верной клавише.
  useEffect(() => {
    if (!hintOn || reduceMotion) {
      hintPulse.stopAnimation(() => hintPulse.setValue(0));
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintPulse, { toValue: 1, duration: 340, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(hintPulse, { toValue: 0, duration: 340, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      hintPulse.setValue(0);
    };
  }, [hintOn, reduceMotion, hintPulse]);

  const shakeRotate = shakeAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-3.5deg', '0deg', '3.5deg'],
  });

  /** Печать буквы на ленту: пружинка + «лист уезжает» на SHEET_LETTERS. */
  const printLetter = useCallback(
    (letter: string) => {
      setPrinted((prev) => {
        const next = [...prev, letter];
        if (next.length >= SHEET_LETTERS) {
          // Лист заполнен: буква уехала в «типографию» - через 700 мс лента
          // скользит вправо и начинается новый лист.
          schedule(() => {
            if (reduceMotion) {
              setPrinted([]);
              return;
            }
            Animated.timing(sheetSlide, { toValue: 1, duration: 380, useNativeDriver: true }).start(() => {
              setPrinted([]);
              sheetSlide.setValue(0);
            });
          }, 700);
        }
        return next;
      });
      if (!reduceMotion) {
        printAnim.setValue(0);
        Animated.spring(printAnim, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
      }
    },
    [reduceMotion, schedule, printAnim, sheetSlide],
  );

  const handleKey = useCallback(
    async (letter: string) => {
      if (answerLockRef.current || !settingsLoaded) return;
      if (letter === target) {
        answerLockRef.current = true;
        setLocked(true);
        setPressedRight(letter);
        setWrongStreak(0);
        setHintOn(false);
        const newStreak = streak + 1;
        setStreak(newStreak);
        announce(`Правильно, буква ${letter}`);
        playSfx('correct');
        schedule(() => playSfx('star'), 200);
        printLetter(letter);

        // Цепочка награды: похвала (лестница) → имя буквы → слово.
        const entry = pickRandomWord(letter);
        const letterMs = getLetterDuration(letter) ?? 700;
        let praiseKey: 'molodec' | 'super' | 'votetodaesheodnazvezda' = 'molodec';
        let praiseMs = 800;
        if (newStreak === 10) {
          praiseKey = 'votetodaesheodnazvezda';
          praiseMs = (getActionAudioDuration('votetodaesheodnazvezda') ?? 800) + PRAISE_GAP_MS;
        } else if (newStreak >= 3) {
          praiseKey = 'super';
          praiseMs = (getActionAudioDuration('super') ?? 800) + PRAISE_GAP_MS;
        } else {
          praiseMs = (getActionAudioDuration('molodec') ?? 800) + PRAISE_GAP_MS;
        }
        const wordDurMs = entry ? (getWordDuration(entry.word) ?? WORD_TAIL_MS) : 0;
        const chainMs = entry
          ? praiseMs + letterMs + WORD_AFTER_LETTER_GAP_MS + wordDurMs + WORD_TAIL_GAP_MS
          : praiseMs + letterMs;

        rewardVoiceRef.current?.cancel();
        rewardVoiceRef.current = playVoiceSequence([
          { kind: 'action', key: praiseKey },
          { kind: 'letter', letter },
          ...(entry ? [{ kind: 'word' as const, word: entry.word }] : []),
        ]);

        // 10-я подряд: звезда (+1 ⭐, как в «Найди букву»), баннер, конфетти.
        if (newStreak === 10) {
          void addStars(1);
          setConfettiTrigger((c) => c + 1);
          setCelebration({ emoji: '🌟', text: 'Ещё звезда!' });
          setStreak(0);
        }

        const roundDelay = Math.min(
          ROUND_MAX_PAUSE_MS,
          Math.max(ROUND_MIN_PAUSE_MS, chainMs + VOICE_TAIL_BUFFER_MS),
        );
        schedule(() => {
          setCelebration(null);
          startRound(target);
        }, roundDelay);
      } else {
        // ─── Ошибка: раунд НЕ меняется, замок не держим ───
        playSfx('wrong');
        setPressedWrong(letter);
        setStreak(0);
        cancelVoiceSequence();
        stopActionSound();
        stopLetterSound();
        stopWordSound();
        announce('Попробуй ещё');
        const ns = wrongStreak + 1;
        setWrongStreak(ns);
        if (ns >= HINT_AFTER_WRONG) {
          setHintOn(true);
          if (ns === HINT_AFTER_WRONG) playSfx('bonus');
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
          wrongTimerRef.current = null;
          setPressedWrong(null);
        }, 700);
      }
    },
    [
      settingsLoaded,
      target,
      streak,
      wrongStreak,
      announce,
      schedule,
      printLetter,
      pickRandomWord,
      startRound,
    ],
  );

  const repeatTask = useCallback(() => {
    playSfx('click');
    speakTask(target);
  }, [speakTask, target]);

  // Уход с экрана: голос, таймеры (useTimers чистится сам).
  useEffect(() => {
    return () => {
      taskVoiceRef.current?.cancel();
      rewardVoiceRef.current?.cancel();
      taskVoiceRef.current = null;
      rewardVoiceRef.current = null;
      cancelVoiceSequence();
      stopAllSounds();
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    };
  }, []);

  // ─── Геометрия клавиатуры ────────────────────────────────
  const paddingH = r.padding;
  const availW = r.width - paddingH * 2;
  const cols = availW >= 700 ? 11 : availW >= 480 ? 8 : 6;
  const keyGap = r.s(6);
  const keyW = Math.max(38, Math.floor((availW - keyGap * (cols - 1)) / cols));
  const keyH = Math.round(keyW * 0.92);
  const keyFont = Math.round(keyH * 0.52);
  const rows = useMemo(() => {
    const out: string[][] = [];
    for (let i = 0; i < alphabet.length; i += cols) {
      out.push(alphabet.slice(i, i + cols));
    }
    return out;
  }, [alphabet, cols]);

  const paperW = Math.min(availW, keyW * SHEET_LETTERS + keyGap * (SHEET_LETTERS + 1) + SIZES.paddingMd * 2);
  const paperFont = Math.round(keyH * 0.6);

  const hintScale = hintPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });

  const sheetTranslate = sheetSlide.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.round(paperW * 0.7)],
  });
  const sheetOpacity = sheetSlide.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  const printScale = printAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  });

  return (
    <ScreenBackground preset="game">
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад · 🔊 «Повторить» · музыка (как «Найди букву») */}
        <View style={[SCREEN_STYLES.topBar, styles.topBar]}>
          <BackButton />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <TouchableOpacity
              style={[styles.repeatBtn, { width: r.s(48), height: r.s(48) }]}
              onPress={repeatTask}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Повторить задание"
            >
              <Text style={{ fontSize: r.s(22) }}>🔊</Text>
            </TouchableOpacity>
          </View>
          <MusicButton hideOnPhone />
        </View>

        <View style={styles.stage}>
          {/* Бумажная лента: «отпечатанные» буквы, лист уезжает на 6-й */}
          <Animated.View
            style={[
              styles.paper,
              { width: paperW, transform: [{ translateX: sheetTranslate }], opacity: sheetOpacity },
            ]}
          >
            <View style={styles.paperRow}>
              {printed.map((l, i) => (
                <Animated.Text
                  key={`${l}-${i}`}
                  style={[
                    styles.paperLetter,
                    {
                      fontSize: paperFont,
                      color: DEEP_LETTER_COLORS[l] ?? APP_THEME.textPrimary,
                      // Последняя буква появляется пружинкой печати
                      ...(i === printed.length - 1 ? { transform: [{ scale: printScale }] } : null),
                    },
                  ]}
                >
                  {l}
                </Animated.Text>
              ))}
              {printed.length === 0 && (
                <Text style={[styles.paperHint, { fontSize: Math.round(paperFont * 0.5) }]}>
                  печатай буквы
                </Text>
              )}
            </View>
            {/* Каретка - где появится следующая буква */}
            <View style={styles.carriage} />
          </Animated.View>

          {/* Клавиатура: весь алфавит рядами */}
          <View style={[styles.keyboard, { gap: keyGap }]}>
            {rows.map((row, ri) => (
              <View key={ri} style={[styles.keyRow, { gap: keyGap }]}>
                {row.map((letter) => {
                  const isWrong = pressedWrong === letter;
                  const isRight = pressedRight === letter;
                  const isHint = hintOn && letter === target;
                  return (
                    <Animated.View
                      key={letter}
                      style={[
                        { transform: [{ rotate: isWrong ? shakeRotate : '0deg' }] },
                        isHint ? { transform: [{ scale: hintScale }] } : null,
                      ]}
                    >
                      <Pressable
                        onPress={() => void handleKey(letter)}
                        disabled={locked}
                        accessibilityRole="button"
                        accessibilityLabel={`Буква ${letter}`}
                        accessibilityState={{ disabled: locked }}
                        hitSlop={keyGap > 4 ? undefined : { top: 3, bottom: 3, left: 3, right: 3 }}
                        style={({ pressed }) => [
                          styles.key,
                          {
                            width: keyW,
                            height: keyH,
                            borderRadius: SIZES.radiusSm,
                          },
                          pressed && styles.keyPressed,
                          isRight && styles.keyRight,
                          isWrong && styles.keyWrong,
                        ]}
                      >
                        <Text style={[styles.keyLetter, { fontSize: keyFont }]}>{letter}</Text>
                      </Pressable>
                    </Animated.View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* Баннер серии (та же механика, что в «Найди букву») */}
        {celebration && (
          <View pointerEvents="none" style={styles.celebrationHost}>
            <Text style={[styles.celebrationText, { fontSize: r.s(26) }]}>
              {celebration.emoji} {celebration.text}
            </Text>
          </View>
        )}

        {/* Скрытый aria-live: анонсы для скринридера (как P2-4 в «Найди букву») */}
        <View style={styles.srOnly} accessibilityLiveRegion="polite" aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>

        {/* Конфетти на звёздной серии */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { height: 52, paddingHorizontal: SIZES.paddingSm, alignItems: 'center' },
  repeatBtn: {
    backgroundColor: APP_THEME.accentBlue,
    borderRadius: SIZES.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingLg,
    paddingHorizontal: SIZES.paddingSm,
  },
  paper: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    position: 'relative',
    ...SIZES.shadowMd,
  },
  paperRow: {
    flexDirection: 'row',
    gap: SIZES.paddingMd,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  paperLetter: { fontWeight: '900', ...textShadowStyle(0, 1, 2, APP_THEME.inkShadow) },
  paperHint: { color: APP_THEME.textSoft },
  carriage: {
    position: 'absolute',
    bottom: 2,
    left: SIZES.paddingMd,
    width: 14,
    height: 3,
    borderRadius: 2,
    backgroundColor: APP_THEME.accentRed,
  },
  keyboard: { alignItems: 'center' },
  keyRow: { flexDirection: 'row', justifyContent: 'center' },
  key: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
  keyPressed: {
    backgroundColor: APP_THEME.surfaceMuted,
    transform: [{ translateY: 2 }],
  },
  keyRight: {
    backgroundColor: APP_THEME.successBg,
    borderColor: APP_THEME.accentGreen,
  },
  keyWrong: {
    borderColor: APP_THEME.danger,
    backgroundColor: APP_THEME.surfaceLight,
  },
  keyLetter: { fontWeight: 'bold', color: APP_THEME.textPrimary },
  celebrationHost: {
    position: 'absolute',
    top: '30%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  celebrationText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
    backgroundColor: APP_THEME.accentGreen,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    borderRadius: SIZES.radiusLg,
    ...textShadowStyle(0, 1, 3, APP_THEME.overlayDeep),
  },
  srOnly: { position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 },
});
