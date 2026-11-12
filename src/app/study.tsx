import { Speech } from '../utils/speech';
import AdBanner from '../components/AdBanner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useVideoPlayer } from 'expo-video';
import VideoWithPoster from '../components/video/VideoWithPoster';
import { posterForLetter, EVENT_POSTERS } from '../utils/videoPosters';
import { useResponsive } from '../utils/responsive';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { playSfx, refreshSoundSettings, stopLetterSound, stopWordSound, playActionSound, stopActionSound, stopRhymeSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME } from '../utils/theme';
import { useReduceMotion } from '../utils/motion';
import { DARK_LETTER_COLORS, LETTER_COLORS } from '../utils/studyColors';
import { playSparkNote, SPARK_NOTES } from '../utils/sparkSound';
import { useTimers } from '../hooks/useTimers';
import { useStudyProgress } from '../hooks/useStudyProgress';
import { useLetterSpeech } from '../hooks/useLetterSpeech';
import { useVideoFlip } from '../hooks/useVideoFlip';
import { useRhymeModal } from '../hooks/useRhymeModal';
import { useStudyGrid, VOWEL_SET } from '../hooks/useStudyGrid';
import { MIN_TAP, reportMissingVoice, saveJson } from '../utils/studyHelpers';
import { ALPHABET, LETTER_VARIANTS, VIDEO_MAP } from '../data/alphabet';
import LetterCell from '../components/study/LetterCell';
import DisplayCard, { type DisplayCardHandle } from '../components/study/DisplayCard';
import FilterBar from '../components/study/FilterBar';
import RhymeModal from '../components/study/RhymeModal';
import ExpandedVideo from '../components/study/ExpandedVideo';
import FirstUseHint from '../components/study/FirstUseHint';
import Confetti from '../components/study/Confetti';
import type { BoxLayout, SparkState } from '../components/study/types';

import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  Animated as RNAnimated,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const SPARKS_COUNT = 6;
const HINT_KEY = '@alphabet_hints_shown';
const HINT_LETTER_DELAY = 600;
const HINT_DURATION = 3500;
const HINT_HALF = 24;
const HINT_OFFSET = 64;
// Приветственное видео-иконка (кружок в левом верхнем углу)
const WELCOME_VIDEO = require('../../assets/images/events/hello-video.mp4');

type HintFlags = { letter: boolean };
type Pos = { left: number; top: number };

