import { petWin } from '../utils/petRewards';
/**
 * «Тренажёр. Задания по буквам» (/logopediya-bukvy, 2026-12-22) — web-only RU.
 * Мини-игра раздела «Логопедия и игры с буквами»: при входе открывается
 * алфавит, по нажатию на букву — все задания по очереди (как в «Рабочих
 * листах по буквам»): выполнил задание → появилась кнопка «Далее» → следующее.
 * В конце — наклейка-эмодзи, отметка буквы в алфавите (AsyncStorage).
 */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import BackButton from '../components/BackButton';
import ColoredWord from '../components/ColoredWord';
import FlowButton from '../components/common/FlowButton';
import MusicButton from '../components/MusicButton';
import ScreenBackground from '../components/ScreenBackground';
import {
  AnalysisTask,
  CharTask,
  ComposeTask,
  FindTask,
  HardSoftTask,
  MazeTask,
  PositionTask,
  PresenceTask,
  ReadWordsTask,
  SelfTask,
  SyllablesTask,
  TracePicTask,
  TraceTask,
  TrainTask,
} from '../components/logopediya/LogopediyaTasks';
import {
  LOGOPEDIYA_ALPHABET,
  LOGOPEDIYA_BY_LETTER,
  type LogopediyaLetter,
} from '../data/logopediyaBukvy';
import { useTimers } from '../hooks/useTimers';
import { useReduceMotion } from '../utils/motion';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { DARK_LETTER_COLORS, DEEP_LETTER_COLORS, LETTER_COLORS } from '../utils/studyColors';
import { playSfx, refreshSoundSettings, stopActionSound, stopLetterSound, stopSyllableSound, stopWordSound } from '../utils/sounds';
import { cancelVoiceSequence, playVoiceSequence, type VoiceStep } from '../utils/voiceSequence';
import { Speech } from '../utils/speech';
import { scheduleCloudSync } from '../utils/cloudSave';
import { isLogopediyaInfoTask, logopediyaTasks, type LogopediyaTaskId } from '../utils/logopediya';

const DONE_KEY = '@alphabet_bukvy_done';

type ScreenView = 'alphabet' | 'tasks' | 'win';

type TaskMeta = { title: string; hint: string; speak: string };

