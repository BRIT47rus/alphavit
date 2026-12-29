import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AudioBuffer,
  AudioBufferSourceNode,
  AudioContext,
  GainNode,
} from 'react-native-audio-api';
import { roundPlaylist, type MusicScene } from './roundPlaylist';
import { getAudioContext, initAudio, musicOutput, resolveAssetSource } from './audioEngine';

// ─────────────────────────────────────────────────────────
// Фоновая музыка - последовательный плейлист (assets/audio/music/).
//
// Треки из локальной библиотеки игры. В каждом мире своя подборка.
// Общая шина audioEngine приглушает музыку во время речи и паузы.
//
// Ключ настройки свой: @laberint_music_enabled - не пересекается с
// азбукой на том же домене game.bukwosha.ru.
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

/** Громкость канала музыки: «слышно, но не мешает» (≈ −16 dB). */
export const MUSIC_VOLUME = 0.15;

/** Fade-in нового трека. */
const FADE_IN_S = 0.8;
/** Кроссфейд-окно на стыке треков. */
const CROSSFADE_S = 1.0;
/** Затухание при выключении. */
const FADE_OUT_S = 0.4;
/** Задержка фоновой предзагрузки следующего трека. */
const PRELOAD_DELAY_MS = 500;
/** Старт всегда чуть «в будущем» по часам контекста. */
const START_DELAY_S = 0.05;

const MUSIC_ENABLED_KEY = '@laberint_music_enabled';

// ─── Состояние плеера ────────────────────────────────────

/** Один «голос» = играющий экземпляр трека. Максимум два на стыке. */
type Voice = {
  index: number;
  source: AudioBufferSourceNode;
  /** Огибающая трека (fade-in/out); громкость канала - на master. */
  gain: GainNode;
};

let enabled = true;
let currentIndex = 0;
let order = MUSIC_TRACKS.map((_, i) => i);

function nextTrack(index: number) {
  return order[(order.indexOf(index) + 1) % order.length]!;
}
/** Последний запущенный голос (кроссфейд мог оставить жить предыдущий). */
let head: Voice | null = null;
const liveVoices = new Set<Voice>();
/** Кэш декодированных буферов: только текущий + следующий. */
const buffers = new Map<number, AudioBuffer>();
const pendingLoads = new Map<number, Promise<AudioBuffer | null>>();
let nextTimer: ReturnType<typeof setTimeout> | null = null;
let preloadTimer: ReturnType<typeof setTimeout> | null = null;
/**
 * Токен старта: stopMusic инвалидирует все отложенные переходы - без него
 * «запаздывающий» setTimeout стыка мог бы запустить трек после mute.
 */
let startToken = 0;

function log(...args: unknown[]): void {
  if (__DEV__) console.log('[Music]', ...args);
}

// ─── Master-gain канала ──────────────────────────────────

let musicMaster: GainNode | null = null;
let chaseVoice: Voice | null = null;
let chaseRequest = 0;

// Основной трек продолжает идти под погоней и возвращается с того же места
// по игровым часам. Смена состояния во время загрузки отменяет переход.
function blendChase(active: boolean) {
  const ctx = getAudioContext();
  if (!ctx || !musicMaster) return;
  const gain = musicMaster.gain;
  gain.cancelScheduledValues(ctx.currentTime);
  gain.setTargetAtTime(active ? 0 : MUSIC_VOLUME, ctx.currentTime, active ? 0.1 : 0.2);
}

function endChase() {
  chaseRequest++;
  const previous = chaseVoice;
  if (!previous) return;
  chaseVoice = null;
  blendChase(false);
  const ctx = getAudioContext();
  if (ctx) fadeOut(previous, ctx);
}

