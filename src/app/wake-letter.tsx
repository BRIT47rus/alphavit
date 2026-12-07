/**
 * «Разбуди букву» (wake-letter, волна 4, 2026-12-07) - игра для самых
 * маленьких (2-3 года). Буква «спит»: над ней три 💤. Каждый тап - буква
 * «ворочается» (покачивание + клик) и один 💤 исчезает. Третий тап -
 * буква просыпается: пружинка, конфетти, похвала, имя буквы (запись
 * bukvi/) и слово с картинкой (вариант из data/alphabet). «Дальше ➡» -
 * новая буква.
 *
 * Задания голосом НЕТ сознательно: механика визуальная (💤 + покачивание
 * при тапе), малыш 2-3 лет не слушает фразу-инструкцию. Пробуждение -
 * озвучка-награда: похвала → буква → слово одной цепочкой playVoiceSequence
 * (гейт prefetch-монтирования встроен, правило 16).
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
import { ALPHABET, LETTER_VARIANTS, type LetterVariant } from '../data/alphabet';
import { DEEP_LETTER_COLORS } from '../utils/studyColors';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, BUTTON_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { playSfx } from '../utils/sounds';
import { stopAllSounds } from '../utils/audioEngine';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { useSkiaLoaded } from '../components/vocab/skiaLoad';
import SkiaErrorBoundary from '../components/skia/SkiaErrorBoundary';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';

/** Тапов до пробуждения: по одному 💤 на тап. */
const WAKE_TAPS = 3;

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
  const { schedule } = useTimers();
  const skiaReady = useSkiaLoaded();

  const [letter, setLetter] = useState<string>(() => pickLetter(null));
  const [phase, setPhase] = useState(0); // 0..2 - сон (тапы), 3 - проснулась
  const [confettiTrigger, setConfettiTrigger] = useState(0);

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

  // «Живая буква» на пробуждении - как в DisplayCard (только при готовом
  // CanvasKit и без «Уменьшить движение»; телефоны - Text-фолбэк).
  const LivingLetter = useMemo(
    () => (skiaReady === true && !reduceMotion ? require('../components/skia/LivingAlphabetLetter').default : null),
    [skiaReady, reduceMotion],
  );

  const awake = phase >= WAKE_TAPS;

  /** Тап по спящей букве: ворочание + клик + один 💤 долой; 3-й - подъём. */
  const handleTap = useCallback(() => {
    if (awake) {
      // Проснувшуюся можно «погладить»: повтор цепочки не запускаем,
      // только мягкий клик (голос не дублируем).
      playSfx('click');
      return;
    }
    const next = phase + 1;
    setPhase(next);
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
    voiceRef.current = playVoiceSequence([
      { kind: 'action', key: 'molodec' },
      { kind: 'letter', letter },
      ...(variant?.word ? [{ kind: 'word' as const, word: variant.word }] : []),
    ]);
  }, [awake, phase, reduceMotion, letter, variant, schedule, wiggle, wakeScale]);

  /** «Дальше ➡»: новая буква засыпает (сброс фазы, анимации и голоса). */
  const handleNext = useCallback(() => {
    playSfx('click');
    voiceRef.current?.cancel();
    voiceRef.current = null;
    stopAllSounds();
    wakeScale.setValue(1);
    wiggle.setValue(0);
    setPhase(0);
    setLetter((prev) => pickLetter(prev));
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

  const wiggleRotate = wiggle.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-4deg', '0deg', '4deg'],
  });

  const zzzLeft = WAKE_TAPS - phase;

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
                  style={{ width: r.s(64), height: r.s(64) }}
                  contentFit="contain"
                  placeholder={APP_THEME.surfaceMuted}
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

          {/* Единственный выход вперёд - крупная кнопка (детская доступность) */}
          {awake && (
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
