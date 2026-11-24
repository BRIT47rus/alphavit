import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AudioBuffer,
  AudioBufferSourceNode,
  AudioContext,
  GainNode,
} from 'react-native-audio-api';
import { getAudioContext, initAudio, resolveAssetSource } from './audioEngine';

// ─────────────────────────────────────────────────────────
// Фоновая музыка — последовательный плейлист (assets/audio/music/).
//
// • ОДИН AudioContext на приложение: играем на общем контексте
//   audioEngine (`getAudioContext`). suspend() движка при рекламе
//   (`pauseAudio('ad')`) и свёрнутой вкладке (`pauseAudio('hidden')`)
//   замораживает музыку автоматически и возобновляет её в той же позиции —
//   отдельная обработка AppState не нужна.
// • Бесшовный стык: у каждого трека ЗАРАНЕЕ запланировано затухание
//   на последней секунде (кроссфейд-окно), следующий трек стартует на
//   стыке с fade-in 0.8 c. «Дзынь» обрывом невозможен даже если таймер
//   стыка опоздал: страховка `onEnded` запускает следующий трек.
// • Громкость канала — на отдельном master-gain: ducking речи
//   (`duckMusic`/`unduckMusic`, зовёт `speech.ts`) крутит только его
//   и не конфликтует с огибающими отдельных треков.
// • Память: декодированный PCM трека — десятки МБ, поэтому в кэше живут
//   только текущий и следующий буферы. Предзагрузка — «роликом»: следующий
//   трек декодируется в фоне на 500 мс после старта текущего (вся пачка
//   из 10 буферов заняла бы 100+ МБ RAM).
// • Настройка НЕ та же, что «Включить озвучку» (Settings.soundEnabled —
//   SFX и голос): у музыки свой ключ `@alphabet_en_music_enabled`, и она
//   выживает при сбросе прогресса (см. RESET_KEEP_KEYS в storage.ts).
// ─────────────────────────────────────────────────────────

/** Плейлист: bundled asset-модули. Порядок = порядок воспроизведения. */
export const MUSIC_TRACKS = [
  require('../../assets/audio/music/music_01.mp3'),
  require('../../assets/audio/music/music_02.mp3'),
  require('../../assets/audio/music/music_03.mp3'),
  require('../../assets/audio/music/music_04.mp3'),
  require('../../assets/audio/music/music_05.mp3'),
  require('../../assets/audio/music/music_06.mp3'),
  require('../../assets/audio/music/music_07.mp3'),
  require('../../assets/audio/music/music_08.mp3'),
  require('../../assets/audio/music/music_09.mp3'),
  require('../../assets/audio/music/music_10.mp3'),
] as const;

/**
 * Иерархия громкости (громче нельзя — музыка станет не фоном):
 *   голос (Speech.speak) — системный ~1.0;
 *   SFX — 0.05–0.64 (таблица SOUND_PARAMS в audioEngine);
 *   музыка — 0.15 ≈ −16 dB: «слышно, но не мешает».
 */
export const MUSIC_VOLUME = 0.15;
/** Приглушение на время речи (ducking). */
export const MUSIC_DUCKED = 0.08;

/** Fade-in нового трека. */
const FADE_IN_S = 0.8;
/** Кроссфейд-окно на стыке треков. */
const CROSSFADE_S = 1.0;
/** Затухание при выключении/паузе. */
const FADE_OUT_S = 0.4;
/** Задержка фоновой предзагрузки следующего трека. */
const PRELOAD_DELAY_MS = 500;
/** Старт всегда чуть «в будущем» по часам контекста. */
const START_DELAY_S = 0.05;

const MUSIC_ENABLED_KEY = '@alphabet_en_music_enabled';

// ─── Состояние плеера ────────────────────────────────────

/** Один «голос» = играющий экземпляр трека. Их максимум два на стыке. */
type Voice = {
  index: number;
  source: AudioBufferSourceNode;
  /** Огибающая трека (fade-in/out); громкость канала — на master. */
  gain: GainNode;
};

