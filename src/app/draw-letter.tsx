/**
 * «Нарисуй букву» - обведи букву пальцем по трафарету, и она оживёт:
 * превращается в предмет на ту же букву («Б - Бабочка!»).
 *
 * Механика:
 * 1. Задание голосом. Предмет и слово до оживления не показываем и не называем.
 * 2. На вебе ребёнок выбирает карандаш и обводит букву в альбоме.
 * 3. ≥ 95% → буква уходит, появляется предмет, «Молодец! Б - Бабочка!»,
 *    после озвучки - кнопка «Далее».
 * 4. «Далее» → новая буква (не повторяет предыдущую).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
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
  playWordSound,
  stopActionSound,
  stopLetterSound,
  stopWordSound,
} from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { addStars, incrementBestScore } from '../utils/storage';
import { type LetterVariant } from '../data/alphabet';
import { alphabetFor } from '../data/alphabetByLang';
import { useLang, type Lang } from '../i18n/language';
import { findDrawLetterFor, pickDrawLetterFor, type DrawLetter } from '../data/drawLetterData';
import { trainerFinishStep, trainerLetterFromRoute } from '../utils/trainer';
import { dailyLetterFromRoute, markDailyTaskDone } from '../utils/dailyTask';
import {
  journeyLetterFromRoute,
  journeyTaskIdFromRoute,
  markJourneyTask,
} from '../utils/journey';
import ScreenBackground from '../components/ScreenBackground';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import BackButton from '../components/BackButton';
import SideAdBanners from '../components/ads/SideAdBanners';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import MusicButton from '../components/MusicButton';
import LetterTrace from '../components/drawLetter/LetterTrace';
import InkGlow from '../components/drawLetter/InkGlow';
import TransformationOverlay from '../components/drawLetter/TransformationOverlay';
import ProgressPill from '../components/drawLetter/ProgressPill';
import DiscoBackdrop from '../components/common/DiscoBackdrop';
import FlyingEmojiBurst from '../components/game/FlyingEmojiBurst';
import AmbientEmoji from '../components/game/AmbientEmoji';
import { pickEmojisForLetter } from '../utils/gameCelebration';
import { SketchBook } from '../components/drawLetter/SketchBook.web';
import { sketchLayout } from '../utils/drawSketch';
import { whenRouteReady } from '../utils/routeGate';

const web = Platform.OS === 'web';

/** Слово-предмет: короче 8 букв (подпись помещается в одну строку). */
const MAX_WORD_LENGTH = 8;
/** Запас после окончания озвучки до появления «Далее». */
const NEXT_BUFFER_MS = 200;

type Round = { drawLetter: DrawLetter; variant: LetterVariant };

// Праздничный «диско»-фон при оживлении буквы (волна D): токены APP_THEME,
// 5 кругов - 5-й повтор первого цвета (как в game/missing-letter)
const DISCO_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
];

/** Новый раунд: буква из подборки + случайный вариант с картинкой и коротким словом. */
function makeRound(lang: Lang, prevLetter?: string, forcedLetter?: string): Round {
  const forced = forcedLetter ? findDrawLetterFor(lang, forcedLetter) : undefined;
  const drawLetter = forced ?? pickDrawLetterFor(lang, prevLetter);
  const all = alphabetFor(lang).LETTER_VARIANTS[drawLetter.letter] ?? [];
  // Картинка - не строка (нативе число, на вебе объект require); эмодзи - строка
  const pool = all.filter((v) => typeof v.emoji !== 'string' && v.word.length <= MAX_WORD_LENGTH);
  const variants = pool.length > 0 ? pool : all;
  return { drawLetter, variant: variants[Math.floor(Math.random() * variants.length)] };
}

