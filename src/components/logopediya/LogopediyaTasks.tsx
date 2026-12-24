/**
 * Задания мини-игры «Тренажёр. Задания по буквам» (2026-12-22, web-only RU).
 * Перенос онлайн-заданий витрины «Рабочие листы по буквам»:
 * характеристика звука, «есть ли звук», обводка картинки, найди букву,
 * место звука, твёрдый/мягкий, обводка буквы, звукобуквенный анализ,
 * слоги, поезд слогов, лабиринт, чтение слов, составление слов, самооценка.
 * Каждое задание — самостоятельный блок «одно на экране»: проверяет ответ,
 * мягко подсказывает при ошибке и зовёт onComplete, когда всё выполнено.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import {
  LOGOPEDIYA_RASKRASKI,
  type LogopediyaColor,
  type LogopediyaHard,
  type LogopediyaLetter,
} from '../../data/logopediyaBukvy';
import type { Responsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { DEEP_LETTER_COLORS, LETTER_COLORS } from '../../utils/studyColors';
import { playSfx } from '../../utils/sounds';
import { playVoiceSequence } from '../../utils/voiceSequence';
import {
  LOGO_FILL,
  ShakeWrapper,
  StatusLine,
  WordPicture,
  sayLetter,
  saySyllable,
  sayWord,
} from './LogopediyaShared';
import TracePad from './TracePad';
import { logopediyaSyllableCount, logopediyaSyllables } from '../../utils/logopediya';

export type TaskProps = {
  b: LogopediyaLetter;
  r: Responsive;
  reduceMotion: boolean;
  done: boolean;
  onComplete: () => void;
};

const TEXT = APP_THEME.textPrimary;
const TEXT2 = APP_THEME.textSecondary;

export function colorInWord(b: LogopediyaLetter, word: string): LogopediyaColor {
  if (b.kind === 'vowel') return 'red';
  if (b.hardness === 'hard') return 'blue';
  if (b.hardness === 'soft') return 'green';
  const w = word.toLowerCase();
  const pos = w.indexOf(b.letter.toLowerCase());
  const next = w[pos + 1] || '';
  return next && 'еёиюяь'.includes(next) ? 'green' : 'blue';
}

function useOnce(done: boolean, onComplete: () => void) {
  const ref = useRef(false);
  useEffect(() => {
    if (done) ref.current = true;
  }, [done]);
  return useCallback(() => {
    if (ref.current) return;
    ref.current = true;
    onComplete();
  }, [onComplete]);
}

function addShake(map: Record<string, number>, key: string): Record<string, number> {
  return { ...map, [key]: (map[key] || 0) + 1 };
}

/** Внутренняя ширина карточки задания (карточка max 760, padding 12/18, рамка 3). */
function taskInnerWidth(r: Responsive): number {
  const maxW = Math.min(r.width - 2 * r.padding, 760);
  return Math.max(180, maxW - 2 * (r.width < 720 ? 12 : 18) - 6);
}

