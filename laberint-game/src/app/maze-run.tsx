import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Modal, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { haptic, setHapticsEnabled } from '../utils/haptics';
import GradientBackground from '../components/GradientBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import { BigButton, SecondaryButton } from '../components/maze/MazeButtons';
import BonusPickup from '../components/maze/BonusPickup';
import CollectBurst from '../components/maze/CollectBurst';
import Confetti from '../components/maze/Confetti';
import HowToPlay from '../components/maze/HowToPlay';
import { useRequireUnlock } from '../utils/accessGate';
import { RUN_SENTENCES, runById, nextRun, type RunSentence } from '../data/wordMaze';
import { catSkinById } from '../data/catSkins';
import {
  buildRunLevel,
  catBox,
  catTouchesDog,
  cameraTarget,
  createRunner,
  createRunnerAt,
  currentWordIndex,
  currentWordProgress,
  isRunVowel,
  isStomp,
  overlaps,
  RUN_CAT_H,
  RUN_CAT_W,
  RUN_DOG_STUN_MS,
  RUN_FISH_MS,
  RUN_FREEZE_MS,
  RUN_INVULN_MS,
  RUN_ROWS,
  RUN_SPEED_BOOST_MULT,
  stepCamera,
  stepDog,
  stepRunner,
  stepFriend,
  swipeInput,
  wordsDone,
  type RunDog,
  type RunLevel,
  type RunnerState,
} from '../utils/wordMazeEngine';
import { GAME_ART } from '../data/gameArt';
import { useTimers } from '../hooks/useTimers';
import { playSfx } from '../utils/sounds';
import { stopAllSounds } from '../utils/audioEngine';
import { playRunSentenceVoice, playRunSyllableVoice, playRunWordVoice, stopVoicePlayback } from '../utils/voice';
import { markRunCompleted, saveRunStarBest, loadCatSkin } from '../utils/storage';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

// ─────────────────────────────────────────────────────────
// «Словарный лабиринт» - второй режим игры.
//
// Сайд-скроллер в духе Марио: котик бежит вправо по длинной трассе,
// собирает СЛОГИ по порядку - из слогов складываются слова, из слов
// предложение в шапке. Дошёл до правого края - камера сдвинула мир
// (см. cameraTarget в wordMazeEngine). Пёсик патрулирует отрезки
// трассы; на него можно прыгнуть сверху, а сбоку он отнимает сердечко
// и возвращает кота на чекпойнт последнего собранного слова.
//
// Физика и генерация - в utils/wordMazeEngine (чистые функции с
// тестами), здесь только рендер, ввод и звук.
// ─────────────────────────────────────────────────────────

type Phase = 'ready' | 'playing' | 'won' | 'lost';

// Вибрация - общая настройка из utils/haptics (на вебе тихий no-op).