function taskMeta(b: LogopediyaLetter, id: LogopediyaTaskId): TaskMeta {
  const unitLabel = b.unit === 'letter' ? `буква ${b.letter}` : `звук ${b.soundLabel}`;
  switch (id) {
    case 'char':
      return {
        title: 'Характеристика звука',
        hint: 'Посмотри на букву, послушай характеристику звука и нажми на картинку — услышишь слово.',
        speak: `Характеристика звука. ${b.charNote}`,
      };
    case 'presence': {
      const title = b.texts.presenceTitle;
      const hint = `Нажми на картинку — услышишь слово. Нажми на кружок, если в слове есть ${unitLabel}.`;
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'tracepic':
      return {
        title: 'Обведи и раскрась',
        hint: `Обведи картинку по контуру, раскрась её и назови слово вслух. Нажми на картинку — услышишь слово ${b.keyword}.`,
        speak: `Обведи и раскрась. ${b.keyword}.`,
      };
    case 'find': {
      const title = `Найди и обведи все буквы ${b.letter}`;
      const hint = `Нажимай на буквы ${b.letter} — они обведутся. Другие буквы не трогай: найди все пять.`;
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'position': {
      const title = b.texts.positionTitle;
      const hint = 'Нажми на картинку — услышишь слово. Выбери квадратик: звук в начале, в середине или в конце слова?';
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'hardsoft': {
      const title = b.texts.hardSoftTitle;
      const hint = 'Послушай слово. Выбери Т — твёрдый звук или М — мягкий.';
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'trace': {
      const title = b.texts.traceTitle;
      const hint = 'Нажми на букву — откроется поле. Обведи букву по пунктиру пальцем или мышкой.';
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'analysis': {
      const title = b.texts.analysisTitle;
      const hint = 'Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Раскрась клетки со звуками.';
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'syllables': {
      const title = 'Прочитай слоги';
      const hint = 'Нажми на слог — услышишь его. Прочитанный слог закрасится.';
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'train': {
      const title = 'Сосчитай слоги — едем на поезде';
      const hint = 'Нажми на картинку — услышишь слово. Посчитай слоги и выбери число: за верный ответ прицепится вагончик.';
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'maze': {
      const title = 'Пройди лабиринт пальцем';
      const hint = `Проведи пальцем от старта до финиша только по буквам ${b.letter}. Заехал на другую букву — путь начнётся сначала.`;
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'readwords': {
      const title = 'Прочитай слова';
      const hint = 'Нажми на слово — услышишь его. Слова с дефисом читай по слогам.';
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'compose': {
      const title = 'Составь и запиши слова';
      const hint = 'Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.';
      return { title, hint, speak: `${title}. ${hint}` };
    }
    case 'self':
    default:
      return {
        title: 'Оцени себя',
        hint: 'Как ты справился с заданиями? Выбери смайлик.',
        speak: 'Оцени себя. Как ты справился с заданиями? Выбери смайлик.',
      };
  }
}

/** Пауза между шагами задания: записи идут вплотную, но не слипаются. */
const TASK_VOICE_GAP_MS = 120;

/** Записаны не все charNote: у Г и Ё файла нет — для них TTS-фолбэк. */
const CHAR_NOTE_SLUGS = new Set([
  'b', 'v', 'd', 'e', 'zh', 'z', 'j', 'k', 'l', 'm',
  'n', 'p', 'r', 's', 't', 'f', 'kh', 'ts', 'ch', 'sh', 'shch', 'y', 'yu', 'ya',
]);
const VOWEL_NOTE_LETTERS = new Set(['А', 'И', 'О', 'У', 'Э']);
/** Записаны не все position-title: остальные пока на TTS. */
const POSITION_TITLE_SLUGS = new Set([
  'a', 'ch', 'e', 'eh', 'i', 'o', 'sh', 'shch', 't', 'ts', 'u', 'y', 'ya', 'yo', 'yu',
]);

/**
 * Голосовые шаги задания: записи из frazy/ + склейки с уже записанными
 * буквами/словами (LETTER_AUDIO / WORD_AUDIO). Где записи нет — TTS-фолбэк.
 */
function taskVoiceSteps(b: LogopediyaLetter, id: LogopediyaTaskId): VoiceStep[] {
  const meta = taskMeta(b, id);
  switch (id) {
    case 'char': {
      const noteKey = VOWEL_NOTE_LETTERS.has(b.letter)
        ? 'logopediya-bukvy-char-note-vowel'
        : CHAR_NOTE_SLUGS.has(b.slug)
          ? `logopediya-bukvy-char-note-${b.slug}`
          : null;
      return [
        { kind: 'action', key: 'logopediya-bukvy-char' },
        noteKey
          ? { kind: 'action', key: noteKey }
          : { kind: 'tts', text: b.charNote },
      ];
    }
    case 'presence':
      return [
        { kind: 'action', key: `logopediya-bukvy-presence-title-${b.slug}` },
        {
          kind: 'action',
          key: b.unit === 'letter'
            ? 'logopediya-bukvy-presence-hint-letter'
            : 'logopediya-bukvy-presence',
        },
      ];
    case 'tracepic':
      return [
        { kind: 'action', key: 'logopediya-bukvy-tracepic' },
        { kind: 'word', word: b.keyword },
      ];
    case 'find':
      return [
        { kind: 'action', key: 'logopediya-bukvy-find-before' },
        { kind: 'letter', letter: b.letter },
        { kind: 'action', key: 'logopediya-bukvy-find-mid' },
        { kind: 'letter', letter: b.letter },
        { kind: 'action', key: 'logopediya-bukvy-find-after' },
      ];
    case 'position':
      if (POSITION_TITLE_SLUGS.has(b.slug)) {
        return [
          { kind: 'action', key: `logopediya-bukvy-position-title-${b.slug}` },
          { kind: 'action', key: 'logopediya-bukvy-position' },
        ];
      }
      return [{ kind: 'tts', text: meta.speak }];
    case 'hardsoft':
      // Решение владельца: один файл logopediya-bukvy-hardsoft на все буквы.
      return [{ kind: 'action', key: 'logopediya-bukvy-hardsoft' }];
    case 'trace':
      return [
        { kind: 'action', key: 'logopediya-bukvy-trace-before' },
        { kind: 'letter', letter: b.letter },
        { kind: 'action', key: 'logopediya-bukvy-trace-after' },
      ];
    case 'analysis':
      return [{ kind: 'action', key: 'logopediya-bukvy-analysis' }];
    case 'syllables':
      return [{ kind: 'action', key: 'logopediya-bukvy-syllables' }];
    case 'train':
      return [{ kind: 'action', key: 'logopediya-bukvy-train' }];
    case 'maze':
      return [
        { kind: 'action', key: 'logopediya-bukvy-maze-before' },
        { kind: 'letter', letter: b.letter },
        { kind: 'action', key: 'logopediya-bukvy-maze-after' },
      ];
    case 'readwords':
      return [{ kind: 'action', key: 'logopediya-bukvy-readwords' }];
    case 'compose':
      return [{ kind: 'action', key: 'logopediya-bukvy-compose' }];
    case 'self':
    default:
      return [{ kind: 'action', key: 'logopediya-bukvy-self' }];
  }
}

export default function LogopediyaBukvyScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  const [view, setView] = useState<ScreenView>('alphabet');
  const [letter, setLetter] = useState('');
  const [taskIndex, setTaskIndex] = useState(0);
  const [doneTasks, setDoneTasks] = useState<Record<string, boolean>>({});
  const [doneLetters, setDoneLetters] = useState<Record<string, boolean>>({});
  const doneTasksRef = useRef<Record<string, boolean>>({});
  const doneLettersRef = useRef<Record<string, boolean>>({});
  doneLettersRef.current = doneLetters;

  const compact = r.width < 720;
  const isPhone = r.isMobilePhone || r.isSmall;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);
  const cardPad = compact ? 12 : 18;

  const currentLetter = letter ? LOGOPEDIYA_BY_LETTER[letter] ?? null : null;
  const tasks = useMemo(
    () => (currentLetter ? logopediyaTasks(currentLetter) : []),
    [currentLetter],
  );
  const taskId: LogopediyaTaskId = tasks[taskIndex] ?? 'char';
  const meta = currentLetter ? taskMeta(currentLetter, taskId) : null;
  const taskDone = isLogopediyaInfoTask(taskId) || !!doneTasks[taskId];
  const isLastTask = taskIndex >= tasks.length - 1;

  // ─── Озвучка задания ────────────────────────────────────────────────────
  const speakPrompt = useCallback(
    (steps: VoiceStep[]) => {
      cancelVoiceSequence();
      clearAll();
      schedule(() => {
        playVoiceSequence(steps, { gapMs: TASK_VOICE_GAP_MS });
      }, 260);
    },
    [clearAll, schedule],
  );

  // ─── Загрузка отметок + очистка звука при уходе ─────────────────────────
  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      let alive = true;
      void AsyncStorage.getItem(DONE_KEY)
        .then((raw) => {
          if (!alive || !raw) return;
          try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') setDoneLetters(parsed);
          } catch {
            // повреждённая запись - начинаем с чистого альбома
          }
        })
        .catch(() => {});
      return () => {
        alive = false;
        clearAll();
        cancelVoiceSequence();
        void Speech.stop();
        stopActionSound();
        stopLetterSound();
        stopWordSound();
        stopSyllableSound();
      };
    }, [clearAll]),
  );

  const persistDoneLetters = useCallback((next: Record<string, boolean>) => {
    setDoneLetters(next);
    doneLettersRef.current = next;
    void AsyncStorage.setItem(DONE_KEY, JSON.stringify(next)).catch(() => {});
    scheduleCloudSync();
  }, []);

  const openLetter = useCallback(
    (ch: string) => {
      const b = LOGOPEDIYA_BY_LETTER[ch];
      if (!b) return;
      playSfx('click');
      doneTasksRef.current = {};
      setDoneTasks({});
      setLetter(ch);
      setTaskIndex(0);
      setView('tasks');
      speakPrompt(taskVoiceSteps(b, 'char'));
    },
    [speakPrompt],
  );

  const goAlphabet = useCallback(() => {
    cancelVoiceSequence();
    void Speech.stop();
    clearAll();
    setView('alphabet');
    setLetter('');
    setDoneTasks({});
    doneTasksRef.current = {};
    setTaskIndex(0);
  }, [clearAll]);

  const completeTask = useCallback((id: LogopediyaTaskId) => {
    if (doneTasksRef.current[id]) return;
    doneTasksRef.current[id] = true;
    setDoneTasks((prev) => ({ ...prev, [id]: true }));
    cancelVoiceSequence();
    clearAll();
    playSfx('win');
    schedule(() => {
      playVoiceSequence([{ kind: 'action', key: 'molodec', fallback: 'Молодец!' }], { gapMs: 0 });
    }, 140);
  }, [clearAll, schedule]);

  const finalizeLetter = useCallback(() => {
    if (!currentLetter) return;
    cancelVoiceSequence();
    void Speech.stop();
    clearAll();
    playSfx('win');
    const next = { ...doneLettersRef.current, [currentLetter.letter]: true };
    persistDoneLetters(next);
    petWin('logopediya-bukvy', 'letter', currentLetter.letter);
    setView('win');
    schedule(() => {
      playVoiceSequence(
        [
          { kind: 'action', key: 'molodec' },
          { kind: 'action', key: 'bukva' },
          { kind: 'letter', letter: currentLetter.letter },
          { kind: 'action', key: 'logopediya-bukvy-proydena' },
        ],
        { gapMs: TASK_VOICE_GAP_MS },
      );
    }, 220);
  }, [clearAll, currentLetter, persistDoneLetters, schedule]);

  const goNext = useCallback(() => {
    if (!currentLetter) return;
    playSfx('click');
    if (isLastTask) {
      finalizeLetter();
      return;
    }
    const nextIndex = taskIndex + 1;
    setTaskIndex(nextIndex);
    const nextId = tasks[nextIndex];
    if (nextId) speakPrompt(taskVoiceSteps(currentLetter, nextId));
  }, [currentLetter, finalizeLetter, isLastTask, speakPrompt, taskIndex, tasks]);

  const replayLetter = useCallback(() => {
    if (!currentLetter) return;
    playSfx('click');
    doneTasksRef.current = {};
    setDoneTasks({});
    setTaskIndex(0);
    setView('tasks');
    speakPrompt(taskVoiceSteps(currentLetter, 'char'));
  }, [currentLetter, speakPrompt]);

  // ─── Раскладка алфавита ─────────────────────────────────────────────────
  const alphaCols = r.width >= 1024 ? 11 : r.width >= 768 ? 9 : r.width < 380 ? 5 : 6;
  const alphaGap = r.s(8);
  const alphaGridW = Math.min(r.width - 2 * r.padding, 760);
  const alphaTile = Math.max(
    44,
    Math.floor((alphaGridW - alphaGap * (alphaCols - 1)) / alphaCols),
  );
  const doneCount = Object.values(doneLetters).filter(Boolean).length;

  const renderTaskBody = () => {
    if (!currentLetter) return null;
    const props = {
      b: currentLetter,
      r,
      reduceMotion,
      done: !!doneTasks[taskId],
      onComplete: () => completeTask(taskId),
    };
    switch (taskId) {
      case 'char':
        return <CharTask b={currentLetter} />;
      case 'presence':
        return <PresenceTask {...props} />;
      case 'tracepic':
        return <TracePicTask b={currentLetter} r={r} />;
      case 'find':
        return <FindTask {...props} />;
      case 'position':
        return <PositionTask {...props} />;
      case 'hardsoft':
        return <HardSoftTask {...props} />;
      case 'trace':
        return <TraceTask {...props} />;
      case 'analysis':
        return <AnalysisTask {...props} />;
      case 'syllables':
        return <SyllablesTask {...props} />;
      case 'train':
        return <TrainTask {...props} />;
      case 'maze':
        return <MazeTask {...props} />;
      case 'readwords':
        return <ReadWordsTask {...props} />;
      case 'compose':
        return <ComposeTask {...props} />;
      case 'self':
        return <SelfTask {...props} />;
      default:
        return null;
    }
  };

  const winSticker = letter
    ? LOGOPEDIYA_ALPHABET.find((a) => a.letter === letter)?.sticker ?? '⭐'
    : '⭐';
  const headerTitle =
    view === 'alphabet' ? 'Тренажёр' : view === 'win' ? 'Молодец!' : `Буква ${letter}`;
  const deep = currentLetter
    ? DEEP_LETTER_COLORS[currentLetter.letter] ?? APP_THEME.accentBlue
    : APP_THEME.accentBlue;
  const pastel = currentLetter
    ? LETTER_COLORS[currentLetter.letter] ?? APP_THEME.surfaceLight
    : APP_THEME.surfaceLight;

  return (
    <ScreenBackground preset="study">
      <SafeAreaView style={styles.safeArea}>
        <View
          style={[
            styles.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingHorizontal: r.padding },
          ]}
        >
          <View style={styles.topZone}>
            {view === 'alphabet' ? (
              <BackButton label="Назад в меню" />
            ) : (
              <BackButton noBack label="К алфавиту" onPress={goAlphabet} />
            )}
          </View>
          <View style={styles.topZoneCenter}>
            <ColoredWord
              text={headerTitle}
              accessibilityRole="header"
              style={[styles.title, { fontSize: r.s(isPhone ? 20 : 26) }]}
              withShadow
            />
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: r.padding, paddingBottom: r.s(28) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {view === 'alphabet' && (
            <View style={[styles.centerCol, { maxWidth: 760 }]}>
              <Text style={[styles.heroTitle, { fontSize: r.s(compact ? 21 : 27) }]}>
                Выбери букву
              </Text>
              <Text style={styles.heroSub}>
                Выполни все задания по порядку — и получи наклейку в альбом.
              </Text>
              <View
                style={[
                  styles.alphaGrid,
                  { gap: alphaGap, width: Math.min(alphaGridW, alphaTile * alphaCols + alphaGap * (alphaCols - 1)) },
                ]}
              >
                {LOGOPEDIYA_ALPHABET.map((a) => {
                  const active = a.active;
                  const isDone = active && !!doneLetters[a.letter];
                  const tileFont = Math.round(alphaTile * 0.46);
                  return (
                    <Pressable
                      key={a.letter}
                      onPress={() => openLetter(a.letter)}
                      disabled={!active}
                      style={({ pressed }) => [
                        styles.alphaTile,
                        {
                          width: alphaTile,
                          height: alphaTile,
                          borderRadius: r.s(14),
                          borderColor: active
                            ? DEEP_LETTER_COLORS[a.letter] ?? APP_THEME.borderWarm
                            : APP_THEME.borderWarm,
                          backgroundColor: !active
                            ? APP_THEME.surfaceMuted
                            : isDone
                              ? DARK_LETTER_COLORS[a.letter] ?? APP_THEME.accentBlue
                              : LETTER_COLORS[a.letter] ?? APP_THEME.surface,
                          opacity: !active ? 0.6 : pressed ? 0.8 : 1,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={
                        active
                          ? `Буква ${a.letter}${isDone ? ', пройдена' : ''}`
                          : `Буква ${a.letter}, без звука`
                      }
                      accessibilityState={{ disabled: !active }}
                    >
                      <Text
                        style={[
                          styles.alphaLetter,
                          {
                            fontSize: tileFont,
                            color: !active
                              ? APP_THEME.textMuted
                              : isDone
                                ? APP_THEME.surface
                                : APP_THEME.textOnAccent,
                          },
                        ]}
                      >
                        {a.letter}
                      </Text>
                      {isDone ? (
                        <View style={styles.alphaDoneBadge}>
                          <Text style={styles.alphaDoneText}>✓</Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.alphaProgress}>
                {doneCount
                  ? `Пройдено букв: ${doneCount} из 31. Так держать!`
                  : 'Пройдено букв пока нет: 0 из 31. Начни с любой буквы!'}
              </Text>
            </View>
          )}

          {view === 'tasks' && currentLetter && meta && (
            <View style={[styles.centerCol, { maxWidth: 760 }]}>
              <View style={styles.progressHead}>
                <Text style={styles.progressText}>
                  Задание {taskIndex + 1} из {tasks.length}
                </Text>
                <Text style={styles.progressLetter}>
                  {currentLetter.letter}
                  {currentLetter.letter.toLowerCase()}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.round(((taskIndex + 1) / tasks.length) * 100)}%`,
                      backgroundColor: deep,
                    },
                  ]}
                />
              </View>

              <View
                style={[
                  styles.taskCard,
                  {
                    padding: cardPad,
                    borderColor: pastel,
                  },
                ]}
              >
                <View style={styles.taskHead}>
                  <Text
                    style={[styles.taskTitle, { fontSize: r.s(compact ? 18 : 22) }]}
                    accessibilityRole="header"
                  >
                    {meta.title}
                  </Text>
                  <Pressable
                    onPress={() => speakPrompt(taskVoiceSteps(currentLetter, taskId))}
                    style={({ pressed }) => [styles.speakBtn, pressed && { opacity: 0.75 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Послушать задание"
                    hitSlop={6}
                  >
                    <Text style={styles.speakIcon}>🔊</Text>
                  </Pressable>
                </View>
                <Text style={styles.taskHint}>{meta.hint}</Text>
                <View style={styles.taskBody} key={`${currentLetter.letter}-${taskId}`}>
                  {renderTaskBody()}
                </View>
                {taskDone ? (
                  <View style={styles.nextWrap}>
                    <FlowButton
                      title={isLastTask ? '🎉 Готово' : 'Далее ▶'}
                      onPress={goNext}
                      reduceMotion={reduceMotion}
                      style={{ width: compact ? '100%' : undefined }}
                      pillStyle={{ minHeight: 52, paddingHorizontal: 28 }}
                      textStyle={{ fontSize: 18 }}
                      accessibilityLabel={isLastTask ? 'Завершить букву' : 'Следующее задание'}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          )}

          {view === 'win' && currentLetter && (
            <View style={[styles.centerCol, { maxWidth: 560 }]}>
              <View style={[styles.winCard, { borderColor: pastel }]}>
                <Text style={styles.winSticker} aria-hidden>
                  {winSticker}
                </Text>
                <Text style={styles.winTitle}>Буква {currentLetter.letter} пройдена!</Text>
                <Text style={styles.winText}>
                  Ты выполнил все задания по порядку. Наклейка уже в твоём альбоме.
                </Text>
                <View style={styles.winActions}>
                  <FlowButton
                    title="Выбрать другую букву"
                    onPress={() => {
                      playSfx('click');
                      goAlphabet();
                      speakPrompt([{ kind: 'action', key: 'logopediya-bukvy-choose-letter' }]);
                    }}
                    reduceMotion={reduceMotion}
                    pillStyle={{ minHeight: 52, paddingHorizontal: 26 }}
                    textStyle={{ fontSize: 17 }}
                  />
                  <FlowButton
                    title="Пройти ещё раз"
                    variant="outline"
                    outlineColor={deep}
                    onPress={replayLetter}
                    reduceMotion={reduceMotion}
                    pillStyle={{ minHeight: 52, paddingHorizontal: 26 }}
                    textStyle={{ fontSize: 17 }}
                  />
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
    flexDirection: 'row',
    alignItems: 'center',
  },
  topZone: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  topZoneCenter: { flex: 2, alignItems: 'center', justifyContent: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.white,
    textAlign: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: {
    alignItems: 'center',
    paddingTop: SIZES.paddingSm,
  },
  centerCol: {
    width: '100%',
    alignItems: 'center',
  },
  heroTitle: {
    fontWeight: '800',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  heroSub: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  alphaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  alphaTile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    position: 'relative',
    ...SIZES.shadowSm,
  },
  alphaLetter: {
    fontWeight: '900',
  },
  alphaDoneBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: APP_THEME.accentGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alphaDoneText: {
    fontSize: 11,
    fontWeight: '900',
    color: APP_THEME.textOnAccent,
  },
  alphaProgress: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  progressHead: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '700',
    color: APP_THEME.textSecondary,
  },
  progressLetter: {
    fontSize: 20,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
  },
  progressTrack: {
    width: '100%',
    height: 10,
    borderRadius: 5,
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  taskCard: {
    width: '100%',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    borderWidth: 3,
    ...SIZES.shadowMd,
  },
  taskHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  taskTitle: {
    flex: 1,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  speakBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakIcon: {
    fontSize: 20,
  },
  taskHint: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: APP_THEME.textSecondary,
  },
  taskBody: {
    marginTop: 12,
  },
  nextWrap: {
    marginTop: 16,
    alignItems: 'center',
  },
  winCard: {
    width: '100%',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    borderWidth: 3,
    padding: SIZES.paddingXl,
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
  winSticker: {
    fontSize: 84,
    lineHeight: 96,
  },
  winTitle: {
    marginTop: 6,
    fontSize: 24,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  winText: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  winActions: {
    marginTop: 18,
    gap: 12,
    alignItems: 'center',
    width: '100%',
  },
});