let enabled = true;
/** Пауза рекламы/платформы: источник останавливается, трек начнётся заново. */
let paused = false;
let ducked = false;
let currentIndex = 0;
/** Последний запущенный голос (кроссфейд мог оставить жить предыдущий). */
let head: Voice | null = null;
const liveVoices = new Set<Voice>();
/** Кэш декодированных буферов: только текущий + следующий (см. evictAround). */
const buffers = new Map<number, AudioBuffer>();
const pendingLoads = new Map<number, Promise<AudioBuffer | null>>();
let nextTimer: ReturnType<typeof setTimeout> | null = null;
let preloadTimer: ReturnType<typeof setTimeout> | null = null;
/**
 * Токен старта: stopMusic инвалидирует все отложенные переходы — без него
 * «запаздывающий» setTimeout стыка мог бы запустить трек после mute.
 */
let startToken = 0;

function log(...args: unknown[]): void {
  if (__DEV__) console.log('[Music]', ...args);
}

// ─── Master-gain канала ──────────────────────────────────

let musicMaster: GainNode | null = null;

/**
 * Общий gain-узел всего музыкального канала. Только здесь живёт громкость
 * (MUSIC_VOLUME / MUSIC_DUCKED) — огибающие голосов пишут 0..1 поверх него.
 */
function getMusicMaster(ctx: AudioContext): GainNode {
  if (!musicMaster) {
    musicMaster = ctx.createGain();
    musicMaster.gain.value = ducked ? MUSIC_DUCKED : MUSIC_VOLUME;
    musicMaster.connect(ctx.destination);
  }
  return musicMaster;
}

// ─── Настройка (AsyncStorage) ────────────────────────────

/** Прочитать «музыка вкл/выкл» — при старте, до первого экрана. */
export async function loadMusicSettings(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(MUSIC_ENABLED_KEY);
    // Ключа нет (первый запуск) — музыка включена.
    enabled = raw !== '0';
  } catch {
    enabled = true;
  }
  log('enabled =', enabled);
  notifyEnabled();
}

export function isMusicEnabled(): boolean {
  return enabled;
}

// ─── Подписка на смену состояния (для React-контекста) ───

type EnabledListener = (on: boolean) => void;
const enabledListeners = new Set<EnabledListener>();

function notifyEnabled(): void {
  enabledListeners.forEach((cb) => {
    try {
      cb(enabled);
    } catch (e) {
      console.warn('[Music] listener error', e);
    }
  });
}

/**
 * Подписаться на вкл/выкл музыки (включая чтение настройки при старте).
 * Возвращает функцию отписки. Нужен, чтобы UI не расходился с модулем:
 * провайдер монтируется до чтения AsyncStorage и не увидел бы загрузку.
 */
export function onMusicEnabledChange(cb: EnabledListener): () => void {
  enabledListeners.add(cb);
  return () => {
    enabledListeners.delete(cb);
  };
}

// ─── Загрузка треков (lazy, по одному) ───────────────────

function ensureLoaded(index: number): Promise<AudioBuffer | null> {
  const cached = buffers.get(index);
  if (cached) return Promise.resolve(cached);
  const pending = pendingLoads.get(index);
  if (pending) return pending;

  const job = (async () => {
    try {
      const ctx = getAudioContext();
      if (!ctx) return null;
      const buffer = await ctx.decodeAudioData(resolveAssetSource(MUSIC_TRACKS[index]));
      buffers.set(index, buffer);
      return buffer;
    } catch (e) {
      // Нет файла/не декодировался — плейлист пропустит трек через страховку.
      console.warn('[Music] не удалось декодировать трек', index, e);
      return null;
    } finally {
      pendingLoads.delete(index);
    }
  })();
  pendingLoads.set(index, job);
  return job;
}

/** Оставить в кэше только текущий и следующий буферы (память!). */
function evictAround(index: number): void {
  const keep = new Set([index, (index + 1) % MUSIC_TRACKS.length]);
  for (const key of buffers.keys()) {
    if (!keep.has(key)) buffers.delete(key);
  }
}

// ─── Воспроизведение ─────────────────────────────────────

/**
 * Запустить трек: fade-in 0.8 c, ровно, затем затухание на последнем
 * кроссфейд-окне (запланировано заранее — стык без «дзыни»), таймер стыка
 * и фоновая предзагрузка следующего.
 */