export async function playChase(active: boolean) {
  if (!active) { endChase(); return; }
  if (!enabled || chaseVoice) return;
  const request = ++chaseRequest;
  const index = currentIndex === 4 ? 3 : 4;
  const buffer = await ensureLoaded(index);
  const ctx = getAudioContext();
  if (!buffer || !ctx || !enabled || request !== chaseRequest || currentIndex === index) return;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.connect(gain);
  gain.connect(musicOutput());
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(MUSIC_VOLUME, ctx.currentTime + 0.38);
  source.onEnded = () => {
    if (chaseVoice?.source === source) {
      chaseVoice = null;
      blendChase(false);
    }
    source.disconnect();
    gain.disconnect();
  };
  // Сразу к ритмичной части, без тихого вступления.
  source.start(ctx.currentTime, Math.min(8, buffer.duration * 0.2));
  chaseVoice = { source, gain, index };
  blendChase(true);
}

/**
 * Общий gain-узел музыкального канала. Громкость живёт только здесь
 * (MUSIC_VOLUME); огибающие голосов пишут 0..1 поверх него.
 */
function getMusicMaster(ctx: AudioContext): GainNode {
  if (!musicMaster) {
    musicMaster = ctx.createGain();
    musicMaster.gain.value = MUSIC_VOLUME;
    musicMaster.connect(musicOutput());
  }
  return musicMaster;
}

// ─── Настройка (AsyncStorage) ────────────────────────────

/** Прочитать «музыка вкл/выкл» - при старте, до первого экрана. */
export async function loadMusicSettings(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(MUSIC_ENABLED_KEY);
    // Ключа нет (первый запуск) - музыка включена.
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

// ─── Подписка на смену состояния ────────────────────────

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
 * Подписаться на вкл/выкл музыки. Возвращает функцию отписки - UI-кнопка
 * монтируется раньше чтения AsyncStorage и должна догнать загрузку.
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
      const buffer = await ctx.decodeAudioData(resolveAssetSource(MUSIC_TRACKS[index]!));
      if (index === currentIndex || index === nextTrack(currentIndex)) buffers.set(index, buffer);
      return buffer;
    } catch (e) {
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
  const keep = new Set([index, nextTrack(index)]);
  for (const key of buffers.keys()) {
    if (!keep.has(key)) buffers.delete(key);
  }
}

// ─── Воспроизведение ─────────────────────────────────────

/**
 * Запустить трек: fade-in, затем затухание на последнем кроссфейд-окне
 * (запланировано заранее - стык без «дзыни»), таймер стыка и фоновая
 * предзагрузка следующего.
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
      // узел уже отключён - не страшно
    }
    onVoiceEnded(voice, token);
  };

  head = voice;
  currentIndex = index;
  evictAround(index);

  source.start(startAt);
  log('track', index, 'started');

  // Стык: следующий трек - на начало кроссфейд-окна. Критерий - КОНТЕКСТНОЕ
  // время достигло crossAt, а не «таймер сработал»: пока контекст заморожен
  // (скрытая вкладка, `pauseAudio('hidden')` → suspend), currentTime не
  // идёт, и уходить в кроссфейд нельзя - на resume старый голос продолжил
  // бы играть поверх нового (двоение). Троттлинг таймеров в скрытой вкладке
  // страхуется перестройкой на точный остаток.
  const scheduleSeam = (): void => {
    if (token !== startToken) return;
    const ms = Math.max(0, (crossAt - ctx.currentTime) * 1000);
    nextTimer = setTimeout(() => {
      nextTimer = null;
      const c = getAudioContext();
      if (c) {
        const remainS = crossAt - c.currentTime;
        if (remainS > 0.05) {
          // Стык в контекстном времени ещё не наступил (suspend/троттлинг).
          scheduleSeam();
          return;
        }
      }
      void advanceTo(nextTrack(index), token, voice);
    }, ms);
  };
  if (nextTimer) clearTimeout(nextTimer);
  scheduleSeam();

  // Фоновая предзагрузка следующего - «роликом», с задержкой.
  if (preloadTimer) clearTimeout(preloadTimer);
  preloadTimer = setTimeout(() => {
    preloadTimer = null;
    if (token !== startToken) return;
    void ensureLoaded(nextTrack(index));
  }, PRELOAD_DELAY_MS);
}

/**
 * Перейти к следующему треку. Старый к этому моменту затухает по своей
 * огибающей, новый стартует с fade-in - кроссфейд параллельный.
 */
