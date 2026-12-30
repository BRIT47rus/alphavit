/**
 * «Разбуди букву» (wake-letter, волна 4, 2026-12-07) - игра для самых
 * маленьких (2-3 года). Буква «спит»: над ней три 💤. Каждый тап - буква
 * «ворочается» (покачивание + клик) и один 💤 исчезает; от точки касания
 * расходятся круговые волны градиентов (каскад трёх колец + градиентный
 * диск, запрос владельца). Третий тап - буква просыпается: пружинка,
 * золотые волны, конфетти, похвала, имя буквы (запись bukvi/) и слово
 * с картинкой (вариант из data/alphabet). «Дальше ➡» - новая буква.
 *
 * С 2026-12-07 (решение владельца) игра живёт В ТРЕНАЖЁРЕ: раунд
 * тренировки буквы включает шаг «wake» (BASE_STEPS в utils/trainer.ts),
 * маршрут приходит с ?trainer=1&letter=Ъ - будим именно тренируемую
 * букву, после озвучки шаг засчитывается (trainerFinishStep) и экран
 * сам возвращается к цепочке раунда. Карточки в меню нет.
 *
 * С 2026-12-09 (решение владельца) свободной игры НЕТ: экран существует
 * только внутри тренажёра (и контекстных заданий - день ?daily=1 и путь
 * ?journey=1, там будится буква задания). Прямой заход /wake-letter без
 * параметров возвращает в меню; prefetch-лесенка этот маршрут не греет
 * (исключение в index.tsx, как у моста /labyrinth).
 *
 * В русском веб-тренажёре спящая буква приглашает «Нажми сюда!».
 * Пробуждение звучит одной цепочкой «похвала → буква → слово».
 * Тап по проснувшейся букве заказывает повтор после конца фразы.
 *
 * НОВЫХ звуков и картинок нет: SFX click/correct/star + записи
 * molodec/буквы/слова уже в ассетах. Звёзд НЕТ сознательно: экономика
 * звёзд не должна обесцениваться тремя тапами (малыш собирает праздник,
 * а не валюту).
 *
 * «Живая буква» (Skia LivingAlphabetLetter) - только на пробуждении и
 * только когда CanvasKit готов (планшеты/десктоп; телефоны - решение
 * владельца 2026-11-30, Text-фолбэк). Промежутки сна - всегда Text:
 * канвас в состоянии покоя не нужен.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ALPHABET, LETTER_VARIANTS, type LetterVariant } from '../data/alphabet';
import { DEEP_LETTER_COLORS, hexToRgba } from '../utils/studyColors';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, BUTTON_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { whenRouteReady } from '../utils/routeGate';
import { useLang } from '../i18n/language';
import { stopAllSounds } from '../utils/audioEngine';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { trainerFinishStep, trainerLetterFromRoute } from '../utils/trainer';
import { dailyLetterFromRoute, markDailyTaskDone } from '../utils/dailyTask';
import {
  journeyLetterFromRoute,
  journeyTaskIdFromRoute,
  markJourneyTask,
} from '../utils/journey';
import { reportLetterAnswer } from '../utils/letterStats';
import { useSkiaLoaded } from '../components/vocab/skiaLoad';
import SkiaErrorBoundary from '../components/skia/SkiaErrorBoundary';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';
import RadialPulse, { type PulsePoint } from '../components/RadialPulse';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';

/** Тапов до пробуждения: по одному 💤 на тап. */
const WAKE_TAPS = 3;

/**
 * Круговые волны градиентов при тапе (запрос владельца, волна 4): каскад
 * из трёх цветных колец со сдвигом старта + мягкий градиентный диск под
 * ними. На пробуждении палитра золотая (праздник), на «сонных» тапах -
 * прохладная фиолетово-сине-голубая.
 */
const SLEEP_WAVE_COLORS = [APP_THEME.accentViolet, APP_THEME.accentBlue, APP_THEME.accentCyan] as const;
const WAKE_WAVE_COLORS = [APP_THEME.accentGold, APP_THEME.accentOrange, APP_THEME.accentYellow] as const;
const WAVE_DELAYS_MS = [0, 130, 260] as const;

