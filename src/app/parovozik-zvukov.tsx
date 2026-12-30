/**
 * «Паровозик звуков» (/parovozik-zvukov): мини-игра на фонематический слух -
 * где звук спрятался в слове: в начале, в середине или в конце.
 * Адаптация bukwosha.ru/parovozik-zvukov/, проход расширен: 12 грузов
 * вместо 8 (4 на каждое положение), пул 41 слово (data/parovozik.ts).
 *
 * Задание: звук-буква → слово → вопрос (запись владельца). Ребёнок тащит груз-картинку
 * в вагон и отпускает; или тапает груз, потом вагон. Верный вагон принимает
 * груз, звучит похвала и слово целиком, «Дальше» ведёт к новому грузу.
 *
 * Ошибки мягкие: 1-я - тряска вагона и «Не тот вагон»; 2-я - пульс верного
 * вагона и повтор звука; 4-я - груз кладёт сам паровоз (автопоказа до этого нет).
 *
 * Озвучка - ТОЛЬКО playVoiceSequence (гейт «первый тап» встроен, prefetch-
 * монтаж молчит); эффекты - playSfx; фразы задания и похвалы - записи
 * владельца (frazy/, шаг 'action'; TTS - только запасным текстом).
 * Рекорд: incrementBestScore('parovozikWords') за каждый верный груз;
 * звезда - за полный проход (addStars(1)).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Stack, useFocusEffect } from 'expo-router';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  PanResponder,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import { Image } from 'expo-image';
import { CargoPicture, Engine, Wagon } from '../components/SoundTrain';
import { Journey, Station } from '../components/soundTrain/Platform.web';
import { ink as TRAIN_INK } from '../components/soundTrain/TrainArt.web';
import { Speaker } from '../components/missingLetter/StarArt.web';
import { whenRouteReady } from '../utils/routeGate';
import FlowButton from '../components/common/FlowButton';
import MusicButton from '../components/MusicButton';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import ScreenBackground from '../components/ScreenBackground';
import { SkiaConfettiOnDemand as Confetti, SkiaStarBurstOnDemand as SkiaStarBurst } from '../components/skia/SkiaEffects';

import {
  PAROVOZIK_AUTO_AFTER,
  PAROVOZIK_HINT_AFTER,
  PAROVOZIK_POS_NAMES,
  PAROVOZIK_POS_SHORT,
  PAROVOZIK_RUN_SIZE,
  parovozikSessionOrder,
  type ParovozikPos,
  type ParovozikRound,
} from '../data/parovozik';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { addStars, incrementBestScore } from '../utils/storage';
import { isYandexPlatform } from '../utils/yandex';
import { useSubscriptionActive } from '../utils/subscription';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { LETTER_COLORS } from '../utils/studyColors';
import { useReduceMotion } from '../utils/motion';
import { soundTrainLayout } from '../utils/soundTrainLayout';
import { useResponsive } from '../utils/responsive';
import { preloadForRoute } from '../utils/mediaPreloader';
import { playSfx, refreshSoundSettings, stopActionSound, stopLetterSound, stopSyllableSound, stopWordSound } from '../utils/sounds';
import { Speech } from '../utils/speech';
import { playVoiceSequence, type VoiceSequenceHandle, type VoiceStep } from '../utils/voiceSequence';
import { shuffle } from '../utils/randomize';

type Phase = 'intro' | 'play' | 'done';

const POS_LIST: ParovozikPos[] = [1, 2, 3];
const TASK_QUESTION = 'Где спрятался этот звук: в начале, в середине или в конце?';
/** Пауза между шагами голоса: записи не слипаются. */
const VOICE_GAP_MS = 200;

function soundStep(sound: string): VoiceStep {
  return Platform.OS === 'web'
    ? { kind: 'action', key: `parovozik-${sound}` }
    : { kind: 'letter', letter: sound };
}

/** Задание раунда: звук → слово → вопрос. */
function roundSteps(round: ParovozikRound): VoiceStep[] {
  return [
    soundStep(round.sound),
    { kind: 'word', word: round.word.toLowerCase() },
    { kind: 'action', key: 'gde-spryatalsya-zvuk', fallback: TASK_QUESTION },
  ];
}

const POS_PRAISE_KEY: Record<ParovozikPos, string> = {
  1: 'verno-gruz-v-nachale',
  2: 'verno-gruz-v-seredine',
  3: 'verno-gruz-v-konce',
};

