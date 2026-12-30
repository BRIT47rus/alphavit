import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { View } from 'react-native';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { SCREEN_STYLES } from '../../utils/sharedStyles';
import { useThemeMode, setThemeMode } from '../../utils/themeMode';
import { useResponsive } from '../../utils/responsive';
import { useReduceMotion } from '../../utils/motion';
import { playVoiceSequence, type VoiceSequenceHandle, type VoiceStep } from '../../utils/voiceSequence';
import { isSoundEnabled, playPemuchkaSound, playSfx, refreshSoundSettings, stopSentenceSound } from '../../utils/sounds';
import { preloadForRoute } from '../../utils/mediaPreloader';
import { whenRouteReady } from '../../utils/routeGate';
import { preloadImageAssets } from '../../utils/imagePrefetch';
import { dismissPetGift } from '../../utils/petRewards';
import { reportLetterAnswer } from '../../utils/letterStats';
import { trainerFinishStep, trainerReportError } from '../../utils/trainer';
import { addStars, incrementBestScore, updateBestScore } from '../../utils/storage';
import type { Puzzle } from '../../data/missingLetterPuzzles';
import { ALBUM_SIZE, puzzleDeck, starReward, starRound, trainerStarRound } from './starRounds';
import StarBoard from './StarBoard.web';
import StarAlbum, { type Panel } from './StarAlbum.web';
import { controlStyle, type Point } from './StarArt.web';

