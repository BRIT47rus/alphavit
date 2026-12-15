import { ACTION_DURATIONS_MS } from './actionAudio';
import { getLetterDuration, getWordDuration } from './letterAudio';
import { getSyllableDuration } from './syllableAudio';
import {
  playActionSound,
  playLetterSound,
  playRuWordSound,
  playWordSound,
  playSyllableSound,
  stopActionSound,
  stopLetterSound,
  stopWordSound,
  stopSyllableSound,
} from './sounds';
import { getRuTranslation, getRuTranslationDuration } from './ruWordAudio';
import { Speech } from './speech';
import { getLang } from '../i18n/language';
import { hasUserGesture } from './firstGesture';

// ─────────────────────────────────────────────────────────
// Склейка голосовых фраз: «фраза + буква», «фраза + слово»,
// «буква + слово» - то, что одним TTS-вызовом звучало слитно,
// а записями (actions/ + bukvi/ + words/) требует шагов.
//
// Почему не «просто вызвать два play*Sound подряд»: каждый
// вызов возвращает промис (первый - ещё и декодирует буфер),
// поэтому второй шаг стартовал бы в тот же тик и наложился на
// первый. Здесь шаги разнесены по длительностям из карт
// ассетов (ffprobe в LETTER/WORD/ACTION_DURATIONS_MS).
//
// Правила:
//  1. Один голосовой поток. Новый вызов отменяет предыдущий
//     (стоп всех каналов + TTS + своих таймеров): ребёнок тапает
//     быстро, «Найди букву Х» не должно звучать поверх «Найди
//     букву У».
//  2. SFX (playSfx) не отменяются и не ждут - это отдельный слой.
//  3. Тумблер «Включить озвучку» проверяют сами play*Sound и
//     Speech (sounds.ts / speech.ts) - здесь дублировать не надо.
//  4. TTS-фолбэк: буква и слово - по своему тексту; у фразы-действия
//     текст знает только вызывающий, поэтому он передаёт его в поле
//     `fallback` (иначе шаг молчит - фразу не выдумываем).
// ─────────────────────────────────────────────────────────

export type VoiceStep =
  /** `fallback` - текст на случай, если записи нет (TTS), как в прежнем коде. */
  | { kind: 'action'; key: string; fallback?: string }
  | { kind: 'letter'; letter: string }
  /** Слово в любом регистре - ключ `WORD_AUDIO` нормализуется сам. */
  | { kind: 'word'; word: string }
  /** Русский перевод английского слова, EN-режим (запись из
   *  RU_TRANSLATION_AUDIO; нет записи - TTS ru-RU по тексту перевода;
   *  нет слова в карте - молчание, см. ruWordAudio.ts). */
  | { kind: 'ru'; word: string }
  /** Слог-чип («ребусы», 2026-12-15): запись SYLLABLE_AUDIO ('ик','нок',
   *  'ник', ...); нет записи и не одинарная гласная - TTS ru-RU (шаг
   *  'tts' по тексту, playSyllableSound сам). */
  | { kind: 'syllable'; text: string }
  | { kind: 'tts'; text: string; pitch?: number; rate?: number };

export type VoiceSequenceHandle = {
  /** Отменить последовательность (стоп каналов + TTS + своих таймеров). */
  cancel: () => void;
  /** Оценка конца последовательности в мс от старта - для busy-окон. */
  totalMs: number;
};

/** Пауза между шагами: записи идут вплотную, 150 мс не дают им слипнуться. */
const DEFAULT_GAP_MS = 150;

/** Оценки для шагов без записи (TTS-фолбэк / слова нет в картах длительностей). */
const FALLBACK_ACTION_MS = 1000;
const FALLBACK_LETTER_MS = 700;
const FALLBACK_WORD_MS = 1000;
/** Грубая оценка TTS-фразы: ~80 мс на символ, но не короче 0.8 с. */
const TTS_MS_PER_CHAR = 80;
const TTS_MIN_MS = 800;
/** EN-версия: оценка TTS en-US «на глаз» ~90 мс/символ (константа en-game). */
const TTS_EN_MS_PER_CHAR = 90;