/** Градиентный диск волны: расширяется и тает под кольцами. */
function WaveDisc({
  trigger,
  point,
  color,
  radius,
  reduceMotion,
}: {
  trigger: number;
  point: PulsePoint;
  color: string;
  radius: number;
  reduceMotion: boolean;
}) {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!trigger || !point || reduceMotion) return;
    scale.setValue(0.25);
    opacity.setValue(0.6);
    const anim = Animated.parallel([
      Animated.timing(scale, { toValue: 1.5, duration: 550, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 550, useNativeDriver: true }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger, reduceMotion]);

  if (!point || reduceMotion) return null;
  const size = radius * 2;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: point.x - radius,
        top: point.y - radius,
        width: size,
        height: size,
        borderRadius: radius,
        overflow: 'hidden',
        opacity,
        transform: [{ scale }],
      }}
    >
      <LinearGradient
        colors={[hexToRgba(color, 0.35), hexToRgba(color, 0)]}
        locations={[0, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: size, height: size }}
      />
    </Animated.View>
  );
}

/** Не повторять ту же букву подряд (скучно: малыш только что её разбудил). */
function pickLetter(prev: string | null): string {
  if (ALPHABET.length <= 1) return ALPHABET[0];
  let letter: string = prev ?? ALPHABET[0];
  while (letter === prev) {
    letter = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return letter;
}

export default function WakeLetterScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();
  const lang = useLang();
  const skiaReady = useSkiaLoaded();
  // Режим тренажёра (2026-12-07): буква пришла параметрами маршрута -
  // будим ИМЕННО её; после пробуждения шаг засчитывается и экран сам
  // возвращается к тренажёру (как «Найди букву» в режиме тренажёра).
  const params = useLocalSearchParams<{
    trainer?: string;
    letter?: string;
    daily?: string;
    journey?: string;
    task?: string;
  }>();
  const trainerLetter = trainerLetterFromRoute(params);
  const spokenTrainer = r.isWeb && lang === 'ru' && !!trainerLetter;
  // Задание дня (2026-12-09): будим букву дня; пробуждение закрывает задание.
  const dailyLetter = dailyLetterFromRoute(params);
  // Путь Буквоши (2026-12-09): задание «Разбуди букву» остановки
  // (третье задание букв без рисования)
  const journeyLetter = journeyLetterFromRoute(params);
  const journeyTask = journeyTaskIdFromRoute(params) ?? 'make';

  // ТОЛЬКО В ТРЕНАЖЁРЕ (решение владельца 2026-12-09): свободной игры
  // больше нет. Экран живёт в раунде тренировки (?trainer=1&letter=),
  // а также в заданиях дня (?daily=1) и пути Буквоши (?journey=1) -
  // это контекстные заходы с конкретной буквой, а не «своя игра».
  // Прямой заход без параметров - возврат в меню (префетч-лесенца меню
  // этот маршрут не греет - см. комментарий в index.tsx).
  const isEmbedded = Boolean(trainerLetter ?? dailyLetter ?? journeyLetter);
  useEffect(() => {
    if (!isEmbedded) router.replace('/');
  }, [isEmbedded]);

  const [freeLetter, setFreeLetter] = useState<string>(() => pickLetter(null));
  // Буква раунда: тренажёрская (из маршрута) или свободная (прямое меню).
  // Выводим прямо из параметров - без синхронизирующего эффекта.
  const letter = trainerLetter ?? dailyLetter ?? journeyLetter ?? freeLetter;
  const [phase, setPhase] = useState(0); // 0..2 - сон (тапы), 3 - проснулась
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  // Круговые волны градиентов при тапе (2026-12-07): n растёт на каждый тап,
  // x/y - точка касания; golden - палитра пробуждения.
  const [waves, setWaves] = useState({ n: 0, x: 0, y: 0, golden: false });

  const variant: LetterVariant | null = useMemo(
    () => LETTER_VARIANTS[letter]?.[0] ?? null,
    [letter],
  );

  // ─── Анимации (RN Animated: один экран, rAF-бюджет копеечный) ──
  // «Дыхание сна»: буква медленно плывёт вверх-вниз, пока спит.
  const bobY = useRef(new Animated.Value(0)).current;
  // «Ворочание» при тапе: короткое покачивание (rotate).
  const wiggle = useRef(new Animated.Value(0)).current;
  // «Пружинка пробуждения»: сжатие → отскок за 1 → покой.
  const wakeScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (phase >= WAKE_TAPS || reduceMotion) {
      bobY.stopAnimation(() => bobY.setValue(0));
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bobY, { toValue: -8, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bobY, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      bobY.setValue(0);
    };
  }, [phase, reduceMotion, bobY]);

  // Голосовая цепочка пробуждения (для отмены при уходе/смене буквы).
  const voiceRef = useRef<VoiceSequenceHandle | null>(null);
  const cancelHint = useRef<(() => void) | null>(null);
  const repeatAfterPraise = useRef(false);

  useFocusEffect(useCallback(() => {
    if (!spokenTrainer) return;
    void refreshSoundSettings();
    repeatAfterPraise.current = false;
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    const cancelReady = whenRouteReady('wake-letter', () => {
      hintTimer = schedule(() => {
        voiceRef.current = playVoiceSequence([{ kind: 'action', key: 'nazhmisyuda' }]);
      }, 450);
    });
    // Первый тап снимает и ожидающую подсказку, и уже звучащую запись.
    cancelHint.current = () => {
      cancelReady();
      clearTimeout(hintTimer);
      voiceRef.current?.cancel();
      voiceRef.current = null;
      cancelHint.current = null;
    };
    return () => {
      cancelHint.current?.();
      clearAll();
      voiceRef.current?.cancel();
      voiceRef.current = null;
    };
  }, [spokenTrainer, schedule, clearAll]));

  // «Живая буква» на пробуждении - как в DisplayCard (только при готовом
  // CanvasKit и без «Уменьшить движение»; телефоны - Text-фолбэк).
  const LivingLetter = useMemo(
    () => (skiaReady === true && !reduceMotion ? require('../components/skia/LivingAlphabetLetter').default : null),
    [skiaReady, reduceMotion],
  );

  const awake = phase >= WAKE_TAPS;

  /** Тап по спящей букве: ворочание + клик + один 💤 долой; 3-й - подъём. */
  const handleTap = useCallback(
    (e?: { nativeEvent?: { pageX?: number; pageY?: number } }) => {
      // Точка касания для волн: из события, фолбэк - центр экрана
      const wx = e?.nativeEvent?.pageX ?? r.width / 2;
      const wy = e?.nativeEvent?.pageY ?? r.height / 2;

      if (awake) {
        // Несколько тапов за время похвалы дают только один повтор.
        if (spokenTrainer) repeatAfterPraise.current = true;
        playSfx('click');
        setWaves((w) => ({ n: w.n + 1, x: wx, y: wy, golden: false }));
        return;
      }
      cancelHint.current?.();
      const next = phase + 1;
      setPhase(next);
      // Волны: на тапах сна - прохладная палитра, на пробуждении - золото
      setWaves((w) => ({ n: w.n + 1, x: wx, y: wy, golden: next >= WAKE_TAPS }));
      if (next < WAKE_TAPS) {
        // Ещё спит: покачивание (reduceMotion - без него) + клик.
        if (!reduceMotion) {
          wiggle.setValue(0);
          Animated.sequence([
            Animated.timing(wiggle, { toValue: 1, duration: 140, useNativeDriver: true }),
            Animated.timing(wiggle, { toValue: -1, duration: 140, useNativeDriver: true }),
            Animated.timing(wiggle, { toValue: 0, duration: 140, useNativeDriver: true }),
          ]).start();
        }
        playSfx('click');
        return;
      }

      // ─── ПРОБУЖДЕНИЕ ───────────────────────────────────────
      playSfx('correct');
      schedule(() => playSfx('star'), 200);
      setConfettiTrigger((c) => c + 1);
    if (!reduceMotion) {
      wakeScale.setValue(0.82);
      Animated.spring(wakeScale, {
        toValue: 1,
        friction: 3.5,
        tension: 130,
        useNativeDriver: true,
      }).start();
    }
    // Похвала → имя буквы → слово: одна цепочка, один голосовой поток.
    // Гейт «первый тап уже был» встроен в playVoiceSequence (правило 16).
    voiceRef.current?.cancel();
    const example = [
      { kind: 'letter' as const, letter },
      ...(variant?.word ? [{ kind: 'word' as const, word: variant.word }] : []),
    ];
    voiceRef.current = playVoiceSequence([{ kind: 'action', key: 'molodec' }, ...example]);
    // Отчёт родителю: буква «разбужена» = знакома (2026-12-09)
    void reportLetterAnswer(letter, true);

    // Тренажёр (2026-12-07): шаг засчитан - возвращаемся к цепочке раунда
    // после конца озвучки (как «Найди букву» в режиме тренажёра).
    if (trainerLetter) {
      const backMs = (voiceRef.current?.totalMs ?? 2000) + 400;
      const finish = () => {
        trainerFinishStep();
        router.back();
      };
      schedule(() => {
        if (spokenTrainer && repeatAfterPraise.current) {
          voiceRef.current = playVoiceSequence(example);
          schedule(finish, voiceRef.current.totalMs + 400);
        } else finish();
      }, backMs);
    } else if (dailyLetter) {
      // Задание дня: буква дня разбужена (+2 звезды) - назад в меню после
      // озвучки (запись ждём: иначе меню перечитает звёзды до записи)
      const backMs = (voiceRef.current?.totalMs ?? 2000) + 400;
      schedule(() => {
        void markDailyTaskDone(dailyLetter).then(() => router.back());
      }, backMs);
    } else if (journeyLetter) {
      // Путь Буквоши: задание остановки закрыто - назад на карту после озвучки
      const backMs = (voiceRef.current?.totalMs ?? 2000) + 400;
      schedule(() => {
        void markJourneyTask(journeyLetter, journeyTask).then(() => router.back());
      }, backMs);
    }
  }, [awake, phase, reduceMotion, letter, variant, schedule, wiggle, wakeScale, trainerLetter, spokenTrainer, dailyLetter, journeyLetter, journeyTask, r.width, r.height]);

  /** «Дальше ➡»: новая буква засыпает (сброс фазы, анимации и голоса). */
  const handleNext = useCallback(() => {
    playSfx('click');
    voiceRef.current?.cancel();
    voiceRef.current = null;
    stopAllSounds();
    wakeScale.setValue(1);
    wiggle.setValue(0);
    setPhase(0);
    setFreeLetter((prev) => pickLetter(prev));
  }, [wakeScale, wiggle]);

  // Уход с экрана: гасим всё (правило 6 - рядом со stop* все каналы).
  useEffect(() => {
    return () => {
      voiceRef.current?.cancel();
      voiceRef.current = null;
      stopAllSounds();
    };
  }, []);

  // ─── Геометрия (крупно: аудитория не целится) ───────────
  const shortSide = Math.min(r.width, r.height);
  const letterFont = Math.round(Math.min(r.s(150), shortSide * 0.34));
  const cardSize = Math.round(letterFont * 1.7);
  // Радиус волн от тапа: ~16% короткой стороны + рост по кольцам каскада
  const waveR = Math.round(shortSide * 0.16);

  const wiggleRotate = wiggle.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-4deg', '0deg', '4deg'],
  });

  const zzzLeft = WAKE_TAPS - phase;

  // Свободного входа нет (только тренажёр/задания): до редиректа ничего
  // не рендерим - ни звуков, ни мигнувшего экрана свободной игры.
  if (!isEmbedded) return null;

  return (
    <ScreenBackground preset="game">
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: стандарт (правило 3 дизайн-системы) */}
        <View style={[SCREEN_STYLES.topBar, styles.topBar]}>
          <BackButton />
          <View style={{ flex: 1 }} />
          <MusicButton hideOnPhone />
        </View>

        <View style={styles.stage}>
          {/* Спящая/проснувшаяся буква: одна большая тап-зона без текста */}
          <Pressable
            onPress={handleTap}
            accessibilityRole="button"
            accessibilityLabel={
              awake
                ? `Буква ${letter} проснулась. Нажми, чтобы услышать ещё раз`
                : `Спящая буква. Нажми, чтобы разбудить - осталось ${zzzLeft}`
            }
            accessibilityHint={awake ? undefined : 'Нажми три раза'}
            style={({ pressed }) => [
              styles.letterCard,
              { width: cardSize, height: cardSize, borderRadius: SIZES.radiusXl },
              pressed && styles.letterCardPressed,
            ]}
          >
            {/* 💤-ряд: сколько осталось тапов до пробуждения */}
            {phase < WAKE_TAPS && (
              <View style={styles.zzzRow} pointerEvents="none">
                {Array.from({ length: zzzLeft }).map((_, i) => (
                  <Text key={i} style={[styles.zzz, { fontSize: r.s(28) + i * r.s(6) }]}>
                    💤
                  </Text>
                ))}
              </View>
            )}

            <Animated.View
              pointerEvents="none"
              style={{
                transform: [{ translateY: bobY }, { rotate: wiggleRotate }, { scale: wakeScale }],
              }}
            >
              {awake && LivingLetter ? (
                <View
                  key={letter}
                  style={{ width: letterFont * 1.06, height: letterFont * 1.06 }}
                >
                  <SkiaErrorBoundary
                    fallback={
                      <Text style={[styles.letterText, { fontSize: letterFont }]}>
                        {letter}
                      </Text>
                    }
                  >
                    <LivingLetter
                      letter={letter}
                      width={letterFont * 1.06}
                      height={letterFont * 1.06}
                      font={letterFont}
                      reduceMotion={reduceMotion}
                    />
                  </SkiaErrorBoundary>
                </View>
              ) : (
                <Text
                  style={[
                    styles.letterText,
                    {
                      fontSize: letterFont,
                      // Спит - приглушённая, проснулась - глубокая палитра
                      color: awake
                        ? (DEEP_LETTER_COLORS[letter] ?? APP_THEME.textPrimary)
                        : APP_THEME.textSoft,
                    },
                  ]}
                >
                  {letter}
                </Text>
              )}
            </Animated.View>
          </Pressable>

          {/* Пробуждение: слово-награда с картинкой (как карточка азбуки) */}
          {awake && variant && (
            <View style={styles.wordZone}>
              {typeof variant.emoji === 'string' ? (
                <Text style={[styles.wordEmoji, { fontSize: r.s(44) }]}>{variant.emoji}</Text>
              ) : (
                <Image
                  source={variant.emoji}
                  style={{
                    width: r.s(64),
                    height: r.s(64),
                    // Подложка цветом в стиле: строка в placeholder ломается в Glide
                    backgroundColor: APP_THEME.surfaceMuted,
                  }}
                  contentFit="contain"
                  transition={200}
                />
              )}
              <Text
                style={[
                  styles.wordText,
                  {
                    fontSize: r.s(r.isSmall ? 24 : 32),
                    color: DEEP_LETTER_COLORS[letter] ?? APP_THEME.textPrimary,
                  },
                ]}
              >
                {variant.word}
              </Text>
            </View>
          )}

          {/* Единственный выход вперёд - крупная кнопка (детская доступность).
              В тренажёре её нет: шаг сам возвращает к цепочке раунда. */}
          {awake && !trainerLetter && (
            <TouchableOpacity
              onPress={handleNext}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Дальше - новая буква"
              style={[BUTTON_STYLES.primary, styles.nextButton, { borderRadius: SIZES.radiusLg }]}
            >
              <Text style={[BUTTON_STYLES.text, { fontSize: r.s(18) }]}>Дальше ➡</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Круговые волны градиентов при тапе (запрос владельца, 2026-12-07):
            каскад трёх колец со сдвигом старта + градиентный диск под ними.
            Сонные тапы - прохладная палитра, пробуждение - золото. */}
        {waves.n > 0 && (
          <>
            {(waves.golden ? WAKE_WAVE_COLORS : SLEEP_WAVE_COLORS).map((color, i) => (
              <RadialPulse
                key={i}
                trigger={waves.n}
                point={{ x: waves.x, y: waves.y }}
                color={color}
                delayMs={WAVE_DELAYS_MS[i]}
                radius={waveR + i * Math.round(waveR * 0.18)}
                reduceMotion={reduceMotion}
              />
            ))}
            <WaveDisc
              trigger={waves.n}
              point={{ x: waves.x, y: waves.y }}
              color={waves.golden ? APP_THEME.accentGold : APP_THEME.accentViolet}
              radius={Math.round(waveR * 1.6)}
              reduceMotion={reduceMotion}
            />
          </>
        )}

        {/* Праздник пробуждения: Skia-конфетти (телефоны молча пропускают) */}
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
    gap: SIZES.paddingLg,
    padding: SIZES.paddingMd,
  },
  letterCard: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    // Тень «в цвет карточки» - белая карточка, тёплая мягкая (shadowTint-стиль)
    ...SIZES.shadowXl,
    position: 'relative',
  },
  letterCardPressed: { opacity: 0.92 },
  zzzRow: {
    position: 'absolute',
    top: SIZES.paddingSm,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  zzz: { color: APP_THEME.textSecondary },
  letterText: {
    fontWeight: '900',
    textAlign: 'center',
  },
  wordZone: {
    alignItems: 'center',
    gap: SIZES.paddingSm,
    backgroundColor: APP_THEME.surfaceLight,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingMd,
    borderRadius: SIZES.radiusLg,
  },
  wordEmoji: { textAlign: 'center' },
  wordText: { fontWeight: 'bold', textAlign: 'center' },
  nextButton: { backgroundColor: APP_THEME.accentGreen, minHeight: 52 },
});
