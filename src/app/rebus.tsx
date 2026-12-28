import { petScene } from '../utils/petRewards';
/**
 * «Ребусы» (/rebus): простейшие ребусы для 5–7 лет.
 * Шифр - 2-3 крупные карточки: картинка-слово + буква + слог-чип
 * (КОТ + Ё + НОК). Картинки в шифре остаются («сама картинка в ребусе
 * должна быть» - решение владельца 2026-12-15), а ВАРИАНТЫ ОТВЕТА -
 * без картинок: слово по слогам с дефисами, буквы в цветах «Буквоши»
 * (стиль сайта, ColoredWord). Каждый элемент шифра озвучивается
 * записью (слова/буквы) или TTS (чип). Ребёнок склеивает части на
 * слух и находит подходящее СЛОВО среди трёх. Победа - «момент
 * слияния»: в ряду «Далее» появляется лента, где ответ режется на
 * цветные сегменты элементов, каждый произносится, потом слово
 * целиком (запись или TTS).
 *
 * Пул - data/rebuses.ts (волна 1, 2026-12-15: только существующие
 * ассеты). Порядок сессии: сначала 2-элементные шифры, потом 3-элементные.
 *
 * Озвучка - ТОЛЬКО playVoiceSequence (гейт «первый тап» встроен, prefetch-
 * монтаж молчит); эффекты - playSfx; TTS-фразы/чипы - шагами 'tts'.
 * Записей-фраз экрана нет («Слушай шифр» - TTS); молчание вместо записи
 * не репортим: у экрана НЕТ ни одной своей фразы-записи, это осознанно -
 * волна 2 попросит записи у владельца.
 *
 * Ошибки мягкие (принцип «незаслуженного выхода»): 1-я - «Не так» и тряска;
 * 2-я - пульс верного варианта + шифр перечитывается; дальше пульс
 * продолжается - ребёнок всегда проходит сам, автопоказа нет.
 *
 * Рекорд: incrementBestScore('rebusWords') - «Ребусов разгадано» в трофеях.
 * Полный круг из 9 ребусов - модалка + конфетти + ⭐ (addStars(1)).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Stack, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import Reanimated, { cubicBezier } from 'react-native-reanimated';
import AdBanner from '../components/AdBanner';
import BackButton from '../components/BackButton';
import ColoredWord from '../components/ColoredWord';
import FlowButton from '../components/common/FlowButton';
import MusicButton from '../components/MusicButton';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import ScreenBackground from '../components/ScreenBackground';
import { SkiaConfettiOnDemand as Confetti, SkiaStarBurstOnDemand as SkiaStarBurst } from '../components/skia/SkiaEffects';

import { REBUSES, REBUS_EMOJI, REBUS_OPTION_SYLLABLES, rebusSegments, rebusCycle, type Rebus, type RebusElement } from '../data/rebuses';
import { getBuildWordImage } from '../data/buildWordImages';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { addStars, incrementBestScore } from '../utils/storage';
import { isYandexPlatform } from '../utils/yandex';
import { useSubscriptionActive } from '../utils/subscription';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';
import { LETTER_COLORS } from '../utils/studyColors';
import { useReduceMotion } from '../utils/motion';
import { useResponsive } from '../utils/responsive';
import { preloadForRoute } from '../utils/mediaPreloader';
import { playActionSound, playSfx, refreshSoundSettings, stopActionSound, stopLetterSound, stopSyllableSound, stopWordSound } from '../utils/sounds';
import { ACTION_DURATIONS_MS } from '../utils/actionAudio';
import { Speech } from '../utils/speech';
import { playVoiceSequence, stepDuration, type VoiceSequenceHandle, type VoiceStep } from '../utils/voiceSequence';
import { shuffle } from '../utils/randomize';

// ─── Голосовые шаги шифра ────────────────────────────────
// Элемент → шаг playVoiceSequence. picture - запись слова (WORD_AUDIO),
// letter - запись имени буквы (bukvi/), chunk - запись слога (SYLLABLE_AUDIO,
// «ик»/«нок»/«ник»; нет записи - TTS, фолбэк внутри шага 'syllable').
function elementStep(el: RebusElement): VoiceStep {
  if (el.kind === 'picture') return { kind: 'word', word: el.word };
  if (el.kind === 'letter') return { kind: 'letter', letter: el.letter };
  return { kind: 'syllable', text: el.sound };
}

/** Пауза между элементами в цепочке: шифр читается разборчиво, не скороговоркой. */
const ELEMENT_GAP_MS = 320;
/** Буфер на «хвост» последней записи после конца цепочки (как VOICE_TAIL_BUFFER_MS). */
const VOICE_TAIL_BUFFER_MS = 200;

