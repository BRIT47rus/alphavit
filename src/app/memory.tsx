import { Speech } from '../utils/speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import Confetti from '../components/study/Confetti';
import CelebrateIcon from '../components/CelebrateIcon';
import CardView from '../components/memory/CardView';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings, playLetterSound, stopLetterSound, stopWordSound, playWordSound, playActionSound, stopActionSound, playSyllableSound, stopSyllableSound } from '../utils/sounds';
import { preloadForRoute } from '../utils/mediaPreloader';
import { playVoiceSequence, cancelVoiceSequence } from '../utils/voiceSequence';
import { SYLLABLE_DURATIONS_MS } from '../utils/syllableAudio';
import { WORD_DURATIONS_MS } from '../utils/letterAudio';
import { addStars, getBestScores, getStars, updateBestScore } from '../utils/storage';
import { useReduceMotion } from '../utils/motion';
import { createDeck, pairColor, UNIQUE_PAIRS, type Card, type GameMode, type PoolEntry } from '../data/memoryPools';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';

import { View, Text, StyleSheet, TouchableOpacity, Animated, type ViewStyle } from 'react-native';

// ─── Режимы игры: эмодзи ↔ буквы ─────────────────────────
// Пулы значений, палитры пар/рубашек, типы и createDeck — в
// ../data/memoryPools.ts (разнесено 2026-11-09, поведение не изменено).

// Ключ AsyncStorage для сохранения выбранного режима (задача 1)
const MODE_KEY = '@alphabet_memory_mode';

const COLS = 4;
const ROWS = 3;

// ─── Карточка ────────────────────────────────────────────
// Карточка — компонент в ../components/memory/CardView.tsx
// (разнесено 2026-11-09, поведение не изменено)

