import { petWin } from '../utils/petRewards';
/**
 * «Пианино» (letter-piano, 2026-11-13) - 8 клавиш, два режима:
 *  • «Слоги» (default) - 8 случайных слогов из пула SYLLABLE_POOL (43 слога);
 *    каждое переключение в режим (и тап по активной вкладке) - новая восьмёрка.
 *    Нажатие = нота + запись слога (mp3 из SYLLABLE_AUDIO).
 *  • «Ноты» - До, Ре, Ми, Фа, Соль, Ля, Си, До; нажатие = только нота.
 *
 * Режим «Мелодия» удалён 2026-11-13 (решение владельца - свобода без заданий:
 * падающие ноты, pauseMusic/resumeMusic и «Молодец!»/⭐ больше не нужны).
 *
 * Во всех режимах - свободная нота: удержание = sustain (startTone/stopTone).
 * В «Слоги»/«Ноты» при удержании вверху по центру «танцует» большой
 * полупрозрачный слог/нота (FloatingSyllable), при отпускании уходит к клавише.
 * При нажатии: диско-вспышка фона цветом клавиши + 🎼 + взрыв эмодзи.
 *
 * Звук - синтез (startTone) + записи слогов; экран молчит на монтировании
 * (правило «запуск молчи», гейт hasUserGesture).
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
import {
  refreshSoundSettings,
  playSyllableSound,
  stopSyllableSound,
  playLetterSound,
} from '../utils/sounds';
import { startTone, stopAllTones, stopAllSounds, type ToneHandle } from '../utils/audioEngine';
import { hasUserGesture } from '../utils/firstGesture';
import {
  MUSIC_EMOJIS,
  NOTE_KEYS,
  pickRandomSyllableKeys,
  type PianoKeyData,
} from '../data/letterPianoData';
import ScreenBackground from '../components/ScreenBackground';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import { adaptiveRsySize, BANNER_SAFE_GAP } from '../utils/rsyLayout';
import { isYandexPlatform } from '../utils/yandex';
import { useSubscriptionActive } from '../utils/subscription';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import PianoKey from '../components/letterPiano/PianoKey';
import FloatingNote from '../components/letterPiano/FloatingNote';
import FloatingSyllable from '../components/letterPiano/FloatingSyllable';
import FlyingEmojiBurst from '../components/game/FlyingEmojiBurst';

// ─── Константы геймплея ──────────────────────────────────
/** Минимальная длительность ноты при тапе (мс) - чтобы короткий тап не обрывался резко. */
const MIN_TONE_MS = 100;
/** Максимум взлетающих нот одновременно (пул - не «каша»). */
const MAX_NOTES = 4;

type Mode = 'syllables' | 'notes';

type FloatingNoteItem = { id: number; x: number; y: number; color: string };

type BurstItem = {
  id: number;
  origin: { x: number; y: number };
  emojis: string[];
};

