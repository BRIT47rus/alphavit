/**
 * «Пианино» (letter-piano, 2026-11-13) — 8 клавиш, три режима:
 *  • «Слоги» (default) — 8 случайных слогов из пула SYLLABLE_POOL (43 слога);
 *    каждое переключение в режим (и тап по активной вкладке) — новая восьмёрка.
 *    Нажатие = нота + запись слога (mp3 из SYLLABLE_AUDIO).
 *  • «Ноты» — До, Ре, Ми, Фа, Соль, Ля, Си, До; нажатие = только нота.
 *  • «Мелодия» — фоновая музыка на паузе (pauseMusic/resumeMusic), MusicButton
 *    выключен; сверху падают ноты-подсказки (2.5 с, окно ±300 мс), ведущие
 *    к клавишам. 3 мелодии: «Каравай», «Два весёлых гуся», «Гамма».
 *    ≥ 80% попаданий → «Молодец!» + ⭐ + конфетти, иначе «Попробуй ещё».
 *
 * Во всех режимах — свободная нота: удержание = sustain (startTone/stopTone).
 * В «Слоги»/«Ноты» при удержании над клавишей «танцует» большой
 * полупрозрачный слог/нота (FloatingSyllable), при отпускании уходит к клавише.
 * При нажатии: диско-вспышка фона цветом клавиши + 🎼 + взрыв эмодзи.
 *
 * Звук — синтез (startTone) + записи слогов; экран молчит на монтировании
 * (правило «запуск молчи», гейт hasUserGesture).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { Speech } from '../utils/speech';
import {
  refreshSoundSettings,
  playSyllableSound,
  playLetterSound,
  playSfx,
} from '../utils/sounds';
import { startTone, stopAllTones, stopAllSounds, type ToneHandle } from '../utils/audioEngine';
import { pauseMusic, resumeMusic } from '../utils/musicPlayer';
import { playVoiceSequence } from '../utils/voiceSequence';
import { hasUserGesture } from '../utils/firstGesture';
import {
  MELODIES,
  MUSIC_EMOJIS,
  NOTE_KEYS,
  PIANO_KEY_COLORS,
  PIANO_NOTES,
  pickRandomSyllableKeys,
  type PianoKeyData,
} from '../data/letterPianoData';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import PianoKey from '../components/letterPiano/PianoKey';
import FloatingNote from '../components/letterPiano/FloatingNote';
import FloatingSyllable from '../components/letterPiano/FloatingSyllable';
import FallingNote from '../components/letterPiano/FallingNote';
import FlyingEmojiBurst from '../components/game/FlyingEmojiBurst';
import Confetti from '../components/study/Confetti';
import CelebrateIcon from '../components/CelebrateIcon';

// ─── Константы геймплея ──────────────────────────────────
/** Минимальная длительность ноты при тапе (мс) — чтобы короткий тап не обрывался резко. */
const MIN_TONE_MS = 100;
/** Максимум взлетающих нот одновременно (пул — не «каша»). */
const MAX_NOTES = 4;
/** Падение ноты-подсказки до линии удара (мс). */
const FALL_DURATION_MS = 2500;
/** Интервал между нотами мелодии (мс). */
const NOTE_INTERVAL_MS = 1500;
/** Окно попадания ±мс вокруг hitTime. */
const HIT_WINDOW_MS = 300;
/** Доля попаданий для «Молодец!» + ⭐. */
const SUCCESS_RATIO = 0.8;

type Mode = 'syllables' | 'notes' | 'melody';

type FloatingNoteItem = { id: number; x: number; y: number; color: string };

type BurstItem = {
  id: number;
  origin: { x: number; y: number };
  emojis: string[];
};

type HeldKey = {
  id: string;
  label: string;
  color: string;
  anchor: { x: number; y: number };
  released: boolean;
};

type MelodyNoteItem = {
  id: number;
  /** Позиция в последовательности мелодии. */
  position: number;
  /** Индекс в PIANO_NOTES (0–7). */
  noteIndex: number;
  note: string;
  color: string;
  spawnAt: number;
  hitTime: number;
  state: 'falling' | 'hit' | 'missed';
  /** Заполняется при спавне (measure клавиши). */
  centerX?: number;
  hitLineY?: number;
};