/** Параметры TTS-фолбэка - как у прежних экранных вызовов. */
const SPEECH_OPTS = { language: 'ru-RU', pitch: 1.1, rate: 0.9 } as const;

let sequenceToken = 0;
/** Таймеры текущей последовательности - чтобы снять их и из cancel(), и извне. */
let activeTimers: ReturnType<typeof setTimeout>[] = [];

/** No-op handle для гейта «первый тап ещё не был» (prefetch-монтирование). */
const SILENT_HANDLE: VoiceSequenceHandle = { cancel: () => {}, totalMs: 0 };

/** Длительность шага в мс - из карт ассетов (RU и EN), с запасом для
 *  шагов без записи. Ключ слова нормализует getWordDuration
 *  (в т.ч. «Ice cream» → 'ice-cream'). */
export function stepDuration(step: VoiceStep): number {
  switch (step.kind) {
    case 'action':
      return ACTION_DURATIONS_MS[step.key] ?? FALLBACK_ACTION_MS;
    case 'letter': {
      const ms = getLetterDuration(step.letter);
      if (ms !== null) return ms;
      // EN-буква без записи (страховка, карта полная): TTS ~90 мс/символ.
      return getLang() === 'en'
        ? Math.max(FALLBACK_LETTER_MS, step.letter.length * TTS_EN_MS_PER_CHAR)
        : FALLBACK_LETTER_MS;
    }
    case 'word': {
      const ms = getWordDuration(step.word);
      if (ms !== null) return ms;
      // EN-слово без записи (moon/tree/…): TTS en-US ~90 мс/символ.
      return getLang() === 'en'
        ? Math.max(FALLBACK_WORD_MS, step.word.length * TTS_EN_MS_PER_CHAR)
        : FALLBACK_WORD_MS;
    }
    case 'ru':
      // Нет слова в карте - 0: шаг всё равно промолчит, но нулевая пауза
      // не сдвигает соседние шаги (перевод «не занимает слот»).
      return getRuTranslationDuration(step.word);
    case 'syllable':
      return getSyllableDuration(step.text);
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
  stopSyllableSound();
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

/** Сыграть один шаг; TTS-фолбэк - только для буквы и слова. */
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
    else if (step.kind === 'syllable') played = await playSyllableSound(step.text);
    else played = await playWordSound(step.word);
  } catch {
    played = false;
  }

  // Пока декодировали буфер, последовательность могла быть отменена
  // или перекрыта новой - тогда фолбэк молчит.
  if (played || token !== sequenceToken) return;

  if (step.kind === 'letter') Speech.speak(step.letter, SPEECH_OPTS);
  else if (step.kind === 'word') Speech.speak(step.word, SPEECH_OPTS);
  else if (step.kind === 'syllable') Speech.speak(step.text, SPEECH_OPTS);
  else if (step.kind === 'ru') {
    // Страховка (playRuWordSound делает TTS сам): слово в карте без записи.
    // Гейт «EN: кириллица молчит» обходим через speakRussian.
    const translation = getRuTranslation(step.word);
    if (translation) Speech.speakRussian(translation.ru);
  }
  // action: текст знает только вызывающий - без `fallback` молчим
  // (фразу не выдумываем, см. шапку файла).
  else if (step.fallback) Speech.speak(step.fallback, SPEECH_OPTS);
}

/**
 * Играет шаги последовательно: action → letter → word → syllable → tts.
 * Новый вызов отменяет предыдущий (один голосовой поток).
 * TTS-фолбэк: если mp3 для шага нет - Speech.speak.
 * Гейт «Включить озвучку» - внутри play*Sound/Speech.
 *
 * @param gapMs - пауза между шагами (по умолчанию 150)
 */
export function playVoiceSequence(
  steps: VoiceStep[],
  opts: { gapMs?: number } = {},
): VoiceSequenceHandle {
  // Правило «запуск молча»: prefetch-монтирование (web, догрев чанков в меню)
  // не может говорить - экранный mount-эффект вызвал нас без единого жеста.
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