function playVoice(index: number, buffer: AudioBuffer, token: number): void {
  const ctx = getAudioContext();
  if (!ctx || token !== startToken) return;

  const startAt = ctx.currentTime + START_DELAY_S;
  const endAt = startAt + buffer.duration;
  const crossAt = Math.max(startAt + FADE_IN_S, endAt - CROSSFADE_S);

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(1, startAt + FADE_IN_S);
  gain.gain.setValueAtTime(1, crossAt);
  gain.gain.linearRampToValueAtTime(0, endAt);

  source.connect(gain);
  gain.connect(getMusicMaster(ctx));

  const voice: Voice = { index, source, gain };
  liveVoices.add(voice);
  source.onEnded = () => {
    liveVoices.delete(voice);
    try {
      source.disconnect();
      gain.disconnect();
    } catch {
      // узел уже отключён — не страшно
    }
    onVoiceEnded(voice, token);
  };

  head = voice;
  currentIndex = index;
  evictAround(index);

  source.start(startAt);
  log('track', index, 'started');

  // Стык: следующий трек — на начало кроссфейд-окна. Критерий старта —
  // КОНТЕКСТНОЕ время достигло crossAt, а не «таймер сработал»: пока контекст
  // заморожен (скрытая вкладка/реклама, `pauseAudio` → suspend), currentTime
  // не идёт, и уходить в кроссфейд нельзя — на resume старый голос продолжил
  // бы играть поверх нового (задвоение). Кроме того, Chrome в скрытой вкладке
  // троттлит таймеры (после 5 мин — до раза в минуту): сработавший раньше
  // стыка таймер просто перестраивается на точный остаток. «Дзынь» обрыва
  // невозможен: у голоса заранее запланирована огибающая затухания, а страховка
  // onEnded остаётся запасным путём (2026-11-12, docs/music-double-fix-2026-11-12.md).
  const scheduleSeam = (): void => {
    const ms = Math.max(0, (crossAt - ctx.currentTime) * 1000);
    nextTimer = setTimeout(() => {
      nextTimer = null;
      const c = getAudioContext();
      if (c) {
        const remainS = crossAt - c.currentTime;
        if (remainS > 0.05) {
          // Стык в контекстном времени ещё не наступил (suspend или троттлинг).
          scheduleSeam();
          return;
        }
      }
      void advanceTo((index + 1) % MUSIC_TRACKS.length, token, voice);
    }, ms);
  };
  if (nextTimer) clearTimeout(nextTimer); // таймер предыдущего голоса (страховка onEnded его не оставит висеть)
  scheduleSeam();

  // Фоновая предзагрузка следующего — «роликом», с задержкой между загрузками.
  if (preloadTimer) clearTimeout(preloadTimer);
  preloadTimer = setTimeout(() => {
    preloadTimer = null;
    if (token !== startToken) return;
    void ensureLoaded((index + 1) % MUSIC_TRACKS.length);
  }, PRELOAD_DELAY_MS);
}

/**
 * Перейти к следующему треку. Старый к этому моменту уже затухает по своей
 * огибающей, новый стартует с fade-in — кроссфейд получается параллельным.
 *
 * `expectedHead` — чей таймер/страховка вызвал переход (играющий голос или
 * null после его конца). Если `head` уже другой — что-то стартовало/остановилось
 * во время загрузки, и переход отменяется.
 */
async function advanceTo(index: number, token: number, expectedHead: Voice | null): Promise<void> {
  if (token !== startToken || !enabled || paused) return;
  if (head && head.index === index) return;

  const buffer = await ensureLoaded(index);
  if (token !== startToken || !enabled || paused) return;
  if (head !== expectedHead) return; // во время загрузки стык потерял актуальность

  if (!buffer) {
    // Файл не декодировался — повторим через секунду (страховка onEnded
    // остаётся запасным путём).
    setTimeout(() => {
      void advanceTo(index, token, expectedHead);
    }, 1000);
    return;
  }
  // Контекст заморожен (скрытая вкладка/реклама) — планировать голос нельзя:
  // на resume старый трек продолжил бы играть поверх нового (задвоение).
  // Стык не теряется: либо таймер стыка перестроится (scheduleSeam в playVoice),
  // либо страховка onEnded запустит следующий трек по факту конца текущего.
  const ctx = getAudioContext();
  if (ctx && ctx.state !== 'running') {
    setTimeout(() => {
      void advanceTo(index, token, expectedHead);
    }, 1000);
    return;
  }
  playVoice(index, buffer, token);
}

/** Страховка стыка: трек кончился, а следующий не запущен (опоздал таймер). */
function onVoiceEnded(voice: Voice, token: number): void {
  if (head !== voice) return; // следующий уже играет — обычный кроссфейд
  head = null;
  if (token !== startToken || !enabled || paused) return;
  void advanceTo((voice.index + 1) % MUSIC_TRACKS.length, token, null);
}

