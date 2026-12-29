/**
 * «Тянем дорожку» (/dorozhka, 2026-12-15) - тренажёр слияния слогов,
 * адаптация bukwosha.ru/trenazher-sliyaniya.
 *  • стопка дорожек раунда - одна дорожка на гласную;
 *  • ряд: круг согласной → дорога с пунктирной осью → круг гласной;
 *  • ВЕДЁМ котёнка перетаскиванием - ЛКМ мышью или пальцем (PanResponder);
 *    короткое нажатие на дорогу/гласную - котёнок пробежит сам;
 *  • веб: дорожки и удержание согласной до гласной в components/dorozhka;
 *  • нативно: протяжный согласный во время движения - луп из начала записи слога
 *    (utils/humAudio); на финише слог играет записью, пилюля в центре
 *    дороги остаётся для повтора, круг гласной заливается, котёнок улыбается;
 *  • цвета - палитра букв приложения (LETTER_COLORS / DEEP_LETTER_COLORS).
 *
 * Группы согласных: на портрете - ряды, на ландшафте - три кнопки с
 * модалкой (экономия высоты). Старт молчит, ошибок нет.
 * Рекорд: incrementBestScore('dorozhkaSyllables'). Вся согласная -
 * конфетти, модалка, ⭐ (addStars(1)).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Stack, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  PanResponder,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import TrackGame from '../components/dorozhka/TrackGame.web';
import FlowButton from '../components/common/FlowButton';
import MusicButton from '../components/MusicButton';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import ScreenBackground from '../components/ScreenBackground';
import { SkiaConfettiOnDemand as Confetti, SkiaStarBurstOnDemand as SkiaStarBurst } from '../components/skia/SkiaEffects';

import {
  DOROZHKA_GRID,
  DOROZHKA_GROUPS,
  dorozhkaNextConsonant,
  dorozhkaSyllablesOf,
  type DorozhkaGroup,
} from '../data/dorozhka';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { addStars, incrementBestScore } from '../utils/storage';
import { isYandexPlatform } from '../utils/yandex';
import { useSubscriptionActive } from '../utils/subscription';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { DEEP_LETTER_COLORS, LETTER_COLORS } from '../utils/studyColors';
import { useReduceMotion } from '../utils/motion';
import { useResponsive } from '../utils/responsive';
import { preloadForRoute } from '../utils/mediaPreloader';
import { playSfx, playSyllableSound, refreshSoundSettings, stopSyllableSound } from '../utils/sounds';
import { startHumSound, stopHumSound, type HumHandle } from '../utils/humAudio';

// ─── Константы ───────────────────────────────────────────
const RACER = require('../../assets/images/playsets/racer.webp');
const RACER_WIN = require('../../assets/images/playsets/racer-win.webp');
/** Автобег котёнка по дороге (тап), мс. */
const RUN_MS = 1100;
const NEXT_CHUNK_DELAY_MS = 1500;
const DONE_DELAY_MS = 1700;
/** Порог, за который жест считается перетаскиванием, а не тапом, px. */
const DRAG_SLOP_PX = 6;
/** Порог, с которого протяжный звук включается при перетаскивании. */
const HUM_FROM_P = 0.02;
/** Доля дороги, после которой перетащенный котёнок считается доехавшим (как на сайте). */
const DRAG_FINISH_P = 0.86;

type GroupTitle = DorozhkaGroup['title'];

// ─── Дорожка одной гласной ───────────────────────────────
type LaneProps = {
  consonant: string;
  vowel: string;
  solved: boolean;
  /** Другая дорожка сейчас ведётся - эта заблокирована. */
  locked: boolean;
  circle: number;
  roadH: number;
  kitten: number;
  onRunStart: (vowel: string) => void;
  onRunEnd: () => void;
  onFinish: (vowel: string, center: { x: number; y: number }) => void;
  onReplay: (vowel: string) => void;
};

