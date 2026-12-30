import { BadgeIcon, BadgeLabel, StarMeter } from '../components/BadgeIcon';
import ContinueModal from '../components/ContinueModal';
import { ymGameStart, ymGameWin } from '../utils/metrikaGame';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Image, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { haptic, setHapticsEnabled } from '../utils/haptics';
import GradientBackground from '../components/GradientBackground';
import { BigButton, SecondaryButton } from '../components/maze/MazeButtons';
import BonusPickup from '../components/maze/BonusPickup';
import CollectBurst from '../components/maze/CollectBurst';
import Confetti from '../components/maze/Confetti';
import MazeHud from '../components/maze/MazeHud';
import { RUN_SENTENCES, runById, nextRun, type RunSentence } from '../data/wordMaze';
import { LANDSCAPES } from '../data/gameArt';
import RunControls, { newPadInput } from '../components/maze/RunControls';
import type { CatSkinId } from '../data/catSkins';
import {
  buildRunLevel,
  catTouchesDog,
  cameraTarget,
  createRunner,
  createRunnerAt,
  currentWordIndex,
  currentWordProgress,
  isRunVowel,
  isStomp,
  reachesCoin,
  reachesSyllable,
  runPuzzle,
  runHint,
  RUN_CAT_H,
  RUN_CAT_W,
  RUN_DOG_STUN_MS,
  RUN_FISH_MS,
  RUN_FREEZE_MS,
  RUN_INVULN_MS,
  RUN_MAGNET_MS,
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
import AdventureSprite, { type CharacterState } from '../components/maze/AdventureSprite';
import RunScene, { RunCoinView } from '../components/maze/RunScene';
import PauseOverlay from '../components/maze/PauseOverlay';
import { useTimers } from '../hooks/useTimers';
import { playSfx } from '../utils/sounds';
import { playRoundMusic } from '../utils/musicPlayer';
import { softenMusic, stopAllSounds } from '../utils/audioEngine';
import { playRunSentenceVoice, playSyllableVoice, playRunWordVoice, stopVoicePlayback } from '../utils/voice';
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
  const router = useRouter();
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  const params = useLocalSearchParams<{ id?: string; dog?: string; voice?: string; vibration?: string }>();
  const dogEnabled = params.dog !== '0';
  const voiceEnabled = params.voice !== '0';
  const vibrationEnabled = params.vibration !== '0';
  // Эффект, не тело рендера: настройка применяется один раз при смене
  // параметров, а не мутирует модуль на каждом рендере.
  useEffect(() => {
    setHapticsEnabled(vibrationEnabled);
  }, [vibrationEnabled]);
  const sentence: RunSentence = useMemo(() => runById(params.id) ?? RUN_SENTENCES[0]!, [params.id]);
  const level: RunLevel = useMemo(() => buildRunLevel(sentence, { dogs: dogEnabled }), [sentence, dogEnabled]);
  const puzzle = useMemo(() => runPuzzle(level), [level]);
  const [picked, setPicked] = useState('');
  const answered = useRef(false);
  const solved = picked === puzzle.answer;

  // ─── Геометрия ─────────────────────────────────────────
  const compact = r.height <= 400;
  const portraitPhone = r.isMobilePhone && r.height > r.width;
  const sideControls = (compact || (r.isMobilePhone && !portraitPhone)) && r.width >= 464;
  const topBarH = Math.max(46, r.s(46));
  const sentenceRowH = 44 + SIZES.paddingXs * 2;
  const boardW = Math.min(1400, r.width - SIZES.paddingSm * 2 - (sideControls ? 124 : 0));
  const boardAvailH = r.height - topBarH - sentenceRowH - (sideControls ? 8 : 80);
  const visibleCols = portraitPhone ? 6.3 : sideControls ? 10 : 13;
  const cell = Math.max(20, Math.min(100, Math.floor(Math.min(boardW / visibleCols, boardAvailH / RUN_ROWS))));
  const viewW = Math.min(level.width * cell, boardW);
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
  const [magnetOn, setMagnetOn] = useState(false);
  const magnetUntilRef = useRef(0);
  const magnetOnRef = useRef(false);
  /** Искры/пыль: вспышка частиц в точке (сбор слога, приземление, бонус). */
  const [spark, setSpark] = useState<{ x: number; y: number; key: number; color: string } | null>(null);
  /** «Пружинка» кота: растяжение в прыжке, сплющивание при посадке. */
  const catStretch = useRef(new Animated.Value(1)).current;
  /** Аксессуар из гардероба (общий с классическим режимом выбор). */
  const [skin, setSkin] = useState<CatSkinId>('none');
  const [catState, setCatState] = useState<CharacterState>('idle');
  const catStateRef = useRef<CharacterState>('idle');
  const [scared, setScared] = useState(false);
  const scaredRef = useRef(false);
  const [idleHint, setIdleHint] = useState('');
  const idleHintRef = useRef('');
  // Время игры идёт только пока активна физика. Пауза не сжигает бонусы.
  const elapsedRef = useRef(0);
  const lastInputAtRef = useRef(0);
  const continuedRef = useRef(false);
  /** Щенок-друг: освобождён ли, ещё ли с котом, и где он по x (клетки). */
  const [friendFreed, setFriendFreed] = useState(false);
  const friendFreedRef = useRef(false);
  const [friendGone, setFriendGone] = useState(false);
  const friendGoneRef = useRef(false);
  const friendXRef = useRef(0);
  const friendAnim = useRef(new Animated.Value(0)).current;
  // Бублик шагает на ящик и обратно синхронно с горизонтальным движением.
  // Не меняем расстояние до кота, время защиты и коллизии на трассе.
  const friendLift = useMemo(() => {
    const inputRange = [0];
    const outputRange = [0];
    for (const block of level.platforms) {
      if (block.kind !== 'block') continue;
      const left = block.x;
      const right = left + block.w;
      const rise = block.h * cell;
      inputRange.push(...[left - 1.1, left - 0.62, left - 0.28, left + 0.12,
        right - 0.12, right + 0.28, right + 0.62, right + 1.1].map(x => x * cell));
      outputRange.push(0, -rise * 0.8, -rise * 1.12, -rise, -rise, -rise * 1.12, -rise * 0.8, 0);
    }
    inputRange.push(level.width * cell);
    outputRange.push(0);
    return friendAnim.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  }, [friendAnim, cell, level]);

  const runnerRef = useRef<RunnerState>(createRunner(level));
  const padRef = useRef(newPadInput());
  const inputRef = useRef({ left: false, right: false, jumpPressed: false, holdJump: false });
  const invulnRef = useRef(0);
  const cameraRef = useRef(0);
  const checkpointRef = useRef(level.startX);
  const lastCoinSfxRef = useRef(0);

  const catAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const catFacing = useRef(new Animated.Value(1)).current;
  const catOpacity = useRef(new Animated.Value(1)).current;
  const dogAnims = useRef([new Animated.ValueXY({ x: 0, y: 0 }), new Animated.ValueXY({ x: 0, y: 0 })]).current;
  const cameraAnim = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const boardShake = useRef(new Animated.Value(0)).current;
  const wordPop = useRef(new Animated.Value(0)).current;

  const catPx = useCallback((s: RunnerState) => ({ x: (s.x - RUN_CAT_W / 2) * cell, y: (s.y - RUN_CAT_H / 2) * cell }), [cell]);
  const dogPx = useCallback((d: RunDog) => ({ x: (d.x - 0.55) * cell, y: (d.y - 0.55) * cell }), [cell]);

  // Поворот экрана, в том числе на паузе: все позиции пересчитываются
  // из клеток. Не сбрасываем раунд и не ждём очередного шага физики.
  useEffect(() => {
    padRef.current = newPadInput();
    inputRef.current = { left: false, right: false, jumpPressed: false, holdJump: false };
    const runner = runnerRef.current;
    catAnim.setValue(catPx(runner));
    dogsRef.current.forEach((dog, i) => dogAnims[i % dogAnims.length]!.setValue(dogPx(dog)));
    friendAnim.setValue(friendXRef.current * cell);
    cameraRef.current = cameraTarget(runner.x, viewCols, level.width);
    cameraAnim.setValue(-cameraRef.current * cell);
  }, [cameraAnim, catAnim, catPx, cell, dogAnims, dogPx, friendAnim, level, viewCols]);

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
      inputRef.current = { left: false, right: false, jumpPressed: false, holdJump: false };
      cameraRef.current = cameraTarget(runner.x, viewCols, level.width);
      cameraAnim.setValue(-cameraRef.current * cell);
      freshDogs.forEach((d, i) => dogAnims[i % dogAnims.length]!.setValue(dogPx(d)));
      setWordFlash(null);
      setRunStars(3);
      setRunPerfect(false);
      answered.current = false;
      setPicked('');
      scaredRef.current = false;
      setScared(false);
      elapsedRef.current = 0;
      lastInputAtRef.current = 0;
      continuedRef.current = false;
      catStateRef.current = 'idle';
      setCatState('idle');
      idleHintRef.current = '';
      setIdleHint('');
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
      magnetUntilRef.current = 0;
      magnetOnRef.current = false;
      setMagnetOn(false);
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
  const returnToWord = useCallback(() => {
    invulnRef.current = RUN_INVULN_MS;
    const respawn = createRunnerAt(level, checkpointRef.current);
    runnerRef.current = respawn;
    catAnim.setValue(catPx(respawn));
    cameraRef.current = cameraTarget(respawn.x, viewCols, level.width);
    cameraAnim.setValue(-cameraRef.current * cell);
  }, [cameraAnim, catAnim, catPx, cell, level, viewCols]);

  const continueRun = (bonus: boolean) => {
    playSfx('click');
    continuedRef.current = true;
    heartsRef.current = 3;
    setHearts(3);
    returnToWord();
    if (bonus) {
      shieldRef.current = true;
      setShieldOn(true);
    }
    setPhaseBoth('playing');
  };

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
    returnToWord();
  }, [boardShake, flash, reduceMotion, returnToWord, setPhaseBoth]);

  const winRun = useCallback(() => {
    setPhaseBoth('won');
    playSfx('win');
    haptic('success');
    const stars = continuedRef.current ? 1 : heartsRef.current;
    ymGameWin({ mode: 'run', level: level.id, stars });
    setRunStars(stars);
    setRunPerfect(stars === 3 && coinsTakenRef.current.size >= level.coins.length);
    void (async () => {
      await markRunCompleted(level.id);
      await saveRunStarBest(level.id, stars);
    })();
    if (voiceEnabled) playRunSentenceVoice(level.id, 0.55);
  }, [level.coins.length, level.id, setPhaseBoth, voiceEnabled]);

  // ─── Кадр игры ────────────────────────────────────────
  const advance = useCallback(
    (dtMs: number) => {
      if (phaseRef.current !== 'playing') return;
      elapsedRef.current += dtMs;

      if (invulnRef.current > 0) {
        invulnRef.current = Math.max(0, invulnRef.current - dtMs);
        catOpacity.setValue(!reduceMotion && invulnRef.current > 0 && Math.floor(invulnRef.current / 120) % 2 === 0 ? 0.35 : 1);
      } else {
        catOpacity.setValue(1);
      }

      const pad = padRef.current;
      const input = {
        left: inputRef.current.left || pad.left,
        right: inputRef.current.right || pad.right || pad.leap,
        jumpPressed: inputRef.current.jumpPressed || pad.jumpPressed,
        holdJump: inputRef.current.holdJump || pad.jump || pad.leap,
      };
      pad.jumpPressed = false;
      inputRef.current.jumpPressed = false;
      // Бонусы: рыбка - рывок, лёд - псы замирают. Время живёт в ref,
      // state переключаем только при изменении (не каждый кадр).
      const now = elapsedRef.current;
      const magnet = now < magnetUntilRef.current;
      if (magnet !== magnetOnRef.current) {
        magnetOnRef.current = magnet;
        setMagnetOn(magnet);
      }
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
      if (prev.onGround && !next.onGround && next.vy < 0) {
        squash(1.18);
        playSfx('jump');
      }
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
          const moved = stepDog(d, dtMs);
          if (moved.dir !== d.dir) dogStateChanged = true;
          return moved;
        });
        dogsRef.current.forEach((d, i) => dogAnims[i % dogAnims.length]!.setValue(dogPx(d)));
        if (dogStateChanged) setDogs(dogsRef.current.map((x) => ({ ...x })));
      }

      // Столкновение с пёсиком: сверху - «испуг», сбоку - минус сердечко.
      // Щенок-друг один раз отпугивает пёсика вместо потери сердечка.
      for (const d of dogsRef.current) {
        if (frozen || invulnRef.current > 0 || d.stunMs > 0 || !catTouchesDog(next, d)) continue;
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
      if (syl && reachesSyllable(next, syl)) {
        collectedRef.current = idx + 1;
        setCollected(idx + 1);
        // Слог озвучивается записью, если она есть (голос Буквоши),
        // иначе - характерный звук гласной/согласной.
        const vowel = [...syl.text].find((ch) => isRunVowel(ch));
        const word = level.words[syl.wordIndex]!;
        const whole = syl.syllableIndex === word.syllables.length - 1;
        if (!whole && !(voiceEnabled && playSyllableVoice(syl.text))) {
          playSfx(vowel ? 'letter_vowel' : 'letter_consonant');
        }
        haptic('light');
        sparkAt(syl.x, syl.y, APP_THEME.accentGold);
        if (whole) {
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
        if (b.kind === 'magnet') {
          magnetUntilRef.current = now + RUN_MAGNET_MS;
          playSfx('magic');
          sparkAt(b.x, b.y, APP_THEME.accentRose);
        } else if (b.kind === 'fish') {
          speedUntilRef.current = now + RUN_FISH_MS;
          playSfx('star');
          sparkAt(b.x, b.y, APP_THEME.accentBlue);
        } else if (b.kind === 'shield') {
          shieldRef.current = true;
          setShieldOn(true);
          playSfx('magic');
          sparkAt(b.x, b.y, APP_THEME.accentGreen);
        } else {
          freezeUntilRef.current = now + RUN_FREEZE_MS;
          playSfx('powerup_freeze');
          sparkAt(b.x, b.y, APP_THEME.accentCyan);
        }
        haptic('light');
      }

      // Монетки.
      for (const c of level.coins) {
        if (coinsTakenRef.current.has(c.id)) continue;
        if (reachesCoin(next, c, now < magnetUntilRef.current)) {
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
      const danger = !frozen && !shieldRef.current && invulnRef.current <= 0
        && dogsRef.current.some((d) => d.stunMs === 0 && Math.abs(next.x - d.x) < 2.4 && next.y > d.y - 1);
      if (danger !== scaredRef.current) {
        scaredRef.current = danger;
        setScared(danger);
      }
      const pose = !next.onGround ? 'jump' : Math.abs(next.vx) > 0.15 ? 'run' : 'idle';
      if (pose !== catStateRef.current) {
        catStateRef.current = pose;
        setCatState(pose);
      }

      // Камера: кот в левой трети экрана, у краёв мира - прижимается.
      const target = cameraTarget(next.x, viewCols, level.width);
      cameraRef.current = stepCamera(cameraRef.current, target, dtMs);
      cameraAnim.setValue(-cameraRef.current * cell);

      const hasInput = input.left || input.right || input.jumpPressed;
      if (hasInput) lastInputAtRef.current = now;
      const blocked = input.left !== input.right && next.vx === 0;
      const hint = runHint(next, level.syllables[collectedRef.current], now - lastInputAtRef.current > 1600, blocked);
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
      cell,
      dogAnims,
      dogPx,
      flashWord,
      friendAnim,
      hurt,
      level,
      reduceMotion,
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
    if (phase !== 'playing' || paused || reduceMotion) {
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
  }, [paused, phase, pulse, reduceMotion]);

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
    let tap = false;

    const apply = (dx: number, dy: number) => {
      const res = swipeInput(dx, dy, jumped);
      jumped = res.jumped;
      if (Math.hypot(dx, dy) > 10) tap = false;
      const input = inputRef.current;
      input.left = res.left;
      input.right = res.right;
      // Палец поднят и держится - автопрыжок при каждой посадке (движок
      // читает holdJump). Отпустил/вернул вниз - удержание снято.
      input.holdJump = res.jumped;
      if (res.jump) input.jumpPressed = true;
    };
    const release = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.holdJump = false;
      jumped = false;
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        tap = true;
        apply(0, 0);
      },
      onPanResponderMove: (_e, g) => apply(g.dx, g.dy),
      onPanResponderRelease: () => {
        if (tap) inputRef.current.jumpPressed = true;
        release();
      },
      onPanResponderTerminate: release,
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  useEffect(() => {
    inputRef.current = { left: false, right: false, jumpPressed: false, holdJump: false };
    padRef.current = newPadInput();
    if (phase !== 'playing' || paused) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setPaused(true);
    });
    if (Platform.OS !== 'web' || typeof window === 'undefined') return () => sub.remove();
    const blur = () => setPaused(true);
    window.addEventListener('blur', blur);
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
        // Удержание стрелки вверх = то же, что удержание свайпа: автопрыжок.
        inputRef.current.holdJump = true;
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (mapLeft.has(k)) inputRef.current.left = false;
      else if (mapRight.has(k)) inputRef.current.right = false;
      else if (mapJump.has(k)) inputRef.current.holdJump = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      sub.remove();
      window.removeEventListener('blur', blur);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [paused, phase]);

  useEffect(() => {
    softenMusic(paused);
    if (paused) stopAllSounds();
    return () => softenMusic(false);
  }, [paused]);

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
      if (alive) setSkin(id);
    });
    return () => {
      alive = false;
    };
  }, []);


  const doneWords = wordsDone(level, collected);
  const currentWord = currentWordIndex(level, collected);
  const currentProgress = currentWordProgress(level, collected);
  const allCollected = collected >= level.syllables.length;
  const nextSentence = nextRun(level.id);
  const menu = () => {
    playSfx('click');
    router.replace('/menu');
  };
  const still = reduceMotion || paused || phase !== 'playing';
  const wordFlashScale = wordPop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  const startRun = () => {
    ymGameStart({ mode: 'run', level: level.id });
    playSfx('click');
    resetRun('playing');
    void playRoundMusic(level.world.scene, RUN_SENTENCES.indexOf(sentence) + 1);
    if (voiceEnabled) playRunSentenceVoice(level.id);
  };

  return (
    <GradientBackground landscape={level.world.scene}>
      <SafeAreaView style={styles.safe}>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: APP_THEME.glassLight }]} />
        {/* Шапка - общая с классическим режимом (components/maze/MazeHud). */}
        <MazeHud
          height={topBarH}
          hearts={hearts}
          badges={[...(magnetOn ? ['🧲'] : []), ...(shieldOn ? ['🫧'] : []), ...(speedOn ? ['🐟'] : []), ...(freezeOn ? ['❄️'] : [])]}
          paused={paused}
          canPause={phase === 'playing'}
          onPause={() => {
            playSfx('click');
            inputRef.current = { left: false, right: false, jumpPressed: false, holdJump: false };
            setPaused((v) => !v);
          }}
          identity={
            <View style={styles.modeChip}>
              {allCollected ? <View accessibilityLabel="К звезде!" accessibilityRole="text"><BadgeIcon symbol="⭐" size={18} /></View> : (
                <Text numberOfLines={1} adjustsFontSizeToFit style={styles.modeChipText}>{`${r.width > 370 ? 'Слоги  ' : ''}${collected}/${level.syllables.length}`}</Text>
              )}
            </View>
          }
        />

        {/* Предложение: слова-чипы с прогрессом слогов */}
        <View style={[styles.sentenceBar, { minHeight: sentenceRowH }]}>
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
                  portraitPhone && styles.phoneChip,
                  done && styles.wordChipDone,
                  current && styles.wordChipCurrent,
                  !done && !current && styles.wordChipFuture,
                ]}
              >
                <Text style={[styles.wordChipText, done && styles.wordChipTextDone, portraitPhone && { fontSize: 13 }]}>
                  {w.syllables.map((syllable, si) => (
                    <Text key={si} style={current && si === filled ? styles.activeSyllable : undefined}>
                      {syllable}
                    </Text>
                  ))}
                </Text>
                <Text style={[styles.wordDots, done && styles.wordDotsDone]}>
                  {done ? '✓' : w.syllables.map((_, si) => (si < filled ? '●' : '○')).join('')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Поле */}
        <View style={styles.boardRow}>
          {sideControls && phase === 'playing' && !paused && <RunControls side="left" input={padRef} />}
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
              style={[styles.board, { width: viewW, height: viewH }, Platform.OS === 'web' && { touchAction: 'none' }]}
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
                <RunScene level={level} cell={cell} viewW={viewW} camera={cameraAnim} reduceMotion={reduceMotion} />
                {level.checkpoints.map((cx, i) => (
                  <Text
                    key={i}
                    style={{
                      position: 'absolute',
                      left: (cx - 0.25) * cell,
                      top: (level.groundY + 0.22) * cell,
                      fontSize: cell * 0.46,
                    }}
                  >
                    {i < doneWords ? '✅' : '🚩'}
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
                      borderRadius: SIZES.radiusRound,
                    }}
                  />
                </View>

                {/* Бонусы: рыбка / пузырь / лёд */}
                {level.bonuses.map((b) =>
                  bonusTaken[b.id] ? null : b.kind === 'magnet' ? (
                    <View key={b.id} pointerEvents="none"
                      style={[styles.magnet, { left: (b.x - 0.41) * cell, top: (b.y - 0.41) * cell, width: cell * 0.82, height: cell * 0.82 }]}>
                      <Text style={{ fontSize: cell * 0.53 }}>🧲</Text>
                    </View>
                  ) : (
                    <BonusPickup
                      key={b.id}
                      x={b.x - 0.5}
                      y={b.y - 0.5}
                      cell={cell}
                      kind={b.kind}
                      reduceMotion={still}
                    />
                  ),
                )}

                {/* Монетки */}
                {level.coins.map((c) =>
                  coinsTaken.has(c.id) ? null : (
                    <View key={c.id} style={{ position: 'absolute', left: (c.x - 0.27) * cell, top: (c.y - 0.27) * cell }}>
                      <RunCoinView cell={cell} />
                    </View>
                  ),
                )}

                {/* Слоговые медальоны */}
                {level.syllables.map((s, i) => {
                  if (i < collected) return null;
                  const current = i === collected;
                  const chipW = Math.max(1.48, s.text.length * 0.33 + 0.32);
                  return (
                    <Animated.View
                      key={s.id}
                      style={{
                        position: 'absolute',
                        left: (s.x - chipW / 2) * cell,
                        top: (s.y - 0.45) * cell,
                        width: chipW * cell,
                        height: 0.9 * cell,
                        borderRadius: SIZES.radiusRound,
                        borderWidth: 2,
                        borderBottomWidth: current ? 5 : 3,
                        ...SIZES.shadowSm,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: current ? APP_THEME.runCoin : APP_THEME.mazePaper,
                        borderColor: current ? APP_THEME.runCurrentBorder : APP_THEME.runSyllableBorder,
                        transform: [{ scale: current ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) : 1 }],
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={{
                          fontSize: Math.max(13, cell * 0.4),
                          fontWeight: '800',
                          color: current ? APP_THEME.runSyllableText : APP_THEME.textPrimary,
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
                    <AdventureSprite kind="dog" size={cell} facing={d.dir} reduceMotion={still}
                      state={freezeOn ? 'frozen' : d.stunMs > 0 ? 'rest' : 'walk'} />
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
                        transform: [{ translateX: friendAnim }, { translateY: friendLift }, { scaleX: catFacing }],
                      }}
                    >
                      <AdventureSprite kind="dog" companion size={cell} reduceMotion={still}
                        state={catState === 'idle' ? 'idle' : 'run'} />
                      <Text style={{ position: 'absolute', top: -cell * 0.11, left: 0, fontSize: cell * 0.27 }}>💚</Text>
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
                      <AdventureSprite kind="dog" companion size={cell} state="sniff" reduceMotion={still} />
                      <Text style={{ position: 'absolute', bottom: -cell * 0.03, fontSize: cell * 0.48 }}>🧺</Text>
                      <Text style={{ position: 'absolute', top: -cell * 0.11, left: 0, fontSize: cell * 0.27 }}>💚</Text>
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
                  <Animated.View style={{ transform: [{ scaleX: catFacing }, { scaleY: catStretch }] }}>
                    <AdventureSprite kind="cat" skin={skin} size={cell * 1.08} state={catState} scared={scared} reduceMotion={still} />
                  </Animated.View>
                  {idleHint && phase === 'playing' ? (
                    <Text style={{ position: 'absolute', top: -cell * 0.86, fontSize: cell * 0.62 }}>
                      {idleHint}
                    </Text>
                  ) : null}
                </Animated.View>
              </Animated.View>

              <View pointerEvents="none" style={styles.tally}>
                <RunCoinView cell={36} />
                <Text style={styles.tallyText}>{coinsTaken.size}/{level.coins.length}</Text>
              </View>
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
                  <BadgeLabel symbol="✅" style={styles.wordFlashText}>{wordFlash.word}</BadgeLabel>
                </Animated.View>
              )}
            </View>
          </Animated.View>
          {sideControls && phase === 'playing' && !paused && <RunControls side="right" input={padRef} />}
        </View>

        {phase === 'playing' && !sideControls && !paused && <RunControls input={padRef} />}

        {phase === 'ready' && (
          <ScrollView style={styles.overlayBox} contentContainerStyle={styles.center}>
            <View style={[CARD_STYLES.base, styles.overlayCard, compact && styles.compactCard]}>
              <View style={[styles.banner, compact && { height: 46 }]}>
                <Image source={LANDSCAPES[level.world.scene]} resizeMode="cover" accessible={false}
                  style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
                <AdventureSprite kind="cat" skin={skin} size={compact ? 42 : 75} state="run" reduceMotion={reduceMotion} />
                <Text style={styles.worldLabel}>{level.world.title}</Text>
              </View>
              <Text style={styles.overlayTitle}>{sentence.text}</Text>
              <View style={styles.overlayWords}>
                {level.words.map((w, wi) => (
                  <Pressable key={wi} style={styles.overlayWordChip} accessibilityRole="button"
                    accessibilityLabel={`Слово ${w.text}`} onPress={() => {
                      playSfx('click');
                      if (voiceEnabled) playRunWordVoice(w.text);
                    }}>
                    <Text style={styles.overlayWordText}>{w.syllables.join('·')}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.overlayHint}>Держи ↗ для бега с прыжками. {level.world.tip}!</Text>
              {!compact && <BadgeLabel symbol="🧲" size={18} style={styles.overlayHint}>
                Собери слоги и добеги до звезды!{level.friend ? ' Щенок Бублик защитит от пса.' : ''} Магнит притягивает монеты.
              </BadgeLabel>}
              {!r.isMobilePhone && <Text style={styles.overlaySubHint}>Бег ← →    •    Прыжок ↑ или пробел</Text>}
              <View style={styles.actions}>
                <SecondaryButton label="🏠 Меню" a11y="Вернуться в меню" onPress={menu} />
                <BigButton label="▶ Погнали!" a11y="Начать забег" onPress={startRun} />
              </View>
            </View>
          </ScrollView>
        )}

        {phase === 'lost' && (
          <ContinueModal mode="run" onContinue={continueRun} onRestart={startRun} onExit={menu} />
        )}

        {/* Пауза для родителя */}
        {paused && phase === 'playing' && (
          <PauseOverlay
            mode="run"
            dog={level.dogs.length > 0}
            onResume={() => { playSfx('click'); setPaused(false); }}
            onRestart={() => { setPaused(false); startRun(); }}
            onMenu={menu}
          />
        )}

        {/* Победа */}
        <Modal
          visible={phase === 'won'}
          transparent
          animationType={reduceMotion ? 'none' : 'fade'}
          onRequestClose={() => {
            /* Выбор «дальше/заново/меню» - только кнопками. */
          }}
        >
          <View style={styles.modalRoot}>
            <Confetti />
            <ScrollView style={styles.winScroll} contentContainerStyle={styles.center}>
              <View style={[CARD_STYLES.base, styles.winCard, compact && styles.compactCard]}>
                {!compact && <Text style={styles.winTitle}>{solved ? 'Отлично!' : 'Финиш!'}</Text>}
                <Pressable
                  onPress={() => {
                    playSfx('click');
                    if (voiceEnabled) playRunSentenceVoice(level.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Предложение ${level.sentence}. Нажми, чтобы услышать`}
                  style={[styles.winSentenceCard, compact && { padding: 4 }]}
                >
                  <BadgeIcon symbol={voiceEnabled ? '🔊' : '🏁'} size={29} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.winSentence, compact && { fontSize: 17 }]}>{solved ? level.sentence : puzzle.prompt}</Text>
                    <Text style={styles.winSentenceHint}>{solved ? 'Верно! Фраза собрана' : picked ? 'Попробуй ещё раз' : 'Какое слово пропало?'}</Text>
                  </View>
                </Pressable>
                <View style={styles.overlayWords}>
                  {puzzle.choices.map((word) => (
                    <Pressable key={word} disabled={solved} accessibilityRole="button"
                      accessibilityLabel={`Выбрать слово ${word}`}
                      onPress={() => {
                        if (answered.current) return;
                        answered.current = word === puzzle.answer;
                        setPicked(word);
                        playSfx(answered.current ? 'correct' : 'wrong');
                        if (voiceEnabled) {
                          if (answered.current) playRunSentenceVoice(level.id, 0.3);
                          else playRunWordVoice(word);
                        }
                      }}
                      style={[styles.overlayWordChip, portraitPhone && { paddingHorizontal: 4 },
                        picked === word && (solved ? styles.wordChipDone : { borderColor: APP_THEME.accentOrange })]}>
                      <Text style={[styles.overlayWordText, portraitPhone && { fontSize: 13 }]}>{word}{picked === word ? solved ? ' ✓' : ' ↻' : ''}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.winRating} accessibilityRole="text" accessibilityLabel={`Рейтинг: ${runStars} из 3${runPerfect ? ', золотая звезда за идеальный забег' : ''}`}>
                  <StarMeter value={runStars} total={3} size={28} />
                  {runPerfect && <BadgeIcon symbol="🌟" size={31} />}
                  <BadgeLabel symbol="🪙" style={styles.winRemaining}>{coinsTaken.size}/{level.coins.length}</BadgeLabel>
                </View>
                {runPerfect && !compact && <Text style={styles.winRemaining}>Все монетки и сердечки!</Text>}
                <BigButton
                  label="▶ Дальше"
                  a11y={`Следующее предложение ${nextSentence.text}`}
                  onPress={() => {
                    playSfx('click');
                    router.replace({
                      pathname: '/maze-run',
                      // Вибрацию форвардим, как это делает классический лабиринт:
                      // без неё «Дальше» молча включал вибрацию обратно.
                      params: {
                        id: nextSentence.id,
                        dog: dogEnabled ? '1' : '0',
                        voice: voiceEnabled ? '1' : '0',
                        vibration: params.vibration ?? '1',
                      },
                    });
                  }}
                />
                <View style={styles.actions}>
                  <SecondaryButton label="↻ Ещё раз" a11y="Пройти ещё раз" onPress={startRun} />
                  <SecondaryButton label="🏠 Меню" a11y="Вернуться в меню" onPress={menu} />
                </View>
              </View>
            </ScrollView>
          </View>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
    justifyContent: 'center',
    gap: 4,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: 4,
    borderWidth: 2,
    // Тап-зона «услышать слово» - крупная и ВИДИМАЯ: правило ≥44 px.
    // Ряд sentenceBar выше на эти пиксели (boardAvailH их учитывает).
    minHeight: 44,
  },
  phoneChip: { flexDirection: 'column', gap: 1, paddingHorizontal: 5, minWidth: 48 },
  activeSyllable: { color: APP_THEME.mazeVowelText, textDecorationLine: 'underline' },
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
    fontSize: 18,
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
  banner: {
    alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 92, gap: SIZES.paddingSm, borderRadius: SIZES.radiusLg, overflow: 'hidden',
  },
  worldLabel: {
    color: APP_THEME.lagoonEdge, backgroundColor: APP_THEME.frosted, padding: SIZES.paddingSm,
    borderRadius: SIZES.radiusMd, fontWeight: '900', fontSize: 15,
  },
  magnet: {
    position: 'absolute', backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusRound,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: APP_THEME.accentRose, ...SIZES.shadowSm,
  },
  tally: {
    position: 'absolute', top: 7, left: 7, flexDirection: 'row', alignItems: 'center',
    backgroundColor: APP_THEME.frosted, padding: SIZES.paddingXs, paddingHorizontal: SIZES.paddingSm,
    gap: SIZES.paddingXs, borderRadius: SIZES.radiusRound,
  },
  tallyText: { color: APP_THEME.cocoa, fontWeight: '900', fontSize: 13 },
  boardRow: {
    flex: 1,
    flexDirection: 'row',
    gap: SIZES.paddingSm,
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
  wordFlash: {
    position: 'absolute',
    alignSelf: 'center',
    top: 8,
    paddingHorizontal: SIZES.paddingLg,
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
    ...StyleSheet.absoluteFill,
    backgroundColor: APP_THEME.overlaySoft,
  },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingSm,
  },
  overlayCard: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
    padding: SIZES.paddingLg,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
    gap: SIZES.paddingSm,
  },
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
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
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
  overlayHint: {
    color: APP_THEME.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  overlaySubHint: {
    color: APP_THEME.textMuted,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
  },
  winScroll: { flex: 1 },
  winCard: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
    padding: SIZES.paddingMd,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
    gap: SIZES.paddingSm,
  },
  compactCard: {
    maxWidth: 500,
    gap: SIZES.paddingXs,
    padding: SIZES.paddingSm,
  },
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
    alignItems: 'center',
    gap: SIZES.paddingXs,
  },
  winRemaining: {
    color: APP_THEME.goldTextDark,
    fontWeight: '700',
    fontSize: 13,
  },
});
