import { petWin } from '../utils/petRewards';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { ActivityIndicator, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ColoredWord from '../components/ColoredWord';
import ScreenBackground from '../components/ScreenBackground';
import SideAdBanners from '../components/ads/SideAdBanners';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { bottomRsyLayout, BANNER_SAFE_GAP, sideBannersFit } from '../utils/rsyLayout';
import { fullAlphabetFor } from '../data/gameLetters';
import { useLang } from '../i18n/language';
import { useTimers } from '../hooks/useTimers';
import { showRewardedAd } from '../utils/ads';
import { showKidAlert } from '../utils/kidAlert';
import { useResponsive } from '../utils/responsive';
import { cancelVoiceSequence, playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { stopActionSound, stopLetterSound } from '../utils/sounds';
import { continueTrainerVoice } from '../utils/firstGesture';
import { trainerExamples, trainerParams } from '../utils/trainerPlan';
import { TrainerDeck } from '../components/trainer/TrainerDeck.web';
import { LETTER_COLORS } from '../utils/studyColors';
import { useReduceMotion } from '../utils/motion';
import { SCREEN_STYLES, SIZES, SKY_KEY, SKY_LETTER } from '../utils/sharedStyles';
import TileShine from '../components/TileShine';
import { useSubscriptionActive } from '../utils/subscription';
import { APP_THEME } from '../utils/theme';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import { getStars, spendStars } from '../utils/storage';
import { useSkiaLoaded } from '../components/vocab/skiaLoad';
import SkiaErrorBoundary from '../components/skia/SkiaErrorBoundary';
import {
  TRAINER_ROUND_STARS,
  TRAINER_STEP_ROUTE,
  TRAINER_STEPS_PER_ROUND,
  completeTrainerRound,
  consumeTrainerGate,
  getTrainerSession,
  loadTrainerProgress,
  openTrainerGate,
  setSessionRunning,
  startTrainerSession,
  trainerAdvance,
  type TrainerRoundResult,
  type TrainerSession,
  type TrainerStep,
} from '../utils/trainer';

/** Задержка голоса буквы, когда экран показал новую букву: экран успевает встать. */
const LETTER_VOICE_DELAY_MS = 300;
/** Пауза между засчитанной игрой и запуском следующей: уходит анимация возврата. */
const NEXT_GAME_DELAY_MS = 450;

export default function TrainerScreen() {
  const r = useResponsive();
  const router = useRouter();
  // Версия алфавита (2026-12-05): тренажёр водит буквы текущего языка -
  // «N из 33» / «N из 26» и подписи следуют за переключателем меню.
  const lang = useLang();
  const webDeck = r.isWeb && lang === 'ru';
  const { schedule } = useTimers();
  const subscriptionActive = useSubscriptionActive();
  const reduceMotion = useReduceMotion();
  const skiaReady = useSkiaLoaded();
  // Живая буква тренажёра: CanvasKit (веб) + анимации включены
  const livingCard = !webDeck && skiaReady === true && !reduceMotion;
  const LivingLetter = useMemo(
    () => (livingCard ? require('../components/skia/LivingAlphabetLetter').default : null),
    [livingCard],
  );

  /** Раунд в процессе (копия сессии - мини-игры меняют её в памяти). null - ждём «Далее». */
  const [round, setRound] = useState<TrainerSession | null>(null);
  /** Буква, которую показываем (следующая для выполнения). */
  const [letter, setLetter] = useState<string | null>(null);
  const [mastered, setMastered] = useState<string[]>([]);
  /** «Далее» открыто после видео/звёзд (или первый раунд). */
  const [gateOpen, setGateOpen] = useState(true);
  const [allDone, setAllDone] = useState(false);
  const [lastResult, setLastResult] = useState<TrainerRoundResult | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const focused = useRef(false);
  const opening = useRef(false);
  const voiceRef = useRef<VoiceSequenceHandle | null>(null);
  const letterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Голос и отложенные запуски экрана: буква и задания не должны звучать друг поверх друга. */
  const cancelScreenVoice = useCallback(() => {
    if (letterTimerRef.current) clearTimeout(letterTimerRef.current);
    letterTimerRef.current = null;
    if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
    nextTimerRef.current = null;
    voiceRef.current?.cancel();
    voiceRef.current = null;
    cancelVoiceSequence();
  }, []);

  const speakLetter = useCallback((target: string, word?: string) => {
    if (letterTimerRef.current) clearTimeout(letterTimerRef.current);
    letterTimerRef.current = null;
    voiceRef.current = playVoiceSequence([
      { kind: 'letter', letter: target },
      ...(word ? [{ kind: 'word' as const, word }] : []),
    ]);
  }, []);

  const announceLetter = useCallback(
    (target: string) => {
      cancelScreenVoice();
      letterTimerRef.current = schedule(() => {
        letterTimerRef.current = null;
        speakLetter(target, webDeck ? trainerExamples(target)[0]?.word : undefined);
      }, LETTER_VOICE_DELAY_MS);
    },
    [cancelScreenVoice, schedule, speakLetter, webDeck],
  );

  /** Запуск следующей игры раунда: задание озвучивает сама игра (тренажёр молчит). */
  const playStep = useCallback(() => {
    const s = getTrainerSession();
    if (!s || !focused.current || opening.current || !s.steps[s.index]) return;
    opening.current = true;
    cancelScreenVoice();
    const step = s.steps[s.index];
    if (webDeck) continueTrainerVoice('/trainer', TRAINER_STEP_ROUTE[step]);
    router.push({
      pathname: TRAINER_STEP_ROUTE[step],
      params: trainerParams(step, s.letter),
    } as Href);
  }, [cancelScreenVoice, router, webDeck]);

  /**
   * Пересчёт экрана на фокусе. Вернулись из игры: шаг засчитан - следующая игра
   * стартует сама; все шаги сыграны - раунд закрывается, показываем следующую
   * букву и закрытое «Далее». Вернулись без засчитанного шага - цепочка стоит.
   */
  const refresh = useCallback(async () => {
    let progress = await loadTrainerProgress();
    if (!focused.current) return;

    let s = getTrainerSession();
    let autoNext = false;
    if (s && s.stepDone) {
      if (trainerAdvance()) {
        const result = await completeTrainerRound();
        if (result?.passed) petWin('trainer', 'letter', result.letter);
        progress = await loadTrainerProgress();
        if (!focused.current) return;
        setLastResult(result);
        setRound(null);
        setMastered(progress.mastered);
        setGateOpen(progress.gateOpen);
        setAllDone(progress.currentLetter === null);
        setLetter(progress.currentLetter);
        if (webDeck && result?.passed) {
          voiceRef.current = playVoiceSequence(progress.currentLetter ? [
            { kind:'action', key:'bukva' },
            { kind:'letter', letter:result.letter },
            { kind:'action', key:'logopediya-bukvy-proydena' },
          ] : [{ kind:'action', key:'uratyviuchilvsebukvu' }]);
        } else if (progress.currentLetter) announceLetter(progress.currentLetter);
        setLoaded(true);
        return;
      }
      autoNext = s.running;
    } else if (s) {
      setSessionRunning(false);
    }

    setMastered(progress.mastered);
    setLetter(progress.currentLetter);
    setAllDone(progress.currentLetter === null);
    setGateOpen(progress.gateOpen);
    s = getTrainerSession();
    if (s) {
      setLetter(s.letter);
      setAllDone(false);
      setRound({ ...s });
      if (autoNext) {
        nextTimerRef.current = schedule(() => {
          nextTimerRef.current = null;
          playStep();
        }, NEXT_GAME_DELAY_MS);
      }
    } else {
      setRound(null);
      if (progress.currentLetter) announceLetter(progress.currentLetter);
    }
    setLoaded(true);
  }, [announceLetter, playStep, schedule, webDeck]);

  /** Экран в фокусе? (RuStore-волна 2): тренажёр остаётся смонтированным под
   *  push (раунд игры - поверх списка шагов) - фон под стеком на паузе. */
  const [screenFocused, setScreenFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);
      return () => setScreenFocused(false);
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      opening.current = false;
      void refresh();
      return () => {
        focused.current = false;
        cancelScreenVoice();
        stopLetterSound();
        stopActionSound();
      };
    }, [cancelScreenVoice, refresh]),
  );

  // Уход с тренажёра из стека (в меню): цепочка больше не активна, игра из меню
  // не должна принять себя за шаг тренажёра. Переход в игру экран не покидает.
  useEffect(() => () => setSessionRunning(false), []);

  /** «Далее»: первый запуск раунда или продолжение прерванного; дальше игры идут сами. */
  const handleNext = async (plan?: TrainerStep[]) => {
    if (busyRef.current || opening.current || !letter || !focused.current) return;
    if (!round && !gateOpen && !subscriptionActive) return;
    busyRef.current = true;
    setBusy(true);
    cancelScreenVoice();
    try {
      if (!getTrainerSession()) {
        await consumeTrainerGate(letter);
        startTrainerSession(letter, plan);
        setGateOpen(false);
        setLastResult(null);
      }
      if (!focused.current) return;
      setSessionRunning(true);
      const s = getTrainerSession();
      if (s) setRound({ ...s });
      playStep();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  /** Общий путь гейта: занято - выходим; оплата - «Далее» открывается. */
  const passGate = async (pay: () => Promise<boolean>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (!(await pay())) return;
      await openTrainerGate();
      setGateOpen(true);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleWatchAd = () =>
    passGate(async () => {
      const adResult = await showRewardedAd();
      if (adResult.success) return true;
      if (adResult.error === 'closed') {
        showKidAlert('Видео не досмотрено', 'Посмотри видео до конца, чтобы открыть задание.', undefined, ['vidioneudosmotrenopoluchitnagradu']);
      } else {
        showKidAlert('Реклама недоступна', 'Попробуй позже.', undefined, ['reklamanedostupnapoprobuypozzhe']);
      }
      return false;
    });

  const handlePayStars = () =>
    passGate(async () => {
      const current = await getStars();
      if (current < TRAINER_ROUND_STARS) {
        showKidAlert(
          'Мало звёзд',
          `Нужно ${TRAINER_ROUND_STARS} ⭐, у тебя ${current}. Посмотри видео или сыграй в другие игры!`,
          undefined, webDeck ? ['malozvezd'] : undefined,
        );
        return false;
      }
      await spendStars(TRAINER_ROUND_STARS);
      return true;
    });

  // ─── Адаптивные размеры ───────────────────────────────
  const paddingH = r.padding;
  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const wide = r.width > r.height;
  const total = fullAlphabetFor(lang).length;

  const canNext = round !== null || gateOpen || subscriptionActive;
  const doneSteps = round ? round.index : 0;
  const letterBg = letter ? (LETTER_COLORS[letter] ?? APP_THEME.accentBlue) : APP_THEME.accentBlue;
  const letterCardSize = Math.round(
    wide ? Math.min(r.height * 0.62, 220) : Math.min(r.width * 0.5, r.height * 0.36, 240),
  );
  const letterFontSize = Math.round(letterCardSize * 0.62);
  // Фактическая ширина центрального контента - от неё считаем место для
  // боковых баннеров (SideAdBanners сам прячет их, когда места нет).
  // В ландшафте ряд = карточка буквы + зазор + правая колонка (max 360);
  // в портрете/узком - mainRow с maxWidth 560.
  const trainerContentWidth = webDeck ? Math.min(942, r.width - 24) : wide
    ? Math.min(r.width - 2 * paddingH, letterCardSize + r.s(16) + 360)
    : Math.min(560, r.width - 2 * paddingH);

  // РСЯ-полоса снизу (волна баннеров 2026-12-04): десктоп/планшет вне
  // Яндекс Игр без подписки (bottomRsyLayout); телефоны не трогаем -
  // их контент дороже. ScrollView ужимается (flexShrink по умолчанию),
  // место всегда занято - при живом SDK контент не прыгнет.
  const { desktopRsy, rsySize } = bottomRsyLayout(r, subscriptionActive);
  // Три рекламные поверхности на одном экране - перебор (просьба владельца:
  // «рекламу - родителю, игру - ребёнку»). Если по бокам влезают вертикальные
  // 240×600 (тот же расчёт, что в SideAdBanners), нижнюю полосу не показываем;
  // на телефоне боковых нет - полоса остаётся.
  const sidesFit = sideBannersFit(r.width, r.height, trainerContentWidth);
  const showStrip = desktopRsy && !sidesFit;
  const rsyAreaH = showStrip ? BANNER_SAFE_GAP + rsySize.height : 0;

  const letterCard = letter && (
    <View
      accessible
      accessibilityLabel={`Буква ${letter}`}
      style={[
        styles.letterCard,
        SKY_KEY,
        {
          width: letterCardSize,
          height: letterCardSize,
          borderRadius: r.s(28),
          backgroundColor: letterBg,
        },
      ]}
    >
      <TileShine />
      {LivingLetter ? (
        // Живая буква карточки: анимация-ассоциация живёт, пока буква на экране
        <View key={letter} style={{ width: letterCardSize, height: letterCardSize, alignItems: 'center', justifyContent: 'center' }}>
          <SkiaErrorBoundary fallback={<Text style={[styles.letterText, { fontSize: letterFontSize }]}>{letter}</Text>}>
            <LivingLetter letter={letter} width={letterCardSize} height={letterCardSize} font={letterFontSize} reduceMotion={reduceMotion} />
          </SkiaErrorBoundary>
        </View>
      ) : (
        <Text style={[styles.letterText, { fontSize: letterFontSize }]}>{letter}</Text>
      )}
    </View>
  );

  const progressBar = (
    <View style={styles.progressBlock}>
      <Text style={[styles.progressText, { fontSize: r.s(isPhone ? 13 : 15) }]}>
        Выучено {mastered.length} из {total}
      </Text>
      <View style={styles.progressTrack} accessibilityRole="progressbar">
        <View style={[styles.progressFill, { width: `${Math.round((mastered.length / total) * 100)}%` }]} />
      </View>
    </View>
  );

  const countText = (
    <Text
      accessibilityLabel={`Заданий выполнено: ${doneSteps} из ${TRAINER_STEPS_PER_ROUND}`}
      style={[styles.countText, { fontSize: r.s(isPhone ? 15 : 18) }]}
    >
      Заданий: {doneSteps} из {TRAINER_STEPS_PER_ROUND}
    </Text>
  );

  const nextButton = (
    <TouchableOpacity
      onPress={() => void handleNext()}
      activeOpacity={0.85}
      disabled={!canNext || busy}
      accessibilityRole="button"
      accessibilityLabel={canNext ? 'Далее' : 'Далее закрыто: посмотри видео или открой за звёзды'}
      accessibilityState={{ disabled: !canNext || busy }}
      style={[
        styles.nextButton,
        {
          minHeight: r.s(isPhone ? 52 : 60),
          borderRadius: r.s(20),
          paddingHorizontal: r.s(20),
          backgroundColor: canNext ? APP_THEME.accentGold : APP_THEME.surfaceMuted,
        },
      ]}
    >
      <Text style={[styles.nextText, { fontSize: r.s(isPhone ? 18 : 22), color: canNext ? APP_THEME.textOnAccent : APP_THEME.textMuted }]}>
        {canNext ? 'Далее ▶' : '🔒 Далее'}
      </Text>
    </TouchableOpacity>
  );

  const gateBlock = !canNext && (
    <View style={styles.gateBlock}>
      <Text style={[styles.gateHint, { fontSize: r.s(isPhone ? 13 : 15) }]}>
        Следующее задание откроется после видео или звёзд
      </Text>
      <TouchableOpacity
        onPress={() => void handleWatchAd()}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Посмотреть видео и открыть Далее"
        style={[styles.gateButton, { backgroundColor: APP_THEME.accentPurple, minHeight: r.s(48), borderRadius: r.s(18) }]}
      >
        <Text style={[styles.gateButtonText, { fontSize: r.s(isPhone ? 15 : 17) }]}>🎬 Видео - открыть «Далее»</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => void handlePayStars()}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={`Открыть Далее за ${TRAINER_ROUND_STARS} звёзд`}
        style={[styles.gateButton, { backgroundColor: APP_THEME.accentGold, minHeight: r.s(48), borderRadius: r.s(18) }]}
      >
        <Text style={[styles.gateButtonText, { fontSize: r.s(isPhone ? 15 : 17), color: APP_THEME.textOnAccent }]}>
          ⭐ {TRAINER_ROUND_STARS} - открыть «Далее»
        </Text>
      </TouchableOpacity>
    </View>
  );

  const resultText =
    !round && lastResult ? (
      <Text style={[styles.resultText, { fontSize: r.s(isPhone ? 14 : 17) }]}>
        {lastResult.passed
          ? `Буква ${lastResult.letter} выучена! 🎉`
          : `Буква ${lastResult.letter} ещё вернётся - попробуем позже`}
      </Text>
    ) : null;

  return (
    <ScreenBackground preset="menu" paused={!screenFocused} decorActive={screenFocused}>
      <SafeAreaView style={styles.safeArea}>
        {webDeck ? (
          <TrainerDeck width={r.width} height={r.height - rsyAreaH} focused={screenFocused}
            loaded={loaded} busy={busy} still={reduceMotion} round={round} letter={letter}
            mastered={mastered} result={lastResult} unlocked={canNext} onStart={handleNext}
            onWatch={handleWatchAd} onPay={handlePayStars} onSpeak={speakLetter}
            onPick={() => {
              cancelScreenVoice();
              voiceRef.current = playVoiceSequence([{ kind:'action', key:'logopediya-bukvy-choose-letter' }]);
            }}
            onChoose={next => {
              setLetter(next);
              setAllDone(false);
              setLastResult(null);
              speakLetter(next, trainerExamples(next)[0]?.word);
            }}/>
        ) : <>
        <View
          style={[
            styles.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH },
          ]}
        >
          <BackButton />
          <ColoredWord text="🎯 Тренажер" style={[styles.topTitle, { fontSize: r.s(isPhone ? 16 : 20) }]} withShadow />
          <MusicButton hideOnPhone />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingHorizontal: paddingH, paddingBottom: r.s(20) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {!loaded ? (
            <ActivityIndicator color={APP_THEME.accentGold} />
          ) : allDone ? (
            <View style={styles.doneBlock}>
              <Text style={{ fontSize: r.s(64) }}>🏆</Text>
              <Text style={[styles.doneTitle, { fontSize: r.s(isPhone ? 18 : 24) }]}>
                Весь алфавит выучен!
              </Text>
              {progressBar}
            </View>
          ) : (
            <View style={[styles.mainRow, wide && styles.mainRowWide]}>
              <View style={[styles.leftCol, wide && { marginRight: r.s(16) }]}>{letterCard}</View>
              <View style={[styles.rightCol, { maxWidth: wide ? 360 : 420, width: '100%' }]}>
                {progressBar}
                {countText}
                {resultText}
                {nextButton}
                {gateBlock}
              </View>
            </View>
          )}
        </ScrollView>
        </>}

        {/* РСЯ-полоса снизу (2026-12-04): web-не-телефон вне Яндекса;
            зазор BANNER_SAFE_GAP держит кнопки от баннера. */}
        {showStrip && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {/* Баннеры РСЯ снизу слева/справа: только когда окно шире контента
            на ширину баннера + зазор; контент при этом не сдвигается */}
        <SideAdBanners side="left" place="bottom" contentWidth={trainerContentWidth} blockId={RSY_SIDE_ID} />
        <SideAdBanners side="right" place="bottom" contentWidth={trainerContentWidth} blockId={RSY_SIDE_ID} />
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
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Низ РСЯ (2026-12-04): полоса центрируется, высота/зазор - инлайном.
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainRow: {
    width: '100%',
    maxWidth: 560,
    alignItems: 'center',
  },
  mainRowWide: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftCol: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightCol: {
    alignItems: 'stretch',
    marginTop: SIZES.paddingMd,
    gap: SIZES.paddingSm,
  },
  letterCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.surface,
    ...SIZES.shadowLg,
  },
  letterText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    ...SKY_LETTER,
  },
  progressBlock: {
    width: '100%',
    gap: 6,
  },
  progressText: {
    fontWeight: '600',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 12,
    borderRadius: 6,
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentGreen,
  },
  countText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  resultText: {
    fontWeight: '600',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  nextButton: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  nextText: {
    fontWeight: 'bold',
  },
  gateBlock: {
    gap: SIZES.paddingSm,
    alignItems: 'stretch',
  },
  gateHint: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  gateButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingMd,
    ...SIZES.shadowSm,
  },
  gateButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  doneBlock: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
    gap: SIZES.paddingSm,
  },
  doneTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
});