export default function StarGame({ trainerLetter }: { trainerLetter: string | null }) {
  const router = useRouter();
  const r = useResponsive();
  const still = useReduceMotion();
  const night = useThemeMode() === 'night';
  const compact = r.height < 500;
  const control = r.width >= 700 && !compact ? 52 : 44;
  const [box, setBox] = useState({ width: r.width, height: r.height });
  const [page, setPage] = useState<Panel | null>(null);
  const [album, setAlbum] = useState<Puzzle[]>([]);
  const [pack, setPack] = useState(() => {
    if (trainerLetter) return { round: trainerStarRound(trainerLetter), rest: [] };
    const [first, ...rest] = puzzleDeck('classic', []);
    return { round: starRound(first,'classic'), rest };
  });
  const { round, rest } = pack;
  const { puzzle, holes, mode } = round;
  const [origins, setOrigins] = useState<Point[]>([]);
  const step = origins.length;
  const solved = step === holes.length;
  const letter = puzzle.word[holes[Math.min(step, holes.length - 1)]];
  const [hint, setHint] = useState(0);
  const [wrongs, setWrongs] = useState(0);
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [sound, setSound] = useState(isSoundEnabled);
  const picture = useRef<HTMLButtonElement>(null);
  const bulb = useRef<HTMLButtonElement>(null);
  const voice = useRef<VoiceSequenceHandle | null>(null);
  const transition = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wobble = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intro = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelReady = useRef<(() => void) | null>(null);
  const streak = useRef(0);

  useFocusEffect(useCallback(() => {
    if (rest[0]) void preloadImageAssets([rest[0].emoji]);
  }, [rest]));

  const quiet = useCallback(() => {
    cancelReady.current?.();
    cancelReady.current = null;
    if (intro.current) clearTimeout(intro.current);
    voice.current?.cancel();
    voice.current = null;
    stopSentenceSound();
  }, []);
  const say = useCallback((steps: VoiceStep[]) => {
    quiet();
    voice.current = playVoiceSequence(steps);
    return voice.current.totalMs;
  }, [quiet]);

  useFocusEffect(useCallback(() => {
    let active = true;
    preloadForRoute('missing-letter');
    void refreshSoundSettings().then(() => { if (active) setSound(isSoundEnabled()); });
    // Только при входе и после жеста. Переход по «Далее» не повторяет инструкцию.
    const task: VoiceStep[] = [{ kind: 'action', key: 'poteryalasbukva' }];
    if (trainerLetter) task.push({ kind: 'letter', letter: trainerLetter });
    const announce = () => { intro.current = setTimeout(() => say(task), 300); };
    if (trainerLetter) cancelReady.current = whenRouteReady('missing-letter', announce);
    else announce();
    return () => {
      active = false;
      quiet();
      if (transition.current) clearTimeout(transition.current);
      if (wobble.current) clearTimeout(wobble.current);
      transition.current = null;
      setBusy(false);
      setWrong('');
    };
  }, [quiet, say, trainerLetter]));

  useEffect(() => {
    if (still || page || solved || hint || busy) return;
    let animation: Animation | undefined;
    const t = setTimeout(() => {
      animation = bulb.current?.animate?.([{ transform: 'none' }, { transform: 'scale(1.13)' }, { transform: 'none' }],
        { duration: 840, iterations: 3 });
    }, 15000);
    return () => { clearTimeout(t); animation?.cancel(); };
  }, [round, step, still, page, hint, busy, solved]);

  function unlockAfter(ms: number, done?: () => void) {
    setBusy(true);
    transition.current = setTimeout(() => {
      transition.current = null;
      setBusy(false);
      done?.();
    }, ms);
  }
  const next = useCallback((nextMode = mode, reset = false) => {
    // Свайп по картинке тоже вызывает next. В тренажёре нельзя пропустить задание.
    if (transition.current || trainerLetter) return;
    quiet();
    dismissPetGift('missing-letter');
    playSfx('click');
    if (reset) {
      streak.current = 0;
      setAlbum([]);
    }
    const deck = rest.length && mode === nextMode && !reset ? rest
      : puzzleDeck(nextMode, reset ? [] : album, puzzle.word);
    const [first, ...others] = deck;
    setPack({ round: starRound(first, nextMode), rest: others });
    setOrigins([]);
    setHint(0);
    setWrong('');
    setWrongs(0);
    setMessage('');
    setPage(null);
    if (nextMode === 'mystery') say([{ kind: 'word', word: first.word }]);
  }, [album, mode, puzzle.word, quiet, rest, say, trainerLetter]);

  function showHint() {
    if (solved || transition.current) return;
    playSfx('click');
    setHint(h => h + 1);
    setMessage('Потерялась буква ' + letter);
    say([{ kind: 'action', key: 'poteryalasbukva' }, { kind: 'letter', letter }]);
  }

  function pick(value: string, from: Point) {
    if (transition.current || solved || page) return;
    const right = value === letter;
    void reportLetterAnswer(letter, right);
    if (wobble.current) clearTimeout(wobble.current);
    if (!right) {
      if (trainerLetter) trainerReportError();
      streak.current = 0;
      playSfx('wrong');
      setWrong(value);
      wobble.current = setTimeout(() => setWrong(''), 650);
      setWrongs(n => n + 1);
      if (wrongs >= 1) {
        setHint(n => n + 1);
        setMessage('Попробуй ещё, потерялась буква ' + letter);
        say([{ kind: 'action', key: 'poprobuiesherazpoteryalasbikva' }, { kind: 'letter', letter }]);
      } else {
        setMessage('Попробуй ещё');
        say([{ kind: 'action', key: 'netak' }]);
      }
      return;
    }
    setOrigins([...origins, from]);
    setWrong('');
    setWrongs(0);
    setHint(0);
    if (step + 1 < holes.length) {
      playSfx('slide');
      setMessage('Верно, буква ' + letter + '. Найди вторую букву.');
      unlockAfter(Math.max(540, say([{ kind: 'letter', letter }])));
      return;
    }

    const count = album.length + 1;
    const run = ++streak.current;
    const { praise, stars } = starReward(run, count);
    playSfx(stars ? 'star' : 'correct');
    setMessage('Правильно! ' + puzzle.word);
    setAlbum([...album, puzzle]);
    // Оба счётчика хранятся в одной записи. Пишем последовательно.
    void updateBestScore('missingStreak', run, 'max').then(() => incrementBestScore('missingLetters', 1));
    if (stars) void addStars(stars);
    const length = say([{ kind: 'action', key: praise }, { kind: 'word', word: puzzle.word }]);
    unlockAfter(Math.max(1600, length + 180), () => {
      if (trainerLetter) {
        dismissPetGift('missing-letter');
        trainerFinishStep();
        if (router.canGoBack()) router.back();
        else router.replace('/trainer');
        return;
      }
      if (count === ALBUM_SIZE) {
        dismissPetGift('missing-letter');
        setPage('finish');
        say([{ kind: 'action', key: 'uratiugadaldesyatslov' }]);
      }
    });
  }

  const close = useCallback(() => {
    if (page === 'finish') {
      next(mode, true);
      return;
    }
    quiet();
    playSfx('click');
    setPage(null);
  }, [mode, page, quiet, next]);
  const listen = (entry: Puzzle) => {
    playSfx('click');
    say([{ kind: 'word', word: entry.word }]);
  };

  return <View style={{ flex: 1, overflow: 'hidden' }} onLayout={({ nativeEvent: { layout } }) =>
    setBox(b => b.width === layout.width && b.height === layout.height ? b : layout)}>
    <View style={[SCREEN_STYLES.topBar, { height: control + (compact ? 10 : 20), paddingHorizontal: r.width > 700 ? 22 : 10,
      justifyContent: 'space-between' }]}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}><BackButton size={control}/></View>
      <div style={{ display: 'flex', gap: 12 }}>
        <button ref={bulb} type="button" aria-label="Подсказка" disabled={busy || solved} onClick={showHint}
          style={{ ...controlStyle, width: control, height: control, fontSize: control * .53, opacity: solved ? .55 : 1 }}>
          💡
        </button>
        {!trainerLetter && <button type="button" aria-label="Пропустить слово" disabled={busy} onClick={() => next()}
          style={{ ...controlStyle, width: control, height: control }}>
          <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true" fill="currentColor">
            <path d="M5 6q0-2 2-1l12 8q1 1 0 2L7 23q-2 1-2-1Z"/><rect x="20" y="5" width="4" height="18" rx="2"/>
          </svg>
        </button>}
      </div>
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
        {r.width >= 650 && <MusicButton hideOnPhone size={control}/>}
        <button type="button" aria-label={night ? 'Светлая тема' : 'Ночная тема'}
          onClick={() => { playSfx('click'); setThemeMode(night ? 'light' : 'night'); }}
          style={{ ...controlStyle, width: control, height: control, fontSize: control * .52 }}>{night ? '☀️' : '🌙'}</button>
      </View>
    </View>
    <StarBoard round={round} step={step} solved={solved} busy={busy} still={still} night={night}
      hint={hint} wrong={wrong} picture={picture} origins={origins}
      onHint={showHint} onPick={pick} onNext={() => next()} onWord={() => listen(puzzle)}
      onFact={() => { quiet(); void playPemuchkaSound(puzzle.word); }}
      onRepeat={() => {
        playSfx('click');
        say([...holes.map(i => ({ kind: 'letter' as const, letter: puzzle.word[i] })), { kind: 'word', word: puzzle.word }]);
      }}/>
    {!trainerLetter && <StarAlbum album={album} picture={picture} width={box.width} height={box.height}
      mode={mode} page={page} busy={busy} still={still} sound={sound}
      open={panel => { quiet(); dismissPetGift('missing-letter'); playSfx('click'); setPage(panel); }} close={close} listen={listen}
      select={selected => selected === mode ? close() : next(selected)}/>}
    <span aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
      {message}
    </span>
  </View>;
}