async function advanceTo(index: number, token: number, expectedHead: Voice | null): Promise<void> {
  if (token !== startToken || !enabled) return;
  if (head && head.index === index) return;

  const buffer = await ensureLoaded(index);
  if (token !== startToken || !enabled) return;
  if (head !== expectedHead) return; // во время загрузки стык потерял актуальность

  if (!buffer) {
    // Файл не декодировался - повторим через секунду (страховка onEnded
    // остаётся запасным путём).
    setTimeout(() => {
      void advanceTo(index, token, expectedHead);
    }, 1000);
    return;
  }
  // Контекст заморожен (скрытая вкладка) - планировать голос нельзя:
  // на resume старый трек продолжил бы играть поверх нового (двоение).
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
  if (head !== voice) return; // следующий уже играет - обычный кроссфейд
  head = null;
  if (token !== startToken || !enabled) return;
  void advanceTo(nextTrack(voice.index), token, null);
}

// ─── Публичное API ───────────────────────────────────────

/**
 * Запустить музыку (идемпотентно). На вебе контекст до первого тапа
 * suspended - трек стартует сразу, как только audioEngine возобновит
 * контекст по первому указателю, поэтому вызов из `_layout` «вслепую»
 * безопасен.
 */
export async function startMusic(): Promise<void> {
  if (!enabled) return;
  if (head) return;

  startToken++;
  const token = startToken;

  // Контекст создаётся в audioEngine.initAudio (идемпотентно). Если движок
  // недоступен - тихо выходим: игра без музыки.
  await initAudio();
  const ctx = getAudioContext();
  if (!ctx || token !== startToken || !enabled || head) return;

  const buffer = await ensureLoaded(currentIndex);
  if (!buffer || token !== startToken || !enabled || head) return;
  playVoice(currentIndex, buffer, token);
}

/**
 * Прогреть ПЕРВЫЙ трек плейлиста в кэш (без игры): после снятия сплэша
 * музыка заиграет с первого тапа без network+decode задержки.
 */
export async function prewarmFirstTrack(): Promise<boolean> {
  await initAudio();
  const buffer = await ensureLoaded(0);
  return buffer !== null;
}

/** Выключить музыку с плавным затуханием (кнопка, уход из приложения). */
export function stopMusic(): void {
  endChase();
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
  head = null;
  if (!ctx) return;
  for (const voice of liveVoices) {
    fadeOut(voice, ctx);
  }
  log('stopped');
}

function fadeOut(voice: Voice, ctx: AudioContext) {
  try {
    voice.gain.gain.cancelScheduledValues(ctx.currentTime);
    voice.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_OUT_S / 3);
    voice.source.stop(ctx.currentTime + FADE_OUT_S * 1.5);
  } catch { /* Уже закончился. */ }
}

/** Начинаем переход только когда новый трек готов. При плохой сети
 * остаётся старый трек, а запоздалый декод не возвращает звук после mute. */
let roundRequest = 0;

export async function playRoundMusic(scene: MusicScene, round: number): Promise<void> {
  endChase();
  const request = ++roundRequest;
  const selection = roundPlaylist(scene, round, currentIndex);
  const index = selection[0]!;
  if (!enabled) {
    order = selection;
    currentIndex = index;
    evictAround(index);
    return;
  }
  const token = startToken;
  const buffer = await ensureLoaded(index);
  const ctx = getAudioContext();
  if (request !== roundRequest || !enabled || token !== startToken || !buffer || !ctx) return;
  order = selection;
  if (head?.index === index) return;
  const old = head;
  buffers.set(index, buffer);
  playVoice(index, buffer, ++startToken);
  if (old) fadeOut(old, ctx);
}

/** Тумблер музыки (кнопка в шапке). Сохраняет выбор в AsyncStorage. */
export function setMusicEnabled(on: boolean): void {
  if (enabled === on) return;
  enabled = on;
  AsyncStorage.setItem(MUSIC_ENABLED_KEY, on ? '1' : '0').catch(() => {});
  notifyEnabled();
  log('enabled =', on);
  if (!on) {
    stopMusic();
  } else {
    void startMusic();
  }
}
