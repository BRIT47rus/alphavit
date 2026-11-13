/**
 * «Пианино» (letter-piano, 2026-11-13) — 8 клавиш с двумя режимами:
 *  • «Слоги» (default) — МА, ПА, БА, ДА, КА, ТА, НА, ЛА; нажатие = нота
 *    + запись слога (mp3 из SYLLABLE_AUDIO).
 *  • «Ноты» — До, Ре, Ми, Фа, Соль, Ля, Си, До; нажатие = только нота,
 *    без голоса.
 *
 * Оба режима — свободная игра: нет заданий, прогресса, побед и наград.
 * При удержании клавиши нота звучит затяжно (startTone/stopTone).
 * При нажатии: диско-вспышка фона цветом клавиши + взлетающий трелист 🎼
 * + радиальный взрыв музыкальных эмодзи.
 *
 * Звук — синтез (startTone) + записи слогов; экран молчит на монтировании
 * (правило «запуск молча»).
 */
import React, { useCallback, useMemo, useRef, useState } from 'react';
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
import { refreshSoundSettings, playSyllableSound, playLetterSound } from '../utils/sounds';
import { startTone, stopAllTones, stopAllSounds, type ToneHandle } from '../utils/audioEngine';
import { hasUserGesture } from '../utils/firstGesture';
import {
  MUSIC_EMOJIS,
  NOTE_KEYS,
  SYLLABLE_KEYS,
  type PianoKeyData,
} from '../data/letterPianoData';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import PianoKey from '../components/letterPiano/PianoKey';
import FloatingNote from '../components/letterPiano/FloatingNote';
import FlyingEmojiBurst from '../components/game/FlyingEmojiBurst';

// ─── Константы геймплея ──────────────────────────────────
/** Минимальная длительность ноты при тапе (мс) — чтобы короткий тап не обрывался резко. */
const MIN_TONE_MS = 100;
/** Максимум взлетающих нот одновременно (пул — не «каша»). */
const MAX_NOTES = 4;
type Mode = 'syllables' | 'notes';

type FloatingNoteItem = { id: number; x: number; y: number; color: string };

type BurstItem = {
  id: number;
  origin: { x: number; y: number };
  emojis: string[];
};

export default function LetterPianoScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();

  const [mode, setMode] = useState<Mode>('syllables');
  const [notes, setNotes] = useState<FloatingNoteItem[]>([]);
  const [bursts, setBursts] = useState<BurstItem[]>([]);
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });

  const notesIdRef = useRef(0);
  const burstIdRef = useRef(0);
  /** Активные sustain-ноты по id клавиши. */
  const toneHandlesRef = useRef(new Map<string, ToneHandle>());
  /** Время нажатия клавиши — для минимальной длительности. */
  const pressStartRef = useRef(new Map<string, number>());
  /** Обёртки клавиш — для measureInWindow (точка взлетающей ноты / burst). */
  const keyNodesRef = useRef(new Map<string, View>());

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
      // 2–3 короткие вспышки: 0.30 → 0.15 → 0.25 → 0.10
      bgOpacity.value = withSequence(
        withTiming(0.3, { duration: 100 }),
        withTiming(0.15, { duration: 200 }),
        withTiming(0.25, { duration: 100 }),
        withTiming(0.1, { duration: 200 }),
      );
    },
    [bgColor, bgOpacity, reduceMotion],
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

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();

      return () => {
        stopAllTones();
        stopAllSounds();
        Speech.stop();
        bgOpacity.value = 0;
      };
    }, [bgOpacity]),
  );

  const activeKeys = useMemo(() => (mode === 'syllables' ? SYLLABLE_KEYS : NOTE_KEYS), [mode]);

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

      // Визуальные эффекты.
      triggerDisco(key.color);
      const node = keyNodesRef.current.get(id);
      if (node) {
        spawnNote(key, node);
        spawnBurst(node);
      }
    },
    [triggerDisco, spawnNote, spawnBurst, reportMissingVoice],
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
    },
    [releaseDisco],
  );

  const switchMode = useCallback(
    (next: Mode) => {
      if (next === mode) return;
      // Гасим все sustain-ноты при смене режима (палец мог остаться на клавише).
      stopAllTones();
      toneHandlesRef.current.clear();
      pressStartRef.current.clear();
      setMode(next);
      announce(next === 'syllables' ? 'Режим: слоги' : 'Режим: ноты');
    },
    [mode, announce],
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

  const keyRows = useMemo(() => {
    const out: PianoKeyData[][] = [];
    for (let i = 0; i < activeKeys.length; i += perRow) {
      out.push(activeKeys.slice(i, i + perRow));
    }
    return out;
  }, [activeKeys, perRow]);

  const modeLabel = mode === 'syllables' ? 'Слоги' : 'Ноты';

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
          <MusicButton />
        </View>

        {/* Переключатель режимов */}
        <View style={[styles.modeRow, { height: modeRowH, paddingHorizontal: paddingH }]}>
          <TouchableOpacity
            style={[
              styles.modeButton,
              {
                minHeight: r.s(40),
                paddingHorizontal: r.s(14),
                borderRadius: r.s(14),
                backgroundColor:
                  mode === 'syllables' ? APP_THEME.accentBlue : APP_THEME.surfaceMuted,
              },
            ]}
            onPress={() => switchMode('syllables')}
            accessibilityRole="button"
            accessibilityLabel="Режим слоги"
            accessibilityState={{ selected: mode === 'syllables' }}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Text
              style={[
                styles.modeText,
                {
                  fontSize: r.s(r.isSmall ? 13 : 15),
                  color: mode === 'syllables' ? APP_THEME.textOnAccent : APP_THEME.textSecondary,
                },
              ]}
            >
              🎵 Слоги
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.modeButton,
              {
                minHeight: r.s(40),
                paddingHorizontal: r.s(14),
                borderRadius: r.s(14),
                backgroundColor:
                  mode === 'notes' ? APP_THEME.accentViolet : APP_THEME.surfaceMuted,
              },
            ]}
            onPress={() => switchMode('notes')}
            accessibilityRole="button"
            accessibilityLabel="Режим ноты"
            accessibilityState={{ selected: mode === 'notes' }}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Text
              style={[
                styles.modeText,
                {
                  fontSize: r.s(r.isSmall ? 13 : 15),
                  color: mode === 'notes' ? APP_THEME.textOnAccent : APP_THEME.textSecondary,
                },
              ]}
            >
              🎼 Ноты
            </Text>
          </TouchableOpacity>
        </View>

        {/* Клавиатура */}
        <View style={styles.keyboardArea}>
          {keyRows.map((row, ri) => (
            <View
              key={ri}
              style={[styles.keyboardRow, { gap: keyGap, marginBottom: ri < keyRows.length - 1 ? rowGap : 0 }]}
            >
              {row.map((data, ci) => {
                const id = `${mode}-${ri * perRow + ci}`;
                const label = data.kind === 'syllable' ? data.syllable : data.note;
                const a11yNote = data.note;
                const accessibilityLabel =
                  data.kind === 'syllable'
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

  keyboardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },

  srLive: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
});