export default function DrawLetterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const haptic = useSafeHaptic();
  const { schedule, clearAll } = useTimers();
  // Режим тренажёра (utils/trainer.ts): буква задана, после «Далее» - возврат
  const router = useRouter();
  const trainerParams = useLocalSearchParams<{
    trainer?: string;
    letter?: string;
    daily?: string;
    journey?: string;
    task?: string;
  }>();
  const trainerLetter = trainerLetterFromRoute(trainerParams);
  // Задание дня (2026-12-09): рисуем букву дня; «Далее» после рисунка
  // закрывает задание (+2 звезды) и ведёт назад в меню
  const dailyLetter = dailyLetterFromRoute(trainerParams);
  // Путь Буквоши (2026-12-09): задание «Нарисуй букву» остановки
  const journeyLetter = journeyLetterFromRoute(trainerParams);
  const journeyTask = journeyTaskIdFromRoute(trainerParams) ?? 'make';
  const lang = useLang();
  // Ссылка с сайта (/pechat/, раскраски): ?letter=А без тренажёра открывает
  // первый раунд именно с этой буквой; дальше - обычные случайные раунды.
  const linkLetter = !trainerLetter && trainerParams.letter
    ? trainerLetterFromRoute({ trainer: '1', letter: trainerParams.letter })
    : null;
  // EN-режим: цепочка с переводом + тап-повтор ожившей карточки (как в en-game).
  const en = lang === 'en';
  const [freeRound, setRound] = useState<Round>(() => makeRound(lang, undefined, linkLetter ?? undefined));
  // Буква фокуса: тренажёр / задание дня / путь Буквоши - раунд строится по ней
  const focusLetter = trainerLetter ?? dailyLetter ?? journeyLetter;
  // Раунд тренажёра - по букве из параметров (пересчитывается, если она сменилась)
  const trainerRound = useMemo<Round | null>(
    () => (focusLetter ? makeRound(lang, undefined, focusLetter) : null),
    [focusLetter, lang],
  );
  const round = trainerRound ?? freeRound;
  const [roundKey, setRoundKey] = useState(0);
  const [percent, setPercent] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [doneMs, setDoneMs] = useState(0);
  const [showNext, setShowNext] = useState(false);
  // Диско-фон победы: один слой за раз, снимает себя по onDone (1200 мс / 400 мс static)
  const [discoOn, setDiscoOn] = useState(false);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });
  // Цвет текущего штриха - для ореола за холстом (мерцает, пока ведут пальцем)
  const [ink, setInk] = useState<{ color: string; active: boolean }>({
    color: APP_THEME.rainbowStops[0],
    active: false,
  });
  // Праздник как в «Найди букву»: burst 8 эмодзи буквы от центра холста
  const [burst, setBurst] = useState<{ emojis: string[]; origin: { x: number; y: number } } | null>(
    null,
  );

  const voiceRef = useRef<VoiceSequenceHandle | null>(null);
  const pendingVoice = useRef<(() => void) | null>(null);
  const won = useRef(false);
  const advancing = useRef(false);
  const boardRef = useRef<View>(null);
  const { drawLetter, variant } = round;
  const letter = drawLetter.letter;
  // Ambient-эмодзи буквы: одно плывёт по экрану, пока ребёнок обводит (игра v2)
  const ambientEmoji = useMemo(() => pickEmojisForLetter(letter, 1, lang)[0], [letter, lang]);

  const announce = (text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  };

  // Буква первого раунда - для озвучки при входе (фокус экрана)
  const letterRef = useRef(letter);
  letterRef.current = letter;
  const repeatTask = useCallback(() => {
    pendingVoice.current?.();
    voiceRef.current?.cancel();
    voiceRef.current = playVoiceSequence([
      { kind: 'action', key: 'narisuibukvu' },
      { kind: 'letter', letter: letterRef.current },
    ]);
  }, []);

  // Вход в игру: «Нарисуй букву» + буква первого раунда
  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      const timer = schedule(() => {
        if (web) pendingVoice.current = whenRouteReady('draw-letter', repeatTask);
        else repeatTask();
      }, 500);
      pendingVoice.current = () => clearTimeout(timer);

      return () => {
        pendingVoice.current?.();
        clearAll();
        voiceRef.current?.cancel();
        voiceRef.current = null;
        cancelVoiceSequence();
        Speech.stop();
        stopLetterSound();
        stopWordSound();
        stopActionSound();
      };
    }, [clearAll, schedule, repeatTask]),
  );

  // Новый раунд («Далее»): только буква. Первый раунд озвучен при входе (фокус выше)
  useEffect(() => {
    if (roundKey === 0) return;
    advancing.current = false;
    won.current = false;
    const timer = schedule(() => {
      voiceRef.current = playVoiceSequence([{ kind: 'letter', letter }]);
    }, 500);
    pendingVoice.current = () => clearTimeout(timer);
  }, [roundKey, letter, schedule]);

  const handleProgress = useCallback((p: number) => {
    setPercent(Math.round(p * 100));
  }, []);

  const handleComplete = useCallback(() => {
    if (won.current) return;
    won.current = true;
    pendingVoice.current?.();
    setCompleted(true);
    if (!web) setDiscoOn(true);
    playSfx('win');
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    if (!web && !reduceMotion) {
      const emojis = pickEmojisForLetter(round.drawLetter.letter, 8, lang);
      if (emojis.length > 0) {
        const reveal = (origin: { x: number; y: number }) =>
          setBurst((prev) => prev ?? { emojis, origin });
        let measured = false;
        boardRef.current?.measureInWindow((x, y, w, h) => {
          measured = true;
          reveal({ x: x + w / 2, y: y + h / 2 });
        });
        schedule(() => {
          if (!measured) reveal({ x: r.width / 2, y: r.height / 2 });
        }, 80);
      }
    }
    // «Молодец! Б - Бабочка!»: похвала, буква, слово - одним потоком.
    // EN (как в en-game, задача владельца 2026-11-24): после слова звучит
    // русский перевод (запись азбуки / TTS ru-RU).
    const voice = playVoiceSequence(
      en
        ? [
            { kind: 'action', key: 'molodec' },
            { kind: 'letter', letter: round.drawLetter.letter },
            { kind: 'word', word: round.variant.word },
            { kind: 'ru', word: round.variant.word },
          ]
        : [
            { kind: 'action', key: 'molodec' },
            { kind: 'letter', letter: round.drawLetter.letter },
            { kind: 'word', word: round.variant.word },
          ],
    );
    voiceRef.current = voice;
    setDoneMs(voice.totalMs + NEXT_BUFFER_MS);
    announce(`Молодец! ${round.drawLetter.letter} - ${round.variant.word}`);

    (async () => {
      // Ребаланс звёзд (2026-11-13): +1 звезда за каждую вторую букву (было за
      // каждую) - по накопленному рекорду, без нового состояния.
      const next = await incrementBestScore('drawLetters', 1);
      if (next % 2 === 0) {
        await addStars(1);
      }
    })();
  }, [haptic, round, reduceMotion, schedule, r.width, r.height, en, lang]);

  const handleOverlayDone = useCallback(() => setShowNext(true), []);
  const handleBurstDone = useCallback(() => setBurst(null), []);
  const handleDiscoDone = useCallback(() => setDiscoOn(false), []);

  // Повторный тап по ожившей карточке (EN, как в en-game): слово на
  // английском. Новый вызов глушит предыдущее слово (канал словесный).
  // Если праздничная цепочка ещё договаривает - отменяем её: иначе
  // отложенный шаг «перевод» заиграет поверх повторенного слова.
  const handleReplayWord = useCallback(() => {
    voiceRef.current?.cancel();
    voiceRef.current = null;
    void playWordSound(round.variant.word).then((played) => {
      if (!played && __DEV__) {
        console.warn(`[draw-letter] нет mp3: word/${round.variant.word}`);
      }
    });
  }, [round.variant.word]);

  const handleNext = useCallback(() => {
    if (advancing.current) return;
    advancing.current = true;
    playSfx('click');
    voiceRef.current?.cancel();
    voiceRef.current = null;
    cancelVoiceSequence();
    if (trainerLetter) {
      trainerFinishStep();
      router.back();
      return;
    }
    // Задание дня: буква дня нарисована (+2 звезды) - назад в меню
    // (запись ждём: иначе меню перечитает звёзды до записи)
    if (dailyLetter) {
      void markDailyTaskDone(dailyLetter).then(() => router.back());
      return;
    }
    // Путь Буквоши: задание «Нарисуй букву» остановки закрыто - назад на карту
    if (journeyLetter) {
      void markJourneyTask(journeyLetter, journeyTask).then(() => router.back());
      return;
    }
    setRound((prev) => makeRound(lang, prev.drawLetter.letter));
    setRoundKey((k) => k + 1);
    setPercent(0);
    setCompleted(false);
    setDoneMs(0);
    setShowNext(false);
    setBurst(null);
    setDiscoOn(false);
  }, [trainerLetter, dailyLetter, journeyLetter, journeyTask, router, lang]);

  // ─── Адаптивная раскладка ───────────────────────────────
  const paddingH = r.padding;
  // Кнопки шапки не прижаты к верхнему краю: паддинг 6 сверху и снизу (как memory/game)
  const topBarPad = r.s(6);
  const topBarH = r.s(r.isSmall ? 44 : 52) + topBarPad * 2;
  const vPad = r.s(8);
  const wide = r.width >= r.height;
  const nextH = r.s(r.isSmall ? 44 : 52);
  // Телефон в landscape (волна C): высота - узкое место, холст заезжает под шапку.
  // Шапка прозрачна для касаний (box-none), её кнопки и процент поверх холста.
  // Пороги обводки нормализованы (0…1 от стороны холста) - пересчёт не нужен.
  const headerOverlap = r.isMobilePhone && wide;
  // Колонок по бокам нет: «Далее» - в левом верхнем углу холста (в углу под шапкой -
  // снизу слева), холст центрирован. Запас под ореол - с каждой стороны
  const glowMargin = r.s(12);
  const availW = r.width - paddingH * 2 - glowMargin * 2;
  // РСЯ-полоса снизу: ширина окна < 768 и портрет (в landscape телефона и планшета - нет).
  const rsyShown = isRsySurfaceEnabled() && r.width < 768 && r.height > r.width;
  const rsySize = adaptiveRsySize(r, rsyShown && r.isMobilePhone);
  const rsyAreaH = rsyShown ? BANNER_SAFE_GAP + rsySize.height : 0;
  const availH =
    r.height - (headerOverlap ? 0 : topBarH + vPad * 2) - glowMargin * 2 - rsyAreaH;
  // Резина (2026-12-04): на широких окнах холст растёт до 1150
  // (боковые баннеры показываются от ~1710 - конфликтов нет).
  const boardSize = Math.floor(Math.max(160, Math.min(availW, availH, r.width >= 1800 ? 1150 : 1000)));
  const layout = sketchLayout(r.width, r.height - rsyAreaH);
  const contentWidth = web ? layout.contentWidth : boardSize;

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
    <View style={{ width: boardSize, height: boardSize }}>
      <InkGlow
        color={ink.color}
        active={ink.active}
        reduceMotion={reduceMotion}
        size={boardSize}
        margin={glowMargin}
        radius={r.s(24)}
      />
      <View
        ref={boardRef}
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
          onInk={setInk}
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
          // EN (как в en-game): карточка тапабельна - повторяет EN слово,
          // подпись «EN слово / перевод» под картинкой.
          onReplayWord={en ? handleReplayWord : undefined}
        />
        {/* Пока скрыта - не перехватывает рисование в углу холста */}
        <View
          pointerEvents={showNext ? 'auto' : 'none'}
          style={[
            styles.nextSlot,
            headerOverlap ? { bottom: r.s(8), left: r.s(8) } : { top: r.s(8), left: r.s(8) },
          ]}
        >
          {nextButton}
        </View>
      </View>
    </View>
  );

  const screen = (
    <ScreenBackground preset="drawLetter" style={web ? { overflow: 'visible' } : undefined}>
      {/* Диско-фон: первым ребёнком - за контентом, pointerEvents none */}
      {discoOn && (
        <DiscoBackdrop
          colors={DISCO_COLORS}
          bounds={{ width: r.width, height: r.height }}
          reduceMotion={reduceMotion}
          onDone={handleDiscoDone}
        />
      )}
      <SafeAreaView style={styles.safeArea}>
        {web ? (
          <SketchBook key={roundKey} layout={layout} width={r.width} height={r.height - rsyAreaH}
            letter={drawLetter} variant={variant} english={en} still={reduceMotion}
            completed={completed} doneMs={doneMs} onComplete={handleComplete}
            onRepeat={repeatTask} onReplay={handleReplayWord} onNext={handleNext}/>
        ) : <>
        <View
          pointerEvents="box-none"
          style={[
            styles.topBar,
            { height: topBarH, paddingVertical: topBarPad, paddingHorizontal: paddingH },
          ]}
        >
          <BackButton />

          <View pointerEvents="none" style={{ marginLeft: r.s(10) }}>
            <ProgressPill percent={completed ? 100 : percent} reduceMotion={reduceMotion} />
          </View>

          <View pointerEvents="none" style={styles.topSpacer} />

          <MusicButton hideOnPhone />
        </View>

        {wide ? (
          <View
            style={[
              styles.body,
              headerOverlap && { marginTop: -topBarH },
              { paddingHorizontal: paddingH, paddingBottom: headerOverlap ? 0 : vPad },
            ]}
          >
            {board}
          </View>
        ) : (
          <View style={[styles.bodyColumn, { paddingHorizontal: paddingH, paddingBottom: vPad }]}>
            {board}
          </View>
        )}

        </>}
        {rsyShown && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {!web && ambientEmoji && !completed && !reduceMotion && (
          <AmbientEmoji
            key={roundKey}
            emoji={ambientEmoji}
            bounds={{ width: r.width, height: r.height }}
          />
        )}

        {burst && !reduceMotion && (
          <FlyingEmojiBurst
            emojis={burst.emojis}
            origin={burst.origin}
            bounds={{ width: r.width, height: r.height }}
            size={Math.min(32, Math.max(24, Math.round(r.width / 14)))}
            onDone={handleBurstDone}
          />
        )}

        <View style={styles.srLive} aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>
      </SafeAreaView>

      {/* Боковые колонны РСЯ (2026-12-04): absolute в пустых полях окна
          (холст капнут 1000 px и центрирован) - скрываются сами. */}
      <SideAdBanners side="left" contentWidth={contentWidth} blockId={RSY_SIDE_ID} />
      <SideAdBanners side="right" contentWidth={contentWidth} blockId={RSY_SIDE_ID} />
    </ScreenBackground>
  );
  // Фокус на карандаше не должен прокручивать облака вместе с игровым полем.
  return web ? (
    <div style={{ display:'flex', flex:1, flexDirection:'column', minHeight:0, overflow:'clip' }}>
      {screen}
    </div>
  ) : screen;
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  // РСЯ-полоса снизу (высота из rsyAreaH)
  rsyArea: { alignItems: 'center', justifyContent: 'center' },
  topBar: {
    ...SCREEN_STYLES.topBar,
    zIndex: 10,
  },
  topSpacer: {
    flex: 1,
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
  board: {
    flexShrink: 0,
    backgroundColor: APP_THEME.surface,
    overflow: 'hidden',
    ...SIZES.shadowLg,
  },
  nextSlot: {
    position: 'absolute',
    zIndex: 100,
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
