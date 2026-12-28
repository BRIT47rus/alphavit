import { petWin } from '../utils/petRewards';
import { Speech } from '../utils/speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackButton from '../components/BackButton';
import SideAdBanners from '../components/ads/SideAdBanners';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';
import CelebrateIcon from '../components/CelebrateIcon';
import CardView from '../components/memory/CardView';
import Mascot, { type MascotPose } from '../components/Mascot';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings, playLetterSound, stopLetterSound, stopWordSound, playWordSound, playActionSound, stopActionSound, playSyllableSound, stopSyllableSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { playVoiceSequence, cancelVoiceSequence } from '../utils/voiceSequence';
import { SYLLABLE_DURATIONS_MS } from '../utils/syllableAudio';
import { WORD_DURATIONS_MS, getWordDuration } from '../utils/letterAudio';
import { addStars, updateBestScore } from '../utils/storage';
import { useReduceMotion } from '../utils/motion';
import { createDeckFor, type Card, type GameMode, type PoolEntry } from '../data/memoryPools';
import { ROOM_TOYS } from '../data/roomToys';
import { getBuildWordImage } from '../data/buildWordImages';
import { Image } from 'expo-image';
import { useLang } from '../i18n/language';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';

import { View, Text, StyleSheet, TouchableOpacity, Animated, type ViewStyle } from 'react-native';

// ─── Режимы игры: эмодзи ↔ буквы ─────────────────────────
// Пулы значений, палитры пар/рубашек, типы и createDeck - в
// ../data/memoryPools.ts (разнесено 2026-11-09, поведение не изменено).

// Ключ AsyncStorage для сохранения выбранного режима (задача 1)
const MODE_KEY = '@alphabet_memory_mode';

const COLS = 4;
const ROWS = 3;
// «Малыш» (2026-12-07): 3 пары - сетка 3×2, карточки крупнее автоматически
// (та же площадь делится на 6 клеток вместо 12).
const BABY_COLS = 3;
const BABY_ROWS = 2;

// ─── Карточка ────────────────────────────────────────────
// Карточка - компонент в ../components/memory/CardView.tsx
// (разнесено 2026-11-09, поведение не изменено)