type HeldKey = {
  id: string;
  press: number;
  label: string;
  color: string;
  anchor: { x: number; y: number };
  released: boolean;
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

  const notesIdRef = useRef(0);
  const burstIdRef = useRef(0);
  const pressSequence = useRef(0);
  /** Активные sustain-ноты по id клавиши. */
  const toneHandlesRef = useRef(new Map<string, ToneHandle>());
  /** Время нажатия клавиши - для минимальной длительности. */
  const pressStartRef = useRef(new Map<string, number>());
  /** Обёртки клавиш - для measureInWindow (точка взлетающей ноты / burst / глифа). */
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

  /** Короткий веер над клавишей. На быстрых повторах оставляем только последний. */
  const spawnBurst = useCallback(
    (node: View) => {
      if (reduceMotion) return;
      node.measureInWindow((x, y, w, h) => {
        if (w === 0 && h === 0) return;
        const id = ++burstIdRef.current;
        const origin = { x: x + w / 2, y: y + h * 0.15 };
        const count = 3;
        const emojis: string[] = [];
        for (let i = 0; i < count; i++) {
          emojis.push(MUSIC_EMOJIS[Math.floor(Math.random() * MUSIC_EMOJIS.length)]);
        }
        setBursts([{ id, origin, emojis }]);
      });
    },
    [reduceMotion],
  );

  const removeBurst = useCallback((id: number) => {
    setBursts((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // Считаем завершённые нажатия. Звук и его длительность от этого не зависят.
  const playedKeys = useRef(new Set<string>());
  const countSyllable = useCallback((syllable: string) => {
    playedKeys.current.add(syllable);
    if (playedKeys.current.size === 3) {
      petWin('letter-piano');
      playedKeys.current.clear();
    }
  }, []);

  /** Начать звук и эффекты при нажатии клавиши. */
  const handlePressIn = useCallback(
    (key: PianoKeyData, id: string) => {
      const press = ++pressSequence.current;
      // Старый тон на этой клавише (быстрый повторный тап) - остановить.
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

      // В режиме «Слоги» - ещё и mp3 слога (один раз на нажатие).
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
        // Большой полупрозрачный глиф над клавишей (sustain).
        node.measureInWindow((x, y, w, h) => {
          if (w === 0 && h === 0) return;
          if (!pressStartRef.current.has(id) || press !== pressSequence.current) return;
          setHeldKey({
            id,
            press,
            label: key.kind === 'syllable' ? key.syllable : key.note,
            color: key.color,
            anchor: { x: x + w / 2, y: y + h },
            released: false,
          });
        });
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
        // Релиз короткого тапа не должен снять новую ноту с той же клавиши.
        if (toneHandlesRef.current.get(id) !== handle) return;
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

  const removeHeldKey = useCallback((press: number) => {
    setHeldKey((prev) => (prev?.press === press ? null : prev));
  }, []);

  const resetKeyboard = useCallback(() => {
    ++pressSequence.current;
    stopAllTones();
    stopSyllableSound();
    toneHandlesRef.current.clear();
    pressStartRef.current.clear();
    setHeldKey(null);
    setNotes([]);
    setBursts([]);
    bgOpacity.value = 0;
  }, [bgOpacity]);

  // ─── Режимы ──────────────────────────────────────────────
  const switchMode = useCallback(
    (next: Mode) => {
      // Гасим все sustain-ноты при любом переключении (палец мог остаться).
      resetKeyboard();

      if (next === mode) {
        // Тап по активной вкладке «Слоги» - новая восьмёрка слогов.
        if (next === 'syllables') {
          setSyllableKeys(pickRandomSyllableKeys(8));
          announce('Новые слоги');
        }
        return;
      }

      setMode(next);
      announce(next === 'syllables' ? 'Режим: слоги' : 'Режим: ноты');
    },
    [mode, announce, resetKeyboard],
  );

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();

      return () => {
        resetKeyboard();
        stopAllSounds();
        Speech.stop();
      };
    }, [resetKeyboard]),
  );

  // ─── Адаптив ─────────────────────────────────────────────
  const paddingH = r.padding;
  const topBarPadTop = r.s(r.isSmall || r.isMobilePhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const modeRowH = Math.max(48, r.s(46));
  const isWide = r.width >= r.height;
  const keyGap = r.s(6);
  const rowGap = r.s(10);
  const availW = r.width - paddingH * 2;
  const subscriptionActive = useSubscriptionActive();
  // РСЯ-полоса снизу на планшетах и десктопе вне Яндекс Игр (телефоны - без неё).
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsySize = adaptiveRsySize(r);
  const rsyAreaH = desktopRsy ? BANNER_SAFE_GAP + rsySize.height : 0;
  const availH = r.height - topBarH - modeRowH - rsyAreaH - r.s(12);

  // 8 клавиш: ландшафт - один ряд (66 px на 568×320), портрет - 2×4
  const perRow = isWide ? 8 : 4;
  const keyW = Math.floor((availW - keyGap * (perRow - 1)) / perRow);
  const rows = isWide ? 1 : 2;
  const keyHMax = Math.floor((availH - rowGap * (rows - 1)) / rows);
  // Резина (2026-12-04): на высоких окнах клавиши растут до s(230) -
  // раньше кап s(180) оставлял пустоту на больших экранах.
  const keyH = Math.max(90, Math.min(keyHMax, r.height >= 900 ? r.s(230) : r.s(180)));
  const labelSize = Math.max(24, Math.floor(Math.min(keyW * 0.55, keyH * 0.38)));
  const noteSize = Math.max(22, Math.round(r.width / 24));

  // Глиф удержания: 80–120 px (клампится на малых экранах)
  const glyphSize = Math.max(80, Math.min(120, r.s(96)));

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

  const modeLabel = mode === 'syllables' ? 'Слоги' : 'Ноты';
  // Старт глифа удержания - вверху по центру: под шапкой и переключателем
  // режимов (решение владельца 2026-11-13: раньше появлялся у клавиши,
  // наполовину ниже клавиатуры). При отпускании улетает к своей клавише.
  const glyphOrigin = useMemo(
    () => ({ x: r.width / 2, y: topBarH + modeRowH + SIZES.paddingSm }),
    [r.width, topBarH, modeRowH],
  );

  return (
    <ScreenBackground preset="letterPiano">
      <SafeAreaView style={styles.safeArea}>
        {/* Диско-фон - за всем контентом */}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.discoLayer, discoStyle]}
        />

        {/* Шапка */}
        <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH }]}>
          <BackButton />
          <Text style={[styles.topTitle, { fontSize: r.s(r.isSmall ? 15 : 20) }]}>
            Пианино · {modeLabel}
          </Text>
          <MusicButton hideOnPhone />
        </View>

        {/* Переключатель режимов */}
        <View style={[styles.modeRow, { height: modeRowH, paddingHorizontal: paddingH }]}>
          {(
            [
              { id: 'syllables', icon: '🎵', label: 'Слоги', accent: APP_THEME.accentBlue },
              { id: 'notes', icon: '🎼', label: 'Ноты', accent: APP_THEME.accentViolet },
            ] as const
          ).map((m) => {
            const selected = mode === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[
                  styles.modeButton,
                  {
                    minHeight: Math.max(44, r.s(40)),
                    paddingHorizontal: r.s(r.isSmall ? 10 : 14),
                    borderRadius: SIZES.radiusMd,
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
          {mode === 'syllables' && (
            <TouchableOpacity
              onPress={() => switchMode('syllables')}
              accessibilityRole="button"
              accessibilityLabel="Другие слоги"
              style={[styles.modeButton, { width: 44, height: 44, backgroundColor: APP_THEME.surface, borderRadius: SIZES.radiusRound }]}
            >
              <Text style={{ fontSize: 22 }}>🔀</Text>
            </TouchableOpacity>
          )}
        </View>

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
                      index={ri * perRow + ci}
                      key={label}
                      data={data}
                      width={keyW}
                      height={keyH}
                      labelSize={labelSize}
                      reduceMotion={reduceMotion}
                      onPress={data.kind === 'syllable' ? () => countSyllable(data.syllable) : undefined}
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

        {/* Большой полупрозрачный глиф удержания - верх-центр (Слоги/Ноты) */}
        {heldKey && (
          <FloatingSyllable
            key={heldKey.press}
            label={heldKey.label}
            color={heldKey.color}
            origin={glyphOrigin}
            anchor={heldKey.anchor}
            size={glyphSize}
            reduceMotion={reduceMotion}
            visible={!heldKey.released}
            onDone={() => removeHeldKey(heldKey.press)}
          />
        )}

        {/* Взлетающие ноты (пул ≤ MAX_NOTES; reduceMotion - не рендерим) */}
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

        {/* Радиальные взрывы эмодзи (reduceMotion - не рендерим) */}
        {!reduceMotion &&
          bursts.map((b) => (
            <FlyingEmojiBurst
              key={b.id}
              emojis={b.emojis}
              origin={b.origin}
              bounds={{ width: r.width, height: r.height }}
              size={r.s(r.isSmall ? 18 : 24)}
              flightMs={760}
              onDone={() => removeBurst(b.id)}
            />
          ))}

        {desktopRsy && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: BANNER_SAFE_GAP }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        <View style={styles.srLive} aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  rsyArea: { alignItems: 'center', justifyContent: 'center' },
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