// ─── Основной экран ──────────────────────────────────────
export default function MemoryScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  // Колода и набор пар текущего раунда (для панелей и баннера)
  const [board, setBoard] = useState(() => createDeck('emoji'));
  const deck = board.deck;
  const roundSet = board.roundSet;
  const [roundId, setRoundId] = useState(0); // номер раунда — триггер каскада
  const [mode, setMode] = useState<GameMode>('emoji');
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<Set<number>>(new Set());
  const [wrongIds, setWrongIds] = useState<number[]>([]); // пара с ошибкой — тряска
  const [stars, setStars] = useState(0);
  const [moves, setMoves] = useState(0);
  const [bestMoves, setBestMoves] = useState<number | null>(null);
  const [allDone, setAllDone] = useState(false);
  const [bannerItem, setBannerItem] = useState<PoolEntry | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [bonusToast, setBonusToast] = useState(0); // счётчик показа «+1 ⭐»
  // Индекс слога, который играет СЕЙЧАС (подсветка в баннере — цвет токена)
  const [activeSyllable, setActiveSyllable] = useState<number | null>(null);

  const bannerOpacity = useRef(new Animated.Value(0)).current;
  const bannerScale = useRef(new Animated.Value(0.6)).current;
  // Пружинка победной модалки (задача 5.9)
  const winScale = useRef(new Animated.Value(0)).current;
  const winOpacity = useRef(new Animated.Value(0)).current;
  // Всплывающий «+1 ⭐» за серию (задача 3)
  const bonusOpacity = useRef(new Animated.Value(0)).current;
  const bonusRise = useRef(new Animated.Value(0)).current;

  const flippedRef = useRef<number[]>([]);
  flippedRef.current = flipped;
  const modeRef = useRef<GameMode>('emoji');
  modeRef.current = mode;
  const checkingRef = useRef(false);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Счётчики для обработчиков — через ref, чтобы не ловить stale-замыкания
  const movesRef = useRef(0);
  const matchedCountRef = useRef(0);
  const streakRef = useRef(0); // серия верных пар подряд (для бонусных звёзд)
  // Активная голосовая склейка баннера («Буква К» / «Буква М») — отменяется в cleanup и startNewGame
  const bannerVoiceRef = useRef<ReturnType<typeof playVoiceSequence> | null>(null);
  // Токен цепочки баннера: гасит ещё не проигравшиеся schedule-шаги (слоги/слово/скрытие)
  const bannerChainRef = useRef(0);
  // «Три подряд!» сыграл бонус — голос сказать сразу после закрытия баннера (аудит №10)
  const bonusJustFiredRef = useRef(false);

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  // Волна D3: компактные панели раньше включались только нативному
  // `isSmall` (shortest < 360). На вебе/крупных телефонах (`isMobilePhone`)
  // панели были «взрослыми» и не влезали по высоте (аудит P2-4: «Начать
  // заново» под складкой вплоть до 932×430). Теперь телефон по геометрии.
  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarH = r.s(isPhone ? 44 : 52);
  // Строка-подсказка «Найди пары!» (5.6). Ребёнок не читает — текст дублирует
  // голос задания; на телефоне и при «Уменьшить движение» не рендерим,
  // освободившиеся пиксели достаются сетке (аудит P3-8)
  const hintRowShown = !isPhone && !reduceMotion;
  const hintH = hintRowShown ? r.s(20) : 0;

  // На планшете панели ужимаются, чтобы отдать место сетке
  // (в портрете карточки вырастают с ~62 до ~100 px — аудит P1-1, минимальная версия)
  const panelW = isPhone ? r.s(78) : r.s(110);
  const colGap = r.s(8);

  const availW = r.width - panelW * 2 - paddingH * 2 - colGap * 2;
  const availH = r.height - topBarH - hintH - r.s(8);

  // Gap между карточками увеличен, чтобы сетка «дышала» (задача 5.5);
  // на телефонах — компактнее, чтобы карточки не съёжились
  const gap = isPhone ? 6 : 10;
  const cardByW = (availW - gap * (COLS - 1)) / COLS;
  const cardByH = (availH - gap * (ROWS - 1)) / ROWS;
  // Узкое окно: сетка не влезает по ширине даже в 40 px — считаем честно
  // по ширине и НЕ обрезаем `overflow: hidden` (аудит P1-1, узкий веб)
  const gridUnfit = Math.min(cardByW, cardByH) < 40;
  const cardSize = gridUnfit ? Math.floor(cardByW) : Math.max(40, Math.floor(Math.min(cardByW, cardByH)));

  const cardEmojiSize = Math.floor(cardSize * 0.6);
  const cardQuestionSize = Math.floor(cardSize * 0.5);
  // Мягкое «детское» скругление ~20% размера карточки (задача 5.3)
  const cardRadius = Math.round(cardSize * 0.2);

  const panelTitleSize = r.s(isPhone ? 9 : 12);

  const collectSize = isPhone ? (panelW - r.s(10)) / 2 : (panelW - r.s(14)) / 2;
  const collectEmojiSize = r.s(isPhone ? 14 : r.isTablet ? 32 : 24);
  const collectQuestionSize = r.s(isPhone ? 12 : r.isTablet ? 20 : 16);

  const pairsCircleSize = r.s(isPhone ? 50 : r.isTablet ? 110 : 82);
  const pairsValueSize = r.s(isPhone ? 16 : r.isTablet ? 38 : 28);
  const pairsTotalSize = r.s(isPhone ? 8 : 11);
  const statH = r.s(isPhone ? 18 : r.isTablet ? 30 : 24);
  // Счётчики крупнее: подписи убраны (B3), эмодзи и цифры выросли
  // Мелкие подписи 8–10 px не читались — смысл перенесён в accessibilityLabel
  const statValueSize = r.s(isPhone ? 12 : r.isTablet ? 20 : 16) + 4;
  // Переключатель режима (задача 1) — по образцу match3
  const modeBtnH = r.s(isPhone ? 28 : r.isTablet ? 46 : 36);
  const modeIconSize = r.s(isPhone ? 12 : r.isTablet ? 20 : 16);
  const modeLabelSize = r.s(isPhone ? 10 : r.isTablet ? 14 : 12);
  const restartIconSize = r.s(isPhone ? 14 : 20);
  const restartLabelSize = r.s(isPhone ? 8 : 11);
  const restartBtnH = r.s(isPhone ? 30 : r.isTablet ? 50 : 40);

  const topTitleSize = r.s(isPhone ? 15 : 20);

  const bannerValueSize = r.s(isPhone ? 34 : r.isTablet ? 80 : 60);
  const bannerWordSize = r.s(isPhone ? 16 : r.isTablet ? 32 : 24);
  const bannerSyllSize = r.s(isPhone ? 20 : r.isTablet ? 38 : 28);
  const bannerPadding = r.s(r.isSmall ? 20 : r.isTablet ? 36 : 28);
  const bannerRadius = r.s(r.isSmall ? 18 : 24);
  // На маленьком экране баннер — полоса под шапкой (B7): minWidth и большой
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

  /** Сообщить об отсутствующей mp3 (без TTS-подмены — решение владельца). */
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
      getStars().then(setStars);
      // Рекорд «Мемори» — минимум ходов (пишется в таблицу трофеев)
      getBestScores().then((best) => setBestMoves(best.memoryMoves ?? null));
      return () => {
        pendingTimeoutsRef.current.forEach(clearTimeout);
        pendingTimeoutsRef.current = [];
        bannerVoiceRef.current?.cancel();
        bannerVoiceRef.current = null;
        bannerChainRef.current += 1;
        cancelVoiceSequence();
        stopAllVoice();
        // Бонус-голос предыдущей сессии не должен «доехать» сюда (баг #2)
        bonusJustFiredRef.current = false;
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
  // Голос — только mp3 (bukva + bukvi/ + slogi/ + words/); если записи нет —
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
      bannerScale.setValue(0.6);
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
      // затем — все голосовые каналы (один источник правды)
      const chain = (bannerChainRef.current += 1);
      stopAllVoice();

      let hideAt: number;
      if (item.syllables && item.syllables.length > 0) {
        // В эмодзи-режиме имя первой буквы не звучит (решение владельца):
        // сразу слоги + слово целиком — так короче и методически чище.
        bannerVoiceRef.current = null;
        const leadInMs = 300; // даём SFX 'correct' (playSfx) прозвучать
        let delay = leadInMs;

        // Односложное слово: слог и слово — одно и то же («КОТ»),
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
          // пауза = длительность записи слога + зазор; нет записи — 750 как раньше
          delay += (SYLLABLE_DURATIONS_MS[syl.toLowerCase()] ?? 750) + 250;
        });

        schedule(() => {
          if (bannerChainRef.current !== chain) return;
          // слово звучит без «текущего слога» — подсветка гаснет
          setActiveSyllable(null);
          void playWordSound(item.word!).then((played) => {
            if (!played && bannerChainRef.current === chain) {
              reportMissingVoice('word', item.word!);
            }
          });
        }, delay);
        // сдвинуть hideAt на длительность записи слова + 300 мс (нет записи — 1000)
        delay += (WORD_DURATIONS_MS[item.word!.toLowerCase()] ?? 1000) + 300;
        hideAt = delay + 400;
      } else {
        // Режим букв: «Буква М» — склейка bukva.mp3 + bukvi/<буква>.mp3.
        // Без fallback: шаг без записи voiceSequence молча пропускает
        // и продолжает цепочку (runStep: played=false → без Speech) —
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
            toValue: 0.6,
            duration: 280,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setBannerItem(null);
          setActiveSyllable(null);
          onComplete();
        });
      }, hideAt);
    },
    [bannerOpacity, bannerScale, schedule, stopAllVoice, reportMissingVoice],
  );

  const startNewGame = useCallback(
    (m: GameMode = modeRef.current) => {
      // Остановки голосов ДО старта раунда (A4): доигрывающие каналы и
      // баннер не должны наложиться на фразу задания «Найди пары…»
      bannerVoiceRef.current?.cancel();
      bannerVoiceRef.current = null;
      bannerChainRef.current += 1; // гасит отложенные слоги/слово старого баннера
      cancelVoiceSequence();
      stopAllVoice();
      bonusJustFiredRef.current = false;
      playSfx('click');
      setBoard(createDeck(m));
      setRoundId((id) => id + 1); // перезапуск каскадного появления
      setFlipped([]);
      setMatchedPairs(new Set());
      setMoves(0);
      movesRef.current = 0;
      matchedCountRef.current = 0;
      streakRef.current = 0;
      setAllDone(false);
      setBannerItem(null);
      setWrongIds([]);
      checkingRef.current = false;
      schedule(() => {
        const actionKey = m === 'letter' ? 'naidiparybukv' : 'naidiparikartinok';
        void playActionSound(actionKey).then((played) => {
          if (!played) reportMissingVoice('action', actionKey);
        });
      }, 250);
    },
    [schedule, stopAllVoice, reportMissingVoice],
  );

  // ─── Переключение режима: эмодзи ↔ буквы (задача 1) ──────
  // Смена режима = новая раздача из соответствующего пула.
  // Выбор сохраняется в AsyncStorage и переживает сессии.
  const handleModeChange = useCallback(
    (newMode: GameMode) => {
      if (newMode === modeRef.current) return;
      // playSfx('click') внутри уже даёт лёгкую вибрацию (см. sounds.ts),
      // отдельный haptic не дублируем
      playSfx('click');
      setMode(newMode);
      modeRef.current = newMode;
      AsyncStorage.setItem(MODE_KEY, newMode).catch(() => {});
      startNewGame(newMode);
    },
    [startNewGame],
  );

  // Загрузка сохранённого режима при монтировании — РОВНО один раз
  // (паттерн match3: защита от повторного запуска в StrictMode на web)
  const boardInitRef = useRef(false);
  useEffect(() => {
    if (boardInitRef.current) return;
    boardInitRef.current = true;
    AsyncStorage.getItem(MODE_KEY)
      .then((saved) => {
        if ((saved === 'letter' || saved === 'emoji') && saved !== modeRef.current) {
          setMode(saved);
          modeRef.current = saved;
          startNewGame(saved);
        }
      })
      .catch(() => {});
  }, [startNewGame]);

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

  // Всплывающий «+1 ⭐» за серию из 3 пар подряд (задача 3)
  useEffect(() => {
    if (!bonusToast || reduceMotion) return;
    bonusOpacity.setValue(1);
    bonusRise.setValue(0);
    Animated.parallel([
      Animated.timing(bonusOpacity, {
        toValue: 0,
        duration: 800,
        delay: 600,
        useNativeDriver: true,
      }),
      Animated.timing(bonusRise, { toValue: -26, duration: 1400, useNativeDriver: true }),
    ]).start();
  }, [bonusToast, reduceMotion, bonusOpacity, bonusRise]);

  const handleCardTap = useCallback(
    (card: Card) => {
      if (checkingRef.current) return;
      if (flippedRef.current.includes(card.id)) return;
      if (matchedPairs.has(card.pairId)) return;

      playSfx('click');

      // Режим букв: озвучиваем перевёрнутую букву — обучающий эффект (4.8).
      // Имя буквы («эм») играет записью из assets/audio/bukvi, если она есть,
      // иначе только сообщаем (без TTS — решение владельца)
      if (card.kind === 'letter') {
        Speech.stop();
        stopWordSound();
        void playLetterSound(card.value).then((played) => {
          if (!played) reportMissingVoice('letter', card.value);
        });
      }

      const newFlipped = [...flippedRef.current, card.id];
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
            // Звезда следом, с задержкой 200 мс (задача 4.2)
            schedule(() => playSfx('star'), 200);

            matchedCountRef.current += 1;
            streakRef.current += 1;
            const nextCount = matchedCountRef.current;
            setMatchedPairs((prev) => {
              const next = new Set(prev);
              next.add(firstCard.pairId);
              return next;
            });
            setFlipped([]);

            // Бонус +1 ⭐ за каждые 3 пары подряд без ошибки (задача 3)
            if (streakRef.current % 3 === 0 && nextCount < UNIQUE_PAIRS) {
              addStars(1).then(setStars);
              setBonusToast((n) => n + 1);
              // голос скажем только в onComplete баннера — не рвёт «Буква К» (аудит №10)
              bonusJustFiredRef.current = true;
            }

            showMatchBanner(item, () => {
              checkingRef.current = false;

              // «Три подряд!» — после закрытия баннера (канал action свободен)
              if (bonusJustFiredRef.current) {
                bonusJustFiredRef.current = false;
                Speech.stop();
                void playActionSound('tripodryad').then((played) => {
                  if (!played) reportMissingVoice('action', 'tripodryad');
                });
              }

              if (nextCount === UNIQUE_PAIRS) {
                // ПОЛНАЯ ПОБЕДА (задача 3): +2 ⭐, конфетти, рекорд ходов
                playSfx('win');
                setAllDone(true);
                setConfettiTrigger((n) => n + 1);
                (async () => {
                  const total = await addStars(2);
                  setStars(total);
                  const record = await updateBestScore('memoryMoves', movesRef.current, 'min');
                  setBestMoves(record.current);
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
          // Ошибка: серия сбрасывается, карточки трясутся перед закрытием (4.7)
          streakRef.current = 0;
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
    [deck, roundSet, matchedPairs, schedule, showMatchBanner, reportMissingVoice],
  );

  // Разбиваем колоду на 3 строки по 4 карточки
  const rowsOfCards: Card[][] = [];
  for (let i = 0; i < deck.length; i += COLS) {
    rowsOfCards.push(deck.slice(i, i + COLS));
  }

  // Баннер: обычный режим — полноэкранный с центрированной карточкой;
  // маленький экран — полоса под шапкой без перекрытия сетки (B7)
  const bannerBaseStyle: ViewStyle = r.isSmall
    ? {
        position: 'absolute',
        left: paddingH,
        right: paddingH,
        top: topBarH + hintH + 8,
        alignItems: 'center',
        justifyContent: 'flex-start',
      }
    : styles.bannerOverlay;

  return (
    <ScreenBackground preset="memory">
      <View style={styles.safeArea}>
        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />

          <Text style={[styles.topTitle, { fontSize: topTitleSize }]}>Мемори</Text>

          <MusicButton />
        </View>

        {/* Подсказка под шапкой (5.6). Ребёнок не читает — при старте
            та же фраза дублируется голосом (см. startNewGame).
            На маленьком экране и при «Уменьшить движение» не рендерим (P3-8) */}
        {hintRowShown && (
          <View style={[styles.hintRow, { height: hintH }]}>
            <Text style={[styles.hintText, { fontSize: r.s(14) }]}>Найди пары!</Text>
          </View>
        )}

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
          {/* ЛЕВАЯ ПАНЕЛЬ — коллекция пар текущего раунда */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Найдено</Text>
            <View style={[styles.collectGrid, { width: panelW }]}>
              {roundSet.map((item, i) => {
                const found = matchedPairs.has(i);
                return (
                  <View
                    key={`${item.value}-${i}`}
                    style={[
                      styles.collectCard,
                      {
                        width: collectSize,
                        height: collectSize,
                        borderRadius: r.s(8),
                        margin: r.s(2),
                        backgroundColor: found
                          ? pairColor(mode, item, i)
                          : APP_THEME.surfaceMuted,
                      },
                    ]}
                  >
                    {found ? (
                      <Text
                        style={{
                          fontSize: collectEmojiSize,
                          color: APP_THEME.surface,
                          fontWeight: 'bold',
                        }}
                      >
                        {item.value}
                      </Text>
                    ) : (
                      <Text
                        style={{
                          fontSize: collectQuestionSize,
                          fontWeight: 'bold',
                          color: APP_THEME.textMuted,
                        }}
                      >
                        ?
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {/* ЦЕНТР — сетка 4×3 (на узком окне без обрезки — P1-1) */}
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
                            : 'Закрытая карточка'
                        }
                        size={cardSize}
                        gap={gap}
                        emojiSize={cardEmojiSize}
                        questionSize={cardQuestionSize}
                        borderRadius={cardRadius}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>

          {/* ПРАВАЯ ПАНЕЛЬ — прогресс, счётчики, режим */}
          <View style={[styles.sidePanel, { width: panelW }]}>
            <Text style={[styles.panelTitle, { fontSize: panelTitleSize }]}>Прогресс</Text>

            <View
              style={[
                styles.pairsCircle,
                {
                  width: pairsCircleSize,
                  height: pairsCircleSize,
                  borderRadius: pairsCircleSize / 2,
                  borderWidth: isPhone ? 3 : 4,
                  marginBottom: r.s(6),
                },
              ]}
            >
              <Text
                style={{
                  fontSize: pairsValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.accentGreen,
                  lineHeight: pairsValueSize + 2,
                }}
              >
                {matchedPairs.size}
              </Text>
              <Text style={{ fontSize: pairsTotalSize, color: APP_THEME.textSecondary }}>
                из {UNIQUE_PAIRS}
              </Text>
            </View>

            {/* Крупные счётчики: эмодзи + число, подписи в accessibilityLabel (B3) */}
            <View
              style={[
                styles.statRow,
                {
                  width: panelW - r.s(12),
                  paddingHorizontal: r.s(5),
                  height: statH + 6,
                  borderRadius: r.s(8),
                  marginVertical: r.s(2),
                },
              ]}
              accessibilityRole="text"
              accessibilityLabel={`Ходы: ${moves}`}
            >
              <Text
                style={{
                  fontSize: statValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.accentBlue,
                }}
              >
                🎯 {moves}
              </Text>
            </View>

            <View
              style={[
                styles.statRow,
                {
                  width: panelW - r.s(12),
                  paddingHorizontal: r.s(5),
                  height: statH + 6,
                  borderRadius: r.s(8),
                  marginVertical: r.s(2),
                },
              ]}
              accessibilityRole="text"
              accessibilityLabel={`Рекорд: ${bestMoves ?? '—'}`}
            >
              <Text
                style={{
                  fontSize: statValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.accentGold,
                }}
              >
                🏅 {bestMoves ?? '—'}
              </Text>
            </View>

            <View
              style={[
                styles.statRow,
                {
                  width: panelW - r.s(12),
                  paddingHorizontal: r.s(5),
                  height: statH + 6,
                  borderRadius: r.s(8),
                  marginVertical: r.s(2),
                },
              ]}
              accessibilityRole="text"
              accessibilityLabel={`Звёзды: ${stars}`}
            >
              <Text
                style={{
                  fontSize: statValueSize,
                  fontWeight: 'bold',
                  color: APP_THEME.starDark,
                }}
              >
                ⭐ {stars}
              </Text>
            </View>

            {/* Переключатель режима: эмодзи ↔ буквы (задача 1) — по образцу match3.
                На телефоне — ряд иконок без подписей (B4) */}
            <View
              style={{
                flexDirection: isPhone ? 'row' : 'column',
                gap: isPhone ? 8 : r.s(6),
                width: panelW - r.s(12),
                marginTop: r.s(6),
              }}
            >
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  {
                    minHeight: isPhone ? 40 : modeBtnH,
                    borderRadius: r.s(12),
                    flex: isPhone ? 1 : undefined,
                    backgroundColor:
                      mode === 'emoji' ? APP_THEME.accentGreen : APP_THEME.surfaceMuted,
                  },
                ]}
                onPress={() => handleModeChange('emoji')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Играть с картинками"
                disabled={mode === 'emoji'}
                hitSlop={{ top: 4, bottom: 4, left: 6, right: 6 }}
              >
                <Text style={{ fontSize: isPhone ? 18 : modeIconSize }}>🍉</Text>
                {!isPhone && (
                  <Text
                    style={[
                      styles.modeLabel,
                      {
                        fontSize: modeLabelSize,
                        color: mode === 'emoji' ? APP_THEME.surface : APP_THEME.textSecondary,
                      },
                    ]}
                  >
                    Эмодзи
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  {
                    minHeight: isPhone ? 40 : modeBtnH,
                    borderRadius: r.s(12),
                    flex: isPhone ? 1 : undefined,
                    backgroundColor:
                      mode === 'letter' ? APP_THEME.accentPurple : APP_THEME.surfaceMuted,
                  },
                ]}
                onPress={() => handleModeChange('letter')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Играть с буквами"
                disabled={mode === 'letter'}
                hitSlop={{ top: 4, bottom: 4, left: 6, right: 6 }}
              >
                {/* Эмодзи 🔤 не у всех шрифтов есть — текстовый «АБВ» надёжнее */}
                <Text
                  style={{
                    fontSize: isPhone ? 16 : modeLabelSize + 2,
                    fontWeight: 'bold',
                    color: mode === 'letter' ? APP_THEME.surface : APP_THEME.textSecondary,
                  }}
                >
                  АБВ
                </Text>
                {!isPhone && (
                  <Text
                    style={[
                      styles.modeLabel,
                      {
                        fontSize: modeLabelSize,
                        color: mode === 'letter' ? APP_THEME.surface : APP_THEME.textSecondary,
                      },
                    ]}
                  >
                    Буквы
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.restartButton,
                {
                  width: panelW - r.s(12),
                  height: restartBtnH,
                  borderRadius: r.s(12),
                  marginTop: r.s(6),
                },
              ]}
              onPress={() => startNewGame()}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Начать заново"
            >
              <Text style={{ fontSize: restartIconSize }}>🔄</Text>
              <Text
                style={{
                  fontSize: restartLabelSize,
                  fontWeight: 'bold',
                  color: APP_THEME.surface,
                  marginTop: r.s(1),
                }}
              >
                Заново
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Баннер совпадения: значение → слово → слоги (режим эмодзи)
            или просто крупная буква (режим букв).
            На маленьком экране — полоса под шапкой, сетка видна (B7) */}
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
              <Text
                style={{
                  fontSize: bannerValueSize,
                  lineHeight: bannerValueSize + 6,
                }}
              >
                {bannerItem.value}
              </Text>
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
                            // «сейчас звучит» — тёмное золото; остальные — обычный текст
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

        {/* Всплывающий «+1 ⭐» за серию из 3 пар подряд (B5):
            оверлей на уровне корня — не перекрывает счётчик ⭐ в панели */}
        {bonusToast > 0 && (
          <Animated.Text
            pointerEvents="none"
            style={[
              styles.bonusToast,
              {
                top: topBarH + hintH + 8,
                fontSize: statValueSize + 2,
                opacity: bonusOpacity,
                transform: [{ translateY: bonusRise }],
              },
            ]}
          >
            +1 ⭐
          </Animated.Text>
        )}

        {/* Конфетти при полной победе (4.5) — переиспользуем study-компонент */}
        {allDone && <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />}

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
                +2 ⭐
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
                    color: APP_THEME.surface,
                  }}
                >
                  Играть ещё
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        )}
      </View>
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

  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  sidePanel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    marginBottom: 6,
    textAlign: 'center',
  },

  collectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  collectCard: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },

  gridArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  // На узком окне (P1-1) сетка влезает по расчёту — обрезка не нужна
  gridAreaOpen: {
    overflow: 'visible',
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

  pairsCircle: {
    backgroundColor: APP_THEME.surface,
    borderColor: APP_THEME.accentGreen,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  restartButton: {
    backgroundColor: APP_THEME.accentRed,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },

  // Рубашка/лицо карточки — стили в ../components/memory/CardView.tsx

  // Переключатель режима (задача 1)
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...SIZES.shadowSm,
  },
  modeLabel: {
    fontWeight: 'bold',
  },

  // Строка-подсказка под шапкой (задача 5.6)
  hintRow: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: {
    color: APP_THEME.textSecondary,
    fontWeight: '600',
  },

  // Всплывающий «+1 ⭐» за серию (задача 3): оверлей на уровне корня (B5)
  bonusToast: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignSelf: 'center',
    textAlign: 'center',
    fontWeight: 'bold',
    color: APP_THEME.starDark,
    ...textShadowStyle(0, 0, 8, APP_THEME.glowYellow),
  },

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