function Lane(props: LaneProps) {
  const { consonant, vowel, solved, locked, circle, roadH, kitten } = props;
  const reduceMotion = useReduceMotion();

  const anim = useRef(new Animated.Value(0)).current;
  const pRef = useRef(0);
  const [roadW, setRoadW] = useState(0);
  const maxX = Math.max(1, roadW - kitten - 12);

  const pulse = useRef(new Animated.Value(1)).current;
  const kittenScale = useRef(new Animated.Value(1)).current;
  const vowelRef = useRef<View>(null);

  const runningRef = useRef(false);
  const doneRef = useRef(false);
  const movedRef = useRef(false);
  const startPRef = useRef(0);
  const humRef = useRef<HumHandle | null>(null);
  const humOnRef = useRef(false);
  const runAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  // Свежие props для обработчиков жеста (PanResponder создаётся один раз)
  const latest = useRef({ ...props, maxX, reduceMotion });
  latest.current = { ...props, maxX, reduceMotion };

  useEffect(() => {
    const id = anim.addListener(({ value }) => {
      pRef.current = value;
    });
    return () => {
      anim.removeListener(id);
      runAnimRef.current?.stop();
      stopHumSound(humRef.current);
      humRef.current = null;
      humOnRef.current = false;
    };
  }, [anim]);

  const startHum = () => {
    if (humOnRef.current) return;
    humOnRef.current = true;
    const L = latest.current;
    humRef.current = startHumSound(L.consonant, L.vowel);
  };

  const stopHum = () => {
    humOnRef.current = false;
    stopHumSound(humRef.current);
    humRef.current = null;
  };

  const bounce = () => {
    if (latest.current.reduceMotion) return;
    kittenScale.stopAnimation(() => kittenScale.setValue(1));
    Animated.sequence([
      Animated.timing(kittenScale, { toValue: 1.22, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(kittenScale, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  };

  const pulseVowel = () => {
    if (latest.current.reduceMotion) return;
    pulse.stopAnimation(() => pulse.setValue(1));
    Animated.sequence([
      Animated.timing(pulse, { toValue: 1.14, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  };

  /** Котёнок доехал до гласной: слог либо повтор (уже разгадан), либо запись. */
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const L = latest.current;
    stopHum();
    runAnimRef.current = null;
    runningRef.current = false;
    anim.setValue(1);
    L.onRunEnd();
    bounce();
    pulseVowel();
    if (L.solved) {
      L.onReplay(L.vowel);
      return;
    }
    vowelRef.current?.measureInWindow((x, y, w, h) => {
      L.onFinish(L.vowel, { x: x + w / 2, y: y + h / 2 });
    });
  };

  /** Автобег от текущей точки до гласной. */
  const run = () => {
    const L = latest.current;
    if (runningRef.current) return;
    runningRef.current = true;
    doneRef.current = false;
    L.onRunStart(L.vowel);
    startHum();
    const from = pRef.current;
    const dur = L.reduceMotion ? 1 : Math.max(1, RUN_MS * (1 - from));
    const a = Animated.timing(anim, {
      toValue: 1,
      duration: dur,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    runAnimRef.current = a;
    a.start(({ finished }) => {
      if (finished) finish();
    });
  };

  /** Отпускание не до конца: котёнок возвращается на старт. */
  const snapBack = () => {
    stopHum();
    runningRef.current = false;
    latest.current.onRunEnd();
    if (latest.current.reduceMotion) anim.setValue(0);
    else Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: false }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => {
        const L = latest.current;
        return !L.solved && !L.locked && !runningRef.current;
      },
      onPanResponderGrant: () => {
        anim.stopAnimation();
        startPRef.current = pRef.current;
        movedRef.current = false;
        doneRef.current = false;
      },
      onPanResponderMove: (_, g) => {
        if (doneRef.current) return;
        if (!movedRef.current) {
          if (Math.abs(g.dx) + Math.abs(g.dy) <= DRAG_SLOP_PX) return;
          movedRef.current = true;
          if (!runningRef.current) {
            runningRef.current = true;
            latest.current.onRunStart(latest.current.vowel);
          }
        }
        const p = Math.max(0, Math.min(1, startPRef.current + g.dx / latest.current.maxX));
        anim.setValue(p);
        pRef.current = p;
        if (p > HUM_FROM_P) startHum();
        if (p >= DRAG_FINISH_P) finish();
      },
      onPanResponderRelease: () => {
        if (!movedRef.current) {
          run();
          return;
        }
        if (!runningRef.current) return;
        if (pRef.current >= DRAG_FINISH_P) {
          finish();
          return;
        }
        snapBack();
      },
      onPanResponderTerminate: () => {
        if (runningRef.current && pRef.current < DRAG_FINISH_P) snapBack();
      },
    }),
  ).current;

  const fillWidth = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, maxX] });
  const laneColor = LETTER_COLORS[vowel] ?? APP_THEME.accentBlue;
  const laneDeep = DEEP_LETTER_COLORS[vowel] ?? APP_THEME.textPrimary;
  const syllable = consonant + vowel;

  return (
    <View style={styles.lane}>
      {/* Согласная: круг цвета буквы (sliyanie__letter--start) */}
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[
          styles.circle,
          {
            width: circle,
            height: circle,
            borderRadius: circle / 2,
            backgroundColor: LETTER_COLORS[consonant] ?? APP_THEME.accentBlue,
            borderColor: DEEP_LETTER_COLORS[consonant] ?? APP_THEME.textPrimary,
          },
        ]}
      >
        <Text style={[styles.circleText, { fontSize: Math.round(circle * 0.5), color: APP_THEME.textOnAccent }]}>
          {consonant}
        </Text>
      </View>

      {/* Дорога: заливка по прогрессу, пунктирная ось, котёнок */}
      <View
        {...(solved ? {} : panResponder.panHandlers)}
        onLayout={(e) => setRoadW(e.nativeEvent.layout.width)}
        accessibilityRole={solved ? undefined : 'adjustable'}
        accessibilityLabel={solved ? undefined : `Дорожка к гласной ${vowel}. Веди котёнка мышкой или пальцем`}
        style={[styles.road, { height: roadH, borderRadius: SIZES.radiusLg, borderColor: laneColor }]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.roadFill,
            { width: fillWidth, backgroundColor: laneColor, borderRadius: SIZES.radiusLg },
          ]}
        />
        <View pointerEvents="none" style={styles.axis}>
          {Array.from({ length: 14 }).map((_, i) => (
            <View key={i} style={[styles.axisDash, { backgroundColor: laneDeep }]} />
          ))}
        </View>

        {!solved && (
          <View pointerEvents="none" style={styles.finishLine}>
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <View key={row} style={{ flex: 1, flexDirection: 'row' }}>
                <View style={{ width: 7, backgroundColor: row % 2 ? laneDeep : APP_THEME.surface }} />
                <View style={{ width: 7, backgroundColor: row % 2 ? APP_THEME.surface : laneDeep }} />
              </View>
            ))}
          </View>
        )}

        <Animated.View
          pointerEvents="none"
          style={[
            styles.kitten,
            {
              width: kitten,
              height: roadH - 4,
              left: 4,
              transform: [{ translateX }, { scale: kittenScale }],
            },
          ]}
        >
          <Image source={solved ? RACER_WIN : RACER} contentFit="contain" style={StyleSheet.absoluteFill} />
        </Animated.View>
        {solved && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Повторить слог ${syllable}`}
            disabled={locked}
            onPress={() => props.onReplay(vowel)}
            style={styles.repeatRoad}
          >
            <Text style={[styles.syllable, { borderColor: laneDeep }]}>{syllable}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Гласная: круг цвета буквы; после слога заливается (sliyanie__letter--end) */}
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <View ref={vowelRef} collapsable={false}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={solved ? `Слог ${syllable}, прослушать снова` : `Гласная ${vowel}, веди котёнка`}
            onPress={() => (solved ? props.onReplay(vowel) : locked || runningRef.current ? undefined : run())}
            disabled={locked}
            activeOpacity={0.85}
            style={[
              styles.circle,
              {
                width: circle,
                height: circle,
                borderRadius: circle / 2,
                backgroundColor: solved ? laneColor : APP_THEME.surface,
                borderColor: laneColor,
                ...SIZES.shadowSm,
              },
            ]}
          >
            <Text
              style={[
                styles.circleText,
                { fontSize: Math.round(circle * 0.5), color: solved ? APP_THEME.textOnAccent : laneDeep },
              ]}
            >
              {vowel}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

// ─── Экран ───────────────────────────────────────────────
export default function DorozhkaScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const subscriptionActive = useSubscriptionActive();

  const [consonant, setConsonant] = useState('М');
  const [chunkIndex, setChunkIndex] = useState(0);
  /** Разгаданные слоги текущей согласной (все раунды). */
  const [merged, setMerged] = useState<string[]>([]);
  /** Гласная, которую сейчас ведём (блокирует остальные дорожки). */
  const [runningVowel, setRunningVowel] = useState<string | null>(null);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [skiaBurst, setSkiaBurst] = useState({ tick: 0, x: 0, y: 0 });
  const [showDone, setShowDone] = useState(false);
  const [groupOpen, setGroupOpen] = useState<GroupTitle | null>(null);

  const consonantRef = useRef(consonant);
  const chunkRef = useRef(chunkIndex);
  const mergedRef = useRef(merged);
  consonantRef.current = consonant;
  chunkRef.current = chunkIndex;
  mergedRef.current = merged;

  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const announce = useCallback((text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      pendingTimeoutsRef.current = pendingTimeoutsRef.current.filter((x) => x !== id);
      fn();
    }, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  const afterSyllable = useCallback(
    (c: string, chunkNow: number, nextMerged: string[]) => {
      const allSyllables = dorozhkaSyllablesOf(c);
      const chunkVowels = DOROZHKA_GRID[c]?.[chunkNow] ?? [];
      const chunkDone = chunkVowels.every((v) => nextMerged.includes(c + v));

      if (nextMerged.length >= allSyllables.length) {
        schedule(() => {
          if (consonantRef.current !== c) return;
          setConfettiTrigger((n) => n + 1);
          void addStars(1);
          setShowDone(true);
        }, reduceMotion ? 600 : DONE_DELAY_MS);
      } else if (chunkDone) {
        schedule(() => {
          if (consonantRef.current !== c || chunkRef.current !== chunkNow) return;
          setChunkIndex((i) => i + 1);
        }, reduceMotion ? 400 : NEXT_CHUNK_DELAY_MS);
      }
    },
    [reduceMotion, schedule],
  );

  const handleFinish = useCallback(
    (vowel: string, center?: { x: number; y: number }) => {
      const c = consonantRef.current;
      const syllable = c + vowel;
      if (mergedRef.current.includes(syllable)) return;

      // Веб-дорожка сама отпускает согласную в гласную на том же источнике.
      if (center) {
        void playSyllableSound(syllable).then((played) => {
          if (!played && __DEV__) console.warn(`[dorozhka] нет mp3 слога: ${syllable}`);
        });
        setSkiaBurst((b) => ({ tick: b.tick + 1, x: center.x, y: center.y }));
      }
      announce(`${syllable}! Молодец!`);
      void incrementBestScore('dorozhkaSyllables', 1);

      const next = [...mergedRef.current, syllable];
      mergedRef.current = next;
      setMerged(next);
      afterSyllable(c, chunkRef.current, next);
    },
    [afterSyllable, announce],
  );

  const handleReplay = useCallback((vowel: string) => {
    void playSyllableSound(consonantRef.current + vowel);
  }, []);

  const handleRunStart = useCallback((vowel: string) => {
    playSfx('click');
    setRunningVowel(vowel);
  }, []);

  const handleRunEnd = useCallback(() => setRunningVowel(null), []);

  const pickConsonant = useCallback(
    (letter: string, restart = false) => {
      if (runningVowel || (!restart && letter === consonantRef.current)) return;
      playSfx('click');
      pendingTimeoutsRef.current.forEach(clearTimeout);
      pendingTimeoutsRef.current = [];
      mergedRef.current = [];
      setMerged([]);
      setChunkIndex(0);
      setShowDone(false);
      stopSyllableSound();
      setConsonant(letter);
      announce(`Согласная ${letter}. Веди котёнка к гласной!`);
    },
    [announce, runningVowel],
  );

  const handleDoneNext = useCallback(() => {
    setShowDone(false);
    pickConsonant(dorozhkaNextConsonant(consonantRef.current));
  }, [pickConsonant]);

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('dorozhka');
      refreshSoundSettings();

      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        stopSyllableSound();
      };
    }, []),
  );

  // ─── Раскладка ───────────────────────────────────────────
  const paddingH = r.padding;
  const isPhone = r.isSmall || r.isMobilePhone;
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const tabletViewport =
    r.isTablet || (r.isWeb && Math.min(r.width, r.height) > 600 && r.width < 1400);
  const tightGroup = portraitPhone || tabletViewport;

  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  const chunk = DOROZHKA_GRID[consonant]?.[chunkIndex] ?? [];
  const allSyllables = dorozhkaSyllablesOf(consonant);
  const doneInConsonant = merged.filter((s) => s[0] === consonant).length;

  // Круги 56 и дорога 64 - как на сайте; на телефоне чуть меньше
  const circle = Math.max(44, Math.min(r.s(56), portraitPhone ? 48 : 56));
  const roadH = r.height <= 350 ? 46 : Math.max(48, r.s(portraitPhone ? 58 : 64));
  const kitten = Math.round((roadH - 4) * 10 / 9);
  const laneGap = r.height <= 350 ? 6 : r.s(portraitPhone ? 8 : 12);
  // Ландшафт: группы согласных - кнопками с модалкой
  const groupsAsModal = !portraitPhone;

  const desktopRsy = r.isWeb && !r.isMobilePhone && !tabletViewport && r.width >= 1400 && !isYandexPlatform();
  const bannerHeight =
    r.isWeb && !r.isMobilePhone && !subscriptionActive && !tabletViewport && !desktopRsy ? 56 : 0;
  const rsyShown = isRsySurfaceEnabled() && (tightGroup || desktopRsy);
  const rsySize = adaptiveRsySize(r, portraitPhone);
  const banner = rsyShown ? (
    <View style={[styles.rsyArea, { paddingTop: BANNER_SAFE_GAP }]}>
      <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
    </View>
  ) : r.isWeb && !r.isMobilePhone && !tabletViewport && !desktopRsy ? <AdBanner height={bannerHeight} /> : null;

  if (r.isWeb) {
    return (
      <div style={{ display: 'flex', flex: 1, flexDirection: 'column', minHeight: 0, overflow: 'clip' }}>
        <ScreenBackground preset="dorozhka" style={{ overflow: 'visible' }}>
          <SafeAreaView style={SCREEN_STYLES.safeArea}>
            <Stack.Screen options={{ title: 'Тянем дорожку' }} />
            <TrackGame consonant={consonant} vowels={chunk} syllables={allSyllables} merged={merged}
              onFinish={handleFinish} onPick={pickConsonant} done={showDone} still={reduceMotion} />
            {banner}
          </SafeAreaView>
        </ScreenBackground>
      </div>
    );
  }

  const renderGroupRow = (group: DorozhkaGroup) => (
    <View key={group.title} style={styles.groupRow}>
      <Text style={[styles.groupLabel, { width: r.s(portraitPhone ? 78 : 66) }]} numberOfLines={1}>
        {group.title}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.groupScroll}
        style={styles.groupScrollWrap}
      >
        {group.letters.map((letter) => renderLetterPill(letter, Math.max(44, r.s(portraitPhone ? 46 : 52))))}
      </ScrollView>
    </View>
  );

  const renderLetterPill = (letter: string, size: number) => {
    const active = letter === consonant;
    return (
      <TouchableOpacity
        key={letter}
        accessibilityRole="button"
        accessibilityLabel={`Слоги с буквой ${letter}${active ? ', выбрана' : ''}`}
        onPress={() => {
          setGroupOpen(null);
          pickConsonant(letter);
        }}
        activeOpacity={0.85}
        style={[
          styles.pickerPill,
          {
            width: size,
            height: size,
            borderRadius: SIZES.radiusMd,
            backgroundColor: active ? LETTER_COLORS[letter] ?? APP_THEME.accentBlue : APP_THEME.surface,
            borderColor: active ? DEEP_LETTER_COLORS[letter] ?? APP_THEME.accentBlue : APP_THEME.hairline,
            ...SIZES.shadowSm,
          },
        ]}
      >
        <Text
          style={{
            fontSize: Math.round(size * 0.46),
            fontWeight: '900',
            color: active ? APP_THEME.textOnAccent : DEEP_LETTER_COLORS[letter] ?? APP_THEME.textPrimary,
          }}
        >
          {letter}
        </Text>
      </TouchableOpacity>
    );
  };

  const openedGroup = DOROZHKA_GROUPS.find((g) => g.title === groupOpen);

  return (
    <ScreenBackground preset="dorozhka">
      <SafeAreaView style={SCREEN_STYLES.safeArea}>
        <Stack.Screen options={{ title: 'Тянем дорожку' }} />

        {/* Шапка: «Назад» · счётчик слогов · «Музыка» */}
        <View
          style={[
            SCREEN_STYLES.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH },
          ]}
        >
          <View style={styles.topZone}>
            <BackButton />
          </View>
          <View style={styles.topZoneCenter}>
            <View style={styles.counterBadge} accessibilityLiveRegion="polite">
              <Text style={{ fontSize: r.s(15), color: APP_THEME.textPrimary, fontWeight: '800' }}>
                Слоги с {consonant}: {doneInConsonant} из {allSyllables.length}
              </Text>
            </View>
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* Стопка дорожек раунда */}
        <ScrollView
          style={styles.stageScroll}
          contentContainerStyle={[styles.stage, { gap: laneGap, paddingHorizontal: paddingH }]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!runningVowel}
        >
          {chunk.map((vowel) => (
            <Lane
              key={`${consonant}-${chunkIndex}-${vowel}`}
              consonant={consonant}
              vowel={vowel}
              solved={merged.includes(consonant + vowel)}
              locked={runningVowel !== null && runningVowel !== vowel}
              circle={circle}
              roadH={roadH}
              kitten={kitten}
              onRunStart={handleRunStart}
              onRunEnd={handleRunEnd}
              onFinish={handleFinish}
              onReplay={handleReplay}
            />
          ))}
        </ScrollView>

        {/* Выбор согласной: ряды на портрете, кнопки-группы на ландшафте */}
        <View style={[styles.pickerZone, { paddingHorizontal: paddingH }]}>
          {groupsAsModal
            ? (
              <View style={styles.groupButtons}>
                {DOROZHKA_GROUPS.map((group) => {
                  const hasCurrent = group.letters.includes(consonant);
                  return (
                    <TouchableOpacity
                      key={group.title}
                      accessibilityRole="button"
                      accessibilityLabel={`Группа ${group.title}`}
                      onPress={() => setGroupOpen(group.title)}
                      activeOpacity={0.85}
                      style={[
                        styles.groupButton,
                        {
                          height: Math.round(r.s(40)),
                          borderRadius: SIZES.radiusRound,
                          backgroundColor: hasCurrent ? APP_THEME.accentBlue : APP_THEME.surface,
                          ...SIZES.shadowSm,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: r.s(15),
                          fontWeight: '800',
                          color: hasCurrent ? APP_THEME.textOnAccent : APP_THEME.textPrimary,
                        }}
                      >
                        {group.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )
            : DOROZHKA_GROUPS.map(renderGroupRow)}
        </View>

        {banner}

        <Text style={styles.srLive} aria-live="polite">
          {liveMsg.n > 0 ? `${liveMsg.n}:${liveMsg.text}` : ''}
        </Text>

        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        <SkiaStarBurst trigger={skiaBurst.tick} x={skiaBurst.x} y={skiaBurst.y} reduceMotion={reduceMotion} />

        {/* Модалка группы (ландшафт): буквы группы */}
        <Modal visible={!!openedGroup} transparent animationType="fade" onRequestClose={() => setGroupOpen(null)}>
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, SIZES.shadowXl]}>
              <Text style={styles.modalTitle}>{openedGroup?.title}</Text>
              <View style={styles.modalLetters}>
                {openedGroup?.letters.map((letter) => renderLetterPill(letter, 52))}
              </View>
              <FlowButton
                title="Закрыть"
                onPress={() => setGroupOpen(null)}
                reduceMotion={reduceMotion}
                accessibilityLabel="Закрыть выбор буквы"
                variant="outline"
                pillStyle={{ paddingHorizontal: 24 }}
                textStyle={{ fontSize: 17 }}
              />
            </View>
          </View>
        </Modal>

        {/* Модалка: все слоги согласной прочитаны */}
        <Modal visible={showDone} transparent animationType="fade" onRequestClose={() => setShowDone(false)}>
          <ScrollView contentContainerStyle={[styles.modalBackdrop, styles.rewardBackdrop]}>
            <View style={[styles.modalCard, SIZES.shadowXl, styles.rewardCard]}>
              {r.height >= 480 && <Image source={RACER_WIN} style={{ width: 96, height: 86 }} />}
              <Text style={styles.modalTitle}>Слоги с {consonant} прочитаны!</Text>
              <View style={styles.syllableList}>
                {allSyllables.map((syllable) => (
                  <TouchableOpacity
                    key={syllable}
                    accessibilityRole="button"
                    accessibilityLabel={`Послушать слог ${syllable}`}
                    onPress={() => handleReplay(syllable[1])}
                    style={[styles.replayButton, { borderColor: DEEP_LETTER_COLORS[syllable[1]] }]}
                  >
                    <Text style={styles.replayText}>{syllable}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <FlowButton
                title={`Дальше - ${dorozhkaNextConsonant(consonant)} →`}
                onPress={handleDoneNext}
                reduceMotion={reduceMotion}
                accessibilityLabel={`Выбрать согласную ${dorozhkaNextConsonant(consonant)}`}
                pillStyle={{ paddingHorizontal: 28 }}
                textStyle={{ fontSize: 19 }}
              />
              <FlowButton
                title="Выбрать самому"
                onPress={() => setShowDone(false)}
                reduceMotion={reduceMotion}
                accessibilityLabel="Выбрать согласную самому"
                variant="outline"
                pillStyle={{ paddingHorizontal: 24, marginTop: 8 }}
                textStyle={{ fontSize: 17 }}
              />
            </View>
          </ScrollView>
        </Modal>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  topZone: { flex: 1, alignItems: 'flex-start' },
  topZoneCenter: { flex: 2, alignItems: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },

  counterBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },

  stageScroll: { flex: 1 },
  stage: {
    paddingVertical: 6, flexGrow: 1, justifyContent: 'center',
    width: '100%', maxWidth: 1024, alignSelf: 'center',
  },

  lane: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  circleText: { fontWeight: '900', textAlign: 'center' },

  road: {
    flex: 1,
    minWidth: 64,
    borderWidth: 2,
    backgroundColor: APP_THEME.surface,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  roadFill: { position: 'absolute', left: 0, top: 0, bottom: 0, opacity: 0.28 },
  axis: {
    position: 'absolute',
    left: 20,
    right: 20,
    top: '50%',
    marginTop: -2,
    height: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    opacity: 0.45,
  },
  axisDash: { width: 6, height: 4, borderRadius: SIZES.radiusRound },
  kitten: { position: 'absolute' },
  finishLine: { position: 'absolute', top: 0, bottom: 0, right: 12, opacity: 0.65 },
  repeatRoad: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  syllable: {
    color: APP_THEME.textPrimary, backgroundColor: APP_THEME.surface,
    fontWeight: '900', fontSize: 21, paddingHorizontal: 10, paddingVertical: 2,
    borderWidth: 2, borderRadius: SIZES.radiusRound,
  },

  pickerZone: { gap: 6, paddingBottom: 4 },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  groupLabel: {
    color: APP_THEME.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
  },
  groupScrollWrap: { flex: 1 },
  groupScroll: { gap: 8, paddingRight: 12 },
  groupButtons: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  groupButton: {
    minHeight: 44,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },
  pickerPill: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },

  rsyArea: { alignItems: 'center' },
  srLive: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    maxWidth: 460,
  },
  modalLetters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  rewardBackdrop: { flex: undefined, flexGrow: 1, padding: 8 },
  rewardCard: { padding: 12, gap: 8, maxWidth: 452 },
  syllableList: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  replayButton: {
    width: 54, height: 46, justifyContent: 'center', alignItems: 'center',
    backgroundColor: APP_THEME.surfaceLight, borderWidth: 2, borderRadius: SIZES.radiusMd,
  },
  replayText: { fontSize: 21, fontWeight: '900', color: APP_THEME.textPrimary },
  modalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
});