type WagonAnim = { shake: Animated.Value; shakeX: Animated.AnimatedInterpolation<number>; pulse: Animated.Value };

function makeWagonAnim(): Record<ParovozikPos, WagonAnim> {
  const make = (): WagonAnim => {
    const shake = new Animated.Value(0);
    return {
      shake,
      shakeX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }),
      pulse: new Animated.Value(1),
    };
  };
  return { 1: make(), 2: make(), 3: make() };
}

export default function ParovozikScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const subscriptionActive = useSubscriptionActive();

  const [phase, setPhase] = useState<Phase>('intro');
  const [order, setOrder] = useState<ParovozikRound[]>([]);
  const [index, setIndex] = useState(0);
  // Поколение прохода: новый старт озвучивает первое задание заново
  const [runId, setRunId] = useState(0);
  const [review, setReview] = useState<ParovozikRound | null>(null);
  const [selected, setSelected] = useState(false);
  const [misses, setMisses] = useState(0);
  const [solved, setSolved] = useState(false);
  const [hintPos, setHintPos] = useState<ParovozikPos | null>(null);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [skiaBurst, setSkiaBurst] = useState({ tick: 0, x: 0, y: 0 });

  const lockRef = useRef(false);
  const roundVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const wagonRefs = useRef<Partial<Record<ParovozikPos, View | null>>>({});
  const wagonRects = useRef<Partial<Record<ParovozikPos, { x: number; y: number; w: number; h: number }>>>({});
  const wagonAnim = useRef(makeWagonAnim()).current;
  const trainY = useRef(new Animated.Value(0)).current;
  const cargoPan = useRef(new Animated.ValueXY()).current;

  const round = order[index];
  const isLast = index >= order.length - 1;

  const listen = useCallback(() => {
    roundVoiceRef.current = playVoiceSequence(Platform.OS === 'web'
      ? [{ kind: 'action', key: 'parovozik-start' }]
      : [{ kind: 'action', key: 'logopediya-parovozik-title' },
        { kind: 'action', key: 'logopediya-parovozik-intro' }], { gapMs: 180 });
  }, []);

  // Ждём и фокус, и снятие загрузочной заставки. При прямой ссылке первый
  // запуск остаётся тихим до нажатия динамика (гейт playVoiceSequence).
  useFocusEffect(useCallback(() => {
    if (phase !== 'intro') return;
    let cancel = () => {};
    const timer = setTimeout(() => {
      cancel = whenRouteReady('parovozik-zvukov', () => {
        if (!roundVoiceRef.current) listen();
      });
    }, 180);
    return () => {
      clearTimeout(timer);
      cancel();
      roundVoiceRef.current?.cancel();
      roundVoiceRef.current = null;
    };
  }, [listen, phase]));

  // ─── Раскладка ───────────────────────────────────────────
  const paddingH = r.padding;
  const isPhone = r.isSmall || r.isMobilePhone;
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const tabletViewport =
    r.isTablet || (r.isWeb && Math.min(r.width, r.height) > 600 && r.width < 1400);
  const tightGroup = portraitPhone || tabletViewport;

  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = Math.max(44, Math.min(r.isWeb ? 54 : Infinity, r.s(r.isSmall ? 44 : 52)));
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const headerIconEmoji = Math.round(topBarBtnH * 0.45);

  const availW = r.width - paddingH * 2;
  const nextRowH = Math.max(52, r.s(56));

  // Баннеры: та же схема, что у «Ребусов» (веб; РСЯ-заглушка - портрет и планшеты)
  const desktopRsy = r.isWeb && !r.isMobilePhone && !tabletViewport && r.width >= 1400 && !isYandexPlatform();
  const bannerHeight =
    r.isWeb && !r.isMobilePhone && !subscriptionActive && !tabletViewport && !desktopRsy ? 56 : 0;
  const rsyShown = isRsySurfaceEnabled() && (tightGroup || desktopRsy);
  const rsySize = adaptiveRsySize(r, portraitPhone);
  const fieldHeight = r.height - topBarH - nextRowH - bannerHeight - (rsyShown ? BANNER_SAFE_GAP + rsySize.height : 0);
  const badgeSize = r.s(isPhone ? 44 : 52);
  const { compact, wagonW, cargoSize } = soundTrainLayout(r.width, fieldHeight, badgeSize + 2 * r.s(6));
  const locoW = wagonW * 1.12;
  const soundBadge = compact ? 32 : badgeSize;

  // ─── Фокус: прогрев + cleanup голоса ────────────────────
  useFocusEffect(
    useCallback(() => {
      preloadForRoute('parovozik-zvukov');
      refreshSoundSettings();

      return () => {
        roundVoiceRef.current?.cancel();
        roundVoiceRef.current = null;
        Speech.stop();
        stopWordSound();
        stopLetterSound();
        stopSyllableSound();
        stopActionSound();
      };
    }, []),
  );

  // ─── Анимации ────────────────────────────────────────────
  const shakeWagon = useCallback(
    (pos: ParovozikPos) => {
      if (reduceMotion) return;
      const a = wagonAnim[pos].shake;
      a.setValue(0);
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(a, { toValue: -1, duration: 60, useNativeDriver: true }),
        Animated.timing(a, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
    },
    [reduceMotion, wagonAnim],
  );

  const pulseWagon = useCallback(
    (pos: ParovozikPos) => {
      if (reduceMotion) return;
      const a = wagonAnim[pos].pulse;
      a.setValue(1);
      Animated.loop(
        Animated.sequence([
          Animated.timing(a, { toValue: 1.1, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(a, { toValue: 1, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
        { iterations: 3 },
      ).start();
    },
    [reduceMotion, wagonAnim],
  );

  const stopPulses = useCallback(() => {
    POS_LIST.forEach((pos) => {
      wagonAnim[pos].pulse.stopAnimation(() => wagonAnim[pos].pulse.setValue(1));
    });
  }, [wagonAnim]);

  /** Удачная сцепка: состав подпрыгивает, от вагона разлетается звёздный салют. */
  const celebrate = useCallback(
    (pos: ParovozikPos) => {
      if (!reduceMotion) {
        trainY.setValue(0);
        Animated.sequence([
          Animated.timing(trainY, { toValue: -8, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(trainY, { toValue: 0, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        ]).start();
      }
      const node = wagonRefs.current[pos];
      const reveal = (x: number, y: number) => setSkiaBurst((prev) => ({ tick: prev.tick + 1, x, y }));
      if (node?.measureInWindow && !reduceMotion) {
        node.measureInWindow((x, y, w, h) => reveal(x + w / 2, y + h / 2));
      }
    },
    [reduceMotion, trainY],
  );

  // ─── Озвучка раунда: при старте и при каждом новом грузе ───
  useEffect(() => {
    if (phase !== 'play' || !round) return;
    roundVoiceRef.current?.cancel();
    roundVoiceRef.current = playVoiceSequence(roundSteps(round), { gapMs: VOICE_GAP_MS });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, index, phase]);

  // ─── Старт и переходы ────────────────────────────────────
  const startRun = useCallback(() => {
    roundVoiceRef.current?.cancel();
    playSfx('click');
    stopPulses();
    setReview(null);
    setOrder(parovozikSessionOrder(shuffle));
    setIndex(0);
    setRunId((n) => n + 1);
    setSelected(false);
    setMisses(0);
    setSolved(false);
    setHintPos(null);
    lockRef.current = false;
    cargoPan.setValue({ x: 0, y: 0 });
    setPhase('play');
  }, [cargoPan, stopPulses]);

  const finishRun = useCallback(() => {
    setPhase('done');
    setConfettiTrigger((c) => c + 1);
    roundVoiceRef.current?.cancel();
    roundVoiceRef.current = playVoiceSequence(
      [
        { kind: 'action', key: 'molodets-vse-gruzy-v-vagonah', fallback: 'Молодец! Все грузы в вагонах!' },
      ],
      { gapMs: 250 },
    );
    void addStars(1).catch(() => {});
  }, []);

  const handleNext = useCallback(() => {
    if (!solved || phase !== 'play') return;
    playSfx('click');
    if (isLast) {
      finishRun();
      return;
    }
    stopPulses();
    lockRef.current = false;
    setIndex((i) => i + 1);
    setSelected(false);
    setMisses(0);
    setSolved(false);
    setHintPos(null);
    cargoPan.setValue({ x: 0, y: 0 });
  }, [solved, phase, isLast, finishRun, stopPulses, cargoPan]);

  // ─── Приём груза ─────────────────────────────────────────
  /** Верный вагон: груз встаёт на место, похвала и слово целиком. */
  const placeCorrect = useCallback(
    (cur: ParovozikRound, auto: boolean) => {
      lockRef.current = true;
      setSolved(true);
      setSelected(false);
      setHintPos(null);
      stopPulses();
      playSfx('correct');
      void incrementBestScore('parovozikWords').catch(() => {});
      celebrate(cur.pos);

      const text = auto
        ? `Кладём груз в вагон «${PAROVOZIK_POS_SHORT[cur.pos]}». Верно!`
        : `Верно! Звук ${cur.sound} — ${PAROVOZIK_POS_NAMES[cur.pos]}.`;
      setLiveMsg((m) => ({ n: m.n + 1, text }));
      AccessibilityInfo.announceForAccessibility(`${text} ${cur.word}`);

      roundVoiceRef.current = playVoiceSequence(
        [
          auto
            ? { kind: 'action', key: 'kladem-gruz-v-vagon-verno', fallback: text }
            : { kind: 'action', key: POS_PRAISE_KEY[cur.pos], fallback: text },
          { kind: 'word', word: cur.word.toLowerCase() },
        ],
        { gapMs: 250 },
      );
    },
    [celebrate, stopPulses],
  );

  const deliver = useCallback(
    (pos: ParovozikPos, auto: boolean) => {
      if (!round || solved || lockRef.current || phase !== 'play') return;
      roundVoiceRef.current?.cancel();

      if (pos === round.pos) {
        placeCorrect(round, auto);
        return;
      }

      playSfx('wrong');
      shakeWagon(pos);
      const nextMiss = misses + 1;
      setMisses(nextMiss);
      setSelected(false);

      if (nextMiss >= PAROVOZIK_AUTO_AFTER) {
        // Не наказываем: правильный вагон находим сами
        placeCorrect(round, true);
        return;
      }

      const steps: VoiceStep[] = [
        { kind: 'action', key: 'ne-tot-vagon-popytay-eshchyo', fallback: 'Не тот вагон! Попробуй ещё.' },
      ];
      if (nextMiss >= PAROVOZIK_HINT_AFTER) {
        setHintPos(round.pos);
        pulseWagon(round.pos);
        steps.push(soundStep(round.sound));
      }
      setLiveMsg((m) => ({ n: m.n + 1, text: 'Попробуй ещё' }));
      roundVoiceRef.current = playVoiceSequence(steps, { gapMs: VOICE_GAP_MS });
    },
    [round, solved, phase, misses, placeCorrect, shakeWagon, pulseWagon],
  );

  /** Тап по вагону без выбранного груза - голосом называем его место. */
  const tapWagonInfo = useCallback((pos: ParovozikPos) => {
    playSfx('click');
    const posKey =
      pos === 1 ? 'v-nachale-slova' : pos === 2 ? 'v-seredine-slova' : 'v-konce-slova';
    roundVoiceRef.current = playVoiceSequence(
      [
        { kind: 'action', key: 'zvuk' },
        { kind: 'action', key: posKey },
      ],
      { gapMs: 80 },
    );
  }, []);

  // Тап по грузу: «взять» (потом тап по вагону) - звучит его звук
  const toggleSelect = useCallback(() => {
    if (!round || solved || phase !== 'play') return;
    const next = !selected;
    setSelected(next);
    if (next) {
      roundVoiceRef.current = playVoiceSequence([soundStep(round.sound)], { gapMs: 0 });
    }
  }, [round, solved, phase, selected]);

  const measureWagons = useCallback(() => {
    POS_LIST.forEach((pos) => {
      wagonRefs.current[pos]?.measureInWindow((x, y, w, h) => {
        wagonRects.current[pos] = { x, y, w, h };
      });
    });
  }, []);

  const wagonAt = useCallback((px: number, py: number): ParovozikPos | null => {
    for (const pos of POS_LIST) {
      const rect = wagonRects.current[pos];
      if (rect && px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h) return pos;
    }
    return null;
  }, []);

  // Актуальные значения для PanResponder (он создаётся один раз)
  const latest = useRef({
    canPlay: false,
    reduceMotion,
    deliver: (_pos: ParovozikPos) => {},
    toggle: () => {},
  });
  useEffect(() => {
    latest.current = {
      reduceMotion,
      canPlay: phase === 'play' && !solved && !!round,
      deliver: (pos) => deliver(pos, false),
      toggle: toggleSelect,
    };
  });

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => latest.current.canPlay,
        onPanResponderGrant: () => measureWagons(),
        onPanResponderMove: Animated.event([null, { dx: cargoPan.x, dy: cargoPan.y }], { useNativeDriver: false }),
        onPanResponderRelease: (e, g) => {
          if (Math.abs(g.dx) + Math.abs(g.dy) < 10) {
            cargoPan.setValue({ x: 0, y: 0 });
            latest.current.toggle();
            return;
          }
          const pos = wagonAt(e.nativeEvent.pageX, e.nativeEvent.pageY);
          if (latest.current.reduceMotion) cargoPan.setValue({ x: 0, y: 0 });
          else Animated.spring(cargoPan, { toValue: { x: 0, y: 0 }, friction: 7, useNativeDriver: false }).start();
          if (pos) latest.current.deliver(pos);
        },
        onPanResponderTerminate: () => cargoPan.setValue({ x: 0, y: 0 }),
      }),
    [cargoPan, measureWagons, wagonAt],
  );

  // ─── Кнопки ──────────────────────────────────────────────
  const handleRepeat = useCallback(() => {
    if (!round || phase !== 'play') return;
    playSfx('click');
    roundVoiceRef.current = playVoiceSequence(roundSteps(round), { gapMs: VOICE_GAP_MS });
  }, [round, phase]);

  const handleSoundTap = useCallback(() => {
    if (!round || phase !== 'play') return;
    playSfx('click');
    roundVoiceRef.current = playVoiceSequence([soundStep(round.sound)], { gapMs: 0 });
  }, [round, phase]);

  const handleWordTap = useCallback(() => {
    if (!round || phase !== 'play') return;
    playSfx('click');
    roundVoiceRef.current = playVoiceSequence([{ kind: 'word', word: round.word.toLowerCase() }], { gapMs: 0 });
  }, [round, phase]);

  const replayCargo = useCallback((cargo: ParovozikRound) => {
    roundVoiceRef.current = playVoiceSequence([
      soundStep(cargo.sound),
      { kind: 'word', word: cargo.word.toLowerCase() },
    ]);
  }, []);

  const handleWagonTap = useCallback(
    (pos: ParovozikPos) => {
      if (!round || phase !== 'play') return;
      if (solved && pos === round.pos) replayCargo(round);
      else if (selected) deliver(pos, false);
      else tapWagonInfo(pos);
    },
    [round, solved, phase, selected, deliver, tapWagonInfo, replayCargo],
  );

  // ─── Рендер ──────────────────────────────────────────────
  const counterText = phase === 'play' && round ? `Груз ${index + 1} из ${order.length || PAROVOZIK_RUN_SIZE}` : '';
  // Слово после победы не должно рваться: кегль по длине слова и ширине ряда
  const wordFont = round
    ? Math.max(18, Math.min(r.s(isPhone ? 34 : 44), Math.floor((compact ? availW - 180 : availW) / (round.word.length + 1))))
    : 20;
  const badgeColor = round ? LETTER_COLORS[round.sound] ?? APP_THEME.accentBlue : APP_THEME.accentBlue;

  const renderWagon = (pos: ParovozikPos) => {
    const anim = wagonAnim[pos];
    const isHint = hintPos === pos && !solved;
    const filled = solved && round?.pos === pos ? round : undefined;
    return (
      <TouchableOpacity
        key={pos}
        onPress={() => handleWagonTap(pos)}
        disabled={phase !== 'play'}
        accessibilityRole="button"
        accessibilityLabel={filled ? `Повторить звук ${filled.sound} и слово ${filled.word}` : `Вагон ${PAROVOZIK_POS_SHORT[pos]}: ${PAROVOZIK_POS_NAMES[pos]}`}
        activeOpacity={0.85}
      >
        <Animated.View
          ref={(node) => {
            wagonRefs.current[pos] = node as unknown as View;
          }}
          style={{
            transform: [{ translateX: anim.shakeX }, { scale: anim.pulse }],
          }}
        >
          <Wagon pos={pos} width={wagonW} hint={isHint} filled={filled} reduceMotion={reduceMotion} />
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const screen = (
    <ScreenBackground preset="parovozik" style={r.isWeb ? { overflow: 'visible' } : undefined}>
      <SafeAreaView style={SCREEN_STYLES.safeArea}>
        <Stack.Screen options={{ title: 'Паровозик звуков' }} />

        {/* Шапка: «Назад» · счётчик грузов · 🔁 повтор задания · «Музыка» */}
        <View
          style={[
            SCREEN_STYLES.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH },
          ]}
        >
          <View style={styles.topZone}>
            <BackButton size={r.isWeb ? topBarBtnH : undefined} />
          </View>
          <View style={styles.topZoneCenter}>
            {r.isWeb && counterText ? (
              <Journey count={index} total={order.length} solved={solved}/>
            ) : counterText ? (
              <View style={[styles.counterPill, { paddingVertical: r.s(6) }]}>
                <Text style={styles.counterText}>{counterText}</Text>
              </View>
            ) : null}
          </View>
          <View style={[styles.topZoneRight, styles.topRight]}>
            {phase === 'play' ? (
              <TouchableOpacity
                onPress={handleRepeat}
                accessibilityRole="button"
                accessibilityLabel="Повторить задание"
                style={[styles.iconButton, { width: topBarBtnH, height: topBarBtnH, borderRadius: SIZES.radiusRound }]}
              >
                {r.isWeb ? <span style={{ display:'flex', color: APP_THEME.accentBlueDark }}><Speaker size={headerIconEmoji}/></span>
                  : <Text style={{ fontSize: headerIconEmoji, lineHeight: headerIconEmoji * 1.1 }}>🔁</Text>}
              </TouchableOpacity>
            ) : null}
            {!portraitPhone && <MusicButton hideOnPhone />}
          </View>
        </View>

        {r.isWeb ? (
          <Station width={r.width} height={fieldHeight + nextRowH} still={reduceMotion}
            round={phase === 'intro' ? undefined : round} first={index === 0} last={isLast} selected={selected}
            solved={solved} misses={misses} hint={hintPos} onStart={startRun} onListen={listen}
            onInspect={handleWagonTap} onDrop={pos => deliver(pos, false)} onToggle={toggleSelect}
            onSound={handleSoundTap} onWord={handleWordTap} onNext={handleNext}/>
        ) : phase === 'intro' ? (
          <ScrollView contentContainerStyle={[styles.introZone, compact && styles.compactZone]}>
            <View style={[styles.introCard, SIZES.shadowMd, compact && styles.compactCard, portraitPhone && styles.phoneCard]}>
              {!compact && <Engine width={120} />}
              <Text style={styles.introTitle}>Паровоз привёз грузы</Text>
              <Text style={styles.introText}>
                В каждом грузе спрятался звук. Слушай задание и положи груз в нужный вагон: начало, середина или конец.
              </Text>
              <Text style={styles.introHint}>Включите звук: задание произносится вслух, читать не нужно.</Text>
              <FlowButton
                title="Начать 🚂"
                onPress={startRun}
                reduceMotion={reduceMotion}
                accessibilityLabel="Начать игру"
                pillStyle={{ paddingHorizontal: 28 }}
                textStyle={{ fontSize: 19 }}
              />
            </View>
          </ScrollView>
        ) : (
          <>
            {/* Паровоз и три вагона: цвет и подпись - по положению звука */}
            <View style={[styles.station, { marginTop: compact ? 0 : wagonW * 0.14 }]}>
              <Image
                source={require('../../assets/images/playsets/track.webp')}
                style={{ position: 'absolute', width: wagonW * 4.2, height: wagonW * 0.21, bottom: 0 }}
                contentFit="fill"
              />
              <Animated.View style={[styles.trainRow, { marginBottom: wagonW * 0.093, transform: [{ translateY: trainY }] }]}>
                <Engine width={locoW} steam={solved && !reduceMotion} />
                {POS_LIST.map(renderWagon)}
              </Animated.View>
            </View>

            {/* Груз сверху (его перетаскивают или тапают), под ним - звук и слово */}
            <View style={[styles.cargoZone, compact && styles.compactCargo]}>
              {solved && round ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Послушать слово ${round.word}`}
                  onPress={handleWordTap}
                  style={[styles.solvedRow, SIZES.shadowMd]}
                >
                  {Array.from(round.word).map((letter, i) => (
                    <Text key={i} style={[
                      styles.answerLetter, { fontSize: wordFont },
                      letter === round.sound && styles.foundLetter,
                    ]}>{letter}</Text>
                  ))}
                </TouchableOpacity>
              ) : round ? (
                <Animated.View
                  {...pan.panHandlers}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={`Груз: ${round.word.toLowerCase()}. Перетащи в вагон или тапни и выбери вагон`}
                  onAccessibilityTap={() => latest.current.toggle()}
                  style={[
                    styles.cargo,
                    {
                      width: cargoSize,
                      height: cargoSize,
                      borderRadius: SIZES.radiusXl,
                      borderColor: selected ? APP_THEME.accentAmber : APP_THEME.hairline,
                      borderWidth: selected ? 4 : 3,
                      transform: [{ translateX: cargoPan.x }, { translateY: cargoPan.y }],
                    },
                    SIZES.shadowMd,
                  ]}
                >
                  <CargoPicture round={round} size={cargoSize - 16} />
                </Animated.View>
              ) : null}
              <View style={[styles.soundRow, compact && { flexDirection: 'column', gap: 4 }]}>
                <TouchableOpacity
                  onPress={handleSoundTap}
                  accessibilityRole="button"
                  accessibilityLabel={round ? `Звук ${round.sound}, послушать` : 'Звук'}
                  style={[styles.soundPill, { paddingHorizontal: r.s(10), paddingVertical: compact ? 5 : r.s(6) }]}
                >
                  <View style={[styles.soundBadge, { width: soundBadge, height: soundBadge, borderRadius: SIZES.radiusRound, backgroundColor: badgeColor }]}>
                    <Text style={[styles.soundLetter, { fontSize: soundBadge * 0.55 }]}>{round?.sound ?? ''}</Text>
                  </View>
                  <Text style={styles.soundPillText}>🔊 звук</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleWordTap}
                  accessibilityRole="button"
                  accessibilityLabel="Послушать слово"
                  style={[styles.soundPill, { paddingHorizontal: r.s(12), paddingVertical: r.s(6) }]}
                >
                  <Text style={styles.soundPillText}>🔊 слово</Text>
                </TouchableOpacity>
              </View>

            </View>

            {/* Ряд «Дальше»: кнопка появляется после верного груза */}
            <View style={[styles.nextRow, { height: nextRowH, paddingHorizontal: paddingH }]}>
              {solved ? (
                <FlowButton
                  title={isLast ? 'Финиш 🚂' : 'Дальше →'}
                  onPress={handleNext}
                  reduceMotion={reduceMotion}
                  accessibilityLabel={isLast ? 'Завершить проход' : 'Дальше, следующий груз'}
                  pillStyle={{ paddingHorizontal: 22 }}
                  textStyle={{ fontSize: 18 }}
                />
              ) : null}
            </View>
          </>
        )}

        {/* РСЯ-заглушка (портрет телефона + планшеты) - схема «Ребусов» */}
        {rsyShown && (
          <View style={[styles.rsyArea, { paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}
        {/* Баннер Яндекс Игр - только веб, кроме планшетов */}
        {r.isWeb && !r.isMobilePhone && !tabletViewport && !desktopRsy && <AdBanner height={bannerHeight} />}

        {/* Скрытый живой регион скринридера */}
        <Text style={styles.srLive} aria-live="polite">
          {liveMsg.n > 0 ? `${liveMsg.n}:${liveMsg.text}` : ''}
        </Text>

        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        <SkiaStarBurst trigger={skiaBurst.tick} x={skiaBurst.x} y={skiaBurst.y} reduceMotion={reduceMotion} />

        {/* Финальная модалка: проход пройден */}
        <Modal visible={phase === 'done'} transparent animationType="fade" onRequestClose={startRun}>
          <ScrollView contentContainerStyle={styles.modalBackdrop}>
            <View style={[styles.modalCard, SIZES.shadowXl, compact && { gap: 3, paddingVertical: 6 }]}>
              {!compact && <Text style={[styles.modalTitle, r.isWeb && { color: APP_THEME.accentBlueDark }]}>Все грузы в вагонах!</Text>}
              <Text style={[styles.modalText, r.isWeb && { color: APP_THEME.accentBlueDark, fontWeight: '800' }]} accessibilityLiveRegion="polite">
                {review ? `${review.word} · ${review.sound} ${PAROVOZIK_POS_NAMES[review.pos]}` : 'Нажми на груз и послушай ещё раз'}
              </Text>
              {POS_LIST.map((pos) => (
                <View key={pos} style={styles.reviewRow}>
                  <Wagon pos={pos} width={compact ? 72 : 76} hint={false} reduceMotion
                    accent={r.isWeb ? TRAIN_INK[pos] : undefined} />
                  {order.filter((item) => item.pos === pos).map((item) => (
                    <TouchableOpacity
                      key={item.word}
                      accessibilityRole="button"
                      accessibilityLabel={`Послушать груз ${item.word}, звук ${item.sound} ${PAROVOZIK_POS_NAMES[pos]}`}
                      accessibilityState={{ selected: review === item }}
                      onPress={() => {
                        setReview(item);
                        replayCargo(item);
                      }}
                      style={[styles.reviewTile, review === item && styles.reviewSelected]}
                    >
                      <CargoPicture round={item} size={36} />
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
              <View style={styles.reviewActions}>
                <BackButton size={46} label="Выйти из игры" />
                <FlowButton
                  title="Ещё рейс 🚂"
                  onPress={startRun}
                  reduceMotion={reduceMotion}
                  accessibilityLabel="Играть ещё раз"
                  pillStyle={{ paddingHorizontal: 28 }}
                  textStyle={{ fontSize: 19 }}
                />
              </View>
            </View>
          </ScrollView>
        </Modal>
      </SafeAreaView>
    </ScreenBackground>
  );
  // Декор неба выступает за нижний край. При фокусе кнопки прокручиваемый
  // контейнер с overflow:hidden сдвигал всё поле вместе с кнопкой «Назад».
  return r.isWeb ? (
    <div style={{ display: 'flex', flex: 1, flexDirection: 'column', minHeight: 0, overflow: 'clip' }}>
      {screen}
    </div>
  ) : screen;
}

const styles = StyleSheet.create({
  topZone: { flex: 1, alignItems: 'flex-start' },
  topZoneCenter: { flex: 2, alignItems: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },
  topRight: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  counterPill: {
    paddingHorizontal: 16,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  counterText: { fontSize: 16, fontWeight: '800', color: APP_THEME.textPrimary },

  introZone: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  introCard: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 12,
    maxWidth: 380,
  },
  phoneCard: { paddingVertical: 12, paddingHorizontal: 12, gap: 8 },
  compactZone: { padding: 6 },
  compactCard: { maxWidth: 540, paddingVertical: 8, gap: 6 },
  introTitle: { fontSize: 22, fontWeight: '800', color: APP_THEME.textPrimary, textAlign: 'center' },
  introText: { fontSize: 16, lineHeight: 22, color: APP_THEME.textSecondary, textAlign: 'center' },
  introHint: { fontSize: 14, lineHeight: 19, color: APP_THEME.textSecondary, textAlign: 'center' },

  station: { alignItems: 'center' },
  trainRow: { flexDirection: 'row', alignItems: 'flex-end' },
  compactCargo: { flexDirection: 'row', gap: 20 },
  cargoZone: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  soundRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  soundPill: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  soundBadge: { alignItems: 'center', justifyContent: 'center' },
  soundLetter: { color: APP_THEME.textPrimary, fontWeight: '800' },
  soundPillText: { fontSize: 15, fontWeight: '700', color: APP_THEME.textPrimary },
  cargo: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderColor: APP_THEME.hairline,
  },
  solvedRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 48,
    backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusLg, padding: 8,
  },
  answerLetter: { color: APP_THEME.textPrimary, fontWeight: '900' },
  foundLetter: {
    backgroundColor: APP_THEME.accentYellow, color: APP_THEME.machineInk,
    borderRadius: SIZES.radiusSm, paddingHorizontal: 4, textDecorationLine: 'underline',
  },

  nextRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },

  rsyArea: { alignItems: 'center' },

  srLive: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },

  modalBackdrop: {
    flexGrow: 1, backgroundColor: APP_THEME.overlayLight,
    alignItems: 'center', justifyContent: 'center', padding: 8,
  },
  modalCard: {
    backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusXl,
    padding: 10, alignItems: 'center', gap: 6,
  },
  reviewRow: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  reviewActions: { flexDirection: 'row', gap: 18, alignItems: 'center' },
  reviewTile: {
    width: 46, height: 46, alignItems: 'center', justifyContent: 'center',
    borderRadius: SIZES.radiusSm, borderWidth: 2, borderColor: APP_THEME.hairline,
  },
  reviewSelected: { borderColor: APP_THEME.accentAmber, backgroundColor: APP_THEME.surfaceLight },
  modalTitle: { fontSize: 20, fontWeight: '800', color: APP_THEME.textPrimary, textAlign: 'center' },
  modalText: { fontSize: 14, lineHeight: 22, color: APP_THEME.textSecondary, textAlign: 'center' },
});