// ─── Основной экран ──────────────────────────────────────
export default function MemoryScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  // Колода и набор пар текущего раунда (для баннера)
  const lang = useLang();
  const [board, setBoard] = useState(() => createDeckFor(lang, 'emoji'));
  const deck = board.deck;
  const roundSet = board.roundSet;
  const [roundId, setRoundId] = useState(0); // номер раунда - триггер каскада
  const [mode, setMode] = useState<GameMode>('emoji');
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<Set<number>>(new Set());
  const [wrongIds, setWrongIds] = useState<number[]>([]); // пара с ошибкой - тряска
  // Счётчики ходов/звёзд/рекорда на экране убраны (2026-11-16, запрос
  // владельца «убрать прогресс, цель, количество звёзд»): moves остаётся
  // state'ом для модалки победы «за N ходов», звёзды и рекорд memoryMoves
  // пишутся в стор напрямую (addStars/updateBestScore) и видны в трофеях.
  const [moves, setMoves] = useState(0);
  const [allDone, setAllDone] = useState(false);
  const [bannerItem, setBannerItem] = useState<PoolEntry | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  // Индекс слога, который играет СЕЙЧАС (подсветка в баннере - цвет токена)
  const [activeSyllable, setActiveSyllable] = useState<number | null>(null);
  // Маскот (R4, 2026-11-16): idle в покое, happy на найденной паре,
  // win на полной победе (модалка); sad/hint в «Мемори» не используются
  const [mascotPose, setMascotPose] = useState<MascotPose>('idle');

  const bannerOpacity = useRef(new Animated.Value(0)).current;
  const bannerScale = useRef(new Animated.Value(0.6)).current;
  // Пружинка победной модалки (задача 5.9)
  const winScale = useRef(new Animated.Value(0)).current;
  const winOpacity = useRef(new Animated.Value(0)).current;

  const flippedRef = useRef<number[]>([]);
  flippedRef.current = flipped;
  const interacted = useRef(false);
  const modeRef = useRef<GameMode>('emoji');
  modeRef.current = mode;
  const checkingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Счётчики для обработчиков - через ref, чтобы не ловить stale-замыкания
  const movesRef = useRef(0);
  const matchedCountRef = useRef(0);
  // Активная голосовая склейка баннера («Буква К» / «Буква М») - отменяется в cleanup и startNewGame
  const bannerVoiceRef = useRef<ReturnType<typeof playVoiceSequence> | null>(null);
  // Токен цепочки баннера: гасит ещё не проигравшиеся schedule-шаги (слоги/слово/скрытие)
  const bannerChainRef = useRef(0);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.width <= 360 ? 6 : r.padding;
  // Волна D3: компактные панели раньше включались только нативному
  // `isSmall` (shortest < 360). На вебе/крупных телефонах (`isMobilePhone`)
  // панели были «взрослыми» и не влезали по высоте (аудит P2-4: «Начать
  // заново» под складкой вплоть до 932×430). Теперь телефон по геометрии.
  const isPhone = r.isSmall || r.isMobilePhone;
  // Отступы шапки (2026-11-16): раньше полоса высотой 44/52 начиналась с y=0
  // без внутреннего паддинга, а кнопки «Назад»/«Музыка» (44–52 px) заполняли
  // её целиком - «прилепали» к верхнему краю. Теперь паддинг сверху (воздух
  // до чёлки/края) и воздух снизу, кнопки центрированы по вертикали.
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  // Высота круглых кнопок шапки - совпадает с дефолтом BackButton/MusicButton
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  // ─── Заглушка РСЯ внизу (волна memory-rsy, 2026-11-18) ───
  // Портрет телефона + планшеты в портрете. Ландшафт (телефона и планшета)
  // и десктоп исключены: там высота на пределе, а маскот и сетка заняли
  // место в волнах R4/2026-11-16. Полоса - sibling снизу, не overlay; место
  // занято всегда: при подключении реального SDK контент не прыгнет.
  //
  // «Планшет» на вебе нельзя брать из `r.isTablet` (там deviceType всегда
  // 'web'), поэтому - по геометрии окна, как в missing-letter/match3.
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const tabletViewport =
    r.isTablet || (r.isWeb && Math.min(r.width, r.height) > 600 && r.width < 1400);
  const tabletPortrait = tabletViewport && r.height > r.width;
  const rsyShown = isRsySurfaceEnabled() && (portraitPhone || tabletPortrait);
  // Размеры блока: адаптивный слот - телефон 320×50/320×100, планшет 728×90 (или 468×60 в узком окне).
  const rsySize = adaptiveRsySize(r, portraitPhone);
  const rsyAreaH = rsyShown ? BANNER_SAFE_GAP + rsySize.height : 0;

  // Кнопки шапки по центру (2026-11-16): режим 🍉/АБВ + «Заново» - по образцу
  // match3 (иконки, тап-зона ≥ 44 px); правая панель удалена, место - сетке
  const headerBtnSize = r.width <= 360 ? 44 : Math.max(44, r.s(isPhone ? 44 : 48));
  const headerIconSize = r.s(isPhone ? 20 : 24);

  const availW = r.width - paddingH * 2;
  const availH = r.height - topBarH - r.s(8) - rsyAreaH;

  // Gap между карточками увеличен, чтобы сетка «дышала» (задача 5.5);
  // на телефонах - компактнее, чтобы карточки не съёжились
  const gap = isPhone ? 6 : 10;
  // Rotate the grid, never the deck. Each card contributes two half-gap margins.
  const wide = mode === 'baby' ? BABY_COLS : COLS;
  const narrow = mode === 'baby' ? BABY_ROWS : ROWS;
  const cols = availH > availW ? narrow : wide;
  const rows = availH > availW ? wide : narrow;
  const cardByW = availW / cols - gap;
  const cardByH = availH / rows - gap;
  // Узкое окно: сетка не влезает по ширине даже в 40 px - считаем честно
  // по ширине и НЕ обрезаем `overflow: hidden` (аудит P1-1, узкий веб)
  const gridUnfit = Math.min(cardByW, cardByH) < 40;
  const cardSize = gridUnfit ? Math.floor(cardByW) : Math.max(40, Math.floor(Math.min(cardByW, cardByH)));

  const cardEmojiSize = Math.floor(cardSize * 0.6);
  // Мягкое «детское» скругление ~20% размера карточки (задача 5.3)
  const cardRadius = Math.round(cardSize * 0.2);

  const bannerValueSize = r.s(isPhone ? 34 : r.isTablet ? 80 : 60);
  // Маскот снизу-справа (R4): размер по образцу zaitsev-cubes
  const mascotSize = r.s(isPhone ? 40 : 56);
  const mascotFits = (availW - cols * (cardSize + gap)) / 2 >= mascotSize + 6
    || (availH - rows * (cardSize + gap)) / 2 >= mascotSize + r.s(16);
  const bannerWordSize = r.s(isPhone ? 16 : r.isTablet ? 32 : 24);
  const bannerSyllSize = r.s(isPhone ? 20 : r.isTablet ? 38 : 28);
  const bannerPadding = r.s(r.isSmall ? 20 : r.isTablet ? 36 : 28);
  const bannerRadius = r.s(r.isSmall ? 18 : 24);
  // На маленьком экране баннер - полоса под шапкой (B7): minWidth и большой
  // вертикальный паддинг не нужны, сетка остаётся видимой
  const bannerMinW = r.isSmall ? 0 : r.s(r.isTablet ? 300 : 240);

  /** Остановить все пять голосовых каналов (аудит §4: каналы независимы). */
  const stopAllVoice = useCallback(() => {
    Speech.stop();
    stopLetterSound();
    stopWordSound();
    stopActionSound();
    stopSyllableSound();
  }, []);

  /** Сообщить об отсутствующей mp3 (без TTS-подмены - решение владельца). */
  const reportMissingVoice = useCallback(
    (kind: 'letter' | 'word' | 'syllable' | 'action', key: string) => {
      if (__DEV__) console.warn(`[memory] нет mp3: ${kind}/${key}`);
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      preloadForRoute('memory');
      refreshSoundSettings();
      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        bannerVoiceRef.current?.cancel();
        bannerVoiceRef.current = null;
        bannerChainRef.current += 1;
        cancelVoiceSequence();
        stopAllVoice();
        checkingRef.current = false;
      };
    }, [stopAllVoice]),
  );

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    pendingTimeoutsRef.current.push(id);
    return id;
  }, []);

  // Баннер при совпадении: слово по слогам (эмодзи) или «Буква + имя буквы»
  // (буквы). По окончании речи баннер прячется и разблокирует поле.
  // Голос - только mp3 (bukva + bukvi/ + slogi/ + words/); если записи нет -
  // reportMissingVoice, БЕЗ TTS-подмены (решение владельца, волна 2).
  const showMatchBanner = useCallback(
    (item: PoolEntry, onComplete: () => void) => {
      // Отменить голосовую цепочку ПРЕДЫДУЩЕГО баннера (баг #1): chain-guard
      // этого файла не достаёт до внутренних таймеров voiceSequence
      bannerVoiceRef.current?.cancel();
      bannerVoiceRef.current = null;
      cancelVoiceSequence();

      setBannerItem(item);
      bannerOpacity.setValue(0);
      bannerScale.setValue(reduceMotion ? 1 : 0.6);
      setActiveSyllable(null);

      Animated.parallel([
        Animated.timing(bannerOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(bannerScale, {
          toValue: 1,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();

      // Новый баннер гасит отложенные слоги/слово/скрытие предыдущего,
      // затем - все голосовые каналы (один источник правды)
      const chain = (bannerChainRef.current += 1);
      stopAllVoice();

      let hideAt: number;
      if (item.syllables && item.syllables.length > 0) {
        // В эмодзи-режиме имя первой буквы не звучит (решение владельца):
        // сразу слоги + слово целиком - так короче и методически чище.
        bannerVoiceRef.current = null;
        const leadInMs = 300; // даём SFX 'correct' (playSfx) прозвучать
        let delay = leadInMs;

        // Односложное слово: слог и слово - одно и то же («КОТ»),
        // слог-шаг пропускаем, чтобы не слышать слово дважды
        const skipSyllables =
          item.syllables.length === 1 &&
          item.syllables[0].toLowerCase() === item.word!.toLowerCase();
        if (skipSyllables && __DEV__) {
          console.info('[memory] односложное слово, слог пропущен:', item.word);
        }
        const spokenSyllables = skipSyllables ? [] : item.syllables;

        spokenSyllables.forEach((syl, idx) => {
          schedule(() => {
            if (bannerChainRef.current !== chain) return;
            // Подсветка: цвет слога меняется в момент старта его записи
            setActiveSyllable(idx);
            void playSyllableSound(syl).then((played) => {
              if (!played && bannerChainRef.current === chain) {
                reportMissingVoice('syllable', syl);
              }
            });
          }, delay);
          // пауза = длительность записи слога + зазор; нет записи - 750 как раньше
          delay += (SYLLABLE_DURATIONS_MS[syl.toLowerCase()] ?? 750) + 250;
        });

        schedule(() => {
          if (bannerChainRef.current !== chain) return;
          // слово звучит без «текущего слога» - подсветка гаснет
          setActiveSyllable(null);
          void playWordSound(item.word!).then((played) => {
            if (!played && bannerChainRef.current === chain) {
              reportMissingVoice('word', item.word!);
            }
          });
        }, delay);
        // сдвинуть hideAt на длительность записи слова + 300 мс (нет записи - 1000)
        delay += (WORD_DURATIONS_MS[item.word!.toLowerCase()] ?? 1000) + 300;
        hideAt = delay + 400;
      } else if (item.word) {
        // EN-режим (как в en-game): у EN-пар слогов нет («Мемори» EN без
        // слогов - решение владельца 2026-11-24) - слово карточки звучит
        // сразу, без «Буква …» и без TTS-подмены. Имя первой буквы не
        // звучит (прежнее решение - так короче).
        bannerVoiceRef.current = null;
        const leadInMs = 300; // даём SFX 'correct' (playSfx) прозвучать
        schedule(() => {
          if (bannerChainRef.current !== chain) return;
          void playWordSound(item.word!).then((played) => {
            if (!played && bannerChainRef.current === chain) {
              reportMissingVoice('word', item.word!);
            }
          });
        }, leadInMs);
        // Прячем после конца записи слова + 400 мс (нет записи - 1000 мс);
        // длительность - из общей карты (RU/EN, getWordDuration).
        hideAt = leadInMs + (getWordDuration(item.word) ?? 1000) + 400;
      } else {
        // Режим букв: «Буква М» - склейка bukva.mp3 + bukvi/<буква>.mp3.
        // Без fallback: шаг без записи voiceSequence молча пропускает
        // и продолжает цепочку (runStep: played=false → без Speech) -
        // TTS-подмены быть не должно (решение владельца)
        bannerVoiceRef.current = playVoiceSequence([
          { kind: 'action', key: 'bukva' },
          { kind: 'letter', letter: item.value },
        ]);
        hideAt = bannerVoiceRef.current.totalMs + 400;
      }

      schedule(() => {
        if (bannerChainRef.current !== chain) return;
        Animated.parallel([
          Animated.timing(bannerOpacity, {
            toValue: 0,
            duration: 280,
            useNativeDriver: true,
          }),
          Animated.timing(bannerScale, {
            toValue: reduceMotion ? 1 : 0.6,
            duration: 280,
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (bannerChainRef.current !== chain) return;
          setBannerItem(null);
          setActiveSyllable(null);
          onComplete();
        });
      }, hideAt);
    },
    [bannerOpacity, bannerScale, schedule, stopAllVoice, reportMissingVoice, reduceMotion],
  );

  const startNewGame = useCallback(
    (m: GameMode = modeRef.current, announce = true) => {
      pendingTimeoutsRef.current.forEach(clearTimeout);
      pendingTimeoutsRef.current = [];
      // Остановки голосов ДО старта раунда (A4): доигрывающие каналы и
      // баннер не должны наложиться на фразу задания «Найди пары…»
      bannerVoiceRef.current?.cancel();
      bannerVoiceRef.current = null;
      bannerChainRef.current += 1; // гасит отложенные слоги/слово старого баннера
      cancelVoiceSequence();
      stopAllVoice();
      if (announce) {
        interacted.current = true;
        playSfx('click');
      }
      setBoard(createDeckFor(lang, m));
      setRoundId((id) => id + 1); // перезапуск каскадного появления
      setFlipped([]);
      setMatchedPairs(new Set());
      setMoves(0);
      movesRef.current = 0;
      matchedCountRef.current = 0;
      setAllDone(false);
      setMascotPose('idle');
      setBannerItem(null);
      setWrongIds([]);
      checkingRef.current = false;
      if (!announce) return;
      schedule(() => {
        const actionKey = m === 'letter' ? 'naidiparybukv' : 'naidiparikartinok';
        void playActionSound(actionKey).then((played) => {
          if (!played) reportMissingVoice('action', actionKey);
        });
      }, 250);
    },
    [lang, schedule, stopAllVoice, reportMissingVoice],
  );

  // ─── Переключение режима: эмодзи ↔ буквы (задача 1) ──────
  // Смена режима = новая раздача из соответствующего пула.
  // Выбор сохраняется в AsyncStorage и переживает сессии.
  const handleModeChange = useCallback(
    (newMode: GameMode) => {
      if (newMode === modeRef.current) return;
      setMode(newMode);
      modeRef.current = newMode;
      AsyncStorage.setItem(MODE_KEY, newMode).catch(() => {});
      startNewGame(newMode);
    },
    [startNewGame],
  );

  // Do not replace a board already touched while storage was loading.
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(MODE_KEY)
      .then((saved) => {
        if (!active || interacted.current) return;
        if ((saved === 'letter' || saved === 'emoji' || saved === 'baby' ||
             (lang === 'ru' && saved === 'toys')) && saved !== modeRef.current) {
          setMode(saved);
          modeRef.current = saved;
          startNewGame(saved, false);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [lang, startNewGame]);

  // Пружинка победной модалки: scale 0 → 1.1 → 1 (задача 5.9)
  useEffect(() => {
    if (!allDone) {
      winScale.setValue(0);
      winOpacity.setValue(0);
      return;
    }
    if (reduceMotion) {
      winScale.setValue(1);
      winOpacity.setValue(1);
      return;
    }
    winOpacity.setValue(0);
    winScale.setValue(0);
    Animated.parallel([
      Animated.timing(winOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(winScale, { toValue: 1.1, duration: 200, useNativeDriver: true }),
        Animated.timing(winScale, { toValue: 1, duration: 150, useNativeDriver: true }),
      ]),
    ]).start();
  }, [allDone, reduceMotion, winScale, winOpacity]);

  const handleCardTap = useCallback(
    (card: Card) => {
      interacted.current = true;
      if (checkingRef.current) return;
      if (flippedRef.current.includes(card.id)) return;
      if (matchedPairs.has(card.pairId)) {
        // Повтор использует знакомый баннер, не меняет счёт и открытый первый ход.
        if (allDone) return;
        checkingRef.current = true;
        showMatchBanner(roundSet[card.pairId], () => {
          checkingRef.current = false;
        });
        return;
      }

      playSfx('click');

      // Режим букв: озвучиваем перевёрнутую букву - обучающий эффект (4.8).
      // Имя буквы («эм») играет записью из assets/audio/bukvi, если она есть,
      // иначе только сообщаем (без TTS - решение владельца)
      if (card.kind === 'letter') {
        Speech.stop();
        stopWordSound();
        void playLetterSound(card.value).then((played) => {
          if (!played) reportMissingVoice('letter', card.value);
        });
      }

      const newFlipped = [...flippedRef.current, card.id];
      flippedRef.current = newFlipped;
      setFlipped(newFlipped);

      if (newFlipped.length === 2) {
        checkingRef.current = true;
        const nextMoves = movesRef.current + 1;
        movesRef.current = nextMoves;
        setMoves(nextMoves);

        const [firstId, secondId] = newFlipped;
        const firstCard = deck.find((c) => c.id === firstId);
        const secondCard = deck.find((c) => c.id === secondId);

        if (!firstCard || !secondCard) {
          checkingRef.current = false;
          return;
        }

        const isMatch = firstCard.pairId === secondCard.pairId;

        if (isMatch) {
          const item = roundSet[firstCard.pairId];

          schedule(() => {
            playSfx('correct');
            // Маскот радуется найденной паре (R4), до конца баннера
            setMascotPose('happy');
            // Звезда следом, с задержкой 200 мс (задача 4.2)
            schedule(() => playSfx('star'), 200);

            matchedCountRef.current += 1;
            const nextCount = matchedCountRef.current;
            setMatchedPairs((prev) => {
              const next = new Set(prev);
              next.add(firstCard.pairId);
              return next;
            });
            setFlipped([]);

            showMatchBanner(item, () => {
              checkingRef.current = false;
              setMascotPose('idle');

              if (nextCount === roundSet.length) {
                // ПОЛНАЯ ПОБЕДА (задача 3): +1 ⭐ (ребаланс 2026-11-13, было +2),
                // конфетти, рекорд ходов. Порог - фактический размер раунда
                // (обычный 6 пар, «малыш» - 3, 2026-12-07).
                playSfx('win');
                petWin('memory');
                setAllDone(true);
                setConfettiTrigger((n) => n + 1);
                (async () => {
                  // Награда и рекорд пишутся в стор без визуальных счётчиков
                  // (2026-11-16): звёзды и рекорд memoryMoves - в трофеях
                  await addStars(1);
                  await updateBestScore('memoryMoves', movesRef.current, 'min');
                })();
                schedule(() => {
                  Speech.stop();
                  void playActionSound('molodecvseparynaideny').then((played) => {
                    if (!played) reportMissingVoice('action', 'molodecvseparynaideny');
                  });
                }, 300);
              }
            });
          }, 500);
        } else {
          // Ошибка: карточки трясутся перед закрытием (4.7)
          playSfx('wrong');
          setWrongIds([firstId, secondId]);
          schedule(() => {
            setWrongIds([]);
            setFlipped([]);
            checkingRef.current = false;
          }, 900);
        }
      }
    },
    [deck, roundSet, matchedPairs, allDone, schedule, showMatchBanner, reportMissingVoice],
  );

  // Разбиваем колоду на строки: обычный режим - 3×4, «малыш» - 2×3
  const chunkCols = cols;
  const rowsOfCards: Card[][] = [];
  for (let i = 0; i < deck.length; i += chunkCols) {
    rowsOfCards.push(deck.slice(i, i + chunkCols));
  }

  // Баннер: обычный режим - полноэкранный с центрированной карточкой;
  // маленький экран - полоса под шапкой без перекрытия сетки (B7)
  const bannerBaseStyle: ViewStyle = r.isSmall
    ? {
        position: 'absolute',
        left: paddingH,
        right: paddingH,
        top: topBarH + 8,
        alignItems: 'center',
        justifyContent: 'flex-start',
      }
    : styles.bannerOverlay;

  return (
    <ScreenBackground preset="memory">
      <View style={styles.safeArea}>
        {/* Шапка: назад · режим + «Заново» (центр) · музыка (2026-11-16).
            Заголовок «Мемори» убран по запросу владельца */}
        <View
          style={[
            styles.topBar,
            {
              height: topBarH,
              paddingTop: topBarPadTop,
              paddingBottom: r.s(6),
              paddingHorizontal: paddingH,
            },
          ]}
        >
          <BackButton />

          <View style={{ flex: 1 }} />

          <View style={[styles.headerCenter, { gap: r.width <= 360 ? 4 : r.s(8) }]}>
            <TouchableOpacity
              style={[
                styles.headerBtn,
                {
                  width: headerBtnSize,
                  height: headerBtnSize,
                  backgroundColor:
                    mode === 'emoji' ? APP_THEME.accentGreen : APP_THEME.surfaceMuted,
                },
              ]}
              onPress={() => handleModeChange('emoji')}
              disabled={mode === 'emoji'}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Играть с картинками"
            >
              <Text style={{ fontSize: headerIconSize }}>🍉</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.headerBtn,
                {
                  width: headerBtnSize,
                  height: headerBtnSize,
                  backgroundColor:
                    mode === 'letter' ? APP_THEME.accentPurple : APP_THEME.surfaceMuted,
                },
              ]}
              onPress={() => handleModeChange('letter')}
              disabled={mode === 'letter'}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Играть с буквами"
            >
              {/* Эмодзи 🔤 не у всех шрифтов есть - текстовый «АБВ» надёжнее */}
              <Text
                style={{
                  fontSize: headerIconSize,
                  fontWeight: 'bold',
                  color: mode === 'letter' ? APP_THEME.white : APP_THEME.textSecondary,
                }}
              >
                АБВ
              </Text>
            </TouchableOpacity>

            {lang === 'ru' && (
              <TouchableOpacity
                style={[styles.headerBtn, { width: headerBtnSize, height: headerBtnSize,
                  backgroundColor: mode === 'toys' ? APP_THEME.accentGold : APP_THEME.surfaceMuted }]}
                onPress={() => handleModeChange('toys')}
                disabled={mode === 'toys'}
                accessibilityRole="button"
                accessibilityLabel="Играть с игрушками котёнка"
                accessibilityState={{ selected: mode === 'toys' }}
              >
                <Image source={ROOM_TOYS['find-cats']} style={{ width: headerBtnSize - 6, height: headerBtnSize - 6 }} contentFit="contain" />
              </TouchableOpacity>
            )}
            {/* «Малыш» (2026-12-07): 3 пары, крупнее карточки - режим двухлетки */}
            <TouchableOpacity
              style={[
                styles.headerBtn,
                {
                  width: headerBtnSize,
                  height: headerBtnSize,
                  backgroundColor:
                    mode === 'baby' ? APP_THEME.accentOrange : APP_THEME.surfaceMuted,
                },
              ]}
              onPress={() => handleModeChange('baby')}
              disabled={mode === 'baby'}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Режим для малышей: шесть карточек"
            >
              <Text style={{ fontSize: headerIconSize }}>👶</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.headerBtn,
                {
                  width: headerBtnSize,
                  height: headerBtnSize,
                  backgroundColor: APP_THEME.accentRed,
                },
              ]}
              onPress={() => startNewGame()}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Начать заново"
            >
              <Text style={{ fontSize: headerIconSize }}>🔄</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flex: 1 }} />

          {isPhone && !mascotFits && <View pointerEvents="none">
            <Mascot pose={allDone ? 'win' : mascotPose} size={r.width < 350 ? 22 : 30} reduceMotion={reduceMotion} />
          </View>}
          <MusicButton hideOnPhone />
        </View>

        {/* Подсказка «Найди пары!» убрана (2026-11-16, «цель»): ребёнок
            её не читает - та же фраза дублируется голосом при старте
            (playActionSound в startNewGame). */}

        {/* Основная зона */}
        <View
          style={[
            styles.mainArea,
            {
              paddingHorizontal: paddingH,
              paddingBottom: r.s(6),
            },
          ]}
        >
          {/* ЛЕВАЯ ПАНЕЛЬ «Найдено» убрана (2026-11-16, «цель») -
              место достаётся сетке */}

          {/* ЦЕНТР - сетка 4×3 (на узком окне без обрезки - P1-1) */}
          <View style={[styles.gridArea, gridUnfit ? styles.gridAreaOpen : null]}>
            <View style={styles.grid}>
              {rowsOfCards.map((row, ri) => (
                <View key={ri} style={styles.gridRow}>
                  {row.map((card) => {
                    const isFaceUp = flipped.includes(card.id);
                    const isMatched = matchedPairs.has(card.pairId);
                    return (
                      <CardView
                        key={card.id}
                        card={card}
                        isFaceUp={isFaceUp || isMatched}
                        isMatched={isMatched}
                        isWrong={wrongIds.includes(card.id)}
                        reduceMotion={reduceMotion}
                        entryIndex={card.id - 1}
                        roundId={roundId}
                        onPress={() => handleCardTap(card)}
                        label={
                          isFaceUp || isMatched
                            ? card.kind === 'letter'
                              ? `Буква ${card.value}`
                              : `Карточка: ${roundSet[card.pairId].word}`
                            : `Закрытая карточка ${card.id}`
                        }
                        size={cardSize}
                        gap={gap}
                        emojiSize={cardEmojiSize}
                        borderRadius={cardRadius}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>

          {/* ПРАВАЯ ПАНЕЛЬ удалена (2026-11-16): режим 🍉/АБВ и «Заново»
              переехали в шапку по центру, сетка заняла всё место */}
        </View>

        {/* Баннер совпадения: значение → слово → слоги (режим эмодзи)
            или просто крупная буква (режим букв).
            На маленьком экране - полоса под шапкой, сетка видна (B7) */}
        {bannerItem && (
          <Animated.View
            pointerEvents="none"
            style={[
              bannerBaseStyle,
              {
                opacity: bannerOpacity,
                transform: [{ scale: bannerScale }],
              },
            ]}
          >
            <View
              style={[
                styles.bannerCard,
                {
                  paddingHorizontal: bannerPadding,
                  paddingVertical: bannerPadding * (r.isSmall ? 0.5 : 0.7),
                  borderRadius: bannerRadius,
                  minWidth: bannerMinW,
                },
              ]}
            >
              {(() => {
                const img = mode === 'toys' ? ROOM_TOYS[bannerItem.value]
                  : bannerItem.word ? getBuildWordImage(bannerItem.word) : null;
                const imgSize = Math.round(bannerValueSize * 1.35);
                return img ? (
                  <Image
                    source={img}
                    style={{ width: imgSize, height: imgSize }}
                    contentFit="contain"
                    transition={120}
                  />
                ) : (
                  <Text
                    style={{
                      fontSize: bannerValueSize,
                      lineHeight: bannerValueSize + 6,
                    }}
                  >
                    {bannerItem.value}
                  </Text>
                );
              })()}
              {bannerItem.word && (
                <Text
                  style={{
                    fontSize: bannerWordSize,
                    fontWeight: 'bold',
                    color: APP_THEME.textPrimary,
                  }}
                >
                  {bannerItem.word}
                </Text>
              )}
              {!!bannerItem.syllables?.length && (
                <View
                  style={[
                    styles.bannerSyllablesRow,
                    bannerItem.syllables.length > 3
                      ? { flexWrap: 'wrap', rowGap: 2, justifyContent: 'center' }
                      : null,
                  ]}
                >
                  {bannerItem.syllables.map((syl, i) => {
                    // 4+ слога: шрифт мельче, строка переносится (B7)
                    const sylFontSize =
                      bannerItem.syllables!.length > 3 ? bannerSyllSize * 0.85 : bannerSyllSize;
                    return (
                      <React.Fragment key={i}>
                        <Text
                          style={{
                            fontSize: sylFontSize,
                            fontWeight: 'bold',
                            // «сейчас звучит» - тёмное золото; остальные - обычный текст
                            color:
                              i === activeSyllable
                                ? APP_THEME.starDark
                                : APP_THEME.textPrimary,
                            letterSpacing: 1,
                          }}
                        >
                          {syl}
                        </Text>
                        {i < bannerItem.syllables!.length - 1 && (
                          <Text
                            style={{
                              fontSize: sylFontSize,
                              fontWeight: 'bold',
                              color: APP_THEME.textMuted,
                              marginHorizontal: r.s(4),
                            }}
                          >
                            ·
                          </Text>
                        )}
                      </React.Fragment>
                    );
                  })}
                </View>
              )}
            </View>
          </Animated.View>
        )}

        {/* Заглушка РСЯ (волна memory-rsy, 2026-11-18): портрет телефона +
            планшеты в портрете. Полоса - sibling снизу, не overlay: mainArea
            выше занимает screenH − topBarH − rsyAreaH и на баннер не наезжает
            (availH сетки уже вычёл rsyAreaH). Место занято всегда - при
            подключении реального SDK контент не прыгнет. AdBanner на этом
            экране нет вовсе (компонент в memory не импортируется), дублей
            не бывает. */}
        {rsyShown && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {/* Конфетти при полной победе (4.5) - переиспользуем study-компонент */}
        {allDone && <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />}

        {/* Маскот снизу-справа (R4, 2026-11-16): idle в покое, happy на паре,
            win на полной победе. pointerEvents="none" - тапы проходят мимо.
            На портрете с полосой РСЯ маскот поднят выше bannerArea, чтобы
            не перекрывать заглушку */}
        {mascotFits && <View
          pointerEvents="none"
          style={[styles.mascot, { right: paddingH, bottom: rsyShown ? rsyAreaH + r.s(16) : r.s(8) }]}
        >
          <Mascot
            pose={allDone ? 'win' : mascotPose}
            size={mascotSize}
            reduceMotion={reduceMotion}
          />
        </View>}

        {/* Победный экран: пружинная модалка с ходами и наградой (5.9) */}
        {allDone && !bannerItem && (
          <Animated.View
            style={[styles.winOverlay, { opacity: winOpacity }]}
            pointerEvents="box-none"
          >
            <Animated.View
              style={[
                styles.winCard,
                {
                  transform: [{ scale: winScale }],
                  paddingHorizontal: r.s(r.isSmall ? 24 : 36),
                  paddingVertical: r.s(r.isSmall ? 18 : 24),
                  borderRadius: r.s(22),
                  minWidth: r.s(r.isSmall ? 220 : 280),
                },
              ]}
            >
              {/* Победная картинка вместо эмодзи (часть G); эмодзи-фолбэк */}
              <View style={{ marginBottom: r.s(4) }}>
                <CelebrateIcon
                  kind="popper"
                  size={r.s(r.isSmall ? 52 : 64)}
                  reduceMotion={reduceMotion}
                  animate="pop"
                />
              </View>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 16 : 20),
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  marginBottom: r.s(4),
                  textAlign: 'center',
                }}
              >
                🎉 Молодец! 🎉
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 13 : 16),
                  fontWeight: '600',
                  color: APP_THEME.textSecondary,
                  marginBottom: r.s(6),
                  textAlign: 'center',
                }}
              >
                Все пары найдены за {moves}{' '}
                {moves === 1 ? 'ход' : moves % 10 >= 2 && moves % 10 <= 4 && (moves % 100 < 10 || moves % 100 >= 20) ? 'хода' : 'ходов'}!
              </Text>
              <Text
                style={{
                  fontSize: r.s(r.isSmall ? 15 : 19),
                  fontWeight: 'bold',
                  color: APP_THEME.accentGold,
                  marginBottom: r.s(10),
                }}
              >
                +1 ⭐
              </Text>
              <TouchableOpacity
                style={[
                  styles.winButton,
                  {
                    paddingHorizontal: r.s(24),
                    paddingVertical: r.s(10),
                    borderRadius: r.s(18),
                  },
                ]}
                onPress={() => startNewGame()}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Играть ещё раз"
              >
                <Text
                  style={{
                    fontSize: r.s(r.isSmall ? 13 : 16),
                    fontWeight: 'bold',
                    // Контраст (волна 2026-12-04): тёмный на зелёном ~6.3:1
                    // вместо белого ~2.0:1 (правило 5 AGENTS.md)
                    color: APP_THEME.textDark,
                  }}
                >
                  Играть ещё
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        )}
      </View>

      {/* Боковые колонны РСЯ (2026-12-04): absolute в пустых полях окна
          (сетка связана высотой 4×3) - сами скрываются, если места нет. */}
      <SideAdBanners side="left" contentWidth={cols * (cardSize + gap)} blockId={RSY_SIDE_ID} />
      <SideAdBanners side="right" contentWidth={cols * (cardSize + gap)} blockId={RSY_SIDE_ID} />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },
  // Кнопки режима + «Заново» - по центру шапки (2026-11-16, образец match3)
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowSm,
  },

  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // sidePanel/pairsCircle/statRow/restartButton/modeButton/modeLabel убраны
  // (2026-11-16): панели удалены, режим и «Заново» - кнопки headerBtn в шапке

  // Полоса заглушки РСЯ (волна memory-rsy, 2026-11-18): портрет телефона +
  // планшеты в портрете. Высота - из rsyAreaH (высота блока + s(8)).
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  gridArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  // На узком окне (P1-1) сетка влезает по расчёту - обрезка не нужна
  gridAreaOpen: {
    overflow: 'visible',
  },

  // Маскот в углу (R4)
  mascot: {
    position: 'absolute',
  },
  grid: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Рубашка/лицо карточки - стили в ../components/memory/CardView.tsx

  // hintRow/hintText убраны (2026-11-16): подсказка «Найди пары!» удалена,
  // фраза остаётся только голосом при старте

  bannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowXl,
  },
  bannerSyllablesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },

  winOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: APP_THEME.overlaySoft, // токен вместо rgba-литерала (B2)
  },
  winCard: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    ...SIZES.shadowXl,
  },
  winButton: {
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
});