/** DEV-предупреждение: слова-картинки без записи - тишина (политика экрана). */

type OptionCard = {
  id: number;
  word: string;
  isCorrect: boolean;
};

let nextOptionId = 1;

const chestClosed = require('../../assets/images/playsets/chest.webp');
const chestOpen = require('../../assets/images/playsets/chest-open.webp');

// Интерполяция тряски кешируется по Animated.Value (паттерн missing-letter)
const shakeCache = new WeakMap<Animated.Value, Animated.AnimatedInterpolation<number>>();
function shakeTranslate(value: Animated.Value): Animated.AnimatedInterpolation<number> {
  let translate = shakeCache.get(value);
  if (!translate) {
    translate = value.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] });
    shakeCache.set(value, translate);
  }
  return translate;
}

// Картинка ЭЛЕМЕНТА шифра: webp (number на native / uri-строка на web)
// или null → эмодзи-фолбэк из REBUS_EMOJI (с 2026-12-23 карта пуста - все
// слова-картинки с webp). Варианты ответа - текст по слогам, картинок там
// нет (решение владельца 2026-12-15).
type WordArt = { image: ReturnType<typeof getBuildWordImage>; emoji: string };
function wordArt(word: string): WordArt {
  return { image: getBuildWordImage(word), emoji: REBUS_EMOJI[word] ?? '❓' };
}

/**
 * Ширина прописной буквы в em (жирный начертание): широкие кириллические
 * глифы (ШЩ ≈ 1.0 em по замеру в Chrome) шире узких (Р, Г, Т). Дефис
 * слога узкий. Таблица - с запасом: ColoredWord на web держит
 * flexWrap: 'wrap', и перелившийся глиф уезжает на вторую строку.
 */
function glyphEm(ch: string): number {
  if (ch === '-') return 0.35;
  if ('ШЩ'.includes(ch)) return 1.0;
  if ('ЖЮМЫФ'.includes(ch)) return 0.85;
  if ('ЁОСЭБАЕХКНУ'.includes(ch)) return 0.75;
  return 0.7;
}