export default function LetterPianoScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  const [mode, setMode] = useState<Mode>('syllables');
  const [syllableKeys, setSyllableKeys] = useState(() => pickRandomSyllableKeys(8));
  const [notes, setNotes] = useState<FloatingNoteItem[]>([]);
  const [bursts, setBursts] = useState<BurstItem[]>([]);
  const [heldKey, setHeldKey] = useState<HeldKey | null>(null);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });

  // Мелодия
  const [currentMelodyIndex, setCurrentMelodyIndex] = useState(0);
  const [melodyNotes, setMelodyNotes] = useState<MelodyNoteItem[]>([]);
  const [visibleMelodyIds, setVisibleMelodyIds] = useState<number[]>([]);
  const [melodyResult, setMelodyResult] = useState<'win' | 'lose' | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);

  const notesIdRef = useRef(0);
  const burstIdRef = useRef(0);
  /** Активные sustain-ноты по id клавиши. */
  const toneHandlesRef = useRef(new Map<string, ToneHandle>());
  /** Время нажатия клавиши — для минимальной длительности. */
  const pressStartRef = useRef(new Map<string, number>());
  /** Обёртки клавиш — для measureInWindow (точка взлетающей ноты / burst / глифа). */
  const keyNodesRef = useRef(new Map<string, View>());
  /** Был ли хоть раз включён режим «Мелодия» (cleanup: resumeMusic). */
  const melodyActiveRef = useRef(false);

  // Мелодия — refs
  const melodyNoteIdRef = useRef(0);
  const melodyTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const melodyNotesRef = useRef<MelodyNoteItem[]>([]);
  const melodyCursorRef = useRef(0);
  const selectedMelodyRef = useRef(0);

  useEffect(() => {
    selectedMelodyRef.current = currentMelodyIndex;
  }, [currentMelodyIndex]);

  const { width: winW, height: winH, s: scaleS } = r;

  const announce = useCallback((text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  const reportMissingVoice = useCallback((kind: 'syllable' | 'letter', key: string) => {
    if (__DEV__) console.warn(`[letter-piano] нет mp3: ${kind}/${key}`);
  }, []);

  // Диско-фон: цвет + opacity shared values.
  const bgColor = useSharedValue(APP_THEME.accentBlue);
  const bgOpacity = useSharedValue(0);

  const triggerDisco = useCallback(
    (color: string) => {
      if (reduceMotion) {
        bgColor.value = color;
        bgOpacity.value = 0.1;
        return;
      }
      bgColor.value = color;
      // 2–3 короткие вспышки: 0.30 → 0.15 → 0.25 → 0.10 (в «Мелодия» мягче —
      // падающие ноты главнее, см. мягкость ниже)
      bgOpacity.value = withSequence(
        withTiming(mode === 'melody' ? 0.2 : 0.3, { duration: 100 }),
        withTiming(0.15, { duration: 200 }),
        withTiming(mode === 'melody' ? 0.2 : 0.25, { duration: 100 }),
        withTiming(0.1, { duration: 200 }),
      );
    },
    [bgColor, bgOpacity, reduceMotion, mode],
  );

  const releaseDisco = useCallback(() => {
    bgOpacity.value = withTiming(0, { duration: 150 });
  }, [bgOpacity]);

  const discoStyle = useAnimatedStyle(() => {
    return {
      backgroundColor: bgColor.value,
      opacity: bgOpacity.value,
    };
  });

  // ─── Мелодия: запуск / остановка / попадания ─────────────
  const checkMelodyEnd = useCallback(() => {
    const all = melodyNotesRef.current;
    if (all.length === 0 || melodyCursorRef.current < all.length) return;
    const hit = all.filter((m) => m.state === 'hit').length;
    const win = hit / all.length >= SUCCESS_RATIO;
    setMelodyResult(win ? 'win' : 'lose');
    if (win) {
      setConfettiTrigger((n) => n + 1);
      playVoiceSequence([{ kind: 'action', key: 'molodec', fallback: 'Молодец!' }]);
    } else {
      playVoiceSequence([{ kind: 'tts', text: 'Попробуй ещё' }]);
    }
  }, []);

  const startMelody = useCallback(
    (index: number) => {
      melodyTimersRef.current.forEach(clearTimeout);
      melodyTimersRef.current = [];
      const melody = MELODIES[index] ?? MELODIES[0]!;
      const now = Date.now();
      melodyCursorRef.current = 0;
      setMelodyResult(null);

      const fallingSize = Math.max(36, Math.min(56, scaleS(44)));
      const built: MelodyNoteItem[] = melody.notes.map((noteIndex, i) => {
        const spawnAt = now + i * NOTE_INTERVAL_MS;
        return {
          id: ++melodyNoteIdRef.current,
          position: i,
          noteIndex,
          note: PIANO_NOTES[noteIndex]!.note,
          color: PIANO_KEY_COLORS[noteIndex]!,
          spawnAt,
          hitTime: spawnAt + FALL_DURATION_MS,
          state: 'falling',
        };
      });
      melodyNotesRef.current = built;
      setMelodyNotes(built);
      setVisibleMelodyIds([]);

      // Спавн каждой ноты по расписанию: measure клавиши → FallingNote.
      built.forEach((n) => {
        const delay = Math.max(0, n.spawnAt - Date.now());
        const t = setTimeout(() => {
          const node = keyNodesRef.current.get(`note-${n.noteIndex}`);
          const fallbackCenter = winW / 2;
          const fallbackHitLine = winH / 2 - fallingSize / 2;
          if (node) {
            node.measureInWindow((x, y, w, h) => {
              const ok = !(w === 0 && h === 0);
              const centerX = ok ? x + w / 2 : fallbackCenter;
              const hitLineY = ok ? y - fallingSize / 2 : fallbackHitLine;
              melodyNotesRef.current = melodyNotesRef.current.map((m) =>
                m.id === n.id ? { ...m, centerX, hitLineY } : m,
              );
              setMelodyNotes(melodyNotesRef.current);
              setVisibleMelodyIds((prev) => [...prev, n.id]);
            });
          } else {
            melodyNotesRef.current = melodyNotesRef.current.map((m) =>
              m.id === n.id ? { ...m, centerX: fallbackCenter, hitLineY: fallbackHitLine } : m,
            );
            setMelodyNotes(melodyNotesRef.current);
            setVisibleMelodyIds((prev) => [...prev, n.id]);
          }
        }, delay);
        melodyTimersRef.current.push(t);
      });
    },
    [winW, winH, scaleS],
  );

  const stopMelody = useCallback(() => {
    melodyTimersRef.current.forEach(clearTimeout);
    melodyTimersRef.current = [];
    melodyNotesRef.current = [];
    melodyCursorRef.current = 0;
    setMelodyNotes([]);
    setVisibleMelodyIds([]);
    setMelodyResult(null);
  }, []);

  /** Нажатие клавиши в «Мелодия»: попадание в окно ±300 мс — засчитать. */  const handleMelodyPress = useCallback((key: PianoKeyData) => {
    const cursor = melodyCursorRef.current;
    const all = melodyNotesRef.current;
    if (cursor >= all.length) return;
    const target = all[cursor]!;
    if (target.state !== 'falling') return;
    if (key.note !== target.note) return; // не та клавиша — не наказываем
    const now = Date.now();
    if (Math.abs(now - target.hitTime) > HIT_WINDOW_MS) return; // мимо окна — не наказываем
    melodyCursorRef.current += 1;
    melodyNotesRef.current = all.map((m) => (m.id === target.id ? { ...m, state: 'hit' } : m));
    setMelodyNotes(melodyNotesRef.current);
    playSfx('correct');
    checkMelodyEnd();
  }, [checkMelodyEnd]);

  /** Окно попадания закрылось, нота не сыграна — «мимо» (без наказания). */
  const markNoteMissed = useCallback(
    (id: number) => {
      const all = melodyNotesRef.current;
      const target = all.find((m) => m.id === id);
      if (!target || target.state !== 'falling') return;
      if (target.position !== melodyCursorRef.current) return;
      melodyCursorRef.current += 1;
      melodyNotesRef.current = all.map((m) => (m.id === id ? { ...m, state: 'missed' } : m));
      setMelodyNotes(melodyNotesRef.current);
      checkMelodyEnd();
    },
    [checkMelodyEnd],
  );

  const handleNextMelody = useCallback(() => {
    const next = (selectedMelodyRef.current + 1) % MELODIES.length;
    selectedMelodyRef.current = next;
    setCurrentMelodyIndex(next);
    startMelody(next);
  }, [startMelody]);

  // ─── Эффекты нажатий (общие) ─────────────────────────────
  /** Взлетающая нота из центра верха клавиши. */
  const spawnNote = useCallback(
    (key: PianoKeyData, node: View) => {
      if (reduceMotion) return;
      node.measureInWindow((x, y, w, h) => {
        if (w === 0 && h === 0) return;
        const id = ++notesIdRef.current;
        setNotes((prev) => {
          const next = [...prev, { id, x: x + w / 2, y, color: key.color }];
          return next.length > MAX_NOTES ? next.slice(next.length - MAX_NOTES) : next;
        });
      });
    },
    [reduceMotion],
  );

  const removeNote = useCallback((id: number) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  /** Радиальный взрыв музыкальных эмодзи из центра клавиши. */
  const spawnBurst = useCallback(
    (node: View) => {
      if (reduceMotion) return;
      node.measureInWindow((x, y, w, h) => {
        if (w === 0 && h === 0) return;
        const id = ++burstIdRef.current;
        const origin = { x: x + w / 2, y: y + h / 2 };
        // 4–6 эмодзи случайным выбором (с повторениями допустимы)
        const count = 4 + Math.floor(Math.random() * 3);
        const emojis: string[] = [];
        for (let i = 0; i < count; i++) {
          emojis.push(MUSIC_EMOJIS[Math.floor(Math.random() * MUSIC_EMOJIS.length)]);
        }
        setBursts((prev) => [...prev, { id, origin, emojis }]);
      });
    },
    [reduceMotion],
  );

  const removeBurst = useCallback((id: number) => {
    setBursts((prev) => prev.filter((b) => b.id !== id));
  }, []);

  /** Начать звук и эффекты при нажатии клавиши. */
  const handlePressIn = useCallback(
    (key: PianoKeyData, id: string) => {
      // Старый тон на этой клавише (быстрый повторный тап) — остановить.
      const old = toneHandlesRef.current.get(id);
      if (old) {
        old.stop();
        toneHandlesRef.current.delete(id);
      }

      // Запускаем новую затяжную ноту.
      const handle = startTone(key.frequency, { type: 'triangle', volume: 0.2 });
      if (handle) {
        toneHandlesRef.current.set(id, handle);
      }
      pressStartRef.current.set(id, Date.now());

      if (mode === 'melody') {
        handleMelodyPress(key);
      } else {
        // В режиме «Слоги» — ещё и mp3 слога (один раз на нажатие).
        if (key.kind === 'syllable' && hasUserGesture()) {
          void playSyllableSound(key.syllable).then((played) => {
            if (!played) {
              // Fallback на гласную 'А', если слога нет (на всякий случай).
              void playLetterSound('А').then((p) => {
                if (!p) reportMissingVoice('syllable', key.syllable);
              });
            }
          });
        }

        // Визуальные эффекты (в «Мелодия» — только диско: там падают ноты).
        triggerDisco(key.color);
        const node = keyNodesRef.current.get(id);
        if (node) {
          spawnNote(key, node);
          spawnBurst(node);
          // Большой полупрозрачный глиф над клавишей (sustain).
          node.measureInWindow((x, y, w, h) => {
            if (w === 0 && h === 0) return;
            if (!pressStartRef.current.has(id)) return; // отпустили до measure
            setHeldKey((prev) => {
              const next: HeldKey = {
                id,
                label: key.kind === 'syllable' ? key.syllable : key.note,
                color: key.color,
                anchor: { x: x + w / 2, y: y + h },
                released: false,
              };
              return next;
            });
          });
        }
      }
    },
    [mode, handleMelodyPress, triggerDisco, spawnNote, spawnBurst, reportMissingVoice],
  );

  /** Отпустить клавишу: плавный релиз ноты, минимум 100 мс. */
  const handlePressOut = useCallback(
    (id: string) => {
      releaseDisco();
      const start = pressStartRef.current.get(id);
      const handle = toneHandlesRef.current.get(id);
      const stopNow = () => {
        handle?.stop();
        toneHandlesRef.current.delete(id);
      };

      if (handle && start !== undefined) {
        const elapsed = Date.now() - start;
        if (elapsed < MIN_TONE_MS) {
          setTimeout(stopNow, MIN_TONE_MS - elapsed);
        } else {
          stopNow();
        }
      } else {
        stopNow();
      }
      pressStartRef.current.delete(id);

      // Глиф уходит к клавише (если он от этой клавиши).
      setHeldKey((prev) => (prev && prev.id === id && !prev.released ? { ...prev, released: true } : prev));
    },
    [releaseDisco],
  );

  const removeHeldKey = useCallback((id: string) => {
    setHeldKey((prev) => (prev && prev.id === id ? null : prev));
  }, []);

  // ─── Режимы ──────────────────────────────────────────────
  const switchMode = useCallback(
    (next: Mode) => {
      // Гасим все sustain-ноты при любом переключении (палец мог остаться).
      stopAllTones();
      toneHandlesRef.current.clear();
      pressStartRef.current.clear();
      setHeldKey(null);

      if (next === mode) {
        // Тап по активной вкладке: «Слоги» — перемешать, «Мелодия» — заново.
        if (next === 'syllables') {
          setSyllableKeys(pickRandomSyllableKeys(8));
          announce('Новые слоги');
        } else if (next === 'melody') {
          startMelody(selectedMelodyRef.current);
          announce('Мелодия заново');
        }
        return;
      }

      const wasMelody = mode === 'melody';
      if (wasMelody && next !== 'melody') {
        stopMelody();
        resumeMusic();
        melodyActiveRef.current = false;
      } else if (!wasMelody && next === 'melody') {
        pauseMusic();
        melodyActiveRef.current = true;
      }
      setMode(next);
      announce(
        next === 'syllables' ? 'Режим: слоги' : next === 'notes' ? 'Режим: ноты' : 'Режим: мелодия',
      );
      if (next === 'melody') {
        startMelody(selectedMelodyRef.current);
      }
    },
    [mode, announce, startMelody, stopMelody],
  );

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();

      return () => {
        stopAllTones();
        stopAllSounds();
        Speech.stop();
        stopMelody();
        if (melodyActiveRef.current) {
          resumeMusic();
          melodyActiveRef.current = false;
        }
        bgOpacity.value = 0;
      };
    }, [bgOpacity, stopMelody]),
  );

  // ─── Адаптив ─────────────────────────────────────────────
  const paddingH = r.padding;
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const modeRowH = r.s(46);
  const isWide = r.width >= r.height;
  const keyGap = r.s(6);
  const rowGap = r.s(10);
  const availW = r.width - paddingH * 2;
  const availH = r.height - topBarH - modeRowH - r.s(12);

  // 8 клавиш: ландшафт — один ряд (66 px на 568×320), портрет — 2×4
  const perRow = isWide ? 8 : 4;
  const keyW = Math.floor((availW - keyGap * (perRow - 1)) / perRow);
  const rows = isWide ? 1 : 2;
  const keyHMax = Math.floor((availH - rowGap * (rows - 1)) / rows);
  const keyH = Math.max(90, Math.min(keyHMax, r.s(180)));
  const labelSize = Math.max(24, Math.floor(Math.min(keyW * 0.55, keyH * 0.38)));
  const noteSize = Math.max(22, Math.round(r.width / 24));

  // Глиф удержания: 80–120 px (клампится на малых экранах)
  const glyphSize = Math.max(80, Math.min(120, r.s(96)));
  // Падающая нота: 36–56 px
  const fallingSize = Math.max(36, Math.min(56, r.s(44)));

  const activeKeys = useMemo(
    () => (mode === 'syllables' ? syllableKeys : NOTE_KEYS),
    [mode, syllableKeys],
  );

  const keyRows = useMemo(() => {
    const out: PianoKeyData[][] = [];
    for (let i = 0; i < activeKeys.length; i += perRow) {
      out.push(activeKeys.slice(i, i + perRow));
    }
    return out;
  }, [activeKeys, perRow]);

  const modeLabel = mode === 'syllables' ? 'Слоги' : mode === 'notes' ? 'Ноты' : 'Мелодия';
  const melody = MELODIES[currentMelodyIndex] ?? MELODIES[0]!;
  const melodyPlayed = melodyNotes.filter((m) => m.state !== 'falling').length;
  const musicBtnSize = r.s(r.isSmall ? 44 : 48);

  return (
    <ScreenBackground preset="letterPiano">
      <SafeAreaView style={styles.safeArea}>
        {/* Диско-фон — за всем контентом */}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.discoLayer, discoStyle]}
        />

        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />
          <Text style={[styles.topTitle, { fontSize: r.s(r.isSmall ? 15 : 20) }]}>
            Пианино · {modeLabel}
          </Text>
          {mode === 'melody' ? (
            <View
              style={[
                styles.musicDisabled,
                { width: musicBtnSize, height: musicBtnSize },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Музыка недоступна в режиме мелодия"
              accessibilityState={{ disabled: true }}
            >
              <Text style={{ fontSize: musicBtnSize * 0.45 }}>🔇</Text>
            </View>
          ) : (
            <MusicButton />
          )}
        </View>

        {/* Переключатель режимов */}
        <View style={[styles.modeRow, { height: modeRowH, paddingHorizontal: paddingH }]}>
          {(
            [
              { id: 'syllables', icon: '🎵', label: 'Слоги', accent: APP_THEME.accentBlue },
              { id: 'notes', icon: '🎼', label: 'Ноты', accent: APP_THEME.accentViolet },
              { id: 'melody', icon: '🎶', label: 'Мелодия', accent: APP_THEME.accentGreen },
            ] as const
          ).map((m) => {
            const selected = mode === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[
                  styles.modeButton,
                  {
                    minHeight: r.s(40),
                    paddingHorizontal: r.s(r.isSmall ? 10 : 14),
                    borderRadius: r.s(14),
                    backgroundColor: selected ? m.accent : APP_THEME.surfaceMuted,
                  },
                ]}
                onPress={() => switchMode(m.id)}
                accessibilityRole="button"
                accessibilityLabel={`Режим ${m.label}`}
                accessibilityState={{ selected }}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              >
                <Text
                  style={[
                    styles.modeText,
                    {
                      fontSize: r.s(r.isSmall ? 13 : 15),
                      color: selected ? APP_THEME.textOnAccent : APP_THEME.textSecondary,
                    },
                  ]}
                >
                  {m.icon} {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Название мелодии и прогресс (только в «Мелодия») */}
        {mode === 'melody' && (
          <View style={[styles.melodyInfo, { paddingHorizontal: paddingH }]} pointerEvents="none">
            <Text style={[styles.melodyInfoText, { fontSize: r.s(r.isSmall ? 13 : 16) }]}>
              🎶 {melody.title} · нота {Math.min(melodyPlayed + 1, melody.notes.length)} из{' '}
              {melody.notes.length}
            </Text>
          </View>
        )}

        {/* Клавиатура */}
        <View style={styles.keyboardArea}>
          {keyRows.map((row, ri) => (
            <View
              key={ri}
              style={[styles.keyboardRow, { gap: keyGap, marginBottom: ri < keyRows.length - 1 ? rowGap : 0 }]}
            >
              {row.map((data, ci) => {
                const id =
                  mode === 'syllables' ? `syllable-${ri * perRow + ci}` : `note-${ri * perRow + ci}`;
                const label = data.kind === 'syllable' ? data.syllable : data.note;
                const a11yNote = data.note;
                const accessibilityLabel =
                  mode === 'melody'
                    ? `Нота ${label}`
                    : data.kind === 'syllable'
                      ? `Слог ${label}, нота ${a11yNote}`
                      : `Нота ${label}`;
                return (
                  <View
                    key={id}
                    ref={(node) => {
                      if (node) keyNodesRef.current.set(id, node);
                      else keyNodesRef.current.delete(id);
                    }}
                  >
                    <PianoKey
                      data={data}
                      width={keyW}
                      height={keyH}
                      labelSize={labelSize}
                      reduceMotion={reduceMotion}
                      onPressIn={() => handlePressIn(data, id)}
                      onPressOut={() => handlePressOut(id)}
                      accessibilityLabel={accessibilityLabel}
                    />
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {/* Падающие ноты «Мелодии» (reduceMotion — статичны у линии удара) */}
        {mode === 'melody' &&
          visibleMelodyIds.map((id) => {
            const n = melodyNotes.find((m) => m.id === id);
            if (!n || n.centerX === undefined || n.hitLineY === undefined) return null;
            return (
              <FallingNote
                key={n.id}
                label={n.note}
                color={n.color}
                size={fallingSize}
                centerX={n.centerX}
                startY={-fallingSize}
                hitLineY={n.hitLineY}
                durationMs={FALL_DURATION_MS}
                hitTime={n.hitTime}
                reduceMotion={reduceMotion}
                state={n.state}
                onWindowClosed={() => markNoteMissed(n.id)}
              />
            );
          })}

        {/* Большой полупрозрачный глиф удержания (Слоги/Ноты) */}
        {mode !== 'melody' && heldKey && (
          <FloatingSyllable
            key={heldKey.id}
            label={heldKey.label}
            color={heldKey.color}
            anchor={heldKey.anchor}
            size={glyphSize}
            reduceMotion={reduceMotion}
            visible={!heldKey.released}
            onDone={() => removeHeldKey(heldKey.id)}
          />
        )}

        {/* Взлетающие ноты (пул ≤ MAX_NOTES; reduceMotion — не рендерим) */}
        {!reduceMotion &&
          notes.map((n) => (
            <FloatingNote
              key={n.id}
              x={n.x}
              y={n.y}
              color={n.color}
              size={noteSize}
              onDone={() => removeNote(n.id)}
            />
          ))}

        {/* Радиальные взрывы эмодзи (reduceMotion — не рендерим) */}
        {!reduceMotion &&
          bursts.map((b) => (
            <FlyingEmojiBurst
              key={b.id}
              emojis={b.emojis}
              origin={b.origin}
              bounds={{ width: r.width, height: r.height }}
              size={r.s(r.isSmall ? 22 : 28)}
              onDone={() => removeBurst(b.id)}
            />
          ))}

        {/* Итог мелодии: «Молодец!» + ⭐ + конфетти / «Попробуй ещё» */}
        {melodyResult && (
          <View style={[StyleSheet.absoluteFill, styles.resultLayer]} pointerEvents="auto">
            <View style={[styles.resultCard, { borderRadius: r.s(24), padding: r.s(20) }]}>
              <CelebrateIcon
                kind="star"
                size={r.s(r.isSmall ? 64 : 88)}
                reduceMotion={reduceMotion}
                animate={reduceMotion ? 'none' : 'pop'}
              />
              <Text style={[styles.resultTitle, { fontSize: r.s(r.isSmall ? 20 : 28) }]}>
                {melodyResult === 'win' ? 'Молодец!' : 'Попробуй ещё'}
              </Text>
              <TouchableOpacity
                style={[
                  styles.nextButton,
                  {
                    minHeight: r.s(48),
                    paddingHorizontal: r.s(28),
                    borderRadius: r.s(16),
                  },
                ]}
                onPress={handleNextMelody}
                accessibilityRole="button"
                accessibilityLabel="Далее, следующая мелодия"
              >
                <Text style={[styles.nextButtonText, { fontSize: r.s(r.isSmall ? 16 : 20) }]}>
                  Далее ▶
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Конфетти (reduceMotion — внутри не играет) */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />

        <View style={styles.srLive} aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  discoLayer: {
    zIndex: -1,
  },
  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
    gap: SIZES.paddingSm,
  },
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  musicDisabled: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    marginLeft: 6,
    opacity: 0.4,
    borderRadius: SIZES.radiusRound,
    ...SIZES.shadowSm,
  },

  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
  },
  modeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  modeText: {
    fontWeight: 'bold',
  },

  melodyInfo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  melodyInfoText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  keyboardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },

  resultLayer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
    elevation: 50,
  },
  resultCard: {
    alignItems: 'center',
    gap: SIZES.paddingSm,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowLg,
  },
  resultTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  nextButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
  nextButtonText: {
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
