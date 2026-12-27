import { petScene } from '../utils/petRewards';
import { petWin } from '../utils/petRewards';
/**
 * «Печатная машинка» (typewriter) - диктант по СЛОВАМ для старших
 * (5-7 лет, подготовка к школе): ребёнок «печатает» слово целиком,
 * буква за буквой, на большой клавиатуре из всего алфавита. Выбор из
 * 33 букв (в «Найди букву» - из четырёх): карта звук → буква тренируется
 * по-настоящему.
 *
 * Озвучка (решение владельца 2026-12-09) - МИНИМАЛЬНАЯ:
 * - один раз при старте раунда звучит СЛОВО-ЗАДАНИЕ (запись bukvi/words/);
 * - каждая нажатая клавиша озвучивает СВОЮ букву (запись bukvi/);
 * - подсказка озвучивается («Попробуй ещё», с 3-й подряд - «Вот эта буква»
 *   + пульс верной клавиши);
 * - «🔊 Повторить» в шапке - повтор слова-задания;
 * - празднование выполненного задания: конфетти + похвала (+1 ⭐).
 * Фраз «Найди букву…» и похвалы-лестницы после КАЖДОЙ буквы больше нет.
 *
 * Слова - пул «Найди букву» (letterWordsFor): запись слова и эмодзи есть
 * у всех; берём слова, у которых КАЖДАЯ буква есть на клавиатуре
 * (уважает настройку родзоны letterRange) и длина ≤ 7. Слово на ленте
 * НЕ показано целиком (это диктант): на бумаге эмодзи-подсказка + слоты,
 * напечатанные буквы появляются в глубоких цветах (DEEP_LETTER_COLORS).
 *
 * Авто-перехода нет (решение по остальным играм 2026-11-24): после
 * празднования - зелёная «Далее ➡», единственный путь к новому слову.
 * Ошибка: клавиша трясётся, «попробуй ещё»; с 3-й подряд - подсветка
 * правильной клавиши (полная фраза-подсказка).
 *
 * Механика монтируется prefetch-ом из меню («Читаем») - все голосовые
 * вызовы идут через гейт «первый тап» (playVoiceSequence/playLetterSound
 * проверяют hasUserGesture, правило 16).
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
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { DEEP_LETTER_COLORS } from '../utils/studyColors';
import { letterWordsFor, type WordEntry } from '../data/bubbles';
import {
  playSfx,
  refreshSoundSettings,
  playActionSound,
  playLetterSound,
  stopActionSound,
  stopLetterSound,
  stopWordSound,
} from '../utils/sounds';
import { stopAllSounds } from '../utils/audioEngine';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { reportMissingVoice } from '../utils/studyHelpers';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';
import { addStars, getSettings, isLetterInRange, type LetterRange } from '../utils/storage';
import { reportLetterAnswer } from '../utils/letterStats';
import { fullAlphabetFor } from '../data/gameLetters';
import BackButton from '../components/BackButton';
import FlowButton from '../components/common/FlowButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import SideAdBanners from '../components/ads/SideAdBanners';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';

/** Максимальная длина слова-задания (слоты должны влезать в ленту). */
const WORD_MAX_LEN = 7;
/** Минимальный пул слов; меньше - расширяем до всего алфавита. */
const WORD_POOL_MIN = 5;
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
  const answerLockRef = useRef(false);
  const [locked, setLocked] = useState(false);
  const [word, setWord] = useState<WordEntry | null>(null);
  const wordRef = useRef<WordEntry | null>(null);
  /** Сколько букв слова уже напечатано (следующая цель - word[idx]). */
  const [typedCount, setTypedCount] = useState(0);
  const typedCountRef = useRef(0);
  const [phase, setPhase] = useState<'typing' | 'won'>('typing');
  const [wrongStreak, setWrongStreak] = useState(0);
  const [hintOn, setHintOn] = useState(false);
  const [pressedWrong, setPressedWrong] = useState<string | null>(null);
  const [pressedRight, setPressedRight] = useState<string | null>(null);
  const [hoveredLetter, setHoveredLetter] = useState<string | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [celebration, setCelebration] = useState<{ emoji: string; text: string } | null>(null);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });

  // Голос задания (слово) и похвалы (отменяемые), таймер тряска-сброса.
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const rewardVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastWordRef = useRef<string>('');
  // Пул слов для колбэков: ref читается и при первом раунде (стейт
  // обновлялся бы асинхронно позже старта раунда).
  const wordPoolRef = useRef<WordEntry[]>([]);

  // ─── Анимации ─────────────────────────────────────────
  // Тряска неверной клавиши (rotate-покачивание по токену pressedWrong).
  const shakeAnim = useRef(new Animated.Value(0)).current;
  // Печать буквы на ленте: пружинка появления.
  const printAnim = useRef(new Animated.Value(0)).current;
  // «Лист уезжает»: сдвиг ленты вправо с затуханием (после «Далее»).
  const sheetSlide = useRef(new Animated.Value(0)).current;
  // Подсветка верной клавиши: мягкий пульс.
  const hintPulse = useRef(new Animated.Value(0)).current;

  const announce = useCallback((text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  /**
   * Слово-задание: звучит ОДИН раз при старте раунда (и по «Повторить»).
   * Гейт prefetch-монтирования - внутри playVoiceSequence (правило 16).
   */
  const speakTask = useCallback((taskWord: string) => {
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = playVoiceSequence([{ kind: 'word', word: taskWord }]);
  }, []);

  /**
   * Пул слов-диктантов: пул «Найди букву» (записи слов + эмодзи есть у
   * всех), остаются слова, у которых каждая буква есть на клавиатуре
   * (диапазон родзоны) и длина ≤ 7. Мало слов - расширяем до всего
   * алфавита (клавиатура всё равно показывает полный набор).
   */
  const buildWordPool = useCallback((letters: string[]): WordEntry[] => {
    const byLetter = letterWordsFor(lang);
    const seen = new Set<string>();
    const pool: WordEntry[] = [];
    for (const entry of letters.flatMap((l) => byLetter[l] ?? [])) {
      const taskWord = entry.word.toUpperCase();
      if (seen.has(taskWord)) continue;
      const lettersOfWord = taskWord.split('');
      if (lettersOfWord.length > WORD_MAX_LEN) continue;
      if (!lettersOfWord.every((ch) => alphabetRef.current.includes(ch))) continue;
      seen.add(taskWord);
      pool.push(entry);
    }
    return pool;
  }, [lang]);

  const pickWord = useCallback((): WordEntry | null => {
    const pool = wordPoolRef.current;
    if (pool.length === 0) return null;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1) {
      while (pool[idx].word === lastWordRef.current) {
        idx = (idx + 1) % pool.length;
      }
    }
    return pool[idx];
  }, []);

  const startRound = useCallback(() => {
    const next = pickWord();
    if (!next) return;
    lastWordRef.current = next.word;
    wordRef.current = next;
    typedCountRef.current = 0;
    setWord(next);
    setTypedCount(0);
    setPressedRight(null);
    setPressedWrong(null);
    setHintOn(false);
    setWrongStreak(0);
    setPhase('typing');
    setCelebration(null);
    answerLockRef.current = false;
    setLocked(false);
    speakTask(next.word);
  }, [pickWord, speakTask]);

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
      // Пул слов: сначала по диапазону; совсем мало - по всему алфавиту.
      let words = buildWordPool(pool);
      if (words.length < WORD_POOL_MIN) words = buildWordPool(fullAlphabet);
      if (!alive) return;
      wordPoolRef.current = words;
      setSettingsLoaded(true);
      // Первый раунд: слово-задание молчит, пока не было тапа (гейт внутри
      // playVoiceSequence), реальный вход произносится с жестом.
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

  /** Печать буквы на ленту: пружинка появления. */
  const printLetter = useCallback(() => {
    typedCountRef.current += 1;
    setTypedCount(typedCountRef.current);
    if (!reduceMotion) {
      printAnim.setValue(0);
      Animated.spring(printAnim, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
    }
  }, [reduceMotion, printAnim]);

  /** Празднование выполненного задания: конфетти + похвала + звезда. */
  const celebrate = useCallback(() => {
    setPhase('won');
    setLocked(true);
    answerLockRef.current = true;
    setHintOn(false);
    setPressedRight(null);
    setPressedWrong(null);
    setConfettiTrigger((c) => c + 1);
    setCelebration({ emoji: '🎉', text: 'Молодец! Слово напечатано!' });
    announce('Слово напечатано!');
    schedule(() => playSfx('star'), 200);
    petScene('typewriter', wordRef.current?.word ?? '');
    petWin('typewriter', 'words');
    void addStars(1);
    // Похвала - записью (канал action; гейт не нужен - это ответ на тапы).
    rewardVoiceRef.current?.cancel();
    rewardVoiceRef.current = playVoiceSequence([{ kind: 'action', key: 'molodec' }]);
  }, [announce, schedule]);

  const handleKey = useCallback(
    (letter: string) => {
      if (answerLockRef.current || !settingsLoaded) return;
      const taskWord = wordRef.current;
      if (!taskWord) return;
      const targetLetter = taskWord.word.toUpperCase()[typedCountRef.current];

      // Озвучка нажатой клавиши - ВСЕГДА (решение владельца): клавиша
      // говорит своё имя. Канал letter: быстрые тапы - «слышна последняя».
      void playLetterSound(letter).then((played) => {
        if (!played) reportMissingVoice('letter', letter);
      });

      if (letter === targetLetter) {
        setPressedRight(letter);
        setWrongStreak(0);
        setHintOn(false);
        announce(`Правильно, буква ${letter}`);
        playSfx('correct');
        // Отчёт родителю: буква напечатана верно
        void reportLetterAnswer(letter, true);
        printLetter();

        // Слово дописано - празднование (без авто-перехода: «Далее ➡»).
        if (typedCountRef.current >= taskWord.word.toUpperCase().length) {
          celebrate();
        }
      } else {
        // ─── Ошибка: позиция НЕ меняется, замок не держим ───
        playSfx('wrong');
        // Отчёт родителю: нужную букву напечатать не удалось
        void reportLetterAnswer(targetLetter, false);
        setPressedWrong(letter);
        setHintOn(false);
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
      wrongStreak,
      announce,
      printLetter,
      celebrate,
    ],
  );

  const repeatTask = useCallback(() => {
    playSfx('click');
    const taskWord = wordRef.current;
    if (taskWord) speakTask(taskWord.word);
  }, [speakTask]);

  /** «Далее ➡»: лента уезжает (лист ушёл в печать) - новое слово. */
  const handleNext = useCallback(() => {
    playSfx('click');
    if (reduceMotion) {
      startRound();
      return;
    }
    Animated.timing(sheetSlide, { toValue: 1, duration: 380, useNativeDriver: true }).start(() => {
      sheetSlide.setValue(0);
      startRound();
    });
  }, [reduceMotion, startRound, sheetSlide]);

  // Уход с экрана: голос, таймеры (useTimers чистится сам).
  useEffect(() => {
    return () => {
      taskVoiceRef.current?.cancel();
      rewardVoiceRef.current?.cancel();
      taskVoiceRef.current = null;
      rewardVoiceRef.current = null;
      cancelVoiceSequence();
      stopAllSounds();
      stopActionSound();
      stopLetterSound();
      stopWordSound();
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    };
  }, []);

  // ─── Геометрия клавиатуры ────────────────────────────────
  const paddingH = r.padding;
  // Keep the game centered and leave genuine side gutters for ads on wide
  // desktop screens. The keyboard uses this same measured content width.
  const contentW = Math.max(0, Math.min(r.width - paddingH * 2, 1100));
  const availW = Math.max(0, contentW - SIZES.paddingSm * 2);
  const compactLandscape = r.isMobilePhone && r.isLandscape;
  const compactPortrait = r.isMobilePhone && r.isPortrait && availW < 340;
  // A phone in landscape gets 11 columns (3 rows instead of 5-6), freeing
  // vertical space for the paper and the completion controls. On a narrow
  // portrait phone, 5 columns keep each key close to the 44px child-friendly
  // tap target; the taller viewport has room for the extra row.
  const cols = compactLandscape ? 11 : compactPortrait ? 5 : availW >= 700 ? 11 : availW >= 480 ? 8 : 6;
  const keyGap = compactLandscape
    ? Math.max(3, r.s(5))
    : compactPortrait
      ? Math.max(3, r.s(4))
      : r.s(6);
  const keyW = Math.max(38, Math.floor((availW - keyGap * (cols - 1)) / cols));
  const keyH = compactLandscape
    ? Math.max(40, Math.min(Math.round(keyW * 0.92), r.s(42)))
    : Math.max(44, Math.round(keyW * 0.92));
  const keyFont = Math.round(keyH * 0.52);
  const rows = useMemo(() => {
    const out: string[][] = [];
    for (let i = 0; i < alphabet.length; i += cols) {
      out.push(alphabet.slice(i, i + cols));
    }
    return out;
  }, [alphabet, cols]);

  const wordLetters = useMemo(
    () => (word ? word.word.toUpperCase().split('') : []),
    [word],
  );
  const paperW = wordLetters.length
    ? Math.min(availW, keyW * wordLetters.length + keyGap * (wordLetters.length + 1) + SIZES.paddingMd * 2 + r.s(44))
    : Math.min(availW, r.s(280));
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
        {/* Шапка: назад · 🔊 «Повторить слово» · музыка */}
        <View style={[SCREEN_STYLES.topBar, styles.topBar]}>
          <BackButton />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <FlowButton
              title="🔊"
              onPress={repeatTask}
              accessibilityLabel="Повторить слово"
              variant="outline"
              flowColors={APP_THEME.LETTER_FLOW_WARM}
              style={{ width: Math.max(44, r.s(48)), height: Math.max(44, r.s(48)) }}
              pillStyle={{
                width: Math.max(44, r.s(48)),
                height: Math.max(44, r.s(48)),
                minHeight: Math.max(44, r.s(48)),
                paddingHorizontal: 0,
                paddingVertical: 0,
                borderRadius: SIZES.radiusRound,
              }}
              textStyle={{ fontSize: r.s(22) }}
            />
          </View>
          <MusicButton hideOnPhone />
        </View>

        <View
          style={[
            styles.stage,
            {
              width: contentW,
              gap: compactLandscape ? r.s(6) : compactPortrait ? SIZES.paddingSm : SIZES.paddingMd,
            },
          ]}
        >
          {/* Бумажная лента: эмодзи-подсказка + слоты слова. Слово целиком
              НЕ показано (это диктант): напечатанные буквы проявляются. */}
          <Animated.View
            style={[
              styles.paper,
              { width: paperW, transform: [{ translateX: sheetTranslate }], opacity: sheetOpacity },
            ]}
            accessibilityLabel={`Напечатано ${typedCount} из ${wordLetters.length}`}
          >
            {word && (
              <Text style={[styles.paperEmoji, { fontSize: Math.round(paperFont * 0.9) }]} aria-hidden>
                {word.emoji}
              </Text>
            )}
            <View style={[styles.paperRow, { gap: keyGap }]}>
              {wordLetters.map((l, i) => (
                i < typedCount ? (
                  <Animated.Text
                    key={`${l}-${i}`}
                    style={[
                      styles.paperLetter,
                      {
                        fontSize: paperFont,
                        color: DEEP_LETTER_COLORS[l] ?? APP_THEME.textPrimary,
                        // Последняя буква появляется пружинкой печати
                        ...(i === typedCount - 1 ? { transform: [{ scale: printScale }] } : null),
                      },
                    ]}
                  >
                    {l}
                  </Animated.Text>
                ) : (
                  <Text key={`slot-${i}`} style={[styles.paperSlot, { fontSize: paperFont }]}>
                    {'_'}
                  </Text>
                )
              ))}
              {wordLetters.length === 0 && (
                <Text style={[styles.paperHint, { fontSize: Math.round(paperFont * 0.5) }]}>
                  печатай слово
                </Text>
              )}
            </View>
            {/* Каретка - где появится следующая буква */}
            <View style={styles.carriage} />
          </Animated.View>

          {/* Победа занимает место в потоке, не перекрывает напечатанное слово. */}
          {phase === 'won' && celebration && (
            <View
              style={[
                styles.winControls,
                r.isLandscape && styles.winControlsLandscape,
                compactPortrait && styles.winControlsCompact,
              ]}
            >
              <LinearGradient
                colors={APP_THEME.LETTER_FLOW}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.celebrationChip, r.isLandscape && styles.celebrationChipLandscape]}
              >
                <Text
                  style={[styles.celebrationText, { fontSize: r.s(r.isSmall ? 16 : 18) }]}
                  numberOfLines={r.isLandscape ? 1 : 2}
                >
                  {celebration.emoji} {celebration.text}
                </Text>
              </LinearGradient>
              <FlowButton
                title="Далее ➡"
                onPress={handleNext}
                reduceMotion={reduceMotion}
                accessibilityLabel="Дальше - новое слово"
                pillStyle={{
                  minHeight: Math.max(44, r.s(48)),
                  paddingHorizontal: r.s(20),
                  paddingVertical: r.s(8),
                  borderRadius: SIZES.radiusRound,
                }}
                textStyle={{ fontSize: r.s(18) }}
              />
            </View>
          )}

          {/* Клавиатура: весь алфавит рядами */}
          <View style={[styles.keyboard, { gap: keyGap }]}>
            {rows.map((row, ri) => (
              <View key={ri} style={[styles.keyRow, { gap: keyGap }]}>
                {row.map((letter) => {
                  const targetLetter = wordLetters[typedCount];
                  const isWrong = pressedWrong === letter;
                  const isRight = pressedRight === letter;
                  const isHint = phase === 'typing' && hintOn && letter === targetLetter;
                  return (
                    <Animated.View
                      key={letter}
                      style={[
                        { transform: [{ rotate: isWrong ? shakeRotate : '0deg' }] },
                        isHint ? { transform: [{ scale: hintScale }] } : null,
                      ]}
                    >
                      <Pressable
                        onPress={() => handleKey(letter)}
                        disabled={locked}
                        accessibilityRole="button"
                        accessibilityLabel={`Буква ${letter}`}
                        accessibilityState={{ disabled: locked }}
                        onHoverIn={() => setHoveredLetter(letter)}
                        onHoverOut={() => setHoveredLetter((current) => current === letter ? null : current)}
                        hitSlop={keyGap > 4 ? undefined : { top: 3, bottom: 3, left: 3, right: 3 }}
                        style={({ pressed }) => [
                          styles.key,
                          {
                            width: keyW,
                            height: keyH,
                            borderRadius: SIZES.radiusSm,
                            borderColor: DEEP_LETTER_COLORS[letter] ?? APP_THEME.borderWarm,
                          },
                          pressed && styles.keyPressed,
                          hoveredLetter === letter && !locked && !pressed && styles.keyHovered,
                          isRight && styles.keyRight,
                          isWrong && styles.keyWrong,
                        ]}
                      >
                        {hoveredLetter === letter && !locked && (
                          <LinearGradient
                            pointerEvents="none"
                            colors={APP_THEME.LETTER_FLOW}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={StyleSheet.absoluteFill}
                          />
                        )}
                        <Text
                          style={[
                            styles.keyLetter,
                            {
                              fontSize: keyFont,
                              color: hoveredLetter === letter && !locked
                                ? APP_THEME.textOnLetter
                                : DEEP_LETTER_COLORS[letter] ?? APP_THEME.textPrimary,
                            },
                          ]}
                        >
                          {letter}
                        </Text>
                      </Pressable>
                    </Animated.View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* 240×600 РСЯ только в свободных боковых полях широкого экрана.
            sideBannersFit гарантирует зазор от клавиатуры и от краёв. */}
        <SideAdBanners side="left" contentWidth={contentW} blockId={RSY_SIDE_ID} />
        <SideAdBanners side="right" contentWidth={contentW} blockId={RSY_SIDE_ID} />

        {/* Скрытый aria-live: анонсы для скринридера */}
        <View style={styles.srOnly} accessibilityLiveRegion="polite" aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>

        {/* Конфетти выполненного задания */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { height: 52, paddingHorizontal: SIZES.paddingSm, alignItems: 'center' },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingSm,
    alignSelf: 'center',
  },
  paper: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    minHeight: 44 + SIZES.paddingSm * 2,
    ...SIZES.shadowMd,
  },
  paperEmoji: { /* размер инлайном */ },
  paperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    flexShrink: 1,
  },
  paperLetter: { fontWeight: '900', ...textShadowStyle(0, 1, 2, APP_THEME.inkShadow) },
  paperSlot: { fontWeight: '900', color: APP_THEME.borderWarm },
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
  winControls: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  winControlsCompact: { gap: SIZES.paddingXs },
  winControlsLandscape: { flexDirection: 'row' },
  celebrationChip: {
    maxWidth: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
    borderRadius: SIZES.radiusRound,
    ...SIZES.shadowSm,
  },
  celebrationChipLandscape: { flex: 1, minWidth: 0 },
  keyboard: { alignItems: 'center' },
  keyRow: { flexDirection: 'row', justifyContent: 'center' },
  key: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
  keyPressed: {
    backgroundColor: APP_THEME.surfaceMuted,
    transform: [{ translateY: 2 }],
  },
  keyHovered: {
    borderColor: APP_THEME.accentBlueDark,
    transform: [{ translateY: -1 }],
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
  celebrationText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnLetter,
    textAlign: 'center',
  },
  srOnly: { position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 },
});