/* ── 1. Характеристика звука ───────────────────────────────────────────── */
export function CharTask({ b }: { b: LogopediyaLetter }) {
  const deep = DEEP_LETTER_COLORS[b.letter] ?? APP_THEME.textPrimary;
  return (
    <View style={styles.stack}>
      <View style={styles.charTop}>
        <Text style={[styles.charBig, { color: deep }]} accessibilityLabel={`Буква ${b.letter}`}>
          {b.letter}
          {b.letter.toLowerCase()}
        </Text>
        <Text style={styles.charNote}>{b.charNote}</Text>
      </View>
      {b.charRows.map((row) => (
        <Pressable
          key={row.word}
          onPress={() => sayWord(row.word)}
          style={({ pressed }) => [styles.charRow, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel={`Послушать слово ${row.word}`}
        >
          <WordPicture word={row.word} size={56} />
          <View style={styles.charRowBody}>
            <Text style={styles.charWord}>{row.word.toUpperCase()}</Text>
            <Text style={styles.charMeta}>
              {row.bell} {row.sound} · {row.tags.join(' · ')}
            </Text>
          </View>
          <View style={[styles.dot, { backgroundColor: LOGO_FILL[row.color] }]} />
        </Pressable>
      ))}
    </View>
  );
}

/* ── 2. Есть ли звук в слове ───────────────────────────────────────────── */
export function PresenceTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const compact = r.width < 720;
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const complete = useOnce(done, onComplete);
  const totalHas = b.soundWords.filter((x) => x.has).length;
  const unitLabel = b.unit === 'letter' ? `буква ${b.letter}` : `звук ${b.soundLabel}`;

  const mark = (word: string, has: boolean) => {
    if (done || marked[word]) return;
    if (!has) {
      setShakes((s) => addShake(s, word));
      playSfx('wrong');
      setTone('try');
      setStatus(`В слове «${word}» нет этого звука. Попробуй другое слово.`);
      return;
    }
    const next = { ...marked, [word]: true };
    setMarked(next);
    playSfx('correct');
    const doneHas = b.soundWords.filter((x) => x.has && next[x.word]).length;
    if (doneHas >= totalHas) {
      setTone('win');
      setStatus('Молодец! Все слова с нужным звуком найдены.');
      complete();
    } else {
      setTone('ok');
      setStatus(`Верно! В слове «${word}» есть ${unitLabel}.`);
    }
  };

  const picSize = compact ? 56 : 92;
  return (
    <View style={styles.stack}>
      <View style={styles.wrapRow}>
        {b.soundWords.map((it) => {
          const color = colorInWord(b, it.word);
          const on = !!marked[it.word];
          return (
            <ShakeWrapper
              key={it.word}
              trigger={shakes[it.word] || 0}
              reduceMotion={reduceMotion}
              style={[styles.presCard, { width: compact ? '30%' : 180 }]}
            >
              <WordPicture word={it.word} size={picSize} onPress={() => sayWord(it.word)} />
              <Pressable
                onPress={() => mark(it.word, it.has)}
                disabled={done || on}
                style={[
                  styles.circleBtn,
                  {
                    borderColor: LOGO_FILL[color],
                    backgroundColor: on ? LOGO_FILL[color] : APP_THEME.surface,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Раскрасить кружок: слово ${it.word}`}
                accessibilityState={{ selected: on, disabled: done || on }}
              >
                {on ? <Text style={styles.circleCheck}>✓</Text> : null}
              </Pressable>
            </ShakeWrapper>
          );
        })}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 3. Обведи и раскрась (карточка-задание) ────────────────────────────── */
export function TracePicTask({ b, r }: { b: LogopediyaLetter; r: Responsive }) {
  const compact = r.width < 720;
  const size = compact ? Math.min(220, taskInnerWidth(r) - 24) : 240;
  const rask = b.raskraskiId ? LOGOPEDIYA_RASKRASKI[b.raskraskiId] : null;
  return (
    <View style={styles.stack}>
      <View style={styles.tracePicWrap}>
        <Pressable
          onPress={() => sayWord(b.keyword)}
          style={({ pressed }) => [styles.tracePicBox, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={`Послушать слово ${b.keyword}`}
        >
          {rask ? (
            <Image
              source={rask}
              style={{ width: size, height: size }}
              contentFit="contain"
              transition={150}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <WordPicture word={b.keyword} size={size} />
          )}
        </Pressable>
        <Text style={[styles.tracePicWord, { color: DEEP_LETTER_COLORS[b.letter] ?? TEXT }]}>
          {b.keyword.toUpperCase()}
        </Text>
        <Pressable
          onPress={() => sayWord(b.keyword)}
          style={({ pressed }) => [styles.outlineBtn, pressed && { opacity: 0.75 }]}
          accessibilityRole="button"
          accessibilityLabel={`Послушать слово ${b.keyword}`}
        >
          <Text style={styles.outlineBtnText}>🔊 Послушать слово</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ── 4. Найди и обведи все буквы ───────────────────────────────────────── */
export function FindTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const gap = r.width < 380 ? 5 : 8;
  const gridW = Math.min(taskInnerWidth(r), 440);
  const cell = Math.max(44, Math.floor((gridW - gap * 4) / 5));
  const total = b.grid.filter((ch) => ch === b.letter).length;
  const [found, setFound] = useState<Record<number, boolean>>({});
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const complete = useOnce(done, onComplete);
  const deep = DEEP_LETTER_COLORS[b.letter] ?? APP_THEME.accentBlue;

  const tap = (idx: number) => {
    if (done || found[idx]) return;
    const ch = b.grid[idx];
    if (ch === b.letter) {
      const next = { ...found, [idx]: true };
      setFound(next);
      playSfx('correct');
      const count = Object.keys(next).length;
      if (count >= total) {
        setTone('win');
        setStatus(`Молодец! Все буквы ${b.letter} найдены.`);
        complete();
      } else {
        setTone('ok');
        setStatus(`Найдено ${count} из ${total}.`);
      }
    } else {
      setShakes((s) => addShake(s, String(idx)));
      playSfx('wrong');
      setTone('try');
      setStatus(`Это буква ${ch}. Ищем только букву ${b.letter}.`);
    }
  };

  return (
    <View style={styles.stack}>
      <View style={[styles.findWrap, { width: cell * 5 + gap * 4, alignSelf: 'center' }]}>
        {b.grid.map((ch, idx) => {
          const on = !!found[idx];
          return (
            <ShakeWrapper
              key={`${idx}-${ch}`}
              trigger={shakes[String(idx)] || 0}
              reduceMotion={reduceMotion}
            >
              <Pressable
                onPress={() => {
                  tap(idx);
                  if (ch === b.letter && !on) sayLetter(ch);
                }}
                disabled={done || on}
                style={[
                  styles.findCell,
                  {
                    width: cell,
                    height: cell,
                    borderRadius: r.s(12),
                    margin: gap / 2,
                    borderColor: on ? deep : APP_THEME.borderWarm,
                    backgroundColor: on ? LETTER_COLORS[b.letter] ?? APP_THEME.surfaceLight : APP_THEME.surface,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Буква ${ch}`}
                accessibilityState={{ selected: on }}
              >
                <Text
                  style={[
                    styles.findCellText,
                    { fontSize: Math.round(cell * 0.48), color: TEXT },
                    on && { fontWeight: '900' },
                  ]}
                >
                  {ch}
                </Text>
              </Pressable>
            </ShakeWrapper>
          );
        })}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 5. Место звука в слове ────────────────────────────────────────────── */
const POS_BOXES: { pos: 'begin' | 'mid' | 'end'; label: string; name: string }[] = [
  { pos: 'begin', label: 'начало', name: 'в начале' },
  { pos: 'mid', label: 'середина', name: 'в середине' },
  { pos: 'end', label: 'конец', name: 'в конце' },
];

export function PositionTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const compact = r.width < 720;
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [tries, setTries] = useState<Record<string, number>>({});
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const [hint, setHint] = useState<{ word: string; pos: string } | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const complete = useOnce(done, onComplete);
  useEffect(() => () => {
    if (hintTimer.current) clearTimeout(hintTimer.current);
  }, []);

  const pick = (word: string, want: 'begin' | 'mid' | 'end', pos: 'begin' | 'mid' | 'end') => {
    if (done || solved[word]) return;
    const box = POS_BOXES.find((x) => x.pos === pos)!;
    if (pos === want) {
      const next = { ...solved, [word]: true };
      setSolved(next);
      setHint(null);
      playSfx('correct');
      setStatus(`Верно! В слове «${word}» звук ${box.name} слова.`);
      setTone('ok');
      if (Object.keys(next).length >= b.positionWords.length) {
        setTone('win');
        setStatus('Молодец! Место звука определено во всех словах.');
        complete();
      }
    } else {
      const t = (tries[word] || 0) + 1;
      setTries((prev) => ({ ...prev, [word]: t }));
      setShakes((s) => addShake(s, `${word}-${pos}`));
      playSfx('wrong');
      setTone('try');
      setStatus('Пока не то место. Послушай слово ещё раз и выбери квадратик.');
      if (t >= 2) {
        setHint({ word, pos: want });
        if (hintTimer.current) clearTimeout(hintTimer.current);
        hintTimer.current = setTimeout(() => setHint(null), 1800);
      }
    }
  };

  return (
    <View style={styles.stack}>
      <View style={[styles.wrapRow, compact ? { flexDirection: 'column', alignItems: 'stretch' } : null]}>
        {b.positionWords.map((it) => {
          const isSolved = !!solved[it.word];
          const fillColor = LOGO_FILL[colorInWord(b, it.word)];
          return (
            <View
              key={it.word}
              style={[
                styles.posCard,
                compact
                  ? { width: '100%', flexDirection: 'row', alignItems: 'center' }
                  : { width: 176, flexDirection: 'column', alignItems: 'center' },
              ]}
            >
              <View style={compact ? styles.posLeft : null}>
                <WordPicture
                  word={it.word}
                  size={compact ? 50 : 68}
                  onPress={() => sayWord(it.word)}
                />
                {compact ? (
                  <Text style={styles.posWord} numberOfLines={2}>
                    {it.word.toUpperCase()}
                  </Text>
                ) : null}
              </View>
              <View style={styles.posBoxesRow}>
                {POS_BOXES.map((box) => {
                  const right = box.pos === it.pos;
                  const active = isSolved && right;
                  const hinted = hint && hint.word === it.word && hint.pos === box.pos;
                  return (
                    <ShakeWrapper
                      key={box.pos}
                      trigger={shakes[`${it.word}-${box.pos}`] || 0}
                      reduceMotion={reduceMotion}
                    >
                      <Pressable
                        onPress={() => pick(it.word, it.pos, box.pos)}
                        disabled={done || isSolved}
                        style={[
                          styles.posBox,
                          {
                            borderColor: active
                              ? fillColor
                              : hinted
                                ? APP_THEME.accentGold
                                : APP_THEME.borderWarm,
                            backgroundColor: active ? fillColor : APP_THEME.surface,
                            opacity: isSolved && !active ? 0.35 : 1,
                          },
                          hinted && { borderWidth: 3 },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`${box.label} слова ${it.word}`}
                        accessibilityState={{ disabled: done || isSolved, selected: active }}
                      >
                        <Text style={[styles.posBoxText, active && { color: APP_THEME.textOnAccent }]}>
                          {active ? '✓' : box.pos === 'begin' ? '◧' : box.pos === 'mid' ? '▣' : '◨'}
                        </Text>
                      </Pressable>
                    </ShakeWrapper>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
      {!compact && <Text style={styles.legend}>Квадратики слева направо: начало · середина · конец</Text>}
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 6. Твёрдый или мягкий ─────────────────────────────────────────────── */
export function HardSoftTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const compact = r.width < 720;
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const complete = useOnce(done, onComplete);
  const items = b.hardSoft ?? [];

  const pick = (word: string, want: LogopediyaHard, choice: LogopediyaHard) => {
    if (done || solved[word]) return;
    if (choice === want) {
      const next = { ...solved, [word]: true };
      setSolved(next);
      playSfx('correct');
      setTone('ok');
      setStatus(`Верно: в слове «${word}» звук ${want === 'hard' ? 'твёрдый' : 'мягкий'}.`);
      if (Object.keys(next).length >= items.length) {
        setTone('win');
        setStatus('Молодец! Твёрдые и мягкие звуки различены.');
        complete();
      }
    } else {
      setShakes((s) => addShake(s, `${word}-${choice}`));
      playSfx('wrong');
      setTone('try');
      setStatus('Послушай слово ещё раз: звук твёрдый или мягкий?');
    }
  };

  return (
    <View style={styles.stack}>
      <View style={styles.wrapRow}>
        {items.map((it) => {
          const isSolved = !!solved[it.word];
          return (
            <View
              key={it.word}
              style={[
                styles.hsCard,
                { width: compact ? '47%' : 170 },
                isSolved && { borderColor: LOGO_FILL[it.hard === 'hard' ? 'blue' : 'green'] },
              ]}
            >
              <WordPicture
                word={it.word}
                size={compact ? 54 : 68}
                onPress={() => sayWord(it.word)}
              />
              <Text style={styles.hsWord} numberOfLines={1}>
                {it.word.toUpperCase()}
              </Text>
              <View style={styles.hsBtns}>
                {(['hard', 'soft'] as LogopediyaHard[]).map((choice) => {
                  const active = isSolved && choice === it.hard;
                  const bg = choice === 'hard' ? APP_THEME.accentBlue : APP_THEME.accentGreen;
                  return (
                    <ShakeWrapper
                      key={choice}
                      trigger={shakes[`${it.word}-${choice}`] || 0}
                      reduceMotion={reduceMotion}
                    >
                      <Pressable
                        onPress={() => pick(it.word, it.hard, choice)}
                        disabled={done || isSolved}
                        style={[
                          styles.hsBtn,
                          {
                            borderColor: active ? bg : APP_THEME.borderWarm,
                            backgroundColor: active ? bg : APP_THEME.surface,
                            opacity: isSolved && !active ? 0.35 : 1,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={
                          choice === 'hard'
                            ? `Т — твёрдый звук, слово ${it.word}`
                            : `М — мягкий звук, слово ${it.word}`
                        }
                        accessibilityState={{ selected: active, disabled: done || isSolved }}
                      >
                        <Text
                          style={[
                            styles.hsBtnLetter,
                            active && { color: APP_THEME.textOnAccent },
                          ]}
                        >
                          {choice === 'hard' ? 'Т' : 'М'}
                        </Text>
                        <Text
                          style={[
                            styles.hsBtnLabel,
                            active && { color: APP_THEME.textOnAccent },
                          ]}
                        >
                          {choice === 'hard' ? 'твёрдый' : 'мягкий'}
                        </Text>
                      </Pressable>
                    </ShakeWrapper>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 7. Обведи букву ───────────────────────────────────────────────────── */
export function TraceTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const [traced, setTraced] = useState<{ upper?: boolean; lower?: boolean }>({});
  const [active, setActive] = useState<'upper' | 'lower' | null>(null);
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win'>('');
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const complete = useOnce(done, onComplete);
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  const deep = DEEP_LETTER_COLORS[b.letter] ?? APP_THEME.accentBlue;
  const pastel = LETTER_COLORS[b.letter] ?? APP_THEME.surfaceLight;
  const compact = r.width < 720;

  const onPadDone = (kind: 'upper' | 'lower') => {
    const next = { ...traced, [kind]: true };
    setTraced(next);
    const count = (next.upper ? 1 : 0) + (next.lower ? 1 : 0);
    playVoiceSequence(
      [
        { kind: 'action', key: 'ura' },
        { kind: 'action', key: 'bukva' },
        { kind: 'letter', letter: kind === 'upper' ? b.letter : b.letter.toLowerCase() },
        { kind: 'action', key: 'logopediya-bukvy-obvedena' },
      ],
      { gapMs: 120 },
    );
    if (count >= 2) {
      setTone('win');
      setStatus('Молодец! Обе буквы обведены.');
      complete();
    } else {
      setTone('ok');
      setStatus(`Обведено ${count} из 2. Теперь вторая буква.`);
    }
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setActive(null), 1200);
  };

  const card = (kind: 'upper' | 'lower', label: string) => {
    const on = !!traced[kind];
    const ch = kind === 'upper' ? b.letter : b.letter.toLowerCase();
    return (
      <Pressable
        onPress={() => {
          if (done || on) return;
          playSfx('click');
          setActive(kind);
        }}
        disabled={done || on}
        style={({ pressed }) => [
          styles.traceCard,
          {
            width: compact ? '47%' : 190,
            minHeight: compact ? 128 : 160,
            borderColor: on ? deep : APP_THEME.borderWarm,
            backgroundColor: on ? pastel : APP_THEME.surface,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Обвести букву ${ch}: ${label}`}
        accessibilityState={{ disabled: done || on }}
      >
        <Text style={[styles.traceGhost, { color: deep }]} aria-hidden>
          {ch}
        </Text>
        <Text style={styles.traceKind}>{label}</Text>
        <Text style={styles.traceCta}>{on ? '✓ Обведено' : '✏️ Обвести'}</Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.stack}>
      <View style={[styles.wrapRow, { justifyContent: 'center' }]}>
        {card('upper', 'заглавная')}
        {card('lower', 'строчная')}
      </View>
      <StatusLine text={status} tone={tone} />
      {active ? (
        <TracePad
          letter={active === 'upper' ? b.letter : b.letter.toLowerCase()}
          brushColor={deep}
          reduceMotion={reduceMotion}
          onDone={() => onPadDone(active)}
          onClose={() => setActive(null)}
        />
      ) : null}
    </View>
  );
}

/* ── 8. Звукобуквенный анализ ──────────────────────────────────────────── */
const PALETTE: { key: 'vowel' | 'hard' | 'soft'; label: string; color: LogopediyaColor; fill: string }[] = [
  { key: 'vowel', label: 'гласный', color: 'red', fill: LOGO_FILL.red },
  { key: 'hard', label: 'твёрдый согласный', color: 'blue', fill: LOGO_FILL.blue },
  { key: 'soft', label: 'мягкий согласный', color: 'green', fill: LOGO_FILL.green },
];

export function AnalysisTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const compact = r.width < 720;
  const [selected, setSelected] = useState<'vowel' | 'hard' | 'soft' | ''>('');
  const [filled, setFilled] = useState<Record<string, Record<number, boolean>>>({});
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const complete = useOnce(done, onComplete);
  const totalCells = b.analysisWords.reduce((sum, w) => sum + w.scheme.length, 0);

  const tapCell = (word: string, idx: number, want: 'vowel' | 'hard' | 'soft') => {
    if (done || filled[word]?.[idx]) return;
    const key = `${word}-${idx}`;
    if (!selected) {
      setShakes((s) => addShake(s, key));
      setTone('try');
      setStatus('Сначала выбери цвет: гласный, твёрдый согласный или мягкий согласный.');
      return;
    }
    if (selected === want) {
      const nextForWord = { ...(filled[word] || {}), [idx]: true };
      const nextAll = { ...filled, [word]: nextForWord };
      setFilled(nextAll);
      playSfx('correct');
      const count = Object.values(nextAll).reduce((sum, cells) => sum + Object.keys(cells).length, 0);
      if (count >= totalCells) {
        setTone('win');
        setStatus('Молодец! Звукобуквенный анализ выполнен.');
        complete();
      } else {
        setTone('ok');
        setStatus(`Верно! Раскрашено звуков: ${count} из ${totalCells}.`);
      }
    } else {
      setShakes((s) => addShake(s, key));
      playSfx('wrong');
      setTone('try');
      setStatus('Не подходит. Подсказка: гласные — красным, твёрдые согласные — синим, мягкие — зелёным.');
    }
  };

  const cellSize = compact ? 42 : 46;
  return (
    <View style={styles.stack}>
      <View style={styles.palette}>
        {PALETTE.map((p) => {
          const on = selected === p.key;
          return (
            <Pressable
              key={p.key}
              onPress={() => {
                playSfx('click');
                setSelected(p.key);
                setTone(prev => (prev === 'try' ? prev : ''));
                setStatus('Цвет выбран. Теперь нажимай на клетки со звуками этого вида.');
              }}
              style={[
                styles.paletteBtn,
                { borderColor: on ? p.fill : APP_THEME.borderWarm },
                on && { backgroundColor: APP_THEME.surfaceLight },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Цвет: ${p.label}`}
              accessibilityState={{ selected: on }}
            >
              <View style={[styles.dot, { backgroundColor: p.fill }]} />
              <Text style={styles.paletteText}>{p.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.wrapRow, compact ? { flexDirection: 'column', alignItems: 'stretch' } : null]}>
        {b.analysisWords.map((it) => {
          const wordFilled = filled[it.word] || {};
          return (
            <View
              key={it.word}
              style={[styles.anCard, compact ? { width: '100%' } : { flex: 1, minWidth: 250 }]}
            >
              <WordPicture
                word={it.word}
                size={compact ? 56 : 68}
                onPress={() => sayWord(it.word)}
              />
              <Text style={styles.anWord}>{it.word.toUpperCase()}</Text>
              <View style={styles.anCells}>
                {it.word.split('').map((ch, idx) => {
                  const isFilled = !!wordFilled[idx];
                  const want = it.scheme[idx];
                  const fill = LOGO_FILL[want === 'vowel' ? 'red' : want === 'hard' ? 'blue' : 'green'];
                  return (
                    <ShakeWrapper
                      key={idx}
                      trigger={shakes[`${it.word}-${idx}`] || 0}
                      reduceMotion={reduceMotion}
                    >
                      <Pressable
                        onPress={() => tapCell(it.word, idx, want)}
                        disabled={done || isFilled}
                        style={[
                          styles.anCell,
                          {
                            width: cellSize,
                            height: cellSize,
                            borderColor: isFilled ? fill : APP_THEME.borderWarm,
                            backgroundColor: isFilled ? fill : APP_THEME.surface,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Буква ${ch.toUpperCase()}: выбрать цвет звука`}
                        accessibilityState={{ selected: isFilled, disabled: done || isFilled }}
                      >
                        <Text
                          style={[
                            styles.anCellText,
                            { fontSize: Math.round(cellSize * 0.48) },
                            isFilled ? { color: APP_THEME.textOnAccent } : null,
                          ]}
                        >
                          {ch.toUpperCase()}
                        </Text>
                      </Pressable>
                    </ShakeWrapper>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 9. Прочитай слоги ─────────────────────────────────────────────────── */
export function SyllablesTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const [read, setRead] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win'>('');
  const complete = useOnce(done, onComplete);
  const pastel = LETTER_COLORS[b.letter] ?? APP_THEME.surfaceLight;
  const deep = DEEP_LETTER_COLORS[b.letter] ?? APP_THEME.accentBlue;
  void reduceMotion;

  const tap = (syl: string) => {
    saySyllable(syl.toLowerCase());
    if (done || read[syl]) return;
    const next = { ...read, [syl]: true };
    setRead(next);
    playSfx('correct');
    const count = Object.keys(next).length;
    if (count >= b.syllables.length) {
      setTone('win');
      setStatus('Молодец! Все слоги прочитаны.');
      complete();
    } else {
      setTone('ok');
      setStatus(`Прочитано ${count} из ${b.syllables.length}.`);
    }
  };

  return (
    <View style={styles.stack}>
      <View style={styles.wrapRow}>
        {b.syllables.map((syl) => {
          const on = !!read[syl];
          return (
            <Pressable
              key={syl}
              onPress={() => tap(syl)}
              style={({ pressed }) => [
                styles.sylChip,
                {
                  borderColor: on ? deep : APP_THEME.borderWarm,
                  backgroundColor: on ? pastel : APP_THEME.surface,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Прочитать слог ${syl.toLowerCase()}`}
              accessibilityState={{ selected: on }}
            >
              <Text style={styles.sylChipText}>{syl}</Text>
            </Pressable>
          );
        })}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 10. Сосчитай слоги — поезд ────────────────────────────────────────── */
export function TrainTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const compact = r.width < 640;
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [wagons, setWagons] = useState<number[]>([]);
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const complete = useOnce(done, onComplete);
  const deep = DEEP_LETTER_COLORS[b.letter] ?? APP_THEME.accentBlue;
  const pastel = LETTER_COLORS[b.letter] ?? APP_THEME.surfaceLight;
  const total = b.trainWords.length;

  const pick = (word: string, count: number, n: number) => {
    if (done || solved[word]) return;
    if (n === count) {
      const next = { ...solved, [word]: true };
      setSolved(next);
      setWagons((w) => [...w, n]);
      playSfx('correct');
      if (Object.keys(next).length >= total) {
        setTone('win');
        setStatus('Молодец! Поезд готов, все вагончики на месте.');
        complete();
      } else {
        setTone('ok');
        setStatus(`Верно! Вагончик с ${n} ${n === 1 ? 'слогом' : 'слогами'} прицеплен.`);
      }
    } else {
      setShakes((s) => addShake(s, `${word}-${n}`));
      playSfx('wrong');
      setTone('try');
      setStatus(`Хлопни ещё раз на каждый слог: «${word}» — сколько хлопков?`);
    }
  };

  return (
    <View style={styles.stack}>
      <View style={[styles.wrapRow, compact ? { flexDirection: 'column', alignItems: 'stretch' } : null]}>
        {b.trainWords.map((word) => {
          const count = logopediyaSyllableCount(word);
          const isSolved = !!solved[word];
          return (
            <View
              key={word}
              style={[
                styles.trainCard,
                compact
                  ? { width: '100%', flexDirection: 'row', alignItems: 'center' }
                  : { width: 188, flexDirection: 'column', alignItems: 'center' },
                isSolved && { borderColor: deep, backgroundColor: pastel },
              ]}
            >
              <WordPicture
                word={word}
                size={compact ? 48 : 60}
                onPress={() => sayWord(word)}
              />
              <View style={compact ? styles.trainCardBody : styles.trainCardBodyCol}>
                <Text style={styles.trainWord}>{word.toUpperCase()}</Text>
                <View style={styles.trainBtns}>
                  {[1, 2, 3].map((n) => {
                    const active = isSolved && n === count;
                    return (
                      <ShakeWrapper
                        key={n}
                        trigger={shakes[`${word}-${n}`] || 0}
                        reduceMotion={reduceMotion}
                      >
                        <Pressable
                          onPress={() => pick(word, count, n)}
                          disabled={done || isSolved}
                          style={[
                            styles.trainBtn,
                            {
                              borderColor: active ? deep : APP_THEME.borderWarm,
                              backgroundColor: active ? deep : APP_THEME.surface,
                              opacity: isSolved && !active ? 0.35 : 1,
                            },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`${n} ${n === 1 ? 'слог' : 'слога'}, слово ${word}`}
                          accessibilityState={{ selected: active, disabled: done || isSolved }}
                        >
                          <Text
                            style={[
                              styles.trainBtnText,
                              active && { color: APP_THEME.textOnAccent },
                            ]}
                          >
                            {n}
                          </Text>
                        </Pressable>
                      </ShakeWrapper>
                    );
                  })}
                </View>
              </View>
            </View>
          );
        })}
      </View>
      <View style={styles.trackRow} accessibilityLabel="Поезд с вагончиками">
        <Text style={styles.loco}>🚂</Text>
        {wagons.map((n, i) => (
          <View
            key={i}
            style={[styles.wagon, { backgroundColor: pastel, borderColor: deep }]}
          >
            <Text style={styles.wagonText}>🚃 {n}</Text>
          </View>
        ))}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 11. Пройди лабиринт пальцем ───────────────────────────────────────── */
const MAZE_COLS = 5;
const MAZE_ROWS = 4;

export function MazeTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const cell = Math.max(44, Math.min(76, Math.floor(taskInnerWidth(r) / 5)));
  const [trail, setTrail] = useState<number[]>([0]);
  const [won, setWon] = useState(false);
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [shakeKey, setShakeKey] = useState(0);
  const trailRef = useRef<number[]>([0]);
  const wonRef = useRef(false);
  const complete = useOnce(done, onComplete);
  const gridRef = useRef<View>(null);
  const pastel = LETTER_COLORS[b.letter] ?? APP_THEME.surfaceLight;
  const deep = DEEP_LETTER_COLORS[b.letter] ?? APP_THEME.accentBlue;
  const finishIdx = MAZE_COLS * MAZE_ROWS - 1;

  const canMove = useCallback(
    (fromIdx: number, toIdx: number): boolean => {
      const from = b.maze[fromIdx];
      const to = b.maze[toIdx];
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
      if (dx === 1) return !from.e;
      if (dx === -1) return !from.w;
      if (dy === 1) return !from.s;
      return !from.n;
    },
    [b.maze],
  );

  const cellFromPoint = useCallback(
    (x: number, y: number): number => {
      const col = Math.floor(x / cell);
      const row = Math.floor(y / cell);
      if (col < 0 || col >= MAZE_COLS || row < 0 || row >= MAZE_ROWS) return -1;
      return row * MAZE_COLS + col;
    },
    [cell],
  );

  const resetRun = useCallback(() => {
    trailRef.current = [0];
    setTrail([0]);
  }, []);

  const stepTo = useCallback(
    (idx: number) => {
      if (wonRef.current || done) return;
      const trailNow = trailRef.current;
      const last = trailNow[trailNow.length - 1];
      if (idx === last) return;
      if (trailNow.length > 1 && idx === trailNow[trailNow.length - 2]) {
        const next = trailNow.slice(0, -1);
        trailRef.current = next;
        setTrail(next);
        return;
      }
      if (!canMove(last, idx)) return;
      if (!b.maze[idx].onPath) {
        setShakeKey((k) => k + 1);
        playSfx('wrong');
        setTone('try');
        setStatus('Ой, это другая буква! Путь начинается сначала — от старта.');
        resetRun();
        return;
      }
      const next = [...trailNow, idx];
      trailRef.current = next;
      setTrail(next);
      if (idx === finishIdx) {
        wonRef.current = true;
        setWon(true);
        setTone('win');
        setStatus(`Ура! Ты прошёл лабиринт по буквам ${b.letter}!`);
        playSfx('correct');
        playVoiceSequence([{ kind: 'action', key: 'molodec' }], { gapMs: 0 });
        complete();
      }
    },
    [b.letter, b.maze, canMove, complete, done, finishIdx, resetRun],
  );

  const pointFromEvent = useCallback((evt: any): { x: number; y: number } | null => {
    const node = gridRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.getBoundingClientRect !== 'function') return null;
    const rect = node.getBoundingClientRect();
    const ne = evt?.nativeEvent ?? {};
    const cx =
      typeof ne.clientX === 'number' ? ne.clientX : typeof ne.pageX === 'number' ? ne.pageX : null;
    const cy =
      typeof ne.clientY === 'number' ? ne.clientY : typeof ne.pageY === 'number' ? ne.pageY : null;
    if (cx === null || cy === null) {
      if (typeof ne.locationX === 'number' && typeof ne.locationY === 'number') {
        return { x: ne.locationX, y: ne.locationY };
      }
      return null;
    }
    return { x: cx - rect.left, y: cy - rect.top };
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          if (wonRef.current || done) return;
          const p = pointFromEvent(evt);
          if (!p) return;
          const idx = cellFromPoint(p.x, p.y);
          if (idx !== 0) return;
          trailRef.current = [0];
          setTrail([0]);
          setTone('');
          setStatus(`Веди палец к финишу только по буквам ${b.letter}.`);
        },
        onPanResponderMove: (evt) => {
          if (wonRef.current || done) return;
          const p = pointFromEvent(evt);
          if (!p) return;
          const idx = cellFromPoint(p.x, p.y);
          if (idx >= 0) stepTo(idx);
        },
        onPanResponderRelease: () => {
          if (wonRef.current || done) return;
          resetRun();
        },
        onPanResponderTerminate: () => {
          if (wonRef.current || done) return;
          resetRun();
        },
      }),
    [b.letter, cellFromPoint, done, pointFromEvent, resetRun, stepTo],
  );

  const wall = Math.max(2, Math.round(cell * 0.055));
  const startOnTrail = trail.includes(0);
  const current = trail[trail.length - 1];
  void reduceMotion;

  return (
    <View style={styles.stack}>
      <View style={[styles.mazeLegend, { width: cell * MAZE_COLS }]}>
        <Text style={styles.mazeLegendText}>🐱 Старт →</Text>
        <Text style={styles.mazeLegendText}>→ Финиш</Text>
      </View>
      <ShakeWrapper trigger={shakeKey} reduceMotion={reduceMotion} style={{ alignSelf: 'center' }}>
        <View
          ref={gridRef}
          {...panResponder.panHandlers}
          style={{
            width: cell * MAZE_COLS,
            height: cell * MAZE_ROWS,
            flexDirection: 'row',
            flexWrap: 'wrap',
            backgroundColor: APP_THEME.surface,
            borderRadius: 8,
          }}
          accessibilityLabel={`Лабиринт: проведи пальцем от старта к финишу по буквам ${b.letter}`}
        >
          {b.maze.map((c, idx) => {
            const onTrail = trail.includes(idx);
            return (
              <View
                key={idx}
                style={{
                  width: cell,
                  height: cell,
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  backgroundColor: onTrail ? (won ? paletteForWin(b.letter) : pastel) : APP_THEME.surface,
                  borderTopWidth: c.n ? wall : 0,
                  borderRightWidth: c.e ? wall : 0,
                  borderBottomWidth: c.s ? wall : 0,
                  borderLeftWidth: c.w ? wall : 0,
                  borderColor: APP_THEME.textPrimary,
                }}
              >
                <Text
                  style={{
                    fontSize: Math.round(cell * 0.44),
                    fontWeight: '900',
                    color: onTrail ? deep : TEXT,
                  }}
                >
                  {c.ch}
                </Text>
                {idx === current && !won ? (
                  <Text
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: 1,
                      right: 2,
                      fontSize: Math.max(11, Math.round(cell * 0.26)),
                    }}
                  >
                    🐱
                  </Text>
                ) : null}
                {idx === 0 && startOnTrail && !won ? (
                  <Text
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      bottom: 1,
                      left: 2,
                      fontSize: Math.max(7, Math.round(cell * 0.15)),
                      fontWeight: '700',
                      color: TEXT2,
                    }}
                  >
                    старт
                  </Text>
                ) : null}
                {idx === finishIdx ? (
                  <Text
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      bottom: 1,
                      right: 2,
                      fontSize: Math.max(7, Math.round(cell * 0.15)),
                      fontWeight: '700',
                      color: TEXT2,
                    }}
                  >
                    финиш
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </ShakeWrapper>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

function paletteForWin(letter: string): string {
  return LETTER_COLORS[letter] ?? APP_THEME.glowGreen;
}

/* ── 12. Прочитай слова ────────────────────────────────────────────────── */
export function ReadWordsTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const [read, setRead] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win'>('');
  const complete = useOnce(done, onComplete);
  const deep = DEEP_LETTER_COLORS[b.letter] ?? APP_THEME.accentBlue;
  const pastel = LETTER_COLORS[b.letter] ?? APP_THEME.surfaceLight;
  void reduceMotion;

  const tap = (word: string) => {
    sayWord(word);
    if (done || read[word]) return;
    const next = { ...read, [word]: true };
    setRead(next);
    playSfx('correct');
    const count = Object.keys(next).length;
    if (count >= b.readWords.length) {
      setTone('win');
      setStatus('Молодец! Все слова прочитаны.');
      complete();
    } else {
      setTone('ok');
      setStatus(`Прочитано слов: ${count} из ${b.readWords.length}.`);
    }
  };

  return (
    <View style={styles.stack}>
      <View style={styles.wrapRow}>
        {b.readWords.map((it) => {
          const on = !!read[it.word];
          const parts = logopediyaSyllables(it.word);
          return (
            <Pressable
              key={it.word}
              onPress={() => tap(it.word)}
              style={({ pressed }) => [
                styles.readChip,
                {
                  borderColor: on ? deep : APP_THEME.borderWarm,
                  backgroundColor: on ? pastel : APP_THEME.surface,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Прочитать слово ${it.word}`}
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.readChipText, { fontSize: r.width < 420 ? 20 : 24 }]}>
                {parts.map((part, pi) => (
                  <React.Fragment key={pi}>
                    {pi > 0 ? '-' : ''}
                    {Array.from(part.toUpperCase()).map((ch, ci) => (
                      <Text
                        key={ci}
                        style={
                          ch === b.letter
                            ? { color: deep, fontWeight: '900', textDecorationLine: 'underline' }
                            : undefined
                        }
                      >
                        {ch}
                      </Text>
                    ))}
                  </React.Fragment>
                ))}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 13. Составь и запиши слова ────────────────────────────────────────── */
function ComposeCard({
  b,
  item,
  compact,
  r,
  reduceMotion,
  done,
  onWordDone,
}: {
  b: LogopediyaLetter;
  item: { word: string; letters: string[] };
  compact: boolean;
  r: Responsive;
  reduceMotion: boolean;
  done: boolean;
  onWordDone: (word: string) => void;
}) {
  const [filled, setFilled] = useState<string[]>([]);
  const [used, setUsed] = useState<number[]>([]);
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win' | 'try'>('');
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const wordUp = item.word.toUpperCase();
  const wordDone = filled.length >= item.word.length;
  const deep = DEEP_LETTER_COLORS[b.letter] ?? APP_THEME.accentBlue;
  const pastel = LETTER_COLORS[b.letter] ?? APP_THEME.surfaceLight;
  const cardW = compact ? taskInnerWidth(r) : 340;
  const innerW = cardW - 28;
  const slotsRowW = compact ? innerW : innerW - 78 - 10;
  const slotSize = Math.max(
    26,
    Math.min(44, Math.floor((slotsRowW - (item.word.length - 1) * 6) / item.word.length)),
  );

  const tapTile = (idx: number) => {
    if (done || wordDone || used.includes(idx)) return;
    const nextIdx = filled.length;
    const ch = item.letters[idx];
    if (ch === item.word[nextIdx].toUpperCase()) {
      const nf = [...filled, ch];
      setFilled(nf);
      setUsed((u) => [...u, idx]);
      playSfx('correct');
      if (nf.length >= item.word.length) {
        setTone('win');
        setStatus(`Слово собрано: ${wordUp}!`);
        sayWord(item.word);
        onWordDone(item.word);
      } else {
        setTone('ok');
        setStatus('Верно! Продолжай.');
      }
    } else {
      setShakes((s) => addShake(s, String(idx)));
      playSfx('wrong');
      setTone('try');
      setStatus('Не эта буква. Послушай слово на картинке и попробуй снова.');
    }
  };

  return (
    <View style={[styles.composeCard, compact ? { width: '100%' } : { width: 340 }]}>
      <View style={[styles.composeTop, compact && { flexDirection: 'column', alignItems: 'center' }]}>
        <WordPicture word={item.word} size={compact ? 64 : 78} onPress={() => sayWord(item.word)} />
        <View style={styles.composeSlots}>
          {item.word.split('').map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.composeSlot,
                {
                  width: slotSize,
                  height: slotSize,
                  borderColor: filled[idx] ? deep : APP_THEME.borderWarm,
                  backgroundColor: filled[idx] ? pastel : APP_THEME.surfaceLight,
                },
              ]}
            >
              <Text style={[styles.composeSlotText, { fontSize: Math.round(slotSize * 0.52) }]}>
                {filled[idx] ?? ''}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.composeTiles}>
        {item.letters.map((ch, idx) => {
          const isUsed = used.includes(idx);
          return (
            <ShakeWrapper
              key={`${idx}-${ch}`}
              trigger={shakes[String(idx)] || 0}
              reduceMotion={reduceMotion}
            >
              <Pressable
                onPress={() => tapTile(idx)}
                disabled={done || wordDone || isUsed}
                style={[
                  styles.composeTile,
                  {
                    borderColor: isUsed ? APP_THEME.borderWarm : deep,
                    backgroundColor: isUsed ? APP_THEME.surfaceMuted : APP_THEME.surface,
                    opacity: isUsed ? 0.35 : 1,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Буква ${ch}`}
                accessibilityState={{ disabled: done || wordDone || isUsed }}
              >
                <Text style={styles.composeTileText}>{ch}</Text>
              </Pressable>
            </ShakeWrapper>
          );
        })}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

export function ComposeTask({ b, r, reduceMotion, done, onComplete }: TaskProps) {
  const compact = r.width < 720;
  const doneRef = useRef<Record<string, boolean>>({});
  const [status, setStatus] = useState('');
  const [tone, setTone] = useState<'' | 'ok' | 'win'>('');
  const complete = useOnce(done, onComplete);

  const onWordDone = useCallback(
    (word: string) => {
      if (doneRef.current[word]) return;
      doneRef.current[word] = true;
      const count = Object.keys(doneRef.current).length;
      if (count >= b.composeWords.length) {
        setTone('win');
        setStatus('Молодец! Оба слова собраны и записаны.');
        complete();
      } else {
        setTone('ok');
        setStatus(`Слово «${word.toUpperCase()}» собрано! Теперь второе.`);
      }
    },
    [b.composeWords.length, complete],
  );

  return (
    <View style={styles.stack}>
      <View
        style={[
          styles.wrapRow,
          compact ? { flexDirection: 'column', alignItems: 'center' } : { alignItems: 'stretch' },
        ]}
      >
        {b.composeWords.map((it) => (
          <ComposeCard
            key={it.word}
            b={b}
            item={it}
            compact={compact}
            r={r}
            reduceMotion={reduceMotion}
            done={done}
            onWordDone={onWordDone}
          />
        ))}
      </View>
      <StatusLine text={status} tone={tone} />
    </View>
  );
}

/* ── 14. Оцени себя ────────────────────────────────────────────────────── */
const MOODS = [
  { key: 'sad', emoji: '😞', label: 'Трудно', text: 'Ничего страшного! Повтори задания, и обязательно получится.', voiceKey: 'logopediya-bukvy-self-sad' },
  { key: 'neutral', emoji: '😐', label: 'Нормально', text: 'Хорошая работа! Попробуй ещё раз — и получится всё.', voiceKey: 'logopediya-bukvy-self-neutral' },
  { key: 'happy', emoji: '😄', label: 'Получилось!', text: 'Здорово! Ты молодец!', voiceKey: 'logopediya-bukvy-self-happy' },
];

export function SelfTask({ reduceMotion, done, onComplete }: TaskProps) {
  const [picked, setPicked] = useState('');
  const [status, setStatus] = useState('');
  const complete = useOnce(done, onComplete);
  void reduceMotion;

  const pick = (m: (typeof MOODS)[number]) => {
    if (done) return;
    playSfx('click');
    setPicked(m.key);
    setStatus(m.text);
    playVoiceSequence([{ kind: 'action', key: m.voiceKey }], { gapMs: 0 });
    complete();
  };

  return (
    <View style={styles.stack}>
      <View style={styles.wrapRow}>
        {MOODS.map((m) => {
          const on = picked === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => pick(m)}
              disabled={done}
              style={[
                styles.moodBtn,
                {
                  borderColor: on ? APP_THEME.accentBlueDark : APP_THEME.borderWarm,
                  backgroundColor: on ? APP_THEME.surfaceLight : APP_THEME.surface,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Оценить себя: ${m.label}`}
              accessibilityState={{ selected: on }}
            >
              <Text style={styles.moodEmoji}>{m.emoji}</Text>
              <Text style={styles.moodLabel}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <StatusLine text={status} tone={picked ? 'ok' : ''} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    width: '100%',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  centerHint: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 20,
    color: TEXT2,
    textAlign: 'center',
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: APP_THEME.surface,
  },
  /* char */
  charTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  charBig: {
    fontSize: 54,
    fontWeight: '900',
    lineHeight: 60,
  },
  charNote: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: TEXT2,
  },
  charRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: 10,
    marginTop: 8,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  charRowBody: {
    flex: 1,
    minWidth: 0,
  },
  charWord: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT,
  },
  charMeta: {
    marginTop: 2,
    fontSize: 13,
    color: TEXT2,
    fontWeight: '600',
  },
  /* presence */
  presCard: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  circleBtn: {
    marginTop: 6,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleCheck: {
    fontSize: 22,
    fontWeight: '900',
    color: APP_THEME.textOnAccent,
  },
  /* tracepic */
  tracePicWrap: {
    alignItems: 'center',
  },
  tracePicBox: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusXl,
    padding: 10,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  tracePicWord: {
    marginTop: 8,
    fontSize: 26,
    fontWeight: '900',
  },
  outlineBtn: {
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentBlueDark,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
  },
  outlineBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: APP_THEME.accentBlueDark,
  },
  /* find */
  findWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  findCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  findCellText: {
    fontWeight: '700',
  },
  /* position */
  posCard: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: 8,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    gap: 8,
  },
  posLeft: {
    width: 62,
    alignItems: 'center',
  },
  posWord: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '800',
    color: TEXT,
    textAlign: 'center',
  },
  posBoxesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  posBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
  },
  posBoxText: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT2,
  },
  legend: {
    marginTop: 10,
    fontSize: 12,
    color: TEXT2,
    textAlign: 'center',
  },
  /* hard-soft */
  hsCard: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  hsWord: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '800',
    color: TEXT,
  },
  hsBtns: {
    marginTop: 6,
    flexDirection: 'row',
    gap: 6,
  },
  hsBtn: {
    minWidth: 58,
    minHeight: 48,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
  },
  hsBtnLetter: {
    fontSize: 18,
    fontWeight: '900',
    color: TEXT,
  },
  hsBtnLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: TEXT2,
  },
  /* trace */
  traceCard: {
    borderRadius: SIZES.radiusXl,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  traceGhost: {
    fontSize: 54,
    fontWeight: '900',
    lineHeight: 60,
  },
  traceKind: {
    fontSize: 12,
    fontWeight: '700',
    color: TEXT2,
  },
  traceCta: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '800',
    color: TEXT,
  },
  /* analysis */
  palette: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  paletteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    backgroundColor: APP_THEME.surface,
  },
  paletteText: {
    fontSize: 13,
    fontWeight: '700',
    color: TEXT,
  },
  anCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: 10,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    gap: 6,
  },
  anWord: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT,
    letterSpacing: 1,
  },
  anCells: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  anCell: {
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
  },
  anCellText: {
    fontWeight: '800',
    color: TEXT,
  },
  /* syllables */
  sylChip: {
    minWidth: 68,
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sylChipText: {
    fontSize: 24,
    fontWeight: '800',
    color: TEXT,
    letterSpacing: 1,
  },
  /* train */
  trainCard: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: 8,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    gap: 8,
  },
  trainCardBody: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  trainCardBodyCol: {
    alignItems: 'center',
  },
  trainWord: {
    fontSize: 15,
    fontWeight: '800',
    color: TEXT,
    marginBottom: 4,
  },
  trainBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  trainBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
  },
  trainBtnText: {
    fontSize: 20,
    fontWeight: '900',
    color: TEXT,
  },
  trackRow: {
    marginTop: 12,
    minHeight: 52,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    padding: 8,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  loco: {
    fontSize: 30,
  },
  wagon: {
    minWidth: 46,
    minHeight: 38,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wagonText: {
    fontSize: 16,
    fontWeight: '800',
    color: TEXT,
  },
  /* maze */
  mazeLegend: {
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  mazeLegendText: {
    fontSize: 13,
    fontWeight: '800',
    color: TEXT2,
  },
  /* read words */
  readChip: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readChipText: {
    fontWeight: '800',
    color: TEXT,
    letterSpacing: 0.5,
  },
  /* compose */
  composeCard: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: 12,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  composeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  composeSlots: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composeSlot: {
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composeSlotText: {
    fontWeight: '900',
    color: TEXT,
  },
  composeTiles: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  composeTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composeTileText: {
    fontSize: 22,
    fontWeight: '900',
    color: TEXT,
  },
  /* self */
  moodBtn: {
    minWidth: 92,
    minHeight: 92,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  moodEmoji: {
    fontSize: 36,
  },
  moodLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: TEXT,
  },
});