function measure(node: View | null): Promise<BoxLayout | null> {
  return new Promise((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

export default function StudyScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();

  const {
    filterType,
    changeFilter,
    setGridPage,
    paginateGrid,
    gridPageCount,
    safeGridPage,
    pagedAlphabet,
    filterBarRef,
    controlsRef,
    handleFilterBarLayout,
    handleControlsLayout,
    handleGridBoxLayout,
    topBarH,
    headerPadBottom,
    compactControls,
    paddingH,
    paddingV,
    contentMaxW,
    gap,
    cardRatio,
    gridRatio,
    gapBetweenCols,
    bannerHeight,
    cardColW,
    cardFixedH,
    cardSizes,
    lettersPerRow,
    cellWidth,
    cellHeight,
    cellFont,
    cellRadius,
    hitSlop,
    sparkSize,
    sparkTravel,
  } = useStudyGrid(r);

  const expandedSize = Math.min(r.width, r.height) * 0.72;
  const expandedRadius = r.s(24);
  const closeBtnSize = r.s(48);

  // ─── СОСТОЯНИЕ ────────────────────────────────────────
  const rootRef = useRef<View>(null);
  const cardRef = useRef<DisplayCardHandle>(null);
  // DisplayCard.cycle не идемпотентен: второй вызов во время анимации
  // перезапускает те же Animated.Value, оба колбэка срабатывают и слово
  // озвучивается дважды. Гард живёт здесь, компонент не трогаем.
  const cardBusyRef = useRef(false);
  // P2-2 (2026-11-12): очередь тапов по карточке макс 1 (см. у handleVariantPress)
  const pendingVariantTapRef = useRef(false);
  const cardWrapRef = useRef<View>(null);
  const gridRef = useRef<View>(null);
  const cellNodesRef = useRef(new Map<string, View | null>());
  const cellLayoutsRef = useRef(new Map<string, BoxLayout>());
  const hintsRef = useRef<HintFlags>({ letter: false });

  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const activeLetterRef = useRef<string | null>(null);
  const { studied, markStudied } = useStudyProgress();
  const {
    wordText,
    wordKey,
    showLetterWord,
    showVariantWord,
    cancelPending: cancelPendingWordSpeak,
  } = useLetterSpeech(schedule);

  const [variantIndices, setVariantIndices] = useState<Record<string, number>>({});
  const variantIndicesRef = useRef<Record<string, number>>({});

  const {
    isPendingVideo,
    playingLetter,
    expandedLetter,
    flipValues,
    cellPlayer,
    expandedPlayer,
    expandedSource,
    flipToLetter,
    handleExpandVideo,
    closeExpanded,
    resumePendingVideo,
    pauseVideos,
  } = useVideoFlip(reduceMotion);

  const {
    showRhymeModal,
    rhymeLetter,
    currentRhyme,
    activeLine,
    isRhymePlaying,
    playRhyme,
    closeRhyme,
    clearRhymeTimers,
  } = useRhymeModal();

  const [hintsLoaded, setHintsLoaded] = useState(false);
  const [letterHint, setLetterHint] = useState<Pos | null>(null);
  const [letterHintVisible, setLetterHintVisible] = useState(false);
  // Размер экрана на момент замера подсказки: после поворота/ресайза координаты
  // (measureInWindow) устаревают, и 👇 висел бы не над тем элементом.
  const [hintScreen, setHintScreen] = useState({ w: 0, h: 0 });

  const [bgGlowColor, setBgGlowColor] = useState<string>(APP_THEME.accentBlue);
  const bgGlow = useSharedValue(0); // 0..1

  const bgGlowStyle = useAnimatedStyle(() => ({
    opacity: bgGlow.value * 0.22, // interpolate [0,1]→[0, 0.22]
  }));

  const [confettiKey, setConfettiKey] = useState(0);

  // ─── ПРИВЕТСТВЕННОЕ ВИДЕО ──────────────────────────────
  const [welcomeVisible, setWelcomeVisible] = useState(true);
  const welcomeOpacity = useSharedValue(0);
  const welcomeScale = useSharedValue(0.8);
  const welcomeHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sparks = useMemo<SparkState[]>(
    () =>
      Array.from({ length: SPARKS_COUNT }, () => ({
        progress: new RNAnimated.Value(0),
        angle: 0,
      })),
    [],
  );

  // ─── ВИДЕО ────────────────────────────────────────────
  // reduceMotion: декоративное welcome-видео не монтируется (как wink в trace-letter) —
  // постер и«дыры» здесь не нужны: кружок просто не рисуется
  const showWelcomeVideo = welcomeVisible && !reduceMotion;
  const welcomePlayer = useVideoPlayer(showWelcomeVideo ? WELCOME_VIDEO : null, (p) => {
    p.loop = true;
    p.muted = true;
  });

  // useVideoPlayer пересоздаёт плеер при смене источника (новый объект на каждую
  // видео-букву и на скрытие welcome). Если держать плееры в deps useFocusEffect,
  // его cleanup срабатывает на каждом таком пересоздании — а cleanup глушит речь
  // (Speech.stop()), и озвучка буквы обрывалась через кадр после тапа.
  // Поэтому доступ к плееру из focus-эффекта — только через ref.
  const welcomePlayerRef = useRef(welcomePlayer);
  welcomePlayerRef.current = welcomePlayer;

  // Автоскрытие приветственного видео
  const hideWelcome = useCallback(() => {
    setWelcomeVisible((prev) => {
      if (!prev) return prev;
      if (welcomeHideTimerRef.current) {
        clearTimeout(welcomeHideTimerRef.current);
        welcomeHideTimerRef.current = null;
      }
      try {
        welcomePlayer?.pause();
      } catch {}
      return false;
    });
  }, [welcomePlayer]);

  // Анимация приветственного видео: появление через 300мс, автоскрытие через 6с
  useEffect(() => {
    if (!welcomeVisible) return;

    if (reduceMotion) {
      // Без анимации — сразу показываем
      welcomeOpacity.value = 1;
      welcomeScale.value = 1;
    } else {
      welcomeOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
      welcomeScale.value = withDelay(
        300,
        withSpring(1, { damping: 12, stiffness: 140 }),
      );
    }

    const timer = setTimeout(() => {
      hideWelcome();
    }, 6300); // 300ms задержка + 6000ms показ

    welcomeHideTimerRef.current = timer;
    return () => clearTimeout(timer);
  }, [welcomeVisible, hideWelcome, welcomeOpacity, welcomeScale, reduceMotion]);

  const welcomeAnimStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
    transform: [{ scale: welcomeScale.value }],
  }));

  // useVideoPlayer только создаёт плеер — автоплея нет, и без play() в кружке
  // висел статичный первый кадр ролика.
  useEffect(() => {
    if (!welcomeVisible || !welcomePlayer) return;
    const t = setTimeout(() => {
      try {
        welcomePlayer.play();
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [welcomeVisible, welcomePlayer]);

  // ─── ЗАГРУЗКА ПОДСКАЗОК ───────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HINT_KEY);
        if (raw) hintsRef.current = { ...hintsRef.current, ...JSON.parse(raw) };
      } catch {}
      setHintsLoaded(true);
    })();
  }, []);

  // ─── ФОКУС И УХОД С ЭКРАНА ────────────────────────────
  useFocusEffect(
    useCallback(() => {
      // Tier 2: прогрев mp3 слов/стихов этого экрана (не блокирует рендер).
      preloadForRoute('study');
      refreshSoundSettings();
      // видео-буква оставалась замершим кадром.
      resumePendingVideo();
      // Cleanup скрывает приветствие при уходе — значит, при возврате его надо
      // показать заново вместе с анимацией появления.
      setWelcomeVisible(true);
      welcomeOpacity.value = 0;
      welcomeScale.value = 0.8;
      return () => {
        Speech.stop();
        cancelPendingWordSpeak();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        stopRhymeSound();
        clearRhymeTimers();
        pauseVideos();
        try {
          welcomePlayerRef.current?.pause();
        } catch {}
        bgGlow.value = withTiming(0, { duration: 300 });
        // Сбрасываем приветственное видео, чтобы при возврате оно показалось заново
        setWelcomeVisible(false);
        if (welcomeHideTimerRef.current) {
          clearTimeout(welcomeHideTimerRef.current);
          welcomeHideTimerRef.current = null;
        }
      };
    }, [bgGlow, cancelPendingWordSpeak, clearRhymeTimers, pauseVideos, resumePendingVideo, welcomeOpacity, welcomeScale]),
  );

  const updateBgGlow = useCallback(
    (letter: string) => {
      setBgGlowColor(LETTER_COLORS[letter] ?? APP_THEME.accentBlue);
      bgGlow.value = withTiming(1, { duration: 450, easing: Easing.out(Easing.quad) });
    },
    [bgGlow],
  );

  const presentLetter = useCallback(
    (letter: string, variantIdx: number) => {
      updateBgGlow(letter);
      showLetterWord(letter, variantIdx);
    },
    [updateBgGlow, showLetterWord],
  );

  const setVariantIdx = useCallback((letter: string, idx: number) => {
    variantIndicesRef.current = { ...variantIndicesRef.current, [letter]: idx };
    setVariantIndices(variantIndicesRef.current);
  }, []);

  // ─── ЗВЕЗДА И ПРОГРЕСС ────────────────────────────────
  // (полоса «Изучено N/33» и её полёт звезды/пульс убраны 2026-11-11)

  const celebrate = useCallback(() => {
    playSfx('win');
    setConfettiKey((k) => k + 1);
    cancelPendingWordSpeak();
    stopActionSound();
    void playActionSound('uratyviuchilvsebukvu').then((played) => {
      if (!played) reportMissingVoice('action', 'uratyviuchilvsebukvu');
    });
  }, [cancelPendingWordSpeak]);

  // ─── ИСКРЫ ────────────────────────────────────────────
  // P2-7 (2026-11-12): ноты искр — не чаще раза в 350 мс: при быстрых тапах
  // по букве поток «нота ×6 каждые 25 мс» сливался в кашу поверх речи.
  // Визуал искр не тронут — рисуется на каждый тап, троттлится только звук.
  const lastSparkAtRef = useRef(0);
  const fireSparks = useCallback(() => {
    const now = Date.now();
    const playNotes = now - lastSparkAtRef.current >= 350;
    if (playNotes) lastSparkAtRef.current = now;
    sparks.forEach((spark, i) => {
      spark.angle = (i / SPARKS_COUNT) * Math.PI * 2;
      spark.progress.setValue(0);
    });
    sparks.forEach((spark, i) => {
      schedule(() => {
        if (playNotes) playSparkNote(SPARK_NOTES[i % SPARK_NOTES.length]);
        if (reduceMotion) return;
        RNAnimated.timing(spark.progress, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }, i * 25);
    });
  }, [sparks, schedule, reduceMotion]);

  // ─── ПОДСКАЗКА НА БУКВУ ───────────────────────────────
  const showLetterHintOnce = useCallback(
    (letter: string) => {
      if (!hintsLoaded || hintsRef.current.letter) return;
      const layout = cellLayoutsRef.current.get(letter);
      if (!layout) return;
      (async () => {
        const [root, grid] = await Promise.all([
          measure(rootRef.current),
          measure(gridRef.current),
        ]);
        if (!root || !grid || hintsRef.current.letter) return;
        hintsRef.current = { ...hintsRef.current, letter: true };
        saveJson(HINT_KEY, hintsRef.current);
        setLetterHint({
          left: grid.x - root.x + layout.x + layout.width / 2 - HINT_HALF,
          top: grid.y - root.y + layout.y - HINT_OFFSET,
        });
        setHintScreen({ w: r.width, h: r.height });
        setLetterHintVisible(true);
        schedule(() => setLetterHintVisible(false), HINT_DURATION);
      })();
    },
    [schedule, hintsLoaded, r.width, r.height],
  );

  // ─── ОБРАБОТЧИКИ ──────────────────────────────────────
  const handleLetterPress = useCallback(
    (letter: string) => {
      hideWelcome();
      const hasVideo = !!VIDEO_MAP[letter];

      if (hasVideo && isPendingVideo(letter)) {
        playSfx('click');
        handleExpandVideo(letter);
        return;
      }

      playSfx('click');
      activeLetterRef.current = letter;
      setActiveLetter(letter);
      // P2-2: отложенный тап по карточке не должен «переехать» на новую букву
      pendingVariantTapRef.current = false;
      presentLetter(letter, variantIndicesRef.current[letter] ?? 0);
      cardRef.current?.flash();
      fireSparks();

      const nextStudied = markStudied(letter);
      if (nextStudied) {
        if (nextStudied.size === ALPHABET.length) schedule(celebrate, 900);
      }

      flipToLetter(letter, hasVideo);
      if (hasVideo) {
        schedule(() => {
          if (isPendingVideo(letter)) showLetterHintOnce(letter);
        }, HINT_LETTER_DELAY);
      }
    },
    [
      presentLetter,
      fireSparks,
      markStudied,
      schedule,
      celebrate,
      flipToLetter,
      handleExpandVideo,
      isPendingVideo,
      showLetterHintOnce,
      hideWelcome,
    ],
  );

  const handleRepeatWord = useCallback(() => {
    hideWelcome();
    const letter = activeLetterRef.current;
    if (!letter) return;
    playSfx('click');
    showLetterWord(letter, variantIndicesRef.current[letter] ?? 0);
  }, [showLetterWord, hideWelcome]);

  // ─── СМЕНА ВАРИАНТА (P2-2, 2026-11-12) ────────────────
  // Тап по карточке во время анимации не теряется, а становится ОДНИМ
  // отложенным переходом: 3 быстрых тапа → 2 перехода (не 1, как раньше;
  // не 3 — очередь макс 1). DisplayCard.cycle не идемпотентен (перезапуск
  // тех же Animated.Value даёт двойной колбэк), поэтому отложенный переход
  // стартует по страховочному таймеру цикла (700 мс), когда анимации
  // уже успокоились, — не сразу в onDone.
  const variantCycleIdRef = useRef(0);
  const variantCycleRef = useRef<() => void>(() => {});

  const handleVariantPress = useCallback(() => {
    hideWelcome();
    const letter = activeLetterRef.current;
    if (!letter) return;
    const variants = LETTER_VARIANTS[letter] ?? [];
    if (variants.length <= 1) return;
    if (cardBusyRef.current) {
      // Очередь макс 1: повторный тап только ставит флаг
      pendingVariantTapRef.current = true;
      return;
    }
    variantCycleRef.current();
  }, [hideWelcome]);

  // Выполняет один цикл смены варианта (busy-проверки уже пройдены).
  // Держится в ref: onDone → отложенный тап → новый цикл образует цикл
  // в зависимостях useCallback.
  variantCycleRef.current = () => {
    const letter = activeLetterRef.current;
    if (!letter) return;
    const variants = LETTER_VARIANTS[letter] ?? [];
    if (variants.length <= 1) return;

    playSfx('click');
    const next = ((variantIndicesRef.current[letter] ?? 0) + 1) % variants.length;
    const cycleId = ++variantCycleIdRef.current;

    cardBusyRef.current = true;
    // 220 мс «уход» + 280 мс «приход». Страховка на случай, если onDone
    // не придёт (анимация прервана) — карточка не должна залипнуть. Здесь же
    // выполняется отложенный тап (P2-2), если он накопился. Token не даёт
    // страховке прошлого цикла сбить busy уже начавшегося следующего
    // (отложенный тап мог стартовать новый цикл между onDone и таймером).
    schedule(() => {
      if (variantCycleIdRef.current !== cycleId) return;
      cardBusyRef.current = false;
      if (pendingVariantTapRef.current && !cardBusyRef.current) {
        pendingVariantTapRef.current = false;
        variantCycleRef.current();
      }
    }, 700);

    cardRef.current?.cycle(
      () => setVariantIdx(letter, next),
      () => {
        if (variantCycleIdRef.current !== cycleId) return;
        cardBusyRef.current = false;
        if (activeLetterRef.current !== letter) return;
        showVariantWord(letter, next);
        bgGlow.value = 0.7; // мгновенная установка
        bgGlow.value = withTiming(1, { duration: 400 }); // плавный переход 0.7→1
      },
    );
  };

  // ─── РЕГИСТРАЦИЯ ЯЧЕЕК И РАСКЛАДКА ────────────────────
  const registerCell = useCallback((letter: string, node: View | null) => {
    if (node) cellNodesRef.current.set(letter, node);
    else cellNodesRef.current.delete(letter);
  }, []);

  const handleCellLayout = useCallback((letter: string, layout: BoxLayout) => {
    cellLayoutsRef.current.set(letter, layout);
  }, []);

  // Проп onLayout у DisplayCard обязательный; замеры карточки не нужны.
  const handleCardLayout = useCallback(() => {}, []);

  const activeVariants = activeLetter ? LETTER_VARIANTS[activeLetter] ?? [] : [];
  const activeVariantIdx = activeLetter ? variantIndices[activeLetter] ?? 0 : 0;
  const activeLetterColor = activeLetter ? LETTER_COLORS[activeLetter] : APP_THEME.accentBlue;
  // Координаты подсказок валидны только на том размере экрана, где замерялись.
  const hintsPositionValid = hintScreen.w === r.width && hintScreen.h === r.height;

  return (
    <ScreenBackground preset="study">
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: bgGlowColor,
          },
          bgGlowStyle,
        ]}
      />

      <SafeAreaView style={styles.safeArea}>
        <View ref={rootRef} style={styles.root}>
          {/* Единая строка-топбар: BackButton слева, MusicButton справа.
              Бар «Изучено N/33» убран 2026-11-11 (решение владельца: экономия места). */}
          <View
            style={[
              styles.topBar,
              {
                minHeight: topBarH,
                width: '100%',
                maxWidth: contentMaxW,
                alignSelf: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: SIZES.paddingSm,
                gap: r.s(r.isSmall ? 8 : 12),
              },
            ]}
          >
            <BackButton onPress={hideWelcome} />

            {/* Фильтр «Все / Гласные / Согласные» — в строке топбара, по центру
                (решение владельца 2026-11-11: выше по стрелкам на макете). */}
            <View style={styles.topBarCenter}>
              <View ref={filterBarRef} onLayout={handleFilterBarLayout}>
                <FilterBar
                  value={filterType}
                  onChange={(key) => {
                    hideWelcome();
                    changeFilter(key);
                    // P2-1 (2026-11-12): если выбранной буквы нет в новом
                    // наборе — сбрасываем выбор, иначе карточка показывает
                    // букву, которой нет в сетке. Голос прошлой буквы гасим
                    // (seq + TTS/слово + запись буквы), чтобы он не
                    // «договаривал» после сброса.
                    const letter = activeLetterRef.current;
                    if (
                      letter &&
                      (key === 'vowels'
                        ? !VOWEL_SET.has(letter)
                        : key === 'consonants' && VOWEL_SET.has(letter))
                    ) {
                      cancelPendingWordSpeak();
                      stopLetterSound();
                      activeLetterRef.current = null;
                      setActiveLetter(null);
                    }
                  }}
                  paddingH={0}
                  reduceMotion={reduceMotion}
                />
              </View>
            </View>

            <MusicButton size={compactControls ? 36 : undefined} />
          </View>

          {/* Приветственное видео-иконка (появляется при входе и исчезает) */}
          {showWelcomeVideo && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.welcomeVideoWrap,
                {
                  width: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                  height: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                  borderRadius: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72) / 2,
                  top: topBarH + r.s(8),
                  left: paddingH,
                },
                welcomeAnimStyle,
              ]}
            >
              <VideoWithPoster
                player={welcomePlayer}
                poster={EVENT_POSTERS.welcome}
                style={{
                  width: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                  height: r.s(r.isSmall ? 56 : r.isTablet ? 88 : 72),
                }}
                contentFit="cover"
              />
            </Animated.View>
          )}

          {/* Единый header: только кнопки управления, прижаты к topBar.
              Высота замеряется onLayout и вычитается из gridH — поэтому сетка
              больше не может «уехать» под кнопки. */}
          <View
            style={[
              styles.headerBlock,
              {
                maxWidth: contentMaxW,
                paddingHorizontal: paddingH,
                paddingBottom: headerPadBottom,
              },
            ]}
          >
            <View ref={controlsRef} onLayout={handleControlsLayout} style={styles.controlButtons}>
              <TouchableOpacity
                onPress={handleRepeatWord}
                disabled={!activeLetter}
                style={[
                  styles.controlButton,
                  compactControls && styles.controlButtonCompact,
                  styles.repeatButton,
                  !activeLetter && styles.controlButtonDisabled,
                ]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Повторить слово"
                // P2-4 (2026-11-12): VoiceOver поясняет, почему кнопка неактивна
                accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                accessibilityState={{ disabled: !activeLetter }}
              >
                <Text style={[styles.controlButtonEmoji, compactControls && styles.controlButtonEmojiCompact]}>🔄</Text>
                <Text style={[styles.controlButtonText, compactControls && styles.controlButtonTextCompact]}>Повторить</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => activeLetter && playRhyme(activeLetter)}
                disabled={!activeLetter || isRhymePlaying}
                style={[
                  styles.controlButton,
                  compactControls && styles.controlButtonCompact,
                  styles.rhymeButton,
                  (!activeLetter || isRhymePlaying) && styles.controlButtonDisabled,
                ]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Стих или песенка на букву"
                // P2-4 (2026-11-12): VoiceOver поясняет, почему кнопка неактивна
                accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                accessibilityState={{ disabled: !activeLetter || isRhymePlaying }}
              >
                <Text style={[styles.controlButtonEmoji, compactControls && styles.controlButtonEmojiCompact]}>🎵</Text>
                <Text style={[styles.controlButtonText, compactControls && styles.controlButtonTextCompact]}>{isRhymePlaying ? 'Играет...' : 'Стих'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.contentWrapper}>
            <View
              style={[
                styles.content,
                {
                  maxWidth: contentMaxW,
                  paddingHorizontal: paddingH,
                  paddingBottom: paddingV,
                  justifyContent: paginateGrid ? undefined : 'center',
                },
              ]}
            >
              <View
                ref={cardWrapRef}
                style={
                  cardFixedH > 0
                    ? { width: cardColW, height: cardFixedH, alignSelf: 'center', marginRight: gapBetweenCols }
                    : { flex: cardRatio, marginRight: gapBetweenCols }
                }
              >
                <DisplayCard
                  ref={cardRef}
                  activeLetter={activeLetter}
                  activeColor={activeLetterColor}
                  variants={activeVariants}
                  variantIdx={activeVariantIdx}
                  wordText={wordText}
                  wordKey={wordKey}
                  reduceMotion={reduceMotion}
                  sizes={{ ...cardSizes, flex: 1, marginRight: 0 }}
                  onLayout={handleCardLayout}
                  onPress={handleVariantPress}
                />
              </View>

              <View
                onLayout={handleGridBoxLayout}
                style={[
                  styles.lettersColumn,
                  paginateGrid
                    ? { flex: gridRatio }
                    : { width: lettersPerRow * (cellWidth + gap) },
                ]}
              >
                {/* Явный размер сетки: она центрируется по колонке (горизонталь и
                    вертикаль), а не прижимается к левому краю. */}
                <View
                  ref={gridRef}
                  style={[
                    styles.grid,
                    {
                      width: lettersPerRow * (cellWidth + gap),
                      height: Math.ceil(pagedAlphabet.length / lettersPerRow) * (cellHeight + gap),
                    },
                  ]}
                >
                  {pagedAlphabet.map((letter, index) => {
                    const hasVideo = !!VIDEO_MAP[letter];
                    const isActive = activeLetter === letter;
                    const showVideo = hasVideo && playingLetter === letter;
                    return (
                      <LetterCell
                        key={`${filterType}-${letter}`}
                        letter={letter}
                        index={index}
                        perRow={lettersPerRow}
                        size={cellWidth}
                        height={cellHeight}
                        font={cellFont}
                        radius={cellRadius}
                        gap={gap}
                        hitSlop={hitSlop}
                        baseColor={LETTER_COLORS[letter] ?? APP_THEME.accentBlue}
                        darkColor={DARK_LETTER_COLORS[letter] ?? APP_THEME.accentBlue}
                        isActive={isActive}
                        isStudied={studied.has(letter) && !isActive}
                        hasVideo={hasVideo}
                        flip={hasVideo ? flipValues[letter] : null}
                        player={cellPlayer}
                        showVideo={showVideo}
                        showSparks={!reduceMotion && isActive && !showVideo}
                        sparks={sparks}
                        sparkSize={sparkSize}
                        sparkTravel={sparkTravel}
                        reduceMotion={reduceMotion}
                        onPress={handleLetterPress}
                        onCellLayout={handleCellLayout}
                        registerCell={registerCell}
                      />
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Пагинация «Азбуки» (волна D): ‹ › по страницам + точки. По центру
                нижнего края экрана (решение владельца 2026-11-12). Крупные
                тап-зоны (≥ 44), текста нет — ребёнок 2–7 лет. */}
            {paginateGrid && (
              <View style={styles.gridPager}>
                <TouchableOpacity
                  onPress={() => setGridPage((p) => Math.max(0, p - 1))}
                  disabled={safeGridPage === 0}
                  style={[styles.gridPagerArrow, safeGridPage === 0 && styles.gridPagerDisabled]}
                  activeOpacity={0.7}
                  hitSlop={MIN_TAP / 2}
                  accessibilityRole="button"
                  accessibilityLabel="Предыдущая страница букв"
                >
                  <Text style={styles.gridPagerArrowText}>‹</Text>
                </TouchableOpacity>

                <View style={styles.gridPagerDots}>
                  {Array.from({ length: gridPageCount }, (_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.gridPagerDot,
                        i === safeGridPage && styles.gridPagerDotActive,
                      ]}
                    />
                  ))}
                </View>

                <TouchableOpacity
                  onPress={() =>
                    setGridPage((p) => Math.min(gridPageCount - 1, p + 1))
                  }
                  disabled={safeGridPage >= gridPageCount - 1}
                  style={[
                    styles.gridPagerArrow,
                    safeGridPage >= gridPageCount - 1 && styles.gridPagerDisabled,
                  ]}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Следующая страница букв"
                >
                  <Text style={styles.gridPagerArrowText}>›</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Подсказки — на уровне root (вне обрезающих контейнеров),
              координаты считаются от root через measureInWindow. */}
          {letterHint && (
            <FirstUseHint
              visible={letterHintVisible && hintsPositionValid}
              left={letterHint.left}
              top={letterHint.top}
              reduceMotion={reduceMotion}
            />
          )}

          {r.isWeb && !r.isMobilePhone && <AdBanner height={bannerHeight} />}

          <Confetti trigger={confettiKey} reduceMotion={reduceMotion} />

          <RhymeModal
            visible={showRhymeModal}
            letter={rhymeLetter}
            rhyme={currentRhyme}
            activeLine={activeLine}
            reduceMotion={reduceMotion}
            onClose={closeRhyme}
          />

          {expandedLetter && expandedSource && expandedPlayer && (
            <ExpandedVideo
              player={expandedPlayer}
              poster={posterForLetter(expandedLetter)}
              size={expandedSize}
              radius={expandedRadius}
              closeSize={closeBtnSize}
              inset={r.s(12)}
              reduceMotion={reduceMotion}
              onClose={closeExpanded}
            />
          )}
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
  },
  welcomeVideoWrap: {
    position: 'absolute',
    // Ниже headerBlock (zIndex 10): фильтры и кнопки всегда сверху,
    // приветственный кружок не может их перекрыть.
    zIndex: 5,
    overflow: 'hidden',
    ...SIZES.shadowLg,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },
  root: {
    flex: 1,
    position: 'relative',
  },
  // Фильтр в строке топбара: занимает середину между Back и Music
  topBarCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBlock: {
    width: '100%',
    alignSelf: 'center',
    zIndex: 10,
  },
  contentWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    position: 'relative',
    overflow: 'hidden',
  },
  lettersColumn: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    flexShrink: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  // Пагинация «Азбуки» (волна D): ‹ точки › — крупные тап-зоны, без текста
  gridPager: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    height: 44,
    marginBottom: SIZES.paddingSm,
  },
  gridPagerArrow: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  gridPagerArrowText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: -2,
  },
  gridPagerDisabled: {
    opacity: 0.35,
  },
  gridPagerDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gridPagerDot: {
    width: 10,
    height: 10,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
  },
  gridPagerDotActive: {
    backgroundColor: APP_THEME.accentViolet,
    width: 14,
    height: 14,
  },

  controlButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TAP,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowMd,
  },
  repeatButton: {
    backgroundColor: APP_THEME.accentBlue,
  },
  rhymeButton: {
    backgroundColor: APP_THEME.accentGreen,
  },
  controlButtonDisabled: {
    opacity: 0.5,
  },
  controlButtonEmoji: {
    fontSize: 22,
    marginRight: 6,
  },
  controlButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    // Фон кнопок — акценты (синий/фиолетовый/зелёный/красный): белый там
    // давал 2.0–3.7:1, тёмный — 4.5–8.2:1
    color: APP_THEME.textOnAccent,
  },
  // Планшет/телефон (< 1024 px): minHeight 44 сохраняем — тап-зона не меньше
  controlButtonCompact: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  controlButtonEmojiCompact: {
    fontSize: 18,
    marginRight: 4,
  },
  controlButtonTextCompact: {
    fontSize: 13,
  },
});