// ─── Публичное API ───────────────────────────────────────

/**
 * Запустить музыку (идемпотентно). На вебе контекст до первого тапа
 * suspended — трек стартует сразу, как только audioEngine возобновит
 * контекст по первому указателю (installWebUnlock), поэтому вызов
 * из `_layout` «вслепую» безопасен.
 */
export async function startMusic(): Promise<void> {
  if (!enabled || paused) return;
  if (head) return;

  startToken++;
  const token = startToken;

  // Контекст создаётся в audioEngine.initAudio (идемпотентно). Если движок
  // недоступен (Expo Go, сборка без prebuild) — тихо выходим: игра без музыки.
  await initAudio();
  const ctx = getAudioContext();
  if (!ctx || token !== startToken || !enabled || paused || head) return;

  const buffer = await ensureLoaded(currentIndex);
  if (!buffer || token !== startToken || !enabled || paused || head) return;
  playVoice(currentIndex, buffer, token);
}

/**
 * Прогреть ПЕРВЫЙ трек плейлиста в кэш (без игры) — часть «стартового минимума»
 * блокирующего splash (2026-11-09): после снятия загрузки музыка заиграет
 * с первого тапа без network+decode задержки. Идемпотентно: буфер уже в кэше —
 * мгновенный resolve. Больше первого трека НЕ греем (каждый трек — десятки МБ
 * PCM, полный плейлист не влезает — см. шапку файла).
 * false — файл не декодировался (нет сети/движка): startMusic повторит попытку.
 */
export async function prewarmFirstTrack(): Promise<boolean> {
  await initAudio();
  const buffer = await ensureLoaded(0);
  return buffer !== null;
}

/** Выключить музыку с плавным затуханием (mute, пауза рекламы). */
export function stopMusic(): void {
  startToken++; // отложенные переходы/предзагрузки инвалидируются
  if (nextTimer) {
    clearTimeout(nextTimer);
    nextTimer = null;
  }
  if (preloadTimer) {
    clearTimeout(preloadTimer);
    preloadTimer = null;
  }

  const ctx = getAudioContext();
  const voice = head;
  head = null;
  if (!ctx || !voice) return;

  // Затухание «из текущего значения» — без щелчка; стоп по часам контекста.
  voice.gain.gain.cancelScheduledValues(ctx.currentTime);
  voice.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_OUT_S / 3);
  try {
    voice.source.stop(ctx.currentTime + FADE_OUT_S * 1.5);
  } catch {
    // уже остановлен (дозвучал)
  }
  log('stopped');
}

/** Тумблер музыки (кнопка в шапке, тумблер родительской зоны). Сохраняет выбор. */
export function setMusicEnabled(on: boolean): void {
  if (enabled === on) return;
  enabled = on;
  AsyncStorage.setItem(MUSIC_ENABLED_KEY, on ? '1' : '0').catch(() => {});
  notifyEnabled();
  log('enabled =', on);
  if (!on) {
    stopMusic();
  } else if (!paused) {
    void startMusic();
  }
}

/**
 * Пауза (реклама `beginAd`, `game_api_pause`). Источник останавливается —
 * после паузы текущий трек начнётся заново.
 *
 * ⚠️ Свёрнутая вкладка/приложение — НЕ через это: там контекст замораживает
 * audioEngine (`pauseAudio('hidden')`), и музыка продолжается с той же
 * позиции после возврата.
 */
export function pauseMusic(): void {
  if (paused) return;
  paused = true;
  stopMusic();
  log('paused');
}

export function resumeMusic(): void {
  if (!paused) return;
  paused = false;
  log('resumed');
  if (enabled) void startMusic();
}

/** Приглушить на время речи (зовёт speech.ts вокруг каждого Speak.speak). */
export function duckMusic(): void {
  if (ducked) return;
  ducked = true;
  const ctx = getAudioContext();
  if (!ctx || !musicMaster) return;
  // Быстрое приглушение из текущего значения, без скачков.
  musicMaster.gain.setTargetAtTime(MUSIC_DUCKED, ctx.currentTime, 0.05);
  log('ducked');
}

/** Вернуть громкость после речи. */
export function unduckMusic(): void {
  if (!ducked) return;
  ducked = false;
  const ctx = getAudioContext();
  if (!ctx || !musicMaster) return;
  musicMaster.gain.setTargetAtTime(MUSIC_VOLUME, ctx.currentTime, 0.15);
  log('unducked');
}