export default function RebusScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const subscriptionActive = useSubscriptionActive();

  // Порядок сессии: пересобирается на «Ещё раз» после полного круга
  const [order, setOrder] = useState<Rebus[]>(() => rebusCycle(shuffle));
  const [index, setIndex] = useState(0);
  const rebus = order[index] ?? REBUSES[0];

  const [options, setOptions] = useState<OptionCard[]>([]);
  const [solved, setSolved] = useState(false);
  // Праздничная цепочка озвучки ещё играет: ряд «Далее» занят лентой слияния
  const [celebrating, setCelebrating] = useState(false);
  // Сколько сегментов ленты открыто (0..elements.length), -1 - слово склеено
  const [revealed, setRevealed] = useState(-1);
  const [speaking, setSpeaking] = useState(-1);
  const [wrongStreak, setWrongStreak] = useState(0);
  // Счёт сессии: полный круг из 9 ребусов - модалка «все разгаданы»
  const [solvedCount, setSolvedCount] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  // Анонс скринридеру (счётчик в key - одинаковый текст перечитывается)
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [skiaBurst, setSkiaBurst] = useState({ tick: 0, x: 0, y: 0 });

  const navigatingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Голосовые цепочки раунда/подсказки/победы - cleanup их отменяет
  const roundVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const hintVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const winVoiceRef = useRef<VoiceSequenceHandle | null>(null);

  // Анимации (значения в refs - паттерн missing-letter: стейт их не дёргает)
  const elementScalesRef = useRef<Animated.Value[]>([]);
  const optionAnimRef = useRef<Record<number, { fade: Animated.Value; scale: Animated.Value; shake: Animated.Value }>>({});
  // Пульс верного варианта после 2 промахов
  const hintScale = useRef(new Animated.Value(1)).current;
  // Лента слияния: сегменты пружинят по одному
  const segmentScalesRef = useRef<Animated.Value[]>([]);
  const mergedWordScale = useRef(new Animated.Value(0)).current;
  // Обёртки вариантов для measureInWindow (центр для звёздного салюта)
  const optionViewRefs = useRef<Record<number, unknown>>({});

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      pendingTimeoutsRef.current = pendingTimeoutsRef.current.filter((x) => x !== id);
      fn();
    }, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  // Повтор шифра и отложенная подсказка прерываются любым новым действием.
  const clearCues = useCallback(() => {
    pendingTimeoutsRef.current.forEach(clearTimeout);
    pendingTimeoutsRef.current = [];
    setSpeaking(-1);
  }, []);

  // Подсветка элемента: пружинка 1 → 1.12 → 1 (или мгновенно при reduceMotion)
  const pulseElement = useCallback(
    (i: number) => {
      const anim = elementScalesRef.current[i];
      if (!anim || reduceMotion) return;
      anim.stopAnimation(() => anim.setValue(1));
      Animated.sequence([
        Animated.timing(anim, { toValue: 1.12, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]).start();
    },
    [reduceMotion],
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
  const headerIconEmoji = Math.round(topBarBtnH * 0.45);

  // Весь шифр вместе с сундуком помещается в один ряд и на 320 px.
  const count = rebus.elements.length;
  const availW = r.width - paddingH * 2;
  const signW = Math.min(r.s(22), Math.floor(availW * 0.05));
  const gap = portraitPhone ? 2 : 4;
  const cardByW = (availW - count * (signW + gap * 2)) / (count + 1);
  const cardSize = Math.floor(Math.min(cardByW, r.height * (portraitPhone ? 0.24 : isPhone ? 0.26 : 0.3), 150));
  const cardRadius = cardSize < 84 ? SIZES.radiusSm : SIZES.radiusLg;

  // Варианты: портрет телефона - колонка из трёх широких карт (крупный тап),
  // остальное - ряд из трёх карточек. Вариант - слово по слогам без
  // картинки, поэтому карточка ниже (высота ≈ строке слова + паддинги)
  const optionsColumn = portraitPhone || (isPhone && r.width < 480);
  const optGap = r.s(r.isSmall ? 6 : 10);
  const optByH = r.height * (optionsColumn ? 0.46 : 0.3);
  const optCardH = optionsColumn
    ? Math.max(56, Math.floor(Math.min(r.s(78), (optByH - optGap * 2) / 3)))
    : Math.max(56, Math.floor(Math.min(r.s(96), (optByH - optGap) / 2)));
  const optSquare = !optionsColumn;
  // Ширина карточки в ряду (для кегля слова варианта): 3 равные доли
  const optCardW = optionsColumn ? availW : Math.floor((availW - optGap * 2) / 3);

  const nextRowH = r.s(56);

  // Баннеры: копия схемы missing-letter (Яндекс на вебе; РСЯ-заглушка -
  // портрет телефона + планшеты; десктоп ≥1400 вне платформы)
  const desktopRsy = r.isWeb && !r.isMobilePhone && !tabletViewport && r.width >= 1400 && !isYandexPlatform();
  const bannerHeight =
    r.isWeb && !r.isMobilePhone && !subscriptionActive && !tabletViewport && !desktopRsy ? 56 : 0;
  const rsyShown = isRsySurfaceEnabled() && (tightGroup || desktopRsy);
  const rsySize = adaptiveRsySize(r, portraitPhone);

  const segments = rebusSegments(rebus);

  // ─── Инициализация раунда ────────────────────────────────
  // АВТО-ОЗВУЧКИ ЗАДАНИЯ НЕТ (решение владельца 2026-12-15: «диктовать
  // не нужно - ребус сам»): шифр объясняют картинка и буквы, элементы
  // ребёнок слушает ТАПОМ по карточке. Диктовка остаётся по запросу
  // (кнопка 🔁) и в подсказке после 2 промахов.
  useEffect(() => {
    const optionList: OptionCard[] = shuffle([
      { id: nextOptionId++, word: rebus.answer, isCorrect: true },
      ...rebus.distractors.map((word) => ({ id: nextOptionId++, word, isCorrect: false })),
    ]);

    optionAnimRef.current = {};
    for (const o of optionList) {
      optionAnimRef.current[o.id] = {
        fade: new Animated.Value(1),
        scale: new Animated.Value(1),
        shake: new Animated.Value(0),
      };
    }
    elementScalesRef.current = rebus.elements.map(() => new Animated.Value(1));
    segmentScalesRef.current = segments.map(() => new Animated.Value(0));
    mergedWordScale.setValue(0);
    hintScale.setValue(1);

    setOptions(optionList);
    setSolved(false);
    setCelebrating(false);
    setRevealed(-1);
    setWrongStreak(0);
    navigatingRef.current = false;

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Пульс верного варианта: 1 → 1.12 → 1, пока ребёнок не ответил
  const pulseCorrectHint = useCallback(() => {
    if (reduceMotion) return;
    hintScale.setValue(1);
    Animated.loop(
      Animated.sequence([
        Animated.timing(hintScale, { toValue: 1.12, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(hintScale, { toValue: 1, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
      { iterations: 3 },
    ).start();
  }, [reduceMotion, hintScale]);

  // ─── Фокус: прогрев + cleanup голоса и таймеров ─────────
  useFocusEffect(
    useCallback(() => {
      preloadForRoute('rebus');
      refreshSoundSettings();

      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        roundVoiceRef.current?.cancel();
        roundVoiceRef.current = null;
        hintVoiceRef.current?.cancel();
        hintVoiceRef.current = null;
        winVoiceRef.current?.cancel();
        winVoiceRef.current = null;
        Speech.stop();
        stopWordSound();
        stopLetterSound();
        stopSyllableSound();
        stopActionSound();
      };
    }, []),
  );

  // Возврат посреди праздника: blur-клинап снял таймеры цепочки -
  // разблокируем ряд «Далее», иначе экран зависнет в celebrating
  useFocusEffect(
    useCallback(() => {
      if (navigatingRef.current) {
        navigatingRef.current = false;
        setCelebrating(false);
      }
    }, []),
  );

  // ─── Тап по элементу шифра: повторить его голосом ───────
  const handleElementTap = useCallback(
    (i: number) => {
      if (navigatingRef.current || showSummary) return;
      clearCues();
      playSfx('click');
      const step = elementStep(rebus.elements[i]);
      roundVoiceRef.current = playVoiceSequence([step], { gapMs: 0 });
      setSpeaking(i);
      schedule(() => setSpeaking(-1), stepDuration(step));
      pulseElement(i);
    },
    [rebus, clearCues, pulseElement, schedule, showSummary],
  );

  // ─── Кнопка 🔁: перечитать весь шифр ────────────────────
  const handleRepeat = useCallback(() => {
    if (navigatingRef.current || showSummary) return;
    clearCues();
    playSfx('click');
    const steps = rebus.elements.map(elementStep);
    if (solved) steps.push({ kind: 'word', word: rebus.answer });
    const handle = playVoiceSequence(steps, { gapMs: ELEMENT_GAP_MS });
    roundVoiceRef.current = handle;
    if (handle.totalMs === 0) return;
    let cursor = 0;
    steps.forEach((step, i) => {
      const at = cursor;
      schedule(() => {
        setSpeaking(i);
        if (i < rebus.elements.length) pulseElement(i);
      }, at);
      cursor += stepDuration(step) + ELEMENT_GAP_MS;
    });
    schedule(() => setSpeaking(-1), handle.totalMs);
  }, [rebus, solved, pulseElement, schedule, showSummary, clearCues]);

  // ─── Сегмент ленты: пружинка появления ───────────────────
  const revealSegment = useCallback(
    (i: number) => {
      setRevealed(i);
      const anim = segmentScalesRef.current[i];
      if (!anim) return;
      anim.setValue(reduceMotion ? 1 : 0.5);
      if (!reduceMotion) {
        Animated.spring(anim, { toValue: 1, friction: 5, tension: 170, useNativeDriver: true }).start();
      }
    },
    [reduceMotion],
  );

  // ─── Тап по варианту ────────────────────────────────────
  const handleOptionTap = useCallback(
    (opt: OptionCard) => {
      if (navigatingRef.current || solved || showSummary) return;
      clearCues();
      // Ответ гасит недозвучавшую подсказку - похвала не накладывается
      hintVoiceRef.current?.cancel();
      hintVoiceRef.current = null;

      const anims = optionAnimRef.current[opt.id];

      if (!opt.isCorrect) {
        playSfx('wrong');
        setLiveMsg((m) => ({ n: m.n + 1, text: 'Попробуй ещё' }));
        AccessibilityInfo.announceForAccessibility('Попробуй ещё');

        const wrongStreakCount = wrongStreak + 1;
        setWrongStreak(wrongStreakCount);

        // Тряска выбранного варианта (интерполяция в кеше)
        if (anims && !reduceMotion) {
          anims.shake.setValue(0);
          Animated.sequence([
            Animated.timing(anims.shake, { toValue: 1, duration: 60, useNativeDriver: true }),
            Animated.timing(anims.shake, { toValue: -1, duration: 60, useNativeDriver: true }),
            Animated.timing(anims.shake, { toValue: 1, duration: 60, useNativeDriver: true }),
            Animated.timing(anims.shake, { toValue: 0, duration: 60, useNativeDriver: true }),
          ]).start();
        }

        // 2-й промах: пульс верного варианта + шифр перечитывается
        if (wrongStreakCount >= 2) {
          pulseCorrectHint();
          schedule(() => {
            hintVoiceRef.current = playVoiceSequence(
              [
                { kind: 'action', key: 'netak', fallback: 'Не так' },
                ...rebus.elements.map(elementStep),
              ],
              { gapMs: ELEMENT_GAP_MS },
            );
          }, (ACTION_DURATIONS_MS['netak'] ?? 1040) + 150);
        }
        return;
      }

      // ─── Верный ответ ───
      playSfx('correct');
      navigatingRef.current = true;
      setSolved(true);
      setWrongStreak(0);
      setCelebrating(true);
      const newCount = solvedCount + 1;
      setSolvedCount(newCount);

      const rightText = 'Правильно!';
      setLiveMsg((m) => ({ n: m.n + 1, text: rightText }));
      AccessibilityInfo.announceForAccessibility(`${rightText} ${rebus.answer}`);

      // Рекорд: «Ребусов разгадано» (трофеи) - fire-and-forget
      petScene('rebus', rebus.answer);
      void incrementBestScore('rebusWords').catch(() => {});

      // Неправильные мягко гаснут, верный - пружинка + glow (JS-стиль
      // «один драйвер»: transform/opacity только, useNativeDriver: true)
      for (const o of options) {
        const a = optionAnimRef.current[o.id];
        if (!a) continue;
        if (o.isCorrect) {
          a.scale.setValue(1);
          if (!reduceMotion) {
            Animated.spring(a.scale, { toValue: 1.08, friction: 9, tension: 170, useNativeDriver: true }).start();
          }
        } else if (reduceMotion) {
          a.fade.setValue(0.25);
        } else {
          Animated.timing(a.fade, { toValue: 0.25, duration: 250, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
        }
      }

      // Звёздный салют из центра угаданного варианта (паттерн missing-letter)
      if (!reduceMotion) {
        const reveal = (origin: { x: number; y: number }) => {
          setSkiaBurst((prev) => ({ tick: prev.tick + 1, x: origin.x, y: origin.y }));
        };
        let measured = false;
        const node = optionViewRefs.current[opt.id] as
          | { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void }
          | null
          | undefined;
        if (node?.measureInWindow) {
          node.measureInWindow((x, y, w, h) => {
            measured = true;
            reveal({ x: x + w / 2, y: y + h / 2 });
          });
        }
        schedule(() => {
          if (!measured) reveal({ x: r.width / 2, y: r.height / 2 });
        }, 80);
      }

      // ─── Момент слияния: похвала → элементы по очереди → слово ───
      // Лента в ряду «Далее» открывает сегменты синхронно с голосом:
      // тот же курсор, что внутри playVoiceSequence.
      const winSteps: VoiceStep[] = [
        { kind: 'action', key: 'molodec', fallback: 'Молодец' },
        ...rebus.elements.map(elementStep),
        { kind: 'word', word: rebus.answer },
      ];
      const winHandle = playVoiceSequence(winSteps, { gapMs: ELEMENT_GAP_MS });
      winVoiceRef.current = winHandle;

      let cursor = 0;
      winSteps.forEach((step, i) => {
        const at = cursor;
        if (i >= 1 && i <= rebus.elements.length) {
          const segIdx = i - 1;
          schedule(() => {
            setSpeaking(segIdx);
            revealSegment(segIdx);
          }, at);
        }
        cursor += stepDuration(step) + ELEMENT_GAP_MS;
      });
      // Слово склеено: сегменты сходятся в одно слово
      schedule(() => {
        setSpeaking(-1);
        setRevealed(rebus.elements.length);
        mergedWordScale.setValue(reduceMotion ? 1 : 0.4);
        if (!reduceMotion) {
          Animated.spring(mergedWordScale, {
            toValue: 1,
            friction: 5,
            tension: 170,
            useNativeDriver: true,
          }).start();
        }
      }, cursor - ELEMENT_GAP_MS - stepDuration(winSteps[winSteps.length - 1]));

      const cycleDone = newCount === order.length;
      schedule(
        () => {
          navigatingRef.current = false;
          setCelebrating(false);
          if (cycleDone) {
            setShowSummary(true);
            setConfettiTrigger((c) => c + 1);
            void playActionSound('pobeda').then(() => {});
            void addStars(1).catch(() => {});
          }
        },
        winHandle.totalMs + VOICE_TAIL_BUFFER_MS,
      );
    },
    [rebus, options, clearCues, order.length, reduceMotion, wrongStreak, solvedCount, schedule, pulseCorrectHint, revealSegment, r, mergedWordScale, solved, showSummary],
  );

  // ─── «Далее» ─────────────────────────────────────────────
  const handleNext = useCallback(() => {
    if (showSummary || navigatingRef.current) return;
    clearCues();
    roundVoiceRef.current?.cancel();
    roundVoiceRef.current = null;
    playSfx('click');
    setIndex((i) => (i + 1) % order.length);
  }, [order.length, showSummary, clearCues]);

  // Модалка «все разгаданы»: новый перемешанный порядок, счёт с нуля
  const handleRestart = useCallback(() => {
    playSfx('click');
    setShowSummary(false);
    setSolvedCount(0);
    setOrder(rebusCycle(shuffle));
    setIndex(0);
  }, []);

  // ─── Рендер элементов шифра ─────────────────────────────
  // Картинка-слово (решение владельца 2026-12-15: «сама картинка в ребусе
  // должна быть»), буква - на пастельной плитке своей буквы, чип - текст.
  const renderElement = (el: RebusElement, i: number) => {
    const scale = elementScalesRef.current[i] ?? new Animated.Value(1);
    const isPicture = el.kind === 'picture';
    const isLetter = el.kind === 'letter';
    const art = isPicture ? wordArt(el.word) : null;
    // Цвет рамки/подложки - палитра первой буквы элемента: карточка и
    // сегмент ленты победы совпадают по цвету, слияние видно и глазами
    const firstLetter = isPicture ? el.word[0] : isLetter ? el.letter : el.text[0];
    const palette = LETTER_COLORS[firstLetter] ?? APP_THEME.accentBlue;

    return (
      <Animated.View key={`${rebus.answer}-${i}`} style={{ transform: [{ scale }] }}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            isPicture
              ? `Часть шифра: ${el.word}`
              : isLetter
                ? `Буква ${el.letter}`
                : `Слог ${el.kind === 'chunk' ? el.sound : ''}`
          }
          disabled={celebrating}
          onPress={() => handleElementTap(i)}
          activeOpacity={0.85}
          style={[
            styles.elementCard,
            {
              width: cardSize,
              height: cardSize,
              borderRadius: cardRadius,
              backgroundColor: isLetter ? palette : APP_THEME.surface,
              borderColor: speaking === i ? APP_THEME.accentGold : isPicture ? palette : 'transparent',
              ...SIZES.shadowMd,
            },
          ]}
        >
          {isPicture && art?.image ? (
            <Image
              source={art.image}
              style={{ width: cardSize - 12, height: cardSize - 12 }}
              contentFit="contain"
            />
          ) : isPicture && art ? (
            <Text style={{ fontSize: cardSize * 0.5, lineHeight: cardSize * 0.56 }}>{art.emoji}</Text>
          ) : (
            <Text
              style={[
                styles.elementText,
                {
                  fontSize: isLetter ? cardSize * 0.52 : Math.min(cardSize * 0.34, 40),
                  lineHeight: isLetter ? cardSize * 0.56 : Math.min(cardSize * 0.38, 44),
                },
              ]}
            >
              {isLetter ? el.letter : el.kind === 'chunk' ? el.text : ''}
            </Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // ─── Рендер варианта ─────────────────────────────────────
  // Варианты - БЕЗ картинок (решение владельца 2026-12-15): слово по
  // слогам с дефисами, буквы - в цветах «Буквоши» (стиль сайта).
  const renderOption = (opt: OptionCard) => {
    const anims = optionAnimRef.current[opt.id] ?? {
      fade: new Animated.Value(1),
      scale: new Animated.Value(1),
      shake: new Animated.Value(0),
    };
    const shake = shakeTranslate(anims.shake);
    const isHintTarget = opt.isCorrect && wrongStreak >= 2 && !solved;
    // Кегль по таблице em: слово обязано влезть в карточку одной строкой
    // (ColoredWord на web держит flexWrap: 'wrap', перелив уехал бы вниз)
    const text = (REBUS_OPTION_SYLLABLES[opt.word] ?? [opt.word]).join('-');
    const avail = (optionsColumn ? r.width - paddingH * 2 : optCardW) - r.s(20);
    const emSum = Array.from(text).reduce((sum, ch) => sum + glyphEm(ch), 0);
    const font = Math.min(optionsColumn ? r.s(38) : r.s(30), Math.floor(avail / emSum));

    return (
      <Animated.View
        key={opt.id}
        ref={(node) => {
          optionViewRefs.current[opt.id] = node;
        }}
        style={[
          optSquare && { flex: 1 },
          { opacity: anims.fade, transform: [{ scale: opt.isCorrect && isHintTarget ? hintScale : anims.scale }, { translateX: shake }] },
        ]}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Вариант: ${opt.word}`}
          onPress={() => handleOptionTap(opt)}
          disabled={solved}
          activeOpacity={0.85}
          style={[
            styles.optionCard,
            optSquare && styles.optionCardSquare,
            {
              height: optCardH,
              borderRadius: SIZES.radiusLg,
              borderColor: isHintTarget || (opt.isCorrect && speaking === count)
                ? APP_THEME.accentGold : opt.isCorrect && solved ? APP_THEME.accentGreen : APP_THEME.hairline,
              ...SIZES.shadowSm,
            },
          ]}
        >
          <ColoredWord
            text={text}
            withShadow
            style={{ fontSize: font, lineHeight: font * 1.2, fontWeight: '800' }}
          />
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // ─── Лента слияния (ряд «Далее» на время праздника) ──────
  const renderTape = () => {
    const merged = revealed >= rebus.elements.length;
    return (
      <View style={styles.tapeRow} accessibilityLiveRegion="polite">
        {merged ? (
          <Animated.View style={{ transform: [{ scale: mergedWordScale }] }}>
            <View
              style={[
                styles.tapePill,
                { backgroundColor: APP_THEME.surfaceLight, borderColor: APP_THEME.accentGreen },
              ]}
            >
              <Text style={[styles.tapeWord, textShadowStyle(0, 1, 2, APP_THEME.inkShadow)]}>
                {rebus.answer}
              </Text>
            </View>
          </Animated.View>
        ) : (
          segments.map((seg, i) => {
            const scale = segmentScalesRef.current[i] ?? new Animated.Value(0);
            const shown = revealed >= i;
            const palette = LETTER_COLORS[seg.text[0]] ?? APP_THEME.accentBlue;
            return (
              <Animated.View key={seg.text + i} style={{ transform: [{ scale }] }}>
                <View style={[styles.tapePill, { backgroundColor: shown ? palette : APP_THEME.surfaceMuted }]}>
                  <Text style={styles.tapeWord}>{shown ? seg.text : '·'}</Text>
                </View>
              </Animated.View>
            );
          })
        )}
      </View>
    );
  };

  return (
    <ScreenBackground preset="rebus">
      <SafeAreaView style={SCREEN_STYLES.safeArea}>
        <Stack.Screen options={{ title: 'Ребусы' }} />

        {/* Шапка: «Назад» · 🔁 перечитать шифр · «Музыка» (паттерн missing-letter) */}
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
            <TouchableOpacity
              onPress={handleRepeat}
              disabled={celebrating}
              accessibilityRole="button"
              accessibilityLabel="Перечитать шифр"
              style={[styles.iconButton, { width: topBarBtnH, height: topBarBtnH, borderRadius: SIZES.radiusRound }]}
            >
              <Text style={{ fontSize: headerIconEmoji, lineHeight: headerIconEmoji * 1.1 }}>🔁</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        {/* Шифр (flex: гасит остаток высоты, карточки по центру) */}
        <View style={styles.cipherZone}>
          <View style={[styles.cipherRow, { gap }]}>
            {rebus.elements.map((el, i) => (
              <React.Fragment key={`wrap-${i}`}>
                {i > 0 && (
                  <Text style={[styles.sign, { width: signW, fontSize: Math.round(cardSize * 0.22) }]}>+</Text>
                )}
                {renderElement(el, i)}
              </React.Fragment>
            ))}
            <Text style={[styles.sign, { width: signW, fontSize: Math.round(cardSize * 0.22) }]}>=</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={solved ? 'Послушать части и ответ' : 'Сундук. Послушать шифр'}
              onPress={handleRepeat}
              disabled={celebrating}
              activeOpacity={0.8}
              style={{ width: cardSize, height: cardSize }}
            >
              <Reanimated.View
                key={solved ? 'open' : 'closed'}
                style={[StyleSheet.absoluteFill, solved && !reduceMotion && {
                  animationName: {
                    from: { transform: [{ translateY: 6 }, { scale: 0.91 }] },
                    to: { transform: [{ translateY: 0 }, { scale: 1 }] },
                  },
                  animationDuration: 340,
                  animationTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
                }]}
              >
                <Image source={solved ? chestOpen : chestClosed} style={StyleSheet.absoluteFill} />
              </Reanimated.View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Варианты: портрет - колонка широких карт, остальное - ряд */}
        <View style={[styles.optionsZone, { paddingHorizontal: paddingH, gap: optGap }]}>
          {optionsColumn ? (
            options.map(renderOption)
          ) : (
            <View style={styles.optionsRow}>{options.map(renderOption)}</View>
          )}
        </View>

        {/* Ряд «Далее»: на время праздника его занимает лента слияния */}
        <View style={[styles.nextRow, { height: nextRowH, paddingHorizontal: paddingH }]}>
          {celebrating ? (
            renderTape()
          ) : solved ? (
            <FlowButton
              title="Далее →"
              onPress={handleNext}
              reduceMotion={reduceMotion}
              accessibilityLabel="Дальше, следующее задание"
              pillStyle={{ paddingHorizontal: 28 }}
              textStyle={{ fontSize: 19 }}
            />
          ) : null}
        </View>

        {/* РСЯ-заглушка (портрет телефона + планшеты) - схема missing-letter */}
        {rsyShown && (
          <View style={[styles.rsyArea, { paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}
        {/* Баннер Яндекс Игр - только веб, кроме планшетов (там РСЯ-полоса) */}
        {r.isWeb && !r.isMobilePhone && !tabletViewport && !desktopRsy && <AdBanner height={bannerHeight} />}

        {/* Скрытый живой регион скринридера (RNW-паттерн game P2-4) */}
        <Text style={styles.srLive} aria-live="polite">
          {liveMsg.n > 0 ? `${liveMsg.n}:${liveMsg.text}` : ''}
        </Text>

        {/* Конфетти полного круга */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
        {/* Звёздный салют из точки верного ответа */}
        <SkiaStarBurst trigger={skiaBurst.tick} x={skiaBurst.x} y={skiaBurst.y} reduceMotion={reduceMotion} />

        {/* Финальная модалка: все ребусы круга разгаданы */}
        <Modal visible={showSummary} transparent animationType="fade" onRequestClose={handleRestart}>
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, SIZES.shadowXl]}>
              <Image source={chestOpen} style={{ width: 88, height: r.height < 400 ? 50 : 88 }} contentFit="contain" />
              <Text style={styles.modalTitle}>Все ребусы разгаданы!</Text>
              <Text style={styles.modalText}>
                Ты раскрыл {order.length} секретных слов. Пройдём круг ещё раз?
              </Text>
              <FlowButton
                title="Ещё раз 🔁"
                onPress={handleRestart}
                reduceMotion={reduceMotion}
                accessibilityLabel="Играть ещё раз"
                pillStyle={{ paddingHorizontal: 28 }}
                textStyle={{ fontSize: 19 }}
              />
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  topZone: { flex: 1, alignItems: 'flex-start' },
  topZoneCenter: { flex: 1, alignItems: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },

  cipherZone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cipherRow: { flexDirection: 'row', alignItems: 'center' },

  elementCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    overflow: 'hidden',
    paddingHorizontal: 4,
  },
  elementText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    textAlign: 'center',
  },

  sign: {
    textAlign: 'center',
    color: APP_THEME.textSecondary,
    fontWeight: '800',
  },

  optionsZone: { justifyContent: 'flex-end' },
  optionsRow: { flexDirection: 'row', gap: 10 },

  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    paddingHorizontal: 8,
  },
  optionCardSquare: {
    flexDirection: 'column',
  },

  nextRow: { alignItems: 'center', justifyContent: 'center' },

  tapeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  tapePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 44,
    alignItems: 'center',
  },
  tapeWord: { color: APP_THEME.textPrimary, fontSize: 20, fontWeight: '800', letterSpacing: 1 },

  rsyArea: { alignItems: 'center' },

  srLive: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: APP_THEME.overlayLight,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 12,
    maxWidth: 360,
  },
  modalTitle: { fontSize: 22, fontWeight: '800', color: APP_THEME.textPrimary, textAlign: 'center' },
  modalText: { fontSize: 16, lineHeight: 22, color: APP_THEME.textSecondary, textAlign: 'center' },
});