export default function MazeRunScreen() {
  const unlocked = useRequireUnlock();
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  const params = useLocalSearchParams<{ id?: string; dog?: string; voice?: string; vibration?: string }>();
  const dogEnabled = params.dog !== '0';
  const voiceEnabled = params.voice !== '0';
  setHapticsEnabled(params.vibration !== '0');
  const sentence: RunSentence = useMemo(() => runById(params.id) ?? RUN_SENTENCES[0]!, [params.id]);
  const level: RunLevel = useMemo(() => buildRunLevel(sentence, { dogs: dogEnabled }), [sentence, dogEnabled]);

  // ─── Геометрия ─────────────────────────────────────────
  const topBarH = r.s(r.isSmall ? 40 : 46);
  const hudH = r.s(r.isSmall ? 38 : 44);
  const boardW = Math.max(220, r.width - SIZES.paddingSm * 2);
  const boardAvailH = Math.max(140, r.height - topBarH - hudH - SIZES.paddingMd * 3);
  const visibleCols = r.isMobilePhone ? 11 : 14;
  const cell = Math.max(20, Math.min(64, Math.floor(Math.min(boardW / visibleCols, boardAvailH / RUN_ROWS))));
  const viewW = boardW;
  const viewH = RUN_ROWS * cell;
  const viewCols = viewW / cell;

  // ─── Состояние раунда ──────────────────────────────────
  const [phase, setPhase] = useState<Phase>('ready');
  const phaseRef = useRef<Phase>('ready');
  const [paused, setPaused] = useState(false);
  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const [collected, setCollected] = useState(0);
  const collectedRef = useRef(0);
  const [hearts, setHearts] = useState(3);
  const heartsRef = useRef(3);
  const [coinsTaken, setCoinsTaken] = useState<ReadonlySet<string>>(new Set());
  const coinsTakenRef = useRef<ReadonlySet<string>>(new Set());
  const [dogs, setDogs] = useState<RunDog[]>(level.dogs);
  const dogsRef = useRef<RunDog[]>(level.dogs);
  const [wordFlash, setWordFlash] = useState<{ word: string; key: number } | null>(null);
  const [runStars, setRunStars] = useState(3);
  /** Идеальный забег: 3 ❤️ на финише и все ⭐ - золотая звезда. */
  const [runPerfect, setRunPerfect] = useState(false);
  const [prevId, setPrevId] = useState(level.id);

  // ─── Бонусы и вау-эффекты ──────────────────────────────
  /** Собранные бонусы (по id) - рисуем только оставшиеся. */
  const [bonusTaken, setBonusTaken] = useState<Record<string, boolean>>({});
  const bonusTakenRef = useRef<Record<string, boolean>>({});
  const [shieldOn, setShieldOn] = useState(false);
  const shieldRef = useRef(false);
  const [speedOn, setSpeedOn] = useState(false);
  const speedUntilRef = useRef(0);
  const speedOnRef = useRef(false);
  const [freezeOn, setFreezeOn] = useState(false);
  const freezeUntilRef = useRef(0);
  const freezeOnRef = useRef(false);
  /** Искры/пыль: вспышка частиц в точке (сбор слога, приземление, бонус). */
  const [spark, setSpark] = useState<{ x: number; y: number; key: number; color: string } | null>(null);
  /** «Пружинка» кота: растяжение в прыжке, сплющивание при посадке. */
  const catStretch = useRef(new Animated.Value(1)).current;
  /** Аксессуар из гардероба (общий с классическим режимом выбор). */
  const [skinEmoji, setSkinEmoji] = useState('');
  /** Подсказка при простое: 👉/👈 к следующему слогу; 0 - спрятана. */
  const [idleHint, setIdleHint] = useState<1 | -1 | 0>(0);
  const idleHintRef = useRef<1 | -1 | 0>(0);
  const lastInputAtRef = useRef(0);
  /** Щенок-друг: освобождён ли, ещё ли с котом, и где он по x (клетки). */
  const [friendFreed, setFriendFreed] = useState(false);
  const friendFreedRef = useRef(false);
  const [friendGone, setFriendGone] = useState(false);
  const friendGoneRef = useRef(false);
  const friendXRef = useRef(0);
  const friendAnim = useRef(new Animated.Value(0)).current;

  const runnerRef = useRef<RunnerState>(createRunner(level));
  const inputRef = useRef({ left: false, right: false, jumpPressed: false });
  const invulnRef = useRef(0);
  const cameraRef = useRef(0);
  const checkpointRef = useRef(level.startX);
  const lastCoinSfxRef = useRef(0);

  const catAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const catFacing = useRef(new Animated.Value(1)).current;
  const catOpacity = useRef(new Animated.Value(1)).current;
  const catShadow = useRef(new Animated.Value(0)).current;
  const dogAnims = useRef([new Animated.ValueXY({ x: 0, y: 0 }), new Animated.ValueXY({ x: 0, y: 0 })]).current;
  const cameraAnim = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const boardShake = useRef(new Animated.Value(0)).current;
  const wordPop = useRef(new Animated.Value(0)).current;

  const catPx = useCallback((s: RunnerState) => ({ x: (s.x - RUN_CAT_W / 2) * cell, y: (s.y - RUN_CAT_H / 2) * cell }), [cell]);
  const dogPx = useCallback((d: RunDog) => ({ x: (d.x - 0.55) * cell, y: (d.y - 0.55) * cell }), [cell]);

  // ─── Сброс раунда ─────────────────────────────────────
  const resetRun = useCallback(
    (to: Phase) => {
      clearAll();
      setPaused(false);
      collectedRef.current = 0;
      setCollected(0);
      heartsRef.current = 3;
      setHearts(3);
      coinsTakenRef.current = new Set();
      setCoinsTaken(new Set());
      const freshDogs = level.dogs.map((d) => ({ ...d }));
      dogsRef.current = freshDogs;
      setDogs(freshDogs);
      const runner = createRunner(level);
      runnerRef.current = runner;
      catAnim.setValue(catPx(runner));
      catFacing.setValue(1);
      catOpacity.setValue(1);
      invulnRef.current = 0;
      checkpointRef.current = level.startX;
      inputRef.current = { left: false, right: false, jumpPressed: false };
      cameraRef.current = cameraTarget(runner.x, viewCols, level.width);
      cameraAnim.setValue(-cameraRef.current * cell);
      freshDogs.forEach((d, i) => dogAnims[i % dogAnims.length]!.setValue(dogPx(d)));
      setWordFlash(null);
      setRunStars(3);
      setRunPerfect(false);
      idleHintRef.current = 0;
      setIdleHint(0);
      lastInputAtRef.current = Date.now();
      bonusTakenRef.current = {};
      setBonusTaken({});
      shieldRef.current = false;
      setShieldOn(false);
      speedUntilRef.current = 0;
      speedOnRef.current = false;
      setSpeedOn(false);
      freezeUntilRef.current = 0;
      freezeOnRef.current = false;
      setFreezeOn(false);
      setSpark(null);
      catStretch.setValue(1);
      flash.setValue(0);
      boardShake.setValue(0);
      // Щенок снова ждёт в корзинке в начале трассы.
      friendFreedRef.current = false;
      setFriendFreed(false);
      friendGoneRef.current = false;
      setFriendGone(false);
      friendXRef.current = level.friend?.x ?? 0;
      friendAnim.setValue((level.friend?.x ?? 0) * cell);
      setPhaseBoth(to);
    },
    [boardShake, cameraAnim, catAnim, catFacing, catOpacity, catPx, catStretch, cell, clearAll, dogAnims, dogPx, flash, friendAnim, level, setPhaseBoth, viewCols],
  );

  // Новая фраза (в т.ч. «Дальше» - router.replace на тот же экран):
  // сбрасываем раунд прямо в рендере, чтобы первый кадр был чистым.
  if (prevId !== level.id) {
    setPrevId(level.id);
    resetRun('ready');
  }

  // ─── Звук фанфар слова ────────────────────────────────
  const flashWord = useCallback(
    (word: string) => {
      const key = Date.now();
      setWordFlash({ word, key });
      wordPop.setValue(reduceMotion ? 1 : 0);
      if (!reduceMotion) {
        Animated.sequence([
          Animated.spring(wordPop, { toValue: 1, speed: 22, bounciness: 10, useNativeDriver: true }),
          Animated.delay(900),
          Animated.timing(wordPop, { toValue: 0, duration: 200, useNativeDriver: true }),
        ]).start(() => setWordFlash((cur) => (cur?.key === key ? null : cur)));
      } else {
        schedule(() => setWordFlash((cur) => (cur?.key === key ? null : cur)), 1100);
      }
    },
    [reduceMotion, schedule, wordPop],
  );

  /** Вспышка частиц в точке мира (сбор слога, приземление, бонус). */
  const sparkAt = useCallback(
    (x: number, y: number, color: string) => {
      if (reduceMotion) return;
      const key = Date.now() + Math.random();
      setSpark({ x, y, key, color });
      schedule(() => setSpark((cur) => (cur?.key === key ? null : cur)), 750);
    },
    [reduceMotion, schedule],
  );

  /** «Пружинка» кота: >1 - растянулся в прыжке, <1 - сплющился при посадке. */
  const squash = useCallback(
    (to: number) => {
      if (reduceMotion) return;
      Animated.sequence([
        Animated.timing(catStretch, { toValue: to, duration: 60, useNativeDriver: true }),
        Animated.spring(catStretch, { toValue: 1, speed: 20, bounciness: 10, useNativeDriver: true }),
      ]).start();
    },
    [catStretch, reduceMotion],
  );

  // ─── Поимка / победа ─────────────────────────────────
  const hurt = useCallback(() => {
    if (invulnRef.current > 0 || phaseRef.current !== 'playing') return;
    // Щит-пузырь принимает удар на себя - сердечко целое.
    if (shieldRef.current) {
      shieldRef.current = false;
      setShieldOn(false);
      invulnRef.current = 900;
      playSfx('magic');
      haptic('light');
      return;
    }
    playSfx('wrong');
    haptic('warning');
    const left = Math.max(0, heartsRef.current - 1);
    heartsRef.current = left;
    setHearts(left);
    flash.setValue(0);
    Animated.sequence([
      Animated.timing(flash, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(flash, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]).start();
    if (!reduceMotion) {
      boardShake.setValue(0);
      Animated.sequence([
        Animated.timing(boardShake, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(boardShake, { toValue: -1, duration: 70, useNativeDriver: true }),
        Animated.timing(boardShake, { toValue: 0.5, duration: 60, useNativeDriver: true }),
        Animated.timing(boardShake, { toValue: 0, duration: 70, useNativeDriver: true }),
      ]).start();
    }
    if (left <= 0) {
      setPhaseBoth('lost');
      return;
    }
    invulnRef.current = RUN_INVULN_MS;
    const respawn = createRunnerAt(level, checkpointRef.current);
    runnerRef.current = respawn;
    catAnim.setValue(catPx(respawn));
    cameraRef.current = cameraTarget(respawn.x, viewCols, level.width);
    cameraAnim.setValue(-cameraRef.current * cell);
  }, [boardShake, cameraAnim, catAnim, catPx, cell, flash, level, reduceMotion, setPhaseBoth, viewCols]);

  const winRun = useCallback(() => {
    setPhaseBoth('won');
    playSfx('win');
    haptic('success');
    const stars = heartsRef.current >= 3 ? 3 : heartsRef.current === 2 ? 2 : 1;
    setRunStars(stars);
    setRunPerfect(heartsRef.current >= 3 && coinsTakenRef.current.size >= level.coins.length);
    void (async () => {
      await markRunCompleted(level.id);
      await saveRunStarBest(level.id, stars);
    })();
    schedule(() => {
      if (voiceEnabled) playRunSentenceVoice(level.id);
    }, 700);
  }, [level.coins.length, level.id, schedule, setPhaseBoth, voiceEnabled]);

  // ─── Кадр игры ────────────────────────────────────────
  const advance = useCallback(
    (dtMs: number) => {
      if (phaseRef.current !== 'playing') return;

      if (invulnRef.current > 0) {
        invulnRef.current = Math.max(0, invulnRef.current - dtMs);
        catOpacity.setValue(invulnRef.current > 0 && Math.floor(invulnRef.current / 120) % 2 === 0 ? 0.35 : 1);
      } else {
        catOpacity.setValue(1);
      }

      const input = {
        left: inputRef.current.left,
        right: inputRef.current.right,
        jumpPressed: inputRef.current.jumpPressed,
      };
      inputRef.current.jumpPressed = false;
      // Бонусы: рыбка - рывок, лёд - псы замирают. Время живёт в ref,
      // state переключаем только при изменении (не каждый кадр).
      const now = Date.now();
      const boosted = now < speedUntilRef.current;
      if (boosted !== speedOnRef.current) {
        speedOnRef.current = boosted;
        setSpeedOn(boosted);
      }
      const frozen = now < freezeUntilRef.current;
      if (frozen !== freezeOnRef.current) {
        freezeOnRef.current = frozen;
        setFreezeOn(frozen);
      }
      const prev = runnerRef.current;
      let next = stepRunner(prev, input, dtMs, level, boosted ? RUN_SPEED_BOOST_MULT : 1);
      if (prev.onGround && !next.onGround && next.vy < 0) squash(1.18);
      if (!prev.onGround && next.onGround) {
        squash(0.82);
        sparkAt(next.x, next.y + 0.35, APP_THEME.runShadow);
      }

      // Пёсики: патруль / «испуг» после прыжка сверху. Замороженные стоят.
      let dogStateChanged = false;
      if (!frozen) {
        dogsRef.current = dogsRef.current.map((d) => {
          if (d.stunMs > 0) {
            const stunMs = Math.max(0, d.stunMs - dtMs);
            if (stunMs === 0) dogStateChanged = true;
            return { ...d, stunMs };
          }
          return stepDog(d, dtMs);
        });
        dogsRef.current.forEach((d, i) => dogAnims[i % dogAnims.length]!.setValue(dogPx(d)));
        if (dogStateChanged) setDogs(dogsRef.current.map((x) => ({ ...x })));
      }

      // Столкновение с пёсиком: сверху - «испуг», сбоку - минус сердечко.
      // Щенок-друг один раз отпугивает пёсика вместо потери сердечка.
      for (const d of dogsRef.current) {
        if (d.stunMs > 0 || !catTouchesDog(next, d)) continue;
        if (isStomp(next, d)) {
          d.stunMs = RUN_DOG_STUN_MS;
          next = { ...next, vy: -7.5, y: Math.min(next.y, d.y - 0.2) };
          setDogs(dogsRef.current.map((x) => ({ ...x })));
          playSfx('bonk');
          haptic('light');
        } else if (friendFreedRef.current && !friendGoneRef.current) {
          d.stunMs = RUN_DOG_STUN_MS;
          setDogs(dogsRef.current.map((x) => ({ ...x })));
          friendGoneRef.current = true;
          setFriendGone(true);
          playSfx('bonk');
          haptic('success');
          sparkAt(d.x, d.y, APP_THEME.accentGreen);
        } else {
          hurt();
          return;
        }
      }

      // Щенок-друг: освободили из корзинки - бежит за котом с отставанием.
      if (level.friend) {
        if (
          !friendFreedRef.current &&
          Math.abs(next.x - level.friend.x) < 0.7 &&
          Math.abs(next.y - level.friend.y) < 0.95
        ) {
          friendFreedRef.current = true;
          setFriendFreed(true);
          friendXRef.current = level.friend.x;
          friendAnim.setValue(level.friend.x * cell);
          playSfx('magic');
          haptic('light');
          sparkAt(level.friend.x, level.friend.y, APP_THEME.accentGreen);
        }
        if (friendFreedRef.current && !friendGoneRef.current) {
          friendXRef.current = stepFriend(friendXRef.current, next.x, next.facing, dtMs);
          friendAnim.setValue(friendXRef.current * cell);
        }
      }

      // Сбор слога (только текущий - как порядок букв в классическом режиме).
      const idx = collectedRef.current;
      const syl = level.syllables[idx];
      if (syl && overlaps(catBox(next.x, next.y), { x: syl.x - 0.6, y: syl.y - 0.45, w: 1.2, h: 0.9 })) {
        collectedRef.current = idx + 1;
        setCollected(idx + 1);
        // Слог озвучивается записью, если она есть (голос Буквоши),
        // иначе - характерный звук гласной/согласной.
        const vowel = [...syl.text].find((ch) => isRunVowel(ch));
        const voiced = voiceEnabled && playRunSyllableVoice(syl.text);
        if (!voiced) playSfx(vowel ? 'letter_vowel' : 'letter_consonant');
        haptic('light');
        sparkAt(syl.x, syl.y, APP_THEME.accentGold);
        const word = level.words[syl.wordIndex]!;
        if (syl.syllableIndex === word.syllables.length - 1) {
          playSfx('correct');
          if (voiceEnabled) playRunWordVoice(word.text);
          flashWord(word.text);
          checkpointRef.current =
            level.checkpoints[Math.min(level.checkpoints.length - 1, syl.wordIndex + 1)] ?? checkpointRef.current;
          // Слово собрано - сердечко возвращается (до 3): чтение лечит.
          if (heartsRef.current < 3) {
            heartsRef.current += 1;
            setHearts(heartsRef.current);
          }
        }
        if (idx + 1 >= level.syllables.length) {
          playSfx('magic');
        }
      }

      // Бонусы: рыбка - быстрее, пузырь - щит, лёд - заморозка псов.
      for (const b of level.bonuses) {
        if (bonusTakenRef.current[b.id]) continue;
        if (Math.abs(b.x - next.x) > 0.65 || Math.abs(b.y - next.y) > 0.7) continue;
        bonusTakenRef.current = { ...bonusTakenRef.current, [b.id]: true };
        setBonusTaken({ ...bonusTakenRef.current });
        if (b.kind === 'fish') {
          speedUntilRef.current = Date.now() + RUN_FISH_MS;
          playSfx('star');
          sparkAt(b.x, b.y, APP_THEME.accentBlue);
        } else if (b.kind === 'shield') {
          shieldRef.current = true;
          setShieldOn(true);
          playSfx('magic');
          sparkAt(b.x, b.y, APP_THEME.accentGreen);
        } else {
          freezeUntilRef.current = Date.now() + RUN_FREEZE_MS;
          playSfx('powerup_freeze');
          sparkAt(b.x, b.y, APP_THEME.accentCyan);
        }
        haptic('light');
      }

      // Монетки.
      for (const c of level.coins) {
        if (coinsTakenRef.current.has(c.id)) continue;
        if (Math.abs(c.x - next.x) < 0.62 && Math.abs(c.y - next.y) < 0.7) {
          coinsTakenRef.current = new Set(coinsTakenRef.current).add(c.id);
          setCoinsTaken(coinsTakenRef.current);
          const now = Date.now();
          if (now - lastCoinSfxRef.current > 120) {
            lastCoinSfxRef.current = now;
            playSfx('star');
          }
        }
      }

      runnerRef.current = next;
      catAnim.setValue(catPx(next));
      catFacing.setValue(next.facing);
      catShadow.setValue(next.onGround ? 1 : 0.55);

      // Камера: кот в левой трети экрана, у краёв мира - прижимается.
      const target = cameraTarget(next.x, viewCols, level.width);
      cameraRef.current = stepCamera(cameraRef.current, target, dtMs);
      cameraAnim.setValue(-cameraRef.current * cell);

      // Подсказка при простое: 1.6 с без ввода - стрелка к следующему слогу.
      const hasInput = input.left || input.right || input.jumpPressed;
      if (hasInput) lastInputAtRef.current = Date.now();
      const targetSyl = level.syllables[collectedRef.current];
      const idle = Date.now() - lastInputAtRef.current > 1600;
      const hint: 1 | -1 | 0 = idle && targetSyl ? (targetSyl.x < next.x ? -1 : 1) : 0;
      if (hint !== idleHintRef.current) {
        idleHintRef.current = hint;
        setIdleHint(hint);
      }

      // Финиш: все слоги собраны и кот дошёл до звезды.
      if (collectedRef.current >= level.syllables.length && next.x >= level.finishX - 0.9) {
        winRun();
      }
    },
    [
      cameraAnim,
      catAnim,
      catFacing,
      catOpacity,
      catPx,
      catShadow,
      cell,
      dogAnims,
      dogPx,
      flashWord,
      hurt,
      level,
      sparkAt,
      squash,
      viewCols,
      voiceEnabled,
      winRun,
    ],
  );

  // Цикл кадров - только в игре (rAF, как в maze.tsx).
  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      advance(dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advance, paused, phase]);

  // Пульс текущего слога.
  useEffect(() => {
    if (phase !== 'playing' || reduceMotion) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, pulse, reduceMotion]);

  // ─── Ввод ────────────────────────────────────────────
  /**
   * Управление свайпами (решение владельца): свайп вправо/влево - бег,
   * длинный свайп вверх - прыжок. Работает и пальцем, и мышью: на вебе
   * жест начинается только с зажатой ЛКМ (PanResponder получает mousedown),
   * кот двигается, пока кнопка зажата, отпустил - остановился.
   *
   * Направление держится, пока палец/курсор смещён от точки нажатия:
   * ребёнок ведёт вправо - кот бежит вправо. Прыжок срабатывает один раз
   * на подъём; чтобы прыгнуть снова, нужно вернуть палец вниз.
   */
  const swipe = useMemo(() => {
    let jumped = false;

    const apply = (dx: number, dy: number) => {
      const res = swipeInput(dx, dy, jumped);
      jumped = res.jumped;
      const input = inputRef.current;
      input.left = res.left;
      input.right = res.right;
      if (res.jump) input.jumpPressed = true;
    };
    const release = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      jumped = false;
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => apply(0, 0),
      onPanResponderMove: (_e, g) => apply(g.dx, g.dy),
      onPanResponderRelease: release,
      onPanResponderTerminate: release,
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const mapLeft = new Set(['arrowleft', 'a', 'ф']);
    const mapRight = new Set(['arrowright', 'd', 'в']);
    const mapJump = new Set([' ', 'arrowup', 'w', 'ц']);
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (mapLeft.has(k)) {
        inputRef.current.left = true;
        e.preventDefault();
      } else if (mapRight.has(k)) {
        inputRef.current.right = true;
        e.preventDefault();
      } else if (mapJump.has(k)) {
        if (!e.repeat) inputRef.current.jumpPressed = true;
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (mapLeft.has(k)) inputRef.current.left = false;
      else if (mapRight.has(k)) inputRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Уход с экрана - тишина.
  useEffect(() => {
    return () => {
      stopAllSounds();
      stopVoicePlayback();
    };
  }, []);

  // Аксессуар из общего гардероба: в забеге котик тоже наряжается.
  useEffect(() => {
    let alive = true;
    void loadCatSkin().then((id) => {
      if (alive) setSkinEmoji(catSkinById(id).emoji);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!unlocked) return null;

  const doneWords = wordsDone(level, collected);
  const currentWord = currentWordIndex(level, collected);
  const currentProgress = currentWordProgress(level, collected);
  const allCollected = collected >= level.syllables.length;
  const nextSentence = nextRun(level.id);
  const remaining = level.syllables.length - collected;
  const wordFlashScale = wordPop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  const startRun = () => {
    playSfx('click');
    resetRun('playing');
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        {/* Шапка: назад, сердечки, музыка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: SIZES.paddingSm }]}>
          <BackButton size={r.s(r.isSmall ? 38 : 44)} />
          <View style={styles.heartsRow} accessibilityLabel={`Жизни: ${hearts} из 3`}>
            {[0, 1, 2].map((i) => (
              <Text key={i} style={styles.heartText}>
                {i < hearts ? '❤️' : '🤍'}
              </Text>
            ))}
          </View>
          <View style={styles.modeChip}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.modeChipText}>
              🏃 Слоги · {collected}/{level.syllables.length}
              {shieldOn ? ' 🫧' : ''}
              {speedOn ? ' 🐟' : ''}
              {freezeOn ? ' ❄️' : ''}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              playSfx('click');
              inputRef.current = { left: false, right: false, jumpPressed: false };
              setPaused((v) => !v);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={paused ? 'Продолжить' : 'Пауза'}
            style={({ pressed }) => [styles.pauseBtn, pressed && styles.pauseBtnPressed]}
          >
            <Text style={styles.pauseText}>{paused ? '▶' : '⏸'}</Text>
          </Pressable>
          <MusicButton size={r.s(r.isSmall ? 38 : 42)} />
        </View>

        {/* Предложение: слова-чипы с прогрессом слогов */}
        <View style={[styles.sentenceBar, { minHeight: hudH }]}>
          {level.words.map((w, wi) => {
            const done = wi < doneWords;
            const current = wi === currentWord && !allCollected;
            const filled = done ? w.syllables.length : current ? currentProgress : 0;
            return (
              <Pressable
                key={wi}
                onPress={() => {
                  playSfx('click');
                  if (voiceEnabled) playRunWordVoice(w.text);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Слово ${w.text}: ${filled} из ${w.syllables.length} слогов. Нажми, чтобы услышать`}
                style={[
                  styles.wordChip,
                  done && styles.wordChipDone,
                  current && styles.wordChipCurrent,
                  !done && !current && styles.wordChipFuture,
                ]}
              >
                <Text style={[styles.wordChipText, done && styles.wordChipTextDone]}>{w.text}</Text>
                <Text style={[styles.wordDots, done && styles.wordDotsDone]}>
                  {w.syllables.map((_, si) => (si < filled ? '●' : '○')).join('')}
                </Text>
              </Pressable>
            );
          })}
          {allCollected && phase === 'playing' && (
            <Text style={styles.finishHint}>Беги к ⭐!</Text>
          )}
        </View>

        {/* Поле */}
        <View style={styles.boardRow}>
          <Animated.View
            style={{
              width: viewW,
              height: viewH,
              transform: [
                { translateX: boardShake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }) },
              ],
            }}
          >
            <View
              {...swipe.panHandlers}
              style={[styles.board, { width: viewW, height: viewH }]}
              accessibilityLabel={`Словарный лабиринт. Предложение ${level.sentence}. Собери слоги по порядку и добеги до звезды. Свайп вправо - бежать, вверх - прыжок.`}
            >
              <Animated.View
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: level.width * cell,
                  height: viewH,
                  transform: [{ translateX: cameraAnim }],
                }}
              >
                {/* Дальний слой: солнце и облака едут медленнее мира -
                    параллакс глубины (parallaxShift в движке). */}
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: level.width * cell,
                    height: viewH,
                    transform: [{ translateX: Animated.multiply(cameraAnim, -(1 - 0.3)) }],
                  }}
                >
                  <Text style={{ position: 'absolute', left: 3 * cell, top: 0.2 * cell, fontSize: cell * 0.9 }}>🌞</Text>
                  {Array.from({ length: Math.ceil(level.width / 7) }, (_, i) => (
                    <Text
                      key={`cloud-${i}`}
                      style={{ position: 'absolute', left: (i * 7 + 2) * cell, top: 0.5 * cell, fontSize: cell * 0.8, opacity: 0.6 }}
                    >
                      ☁️
                    </Text>
                  ))}
                </Animated.View>
                {/* Ближний слой: кусты-изгородь - почти в мире, но чуть мягче. */}
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: level.width * cell,
                    height: viewH,
                    transform: [{ translateX: Animated.multiply(cameraAnim, -(1 - 0.75)) }],
                  }}
                >
                  {Array.from({ length: Math.ceil(level.width / 5) }, (_, i) => (
                    <Text
                      key={`bush-${i}`}
                      style={{
                        position: 'absolute',
                        left: (i * 5 + 3.4) * cell,
                        top: (level.groundY - 1.1) * cell,
                        fontSize: cell * 0.9,
                        opacity: 0.35,
                      }}
                    >
                      🌿
                    </Text>
                  ))}
                </Animated.View>

                {/* Земля */}
                <View
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: level.groundY * cell,
                    width: level.width * cell,
                    height: viewH - level.groundY * cell,
                    backgroundColor: APP_THEME.runGround,
                  }}
                >
                  <View style={{ height: Math.max(4, cell * 0.14), backgroundColor: APP_THEME.runGroundTop }} />
                  <View style={{ flex: 1, marginTop: 'auto', height: Math.max(4, cell * 0.12), backgroundColor: APP_THEME.runGroundDark }} />
                </View>

                {/* Полки и ступеньки */}
                {level.platforms
                  .filter((p) => p.kind !== 'ground')
                  .map((p) => (
                    <View
                      key={`${p.kind}-${p.x}-${p.y}`}
                      style={{
                        position: 'absolute',
                        left: p.x * cell,
                        top: p.y * cell,
                        width: p.w * cell,
                        height: p.h * cell,
                        borderRadius: cell * 0.12,
                        borderWidth: 2,
                        backgroundColor: p.kind === 'ledge' ? APP_THEME.runPlatform : APP_THEME.runBlock,
                        borderColor: p.kind === 'ledge' ? APP_THEME.runPlatformEdge : APP_THEME.runBlockEdge,
                      }}
                    />
                  ))}

                {/* Чекпойнты слов */}
                {level.checkpoints.map((cx, i) => (
                  <Text
                    key={`cp-${i}`}
                    style={{
                      position: 'absolute',
                      left: cx * cell,
                      top: (level.groundY - 1.2) * cell,
                      fontSize: cell * 0.55,
                      opacity: i === 0 ? 0.45 : 0.7,
                    }}
                  >
                    🚩
                  </Text>
                ))}

                {/* Финиш-звезда */}
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: (level.finishX - 0.35) * cell,
                    top: (level.groundY - 2.1) * cell,
                    alignItems: 'center',
                  }}
                >
                  <Animated.Text
                    style={{
                      fontSize: cell * 1.05,
                      opacity: allCollected ? 1 : 0.45,
                      transform: [
                        { scale: allCollected ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }) : 1 },
                      ],
                    }}
                  >
                    {allCollected ? '⭐' : '🔒'}
                  </Animated.Text>
                  <View
                    style={{
                      width: Math.max(3, cell * 0.1),
                      height: cell * 1.6,
                      backgroundColor: allCollected ? APP_THEME.runFinish : APP_THEME.runFinishLocked,
                      borderRadius: 2,
                    }}
                  />
                </View>

                {/* Бонусы: рыбка / пузырь / лёд */}
                {level.bonuses.map((b) =>
                  bonusTaken[b.id] ? null : (
                    <BonusPickup
                      key={b.id}
                      x={b.x - 0.5}
                      y={b.y - 0.5}
                      cell={cell}
                      kind={b.kind}
                      reduceMotion={reduceMotion}
                    />
                  ),
                )}

                {/* Монетки */}
                {level.coins.map((c) =>
                  coinsTaken.has(c.id) ? null : (
                    <Text
                      key={c.id}
                      style={{
                        position: 'absolute',
                        left: (c.x - 0.28) * cell,
                        top: (c.y - 0.28) * cell,
                        fontSize: cell * 0.5,
                      }}
                    >
                      ⭐
                    </Text>
                  ),
                )}

                {/* Слоговые медальоны */}
                {level.syllables.map((s, i) => {
                  if (i < collected) return null;
                  const current = i === collected;
                  return (
                    <Animated.View
                      key={s.id}
                      style={{
                        position: 'absolute',
                        left: (s.x - 0.7) * cell,
                        top: (s.y - 0.45) * cell,
                        width: 1.4 * cell,
                        height: 0.9 * cell,
                        borderRadius: 0.45 * cell,
                        borderWidth: current ? 3 : 2,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: current ? APP_THEME.runCurrentBg : APP_THEME.runSyllableInertBg,
                        borderColor: current ? APP_THEME.runCurrentBorder : APP_THEME.runSyllableBorder,
                        transform: [{ scale: current ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) : 1 }],
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={{
                          fontSize: cell * 0.4,
                          fontWeight: '800',
                          color: current ? APP_THEME.runSyllableText : APP_THEME.runSyllableInertText,
                        }}
                      >
                        {s.text}
                      </Text>
                    </Animated.View>
                  );
                })}

                {/* Искры: сбор слога, бонус, пыль при посадке */}
                {spark && (
                  <CollectBurst key={spark.key} x={spark.x} y={spark.y} cell={cell} color={spark.color} />
                )}

                {/* Пёсики */}
                {dogs.map((d, i) => (
                  <Animated.View
                    key={d.id}
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      width: 1.1 * cell,
                      height: 1.1 * cell,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: d.stunMs > 0 ? 0.45 : 1,
                      transform: dogAnims[i % dogAnims.length]!.getTranslateTransform(),
                    }}
                  >
                    <Text style={{ fontSize: cell * 0.72, transform: [{ scaleX: d.dir === 1 ? -1 : 1 }] }}>
                      {d.stunMs > 0 ? '😵' : '🐶'}
                    </Text>
                  </Animated.View>
                ))}

                {/* Щенок-друг: ждёт в корзинке с замком, освобождённый бежит за котом */}
                {level.friend && !friendGone && (
                  friendFreed ? (
                    <Animated.View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        left: -0.5 * cell,
                        top: (level.friend.y - 0.5) * cell,
                        width: cell,
                        height: cell,
                        alignItems: 'center',
                        justifyContent: 'center',
                        transform: [{ translateX: friendAnim }],
                      }}
                    >
                      <Text style={{ fontSize: cell * 0.6 }}>🐕</Text>
                    </Animated.View>
                  ) : (
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        left: (level.friend.x - 0.5) * cell,
                        top: (level.friend.y - 0.5) * cell,
                        width: cell,
                        height: cell,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ fontSize: cell * 0.55 }}>🧺</Text>
                      <Text style={{ position: 'absolute', top: -cell * 0.06, right: -cell * 0.02, fontSize: cell * 0.3 }}>🔒</Text>
                      <Text style={{ position: 'absolute', bottom: -cell * 0.02, fontSize: cell * 0.3 }}>🐶</Text>
                    </View>
                  )
                )}

                {/* Кот */}
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    width: RUN_CAT_W * cell,
                    height: RUN_CAT_H * cell,
                    opacity: catOpacity,
                    transform: catAnim.getTranslateTransform(),
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Animated.View
                    style={{
                      position: 'absolute',
                      bottom: -cell * 0.06,
                      width: cell * 0.55,
                      height: cell * 0.12,
                      borderRadius: cell * 0.06,
                      backgroundColor: APP_THEME.runShadow,
                      opacity: catShadow,
                    }}
                  />
                  {/* Разворот и «пружинка» - только у картинки: аксессуар и
                      подсказка не зеркалятся вместе с котом. */}
                  <Animated.View
                    style={{ transform: [{ scaleX: catFacing }, { scaleY: catStretch }] }}
                  >
                    <Image
                      source={GAME_ART.cat}
                      style={{ width: RUN_CAT_W * cell * 0.96, height: RUN_CAT_H * cell * 0.96 }}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                    />
                  </Animated.View>
                  {skinEmoji ? (
                    <Text
                      style={{ position: 'absolute', top: -cell * 0.24, fontSize: cell * 0.4 }}
                    >
                      {skinEmoji}
                    </Text>
                  ) : null}
                  {idleHint !== 0 && phase === 'playing' ? (
                    <Text
                      style={{ position: 'absolute', top: -cell * 0.34, fontSize: cell * 0.5 }}
                    >
                      {idleHint > 0 ? '👉' : '👈'}
                    </Text>
                  ) : null}
                </Animated.View>
              </Animated.View>

              {/* Вспышка поимки */}
              <Animated.View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, { backgroundColor: APP_THEME.runDangerFlash, opacity: flash }]}
              />

              {/* Всплывающее собранное слово */}
              {wordFlash && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.wordFlash,
                    { opacity: wordPop, transform: [{ scale: wordFlashScale }] },
                  ]}
                >
                  <Text style={styles.wordFlashText}>✅ {wordFlash.word}</Text>
                </Animated.View>
              )}
            </View>
          </Animated.View>
        </View>

        {/* Кнопки управления убраны: управление свайпами по полю
            (вправо/влево - бег, длинный свайп вверх - прыжок; мышью -
            с зажатой ЛКМ). Пауза живёт в шапке. */}

        {/* Готовый старт - поверх всего экрана (на маленьком поле карточка не помещается) */}
        {phase === 'ready' && (
          <View style={styles.overlayBox}>
            <View style={[CARD_STYLES.base, styles.overlayCard]}>
              <Text style={styles.overlayEmoji}>{sentence.emoji}</Text>
              <Text style={styles.overlayTitle}>{sentence.text}</Text>
              <View style={styles.overlayWords}>
                {level.words.map((w, wi) => (
                  <View key={wi} style={styles.overlayWordChip}>
                    <Text style={styles.overlayWordText}>{w.text}</Text>
                    <Text style={styles.overlaySyllables}>{w.syllables.join('·')}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.overlayMissions}>
                {[
                  { icon: '👉', text: 'Свайп вправо' },
                  { icon: '⬆️', text: 'Прыжок' },
                  { icon: '🔤', text: 'Слоги по порядку' },
                  { icon: '⭐', text: 'Доберись до звезды' },
                  ...(level.dogs.length > 0 ? [{ icon: '🐶', text: 'Берегись пса' }] : []),
                  ...(level.friend ? [{ icon: '🐕', text: 'Освободи щенка' }] : []),
                ].map((m) => (
                  <View key={m.text} style={styles.overlayMission}>
                    <Text style={styles.overlayMissionIcon}>{m.icon}</Text>
                    <Text style={styles.overlayMissionText}>{m.text}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.overlayHint}>
                Из слогов получатся слова, а из слов - предложение. Пёсика можно перепрыгнуть сверху.
              </Text>
              <Text style={styles.overlaySubHint}>
                Мышкой: зажми ЛКМ и веди вправо/влево, резко вверх - прыжок. Клавиатура: ← → и пробел.
              </Text>
              <BigButton label="▶ Погнали!" a11y="Начать забег" onPress={startRun} />
            </View>
          </View>
        )}

        {/* Сердечки кончились */}
        {phase === 'lost' && (
          <View style={styles.overlayBox}>
            <View style={[CARD_STYLES.base, styles.overlayCard]}>
              <Text style={styles.overlayEmoji}>🐶💤</Text>
              <Text style={styles.overlayTitle}>Пёсик догнал!</Text>
              <Text style={styles.overlayHint}>
                Сердечки закончились, но слова уже собранные - на месте. Попробуем ещё раз?
              </Text>
              <BigButton label="↻ Попробовать снова" a11y="Попробовать снова" onPress={() => resetRun('playing')} />
              <View style={styles.overlaySecondary}>
                <SecondaryButton
                  label="🏠 В меню"
                  a11y="Вернуться в меню"
                  onPress={() => {
                    playSfx('click');
                    router.replace('/menu');
                  }}
                />
              </View>
            </View>
          </View>
        )}

        {/* Пауза для родителя */}
        {paused && phase === 'playing' && (
          <View style={styles.overlayBox}>
            <View style={[CARD_STYLES.base, styles.overlayCard]}>
              <Text style={styles.overlayEmoji}>⏸</Text>
              <Text style={styles.overlayTitle}>Пауза</Text>
              <Text style={styles.overlayHint}>Котик отдыхает. Продолжим?</Text>
              <BigButton
                label="▶ Продолжить"
                a11y="Продолжить забег"
                onPress={() => { playSfx('click'); setPaused(false); }}
              />
              <HowToPlay mode="run" dog={level.dogs.length > 0} />
              <View style={styles.overlaySecondary}>
                <SecondaryButton
                  label="🔁 Заново"
                  a11y="Начать забег заново"
                  onPress={() => { playSfx('click'); setPaused(false); resetRun('playing'); }}
                />
                <SecondaryButton
                  label="🏠 В меню"
                  a11y="Вернуться в меню"
                  onPress={() => { playSfx('click'); router.replace('/menu'); }}
                />
              </View>
            </View>
          </View>
        )}

        {/* Победа */}
        <Modal
          visible={phase === 'won'}
          transparent
          animationType="fade"
          onRequestClose={() => {
            /* Выбор «дальше/заново/меню» - только кнопками. */
          }}
        >
          <View style={styles.modalRoot}>
            <Confetti />
            <View style={[CARD_STYLES.base, styles.winCard]}>
              <Text style={styles.winEmoji}>🎉</Text>
              <Text style={styles.winTitle}>Предложение собрано!</Text>
              <Pressable
                onPress={() => {
                  playSfx('click');
                  if (voiceEnabled) playRunSentenceVoice(level.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Предложение ${level.sentence}. Нажми, чтобы услышать`}
                style={styles.winSentenceCard}
              >
                <Text style={styles.winSentenceEmoji}>{sentence.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.winSentence}>{level.sentence}</Text>
                  <Text style={styles.winSentenceHint}>нажми, чтобы услышать</Text>
                </View>
              </Pressable>
              <View style={styles.winRating} accessibilityRole="text" accessibilityLabel={`Рейтинг: ${runStars} из 3${runPerfect ? ', золотая звезда за идеальный забег' : ''}`}>
                {[0, 1, 2].map((i) => (
                  <Text key={i} style={[styles.winStar, i >= runStars && styles.winStarOff]}>
                    ⭐
                  </Text>
                ))}
                <Text style={[styles.winStar, !runPerfect && styles.winStarOff]}>🌟</Text>
              </View>
              {runPerfect && <Text style={styles.winRemaining}>Идеальный забег: все ⭐ и все ❤️!</Text>}
              <Text style={styles.winRemaining}>
                {remaining > 0 ? `Осталось слогов: ${remaining}` : 'Все слоги собраны!'}
              </Text>
              <Text style={styles.winRemaining}>
                ⭐ Монетки: {coinsTaken.size} из {level.coins.length}
              </Text>
              <BigButton
                label={`▶ Дальше: ${nextSentence.emoji}`}
                a11y={`Следующее предложение ${nextSentence.text}`}
                onPress={() => {
                  playSfx('click');
                  router.replace({
                    pathname: '/maze-run',
                    params: { id: nextSentence.id, dog: dogEnabled ? '1' : '0', voice: voiceEnabled ? '1' : '0' },
                  });
                }}
              />
              <View style={styles.winSecondaryRow}>
                <SecondaryButton label="🔁 Ещё раз" a11y="Пройти ещё раз" onPress={() => resetRun('playing')} />
                <SecondaryButton
                  label="🏠 Меню"
                  a11y="Вернуться в меню"
                  onPress={() => {
                    playSfx('click');
                    router.replace('/menu');
                  }}
                />
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  heartsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  heartText: { fontSize: 16 },
  modeChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    paddingHorizontal: SIZES.paddingSm,
  },
  modeChipText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 12,
  },
  sentenceBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
  },
  wordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: 4,
    borderWidth: 2,
  },
  wordChipDone: {
    backgroundColor: APP_THEME.runWordDoneBg,
    borderColor: APP_THEME.runWordDoneBg,
  },
  wordChipCurrent: {
    backgroundColor: APP_THEME.runWordCurrentBg,
    borderColor: APP_THEME.accentGold,
  },
  wordChipFuture: {
    backgroundColor: APP_THEME.runWordFutureBg,
    borderColor: APP_THEME.borderWarm,
  },
  wordChipText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 13,
  },
  wordChipTextDone: {
    color: APP_THEME.textOnColor,
  },
  wordDots: {
    color: APP_THEME.textMuted,
    fontSize: 10,
    letterSpacing: 1,
  },
  wordDotsDone: {
    color: APP_THEME.textOnColor,
  },
  finishHint: {
    color: APP_THEME.goldTextDark,
    fontWeight: '800',
    fontSize: 13,
  },
  boardRow: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingSm,
  },
  board: {
    position: 'relative',
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    overflow: 'hidden',
    backgroundColor: APP_THEME.surfaceLight,
    ...SIZES.shadowLg,
  },
  pauseBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  pauseBtnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.9,
  },
  pauseText: {
    color: APP_THEME.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  wordFlash: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: '38%',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    paddingVertical: SIZES.paddingSm,
    ...SIZES.shadowLg,
  },
  wordFlashText: {
    color: APP_THEME.goldTextDark,
    fontWeight: '800',
    fontSize: 18,
  },
  overlayBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.overlaySoft,
    padding: SIZES.paddingSm,
  },
  overlayCard: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    padding: SIZES.paddingLg,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
    gap: SIZES.paddingSm,
  },
  overlayEmoji: { fontSize: 40 },
  overlayTitle: {
    ...TEXT_STYLES.title,
    fontSize: 20,
    textAlign: 'center',
  },
  overlayWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  overlayWordChip: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: 4,
  },
  overlayWordText: {
    color: APP_THEME.textPrimary,
    fontWeight: '800',
    fontSize: 14,
  },
  overlaySyllables: {
    color: APP_THEME.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  overlayHint: {
    color: APP_THEME.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  overlayMissions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
  },
  overlayMission: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: SIZES.paddingSm,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 1,
    borderColor: APP_THEME.borderWarm,
  },
  overlayMissionIcon: {
    fontSize: 14,
  },
  overlayMissionText: {
    color: APP_THEME.textPrimary,
    fontWeight: '700',
    fontSize: 12,
  },
  overlaySubHint: {
    color: APP_THEME.textMuted,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  overlaySecondary: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    marginTop: SIZES.paddingXs,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  winCard: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
    padding: SIZES.paddingXl,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
    gap: SIZES.paddingSm,
  },
  winEmoji: { fontSize: 44 },
  winTitle: {
    ...TEXT_STYLES.title,
    fontSize: 24,
    textAlign: 'center',
  },
  winSentenceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingMd,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
  },
  winSentenceEmoji: { fontSize: 38 },
  winSentence: {
    ...TEXT_STYLES.title,
    fontSize: 22,
    color: APP_THEME.accentBlueDark,
  },
  winSentenceHint: {
    color: APP_THEME.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  winRating: {
    flexDirection: 'row',
    gap: SIZES.paddingXs,
  },
  winStar: { fontSize: 28 },
  winStarOff: { opacity: 0.25 },
  winRemaining: {
    color: APP_THEME.goldTextDark,
    fontWeight: '700',
    fontSize: 13,
  },
  winSecondaryRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    alignSelf: 'stretch',
    marginTop: SIZES.paddingXs,
  },
});
