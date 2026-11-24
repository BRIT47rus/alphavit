import { ACTION_DURATIONS_MS } from './actionAudio';
import { LETTER_DURATIONS_MS, WORD_DURATIONS_MS } from './letterAudio';
import { getRuTranslation, getRuTranslationDuration } from './ruWordAudio';
import {
  playActionSound,
  playLetterSound,
  playWordSound,
  playRuWordSound,
  stopActionSound,
  stopLetterSound,
  stopWordSound,
} from './sounds';
import { Speech } from './speech';
import { hasUserGesture } from './firstGesture';

// ─────────────────────────────────────────────────────────
// Склейка голосовых фраз: «фраза + буква», «фраза + слово»,
// «буква + слово» — то, что одним TTS-вызовом звучало слитно,
// а записями (actions/ + bukvi/ + words/) требует шагов.
//
// Почему не «просто вызвать два play*Sound подряд»: каждый
// вызов возвращает промис (первый — ещё и декодирует буфер),
// поэтому второй шаг стартовал бы в тот же тик и наложился на
// первый. Здесь шаги разнесены по длительностям из карт
// ассетов (ffprobe в LETTER/WORD/ACTION_DURATIONS_MS).
//
// Правила:
//  1. Один голосовой поток. Новый вызов отменяет предыдущий
//     (стоп всех каналов + TTS + своих таймеров): ребёнок тапает
//     быстро, «Найди букву Х» не должно звучать поверх «Найди
//     букву У».
//  2. SFX (playSfx) не отменяются и не ждут — это отдельный слой.
//  3. Тумблер «Включить озвучку» проверяют сами play*Sound и
//     Speech (sounds.ts / speech.ts) — здесь дублировать не надо.
//  4. TTS-фолбэк: буква и слово — по своему тексту; у фразы-действия
//     текст знает только вызывающий, поэтому он передаёт его в поле
//     `fallback` (иначе шаг молчит — фразу не выдумываем).
// ─────────────────────────────────────────────────────────

export type VoiceStep =
  /** `fallback` — текст на случай, если записи нет (TTS), как в прежнем коде. */
  | { kind: 'action'; key: string; fallback?: string }
  | { kind: 'letter'; letter: string }
  /** Слово в любом регистре — ключ `WORD_AUDIO` нормализуется сам. */
  | { kind: 'word'; word: string }
  /** Русский перевод английского слова (запись из RU_TRANSLATION_AUDIO;
   *  нет записи — TTS ru-RU по тексту перевода; нет в карте — молчание). */
  | { kind: 'ru'; word: string }
  | { kind: 'tts'; text: string; pitch?: number; rate?: number };

export type VoiceSequenceHandle = {
  /** Отменить последовательность (стоп каналов + TTS + своих таймеров). */
  cancel: () => void;
  /** Оценка конца последовательности в мс от старта — для busy-окон. */
  totalMs: number;
};

/** Пауза между шагами: записи идут вплотную, 150 мс не дают им слипнуться. */
const DEFAULT_GAP_MS = 150;

/** Оценки для шагов без записи (TTS-фолбэк / слова нет в WORD_DURATIONS_MS). */
const FALLBACK_ACTION_MS = 1000;
const FALLBACK_LETTER_MS = 700;
const FALLBACK_WORD_MS = 1000;
/** EN-версия: записей букв/слов нет — TTS-оценка «на глаз» ~90 мс/символ. */
const TTS_EN_MS_PER_CHAR = 90;
/** Грубая оценка TTS-фразы: ~80 мс на символ, но не короче 0.8 с. */
const TTS_MS_PER_CHAR = 80;
const TTS_MIN_MS = 800;

/** Параметры TTS-фолбэка — как у прежних экранных вызовов. Задания EN-версии
 * остаются на русском (решение владельца); английские буквы/слова говорят
 * playLetterSound/playWordSound с language en-US (см. sounds.ts). */
const SPEECH_OPTS = { language: 'ru-RU', pitch: 1.1, rate: 0.9 } as const;
const SPEECH_OPTS_EN = { language: 'en-US', pitch: 1.1, rate: 0.85 } as const;

let sequenceToken = 0;
/** Таймеры текущей последовательности — чтобы снять их и из cancel(), и извне. */
let activeTimers: ReturnType<typeof setTimeout>[] = [];

/** No-op handle для гейта «первый тап ещё не был» (prefetch-монтирование). */
const SILENT_HANDLE: VoiceSequenceHandle = { cancel: () => {}, totalMs: 0 };

/** Ключ слова для карт: как в letterAudio (`normalizeWordKey`) —
 * нижний регистр, пробелы → дефис («Ice cream» → 'ice-cream'). */
function wordKey(word: string): string {
  return word.trim().toLowerCase().replace(/\s+/g, '-');
}

