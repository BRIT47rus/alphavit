import { Speech } from '../utils/speech';
import AdBanner from '../components/AdBanner';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import React, { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import VideoWithPoster from '../components/video/VideoWithPoster';
import { posterForLetter, EVENT_POSTERS } from '../utils/videoPosters';
import { useResponsive } from '../utils/responsive';
import { SIZES } from '../utils/sharedStyles';
import { playSfx, refreshSoundSettings, stopLetterSound, stopWordSound, playActionSound, stopActionSound, stopRhymeSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME } from '../utils/theme';
import { useReduceMotion } from '../utils/motion';
import { DARK_LETTER_COLORS, DEEP_LETTER_COLORS, LETTER_COLORS } from '../utils/studyColors';
import { reportLetterAnswer } from '../utils/letterStats';
import { useTimers } from '../hooks/useTimers';
import { useStudyProgress } from '../hooks/useStudyProgress';
import { useLang } from '../i18n/language';
import { useLetterSpeech } from '../hooks/useLetterSpeech';
import { useVideoFlip } from '../hooks/useVideoFlip';
import { useRhymeModal } from '../hooks/useRhymeModal';
import { useStudyGrid } from '../hooks/useStudyGrid';
import { useCardTapQueue } from '../hooks/useCardTapQueue';
import { useSparkNotes } from '../hooks/useSparkNotes';
import { MIN_TAP, reportMissingVoice } from '../utils/studyHelpers';
import { useAlphabet } from '../data/alphabetByLang';
import { WEB_STUDY_VARIANTS } from '../data/studyVariants';
import LetterCell from '../components/study/LetterCell';
import DisplayCard, { type DisplayCardHandle } from '../components/study/DisplayCard';
import FilterBar, { type FilterKey } from '../components/study/FilterBar';
import ControlButton from '../components/study/ControlButton';
import RhymeModal from '../components/study/RhymeModal';
import ExpandedVideo from '../components/study/ExpandedVideo';
import FirstUseHint from '../components/study/FirstUseHint';
import Confetti from '../components/study/Confetti';
import { styles } from '../components/study/studyStyles';
import { useWelcomeVideo } from '../hooks/useWelcomeVideo';
import { useLetterHint } from '../hooks/useLetterHint';
import { useSkiaLoaded } from '../components/vocab/skiaLoad';

import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';

/** Сколько миллисекунд буква «живёт» перед переворотом с видео. */
const LIVING_MS = 2000;
const HINT_LETTER_DELAY = 600;

type PagerArrowProps = {
  text: string;
  label: string;
  disabled: boolean;
  onPress: () => void;
};

/** Стрелка пагинации «Азбуки»: pressed-пружинка как у ControlButton
 *  (damping 14 / stiffness 320), disabled - opacity 0.4, тап-зона 44 px. */
function PagerArrow({ text, label, disabled, onPress }: PagerArrowProps) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const pressIn = useCallback(() => {
    scale.value = withSpring(0.94, { damping: 14, stiffness: 320 });
  }, [scale]);
  const pressOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 14, stiffness: 320 });
  }, [scale]);
  return (
    <Animated.View style={pressStyle}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled}
        style={[styles.gridPagerArrow, disabled && styles.gridPagerDisabled]}
        activeOpacity={0.7}
        hitSlop={MIN_TAP / 2}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
      >
        <Text style={styles.gridPagerArrowText}>{text}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function StudyScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule } = useTimers();
  const alphabet = useAlphabet();
  const lang = useLang();
  const variantsByLetter = r.isWeb && lang === 'ru' ? WEB_STUDY_VARIANTS : alphabet.LETTER_VARIANTS;

  const {
    filterType,
    changeFilter,
    setGridPage,
    paginateGrid,
    gridPageCount,
    safeGridPage,
    filterBarRef,
    controlsRef,
    topBarRowRef,
    handleFilterBarLayout,
    handleControlsLayout,
    handleTopBarRowLayout,
    compactHeaderRow,
    handleGridBoxLayout,
    topBarH,
    portraitPhone,
    shownAlphabet,
    pageAll,
    portraitCardH,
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
    rsy,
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
    gridPanelPad,
    vowelSet,
  } = useStudyGrid(r, alphabet);

  const expandedSize = Math.min(r.width, r.height) * 0.72;
  const expandedRadius = r.s(24);
  const closeBtnSize = r.s(48);

  // ─── СОСТОЯНИЕ ────────────────────────────────────────
  const cardRef = useRef<DisplayCardHandle>(null);
  const cardWrapRef = useRef<View>(null);

  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const activeLetterRef = useRef<string | null>(null);
  const { studied, markStudied } = useStudyProgress();
  const {
    wordText,
    wordKey,
    showLetterWord,
    showVariantWord,
    cancelPending: cancelPendingWordSpeak,
  } = useLetterSpeech(schedule, variantsByLetter);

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

  const [bgGlowColor, setBgGlowColor] = useState<string>(APP_THEME.accentBlue);
  const bgGlow = useSharedValue(0); // 0..1

  const bgGlowStyle = useAnimatedStyle(() => ({
    opacity: bgGlow.value * 0.22, // interpolate [0,1]→[0, 0.22]
  }));

  const [confettiKey, setConfettiKey] = useState(0);

  const { sparks, fireSparks } = useSparkNotes(schedule, reduceMotion);

  const {
    hideWelcome,
    showWelcomeVideo,
    welcomePlayer,
    welcomeAnimStyle,
    resetWelcome,
    stopWelcome,
  } = useWelcomeVideo(reduceMotion);

  const {
    variantIndices,
    getVariantIdx,
    handleVariantPress,
    cancelQueuedTap,
  } = useCardTapQueue({
    schedule,
    variantsByLetter,
    cardRef,
    activeLetterRef,
    hideWelcome,
    onCycleDone: (letter, next) => {
      if (r.isWeb) stopLetterSound();
      showVariantWord(letter, next);
      if (!r.isWeb) {
        bgGlow.value = 0.7;
        bgGlow.value = withTiming(1, { duration: 400 });
      }
    },
  });

  // ─── ФОКУС И УХОД С ЭКРАНА ────────────────────────────
  useFocusEffect(
    useCallback(() => {
      // Tier 2: прогрев mp3 слов/стихов этого экрана (не блокирует рендер).
      preloadForRoute('study');
      refreshSoundSettings();
      // видео-буква оставалась замершим кадром.
      resumePendingVideo();
      // Cleanup скрывает приветствие при уходе - значит, при возврате его надо
      // показать заново вместе с анимацией появления.
      resetWelcome();
      return () => {
        Speech.stop();
        cancelPendingWordSpeak();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
        stopRhymeSound();
        clearRhymeTimers();
        pauseVideos();
        bgGlow.value = withTiming(0, { duration: 300 });
        // Сбрасываем приветственное видео, чтобы при возврате оно показалось заново
        stopWelcome();
      };
    }, [bgGlow, cancelPendingWordSpeak, clearRhymeTimers, pauseVideos, resumePendingVideo, resetWelcome, stopWelcome]),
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
      if (!r.isWeb) updateBgGlow(letter);
      showLetterWord(letter, variantIdx);
    },
    [r.isWeb, updateBgGlow, showLetterWord],
  );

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

  // ─── ПОДСКАЗКА НА БУКВУ ───────────────────────────────
  const {
    rootRef,
    gridRef,
    registerCell,
    handleCellLayout,
    showLetterHintOnce,
    letterHint,
    hintVisible,
  } = useLetterHint(schedule, r.width, r.height);

  // ─── ОБРАБОТЧИКИ ──────────────────────────────────────
  // Живая буква: CanvasKit на вебе (натив - сразу true). Пока не готова -
  // привычное поведение без задержек.
  const skiaReady = useSkiaLoaded();
  const [livingLetter, setLivingLetter] = useState<string | null>(null);

  const handleLetterPress = useCallback(
    (letter: string) => {
      hideWelcome();
      const hasVideo = !!alphabet.VIDEO_MAP[letter];

      if (hasVideo && isPendingVideo(letter)) {
        playSfx('click');
        handleExpandVideo(letter);
        return;
      }

      playSfx('click');
      activeLetterRef.current = letter;
      setActiveLetter(letter);
      // P2-2: отложенный тап по карточке не должен «переехать» на новую букву
      cancelQueuedTap();
      presentLetter(letter, getVariantIdx(letter));
      cardRef.current?.flash?.();
      fireSparks();

      const nextStudied = markStudied(letter);
      if (nextStudied) {
        // Отчёт родителю: буква изучена впервые (2026-12-09)
        void reportLetterAnswer(letter, true);
        if (nextStudied.size === alphabet.ALPHABET.length) schedule(celebrate, 900);
      }

      // Живой режим: буква ~2 с показывает анимацию-ассоциацию, затем -
      // привычный переворот с видео (механика не отключена, решение
      // владельца 2026-11-30). Озвучка и спарки - сразу, не ждут.
      if (hasVideo && !reduceMotion && skiaReady === true) {
        setLivingLetter(letter);
        schedule(() => {
          // Быстрый тап по другой букве отменяет «старый» переворот
          if (activeLetterRef.current !== letter) return;
          setLivingLetter(null);
          flipToLetter(letter, hasVideo);
          schedule(() => {
            if (isPendingVideo(letter)) showLetterHintOnce(letter);
          }, HINT_LETTER_DELAY);
        }, LIVING_MS);
      } else {
        flipToLetter(letter, hasVideo);
        if (hasVideo) {
          schedule(() => {
            if (isPendingVideo(letter)) showLetterHintOnce(letter);
          }, HINT_LETTER_DELAY);
        }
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
      cancelQueuedTap,
      getVariantIdx,
      showLetterHintOnce,
      hideWelcome,
      reduceMotion,
      skiaReady,
      alphabet.ALPHABET.length,
      alphabet.VIDEO_MAP,
    ],
  );

  const handleRepeatWord = useCallback(() => {
    hideWelcome();
    const letter = activeLetterRef.current;
    if (!letter) return;
    playSfx('click');
    showLetterWord(letter, getVariantIdx(letter));
  }, [showLetterWord, getVariantIdx, hideWelcome]);

  // Проп onLayout у DisplayCard обязательный; замеры карточки не нужны.
  const handleCardLayout = useCallback(() => {}, []);

  const handleRhymePress = useCallback(() => {
    if (activeLetterRef.current) playRhyme(activeLetterRef.current);
  }, [playRhyme]);

  // Смена фильтра (общая для обычной и компактной шапки): если выбранной
  // буквы нет в новом наборе - сбрасываем выбор, иначе карточка показывает
  // букву, которой нет в сетке. Голос прошлой буквы гасим (seq + TTS/слово +
  // запись буквы), чтобы он не «договаривал» после сброса (P2-1, 2026-11-12).
  const handleFilterChange = useCallback(
    (key: FilterKey) => {
      hideWelcome();
      changeFilter(key);
      const letter = activeLetterRef.current;
      if (
        letter &&
        (key === 'vowels'
          ? !vowelSet.has(letter)
          : key === 'consonants' && vowelSet.has(letter))
      ) {
        cancelPendingWordSpeak();
        stopLetterSound();
        activeLetterRef.current = null;
        setActiveLetter(null);
      }
    },
    [changeFilter, hideWelcome, cancelPendingWordSpeak, vowelSet],
  );

  const activeVariants = activeLetter ? variantsByLetter[activeLetter] ?? [] : [];
  const activeVariantIdx = activeLetter ? variantIndices[activeLetter] ?? 0 : 0;
  const activeLetterColor = activeLetter ? LETTER_COLORS[activeLetter] : APP_THEME.accentBlue;
  // Большая буква карточки (2026-12-07): глубокая палитра «буква как текст»
  // (6.1-10.9:1 на белом) вместо светлой LETTER_COLORS - та как ЦВЕТ буквы
  // контраст не проходила. Светлая палитра остаётся на рамке и точках вариантов.
  const activeLetterDeepColor = activeLetter
    ? (DEEP_LETTER_COLORS[activeLetter] ?? APP_THEME.textPrimary)
    : APP_THEME.textPrimary;

  return (
    // При смене ориентации фокус на букве не должен прокручивать фон за краем экрана.
    <ScreenBackground preset="study" style={r.isWeb ? { overflow: 'clip' as ViewStyle['overflow'] } : undefined}>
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
              Бар «Изучено N/33» убран 2026-11-11 (решение владельца: экономия места).
              Компактная шапка телефона (волна 2026-11-16): в среднем сегменте
              ОДИН ряд - фильтр слева, действия «Повторить/Стих» справа
              (icon-only, тап-зона 44 px, a11y-подписи сохранены); высота
              топбара замеряется onLayout и вычитается из gridH.
              Планшет/веб: фильтр в топбаре по центру, кнопки - отдельным
              блоком ниже (как было). */}
          {portraitPhone ? (
            <View
              style={[
                styles.topBar,
                {
                  minHeight: topBarH,
                  width: '100%',
                  maxWidth: contentMaxW,
                  alignSelf: 'center',
                  flexDirection: 'column',
                  justifyContent: 'flex-start',
                  alignItems: 'stretch',
                  paddingHorizontal: SIZES.paddingSm,
                  paddingVertical: r.s(6),
                  gap: r.s(4),
                },
              ]}
            >
              <View style={styles.portraitRow}>
                <BackButton onPress={hideWelcome} />
                <View style={styles.portraitActions}>
                  {/* EN: стихов нет (RHYMES - только RU-буквы, как в en-game):
                      кнопка «Poem» не показывается - иначе тап молчит. */}
                  {lang === 'ru' && (
                    <ControlButton
                      emoji="🎵"
                      iconOnly
                      accent="rhyme"
                      disabled={!activeLetter || isRhymePlaying}
                      onPress={handleRhymePress}
                      accessibilityLabel="Стих"
                      accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                    />
                  )}
                  <ControlButton
                    emoji="🔄"
                    iconOnly
                    accent="repeat"
                    disabled={!activeLetter}
                    onPress={handleRepeatWord}
                    accessibilityLabel={lang === 'en' ? 'Repeat word' : 'Повторить слово'}
                    accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                  />
                </View>
                <MusicButton hideOnPhone size={44} />
              </View>
              <View style={styles.topBarCenter}>
                <View ref={filterBarRef} onLayout={handleFilterBarLayout}>
                  <FilterBar
                    value={filterType}
                    onChange={handleFilterChange}
                    paddingH={0}
                    reduceMotion={reduceMotion}
                  />
                </View>
              </View>
            </View>
          ) : (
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

            {compactHeaderRow ? (
              // Компактный ряд: фильтр не сжимается (flexShrink 0), действия
              // прижаты вправо (space-between). Порядок (волна 2, решение
              // владельца): «Стих» (иконка + подпись) слева от «Повторить»
              // (icon-only). Если ширины всё же не хватит - ряд переносится
              // (flexWrap); его ВЫСОТА замеряется onLayout и поднимает
              // topBarH, поэтому сетка не наедет на пагинацию.
              <View
                ref={topBarRowRef}
                onLayout={handleTopBarRowLayout}
                style={styles.compactHeaderMid}
              >
                <View ref={filterBarRef} onLayout={handleFilterBarLayout} style={styles.compactHeaderFilter}>
                  <FilterBar
                    value={filterType}
                    onChange={handleFilterChange}
                    paddingH={0}
                    reduceMotion={reduceMotion}
                  />
                </View>
                {/* EN: стихов нет (RHYMES - только RU-буквы, как в en-game) -
                    кнопка «Poem» не показывается. */}
                {lang === 'ru' && (
                  <ControlButton
                    emoji="🎵"
                    label={isRhymePlaying ? 'Играет...' : 'Стих'}
                    compact={compactControls}
                    accent="rhyme"
                    disabled={!activeLetter || isRhymePlaying}
                    onPress={handleRhymePress}
                    accessibilityLabel="Стих"
                    accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                  />
                )}
                <ControlButton
                  emoji="🔄"
                  iconOnly
                  accent="repeat"
                  disabled={!activeLetter}
                  onPress={handleRepeatWord}
                  accessibilityLabel={lang === 'en' ? 'Repeat word' : 'Повторить слово'}
                  accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                />
              </View>
            ) : (
              // Фильтр «Все / Гласные / Согласные» - в строке топбара, по центру
              // (решение владельца 2026-11-11: выше по стрелкам на макете).
              <View style={styles.topBarCenter}>
                <View ref={filterBarRef} onLayout={handleFilterBarLayout}>
                  <FilterBar
                    value={filterType}
                    onChange={handleFilterChange}
                    paddingH={0}
                    reduceMotion={reduceMotion}
                  />
                </View>
              </View>
            )}

            <MusicButton hideOnPhone size={compactControls ? 36 : undefined} />
          </View>
          )}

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
              Высота замеряется onLayout и вычитается из gridH - поэтому сетка
              больше не может «уехать» под кнопки.
              Компактная шапка телефона: блок не рендерится - действия уже
              в топбаре (выше), вся высота отдаётся сетке. */}
          {!compactHeaderRow && !(r.isWeb && portraitPhone) && (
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
                {/* Волна 2: единый со мобильной версией стиль - «Стих» с
                    подписью, «Повторить» icon-only; порядок тот же.
                    EN: стихов нет (RHYMES - только RU-буквы, как в en-game) -
                    кнопка «Poem» не показывается. */}
                {lang === 'ru' && (
                  <ControlButton
                    emoji="🎵"
                    label={isRhymePlaying ? 'Играет...' : 'Стих'}
                    compact={compactControls}
                    accent="rhyme"
                    disabled={!activeLetter || isRhymePlaying}
                    onPress={handleRhymePress}
                    accessibilityLabel="Стих"
                    accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                  />
                )}
                <ControlButton
                  emoji="🔄"
                  iconOnly
                  compact={compactControls}
                  accent="repeat"
                  disabled={!activeLetter}
                  onPress={handleRepeatWord}
                  accessibilityLabel={lang === 'en' ? 'Repeat word' : 'Повторить слово'}
                  accessibilityHint={!activeLetter ? 'Сначала выбери букву' : undefined}
                />
              </View>
            </View>
          )}

          <View style={styles.contentWrapper}>
            <View
              style={[
                styles.content,
                portraitPhone && { flexDirection: 'column' },
                r.isWeb && portraitPhone && { rowGap: SIZES.paddingMd },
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
                  portraitPhone
                    ? { width: '100%', height: portraitCardH, alignSelf: 'center' }
                    : cardFixedH > 0
                      ? { width: cardColW, height: cardFixedH, alignSelf: 'center', marginRight: gapBetweenCols }
                      : { flex: cardRatio, marginRight: gapBetweenCols }
                }
              >
                <DisplayCard
                  ref={cardRef}
                  activeLetter={activeLetter}
                  activeColor={activeLetterColor}
                  deepColor={activeLetterDeepColor}
                  variants={activeVariants}
                  variantIdx={activeVariantIdx}
                  wordText={wordText}
                  wordKey={wordKey}
                  reduceMotion={reduceMotion}
                  skiaReady={skiaReady === true}
                  sizes={{ ...cardSizes, flex: 1, marginRight: 0 }}
                  onLayout={handleCardLayout}
                  onPress={() => handleVariantPress()}
                  onPrevious={() => handleVariantPress(-1)}
                />
              </View>

              <View
                onLayout={handleGridBoxLayout}
                style={[
                  styles.lettersColumn,
                  // Подложка-панель под сеткой (телефон): стеклянная пластина
                  // с мягкой тенью SIZES.shadowLg. Планшет/десктоп - без
                  // панели, чтобы не уменьшать клетки (требование волны).
                  //
                  // Волна 3: overflow hidden - только на телефоне (подложка);
                  // на планшете/десктопе он срезал левые/правые буквы при
                  // активной пружинке scale 1.12 (вылет ~7 px против зазора
                  // 5 px) и ореоле 1.2 (~12 px). Зазор между сеткой и
                  // карточкой (≥14 px) вмещает вылеты - клип больше не нужен.
                  gridPanelPad
                    ? {
                        padding: gridPanelPad,
                        borderRadius: SIZES.radiusLg,
                        backgroundColor: APP_THEME.glassLight,
                        ...SIZES.shadowLg,
                        overflow: 'hidden',
                      }
                    : { overflow: 'visible' },
                  portraitPhone
                    ? { flex: 1, width: '100%' }
                    : paginateGrid
                      ? { flex: gridRatio }
                      : { width: lettersPerRow * (cellWidth + gap) + gridPanelPad * 2 },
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
                      height: Math.ceil(shownAlphabet.length / lettersPerRow) * (cellHeight + gap),
                    },
                  ]}
                >
                  {shownAlphabet.map((letter, index) => {
                    const hasVideo = !!alphabet.VIDEO_MAP[letter];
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
                        living={!reduceMotion && livingLetter === letter && skiaReady === true}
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
                тап-зоны (≥ 44), текста нет - ребёнок 2–7 лет. */}
            {paginateGrid && !pageAll && (
              <View style={styles.gridPager}>
                <PagerArrow
                  text="‹"
                  label="Предыдущая страница букв"
                  disabled={safeGridPage === 0}
                  onPress={() => setGridPage((p) => Math.max(0, p - 1))}
                />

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

                <PagerArrow
                  text="›"
                  label="Следующая страница букв"
                  disabled={safeGridPage >= gridPageCount - 1}
                  onPress={() => setGridPage((p) => Math.min(gridPageCount - 1, p + 1))}
                />
              </View>
            )}
          </View>

          {/* Подсказки - на уровне root (вне обрезающих контейнеров),
              координаты считаются от root через measureInWindow. */}
          {letterHint && (
            <FirstUseHint
              visible={hintVisible}
              left={letterHint.left}
              top={letterHint.top}
              reduceMotion={reduceMotion}
            />
          )}

          {rsy.desktopRsy ? (
            <View style={[styles.rsyArea, { height: rsy.rsyAreaH }]}>
              <RsyPlaceholder width={rsy.rsySize.width} height={rsy.rsySize.height} />
            </View>
          ) : (
            r.isWeb && !r.isMobilePhone && <AdBanner height={bannerHeight} />
          )}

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