/** Длительность шага в мс — из карт ассетов, с запасом для шагов без записи. */
export function stepDuration(step: VoiceStep): number {
  switch (step.kind) {
    case 'action':
      return ACTION_DURATIONS_MS[step.key] ?? FALLBACK_ACTION_MS;
    case 'letter':
      return LETTER_DURATIONS_MS[step.letter] ?? Math.max(FALLBACK_LETTER_MS, step.letter.length * TTS_EN_MS_PER_CHAR);
    case 'word':
      return WORD_DURATIONS_MS[wordKey(step.word)] ?? Math.max(FALLBACK_WORD_MS, step.word.length * TTS_EN_MS_PER_CHAR);
    case 'ru':
      // Нет слова в карте — 0: шаг всё равно промолчит, но нулевая пауза
      // не сдвигает соседние шаги (перевод «не занимает слот»).
      return getRuTranslationDuration(step.word);
    case 'tts':
      return Math.max(TTS_MIN_MS, step.text.length * TTS_MS_PER_CHAR);
  }
}

/** Гасим все голосовые каналы и свои таймеры (без инкремента токена). */
function stopChannelsAndTimers(): void {
  activeTimers.forEach(clearTimeout);
  activeTimers = [];
  stopActionSound();
  stopLetterSound();
  stopWordSound();
}

/**
 * Отменить текущую последовательность из любого места (cleanup экрана).
 * Безопасно звать, когда ничего не играет.
 */
export function cancelVoiceSequence(): void {
  sequenceToken += 1;
  stopChannelsAndTimers();
  Speech.stop();
}

/** Сыграть один шаг; TTS-фолбэк — только для буквы и слова. */
async function runStep(step: VoiceStep, token: number): Promise<void> {
  if (token !== sequenceToken) return;

  if (step.kind === 'tts') {
    Speech.speak(step.text, {
      ...SPEECH_OPTS,
      pitch: step.pitch ?? SPEECH_OPTS.pitch,
      rate: step.rate ?? SPEECH_OPTS.rate,
    });
    return;
  }

  let played = false;
  try {
    if (step.kind === 'action') played = await playActionSound(step.key);
    else if (step.kind === 'letter') played = await playLetterSound(step.letter);
    else if (step.kind === 'ru') played = await playRuWordSound(step.word);
    else played = await playWordSound(step.word);
  } catch {
    played = false;
  }

  // Пока декодировали буфер, последовательность могла быть отменена
  // или перекрыта новой — тогда фолбэк молчит.
  if (played || token !== sequenceToken) return;

  if (step.kind === 'letter') Speech.speak(step.letter, SPEECH_OPTS_EN);
  else if (step.kind === 'word') Speech.speak(step.word, SPEECH_OPTS_EN);
  // Перевод: TTS ru-RU по тексту карты; нет слова в карте — молчим
  // (выдумывать перевод нельзя, слово должно попасть в TRANSLATIONS.md).
  else if (step.kind === 'ru') {
    const ru = getRuTranslation(step.word)?.ru;
    if (ru) Speech.speak(ru, SPEECH_OPTS);
  }
  // action: текст знает только вызывающий — без `fallback` молчим
  // (фразу не выдумываем, см. шапку файла).
  else if (step.fallback) Speech.speak(step.fallback, SPEECH_OPTS);
}

/**
 * Играет шаги последовательно: action → letter → word → tts.
 * Новый вызов отменяет предыдущий (один голосовой поток).
 * TTS-фолбэк: если mp3 для шага нет — Speech.speak.
 * Гейт «Включить озвучку» — внутри play*Sound/Speech.
 *
 * @param gapMs — пауза между шагами (по умолчанию 150)
 */
export function playVoiceSequence(
  steps: VoiceStep[],
  opts: { gapMs?: number } = {},
): VoiceSequenceHandle {
  // Правило «запуск молча»: prefetch-монтирование (web, догрев чанков в меню)
  // не может говорить — экранный mount-эффект вызвал нас без единого жеста.
  // настоящая навигация монтирует экран заново, так что звук не теряется.
  if (steps.length === 0 || !hasUserGesture()) return SILENT_HANDLE;

  const gapMs = opts.gapMs ?? DEFAULT_GAP_MS;

  // Новый поток: гасим и предыдущие таймеры, и уже звучащие записи с TTS.
  const myToken = ++sequenceToken;
  stopChannelsAndTimers();
  Speech.stop();

  const timers: ReturnType<typeof setTimeout>[] = [];
  let cursor = 0;

  steps.forEach((step) => {
    const at = cursor;
    const t = setTimeout(() => {
      void runStep(step, myToken);
    }, at);
    timers.push(t);
    cursor += stepDuration(step) + gapMs;
  });

  activeTimers = timers;

  return {
    cancel: () => {
      sequenceToken += 1;
      stopChannelsAndTimers();
      Speech.stop();
    },
    // Без паузы после последнего шага: busy-окно кончается вместе с записью.
    totalMs: Math.max(0, cursor - gapMs),
  };
}
