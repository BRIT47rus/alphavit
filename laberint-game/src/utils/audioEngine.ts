import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import type {
  AudioBuffer,
  GainNode,
  AudioBufferSourceNode,
  AudioContext,
} from 'react-native-audio-api';

// ─────────────────────────────────────────────────────────
// Единая точка входа для звуков «Лабиринтов».
//
// Облегчённый порт audioEngine корневого Буквоша (ru-азбука):
// • ОДИН AudioContext на всё приложение (создаётся в initAudio);
// • mp3 декодируются в AudioBuffer по требованию и кэшируются по ключу;
// • на каждый playSound - новый source-узел (звуки свободно накладываются);
// • любой сбой (нет модуля/нет Web Audio) тихо глотается: игра молчит,
//   но работает;
// • вкладка и реклама независимо блокируют воспроизведение.
// Эффекты смешиваются с речью, но не перекрывают её.

type AudioSource = number | number[];

const SOUND_SOURCES = {
  click: require('../../assets/sounds/click.mp3'),
  correct: require('../../assets/sounds/correct.mp3'),
  wrong: require('../../assets/sounds/wrong.mp3'),
  star: require('../../assets/sounds/star.mp3'),
  // «Фанфары» победы - два варианта (случайный выбор)
  win: [
    require('../../assets/sounds/win.mp3'),
    require('../../assets/sounds/win2.mp3'),
  ],
  // Котёнок стукнулся о стену
  bonk: require('../../assets/sounds/bonk.mp3'),
  // Сбор буквы - как «змейка съела букву» в азбуке
  chomp: [
    require('../../assets/sounds/chomp.mp3'),
    require('../../assets/sounds/chomp2.mp3'),
  ],
  // Пёсик появился на поле
  magic: require('../../assets/sounds/magic.mp3'),
  step: [require('../../assets/sounds/paw.mp3'), require('../../assets/sounds/paw2.mp3')],
  rustle: [require('../../assets/sounds/step.mp3'), require('../../assets/sounds/step2.mp3')],
  snowStep: require('../../assets/sounds/step3.mp3'),
  jump: require('../../assets/sounds/jump.mp3'),
  bone: require('../../assets/sounds/bone.mp3'),
  sniff: require('../../assets/sounds/sniff.mp3'),
  dogAlert: require('../../assets/sounds/alert.mp3'),
  letter_vowel: require('../../assets/sounds/bubble.mp3'),
  letter_consonant: require('../../assets/sounds/soft-tap.mp3'),
  secret_passage: require('../../assets/sounds/secret_passage.mp3'),
  powerup_slow: require('../../assets/sounds/powerup_slow.mp3'),
  powerup_freeze: require('../../assets/sounds/crystal.mp3'),
  // Мурр при поглаживании котика в меню.
  pet: require('../../assets/sounds/pet.mp3'),
  // Портал: короткий «вжух» переноса в другой конец лабиринта.
  whoosh: [
    require('../../assets/sounds/whoosh.mp3'),
    require('../../assets/sounds/whoosh2.mp3'),
    require('../../assets/sounds/whoosh3.mp3'),
  ],
  // Награда-наклейка (стадия, секретное слово).
  bonus: require('../../assets/sounds/bonus.mp3'),
} as const satisfies Record<string, AudioSource>;

export type AudioKey = keyof typeof SOUND_SOURCES;

/** Параметры одного звука: volume - АБСОЛЮТНЫЙ итоговый gain (не множитель). */
export type PlayOpts = {
  volume?: number;
  rate?: number;
};

/**
 * Иерархия громкости как в корневом проекте: клики/UI −26 LUFS, события
 * −20…−22, награды −19, фанфары −17. `rate = 1` у всех (файлы уже нужной
 * высоты - двойная правка питча кодом запрещена правилом корня).
 */
const SOUND_PARAMS: Record<
  AudioKey,
  { volume: number; rate: number } | { volume: number; rate: number }[]
> = {
  // Самый частый звук: тихий опорный клик.
  click: { volume: 0.437, rate: 1 },
  // «Тёплое арпеджио» верного ответа (победа в раунде).
  correct: { volume: 0.785, rate: 1 },
  // «Плюх / не туда»: пёсик догнал, звезда закрыта.
  wrong: { volume: 0.156, rate: 1 },
  // Звезда уровня.
  star: { volume: 0.63, rate: 1 },
  // Фанфары победы: один gain на группу (разброс < 2 dB).
  win: { volume: 0.21, rate: 1 },
  // Глухой удар о стену.
  bonk: { volume: 0.22, rate: 1 },
  // Буква собрана: два варианта, разброс > 2 dB - индивидуальные gain.
  chomp: [
    { volume: 0.44, rate: 1 },
    { volume: 0.253, rate: 1 },
  ],
  // Пёсик выбежал на поле.
  magic: { volume: 0.424, rate: 1 },
  step: [{ volume: 0.045, rate: 1 }, { volume: 0.29, rate: 1 }],
  rustle: [{ volume: .054, rate: 1 }, { volume: .047, rate: 1 }],
  snowStep: { volume: .048, rate: 1 },
  jump: { volume: 0.14, rate: 1 },
  bone: { volume: 0.66, rate: 1 },
  sniff: { volume: 0.78, rate: 1 },
  dogAlert: { volume: 0.18, rate: 1 },
  letter_vowel: { volume: 0.11, rate: 1 },
  letter_consonant: { volume: 0.21, rate: 1 },
  secret_passage: { volume: 0.35, rate: 1 },
  powerup_slow: { volume: 0.4, rate: 1 },
  powerup_freeze: { volume: 0.19, rate: 1 },
  // Громкости - из SOUND_PARAMS корня (замеры ebur128).
  pet: { volume: 0.243, rate: 1 },
  whoosh: [
    { volume: 0.193, rate: 1 },
    { volume: 0.268, rate: 1 },
    { volume: 0.204, rate: 1 },
  ],
  bonus: { volume: 0.549, rate: 1 },
};

let audioContext: AudioContext | null = null;
/** Буферы по ключу - массив в том же порядке, что SOUND_SOURCES[key]. */
const buffers = new Map<AudioKey, AudioBuffer[]>();
const activeSources = new Set<AudioBufferSourceNode>();
let initialized = false;
let failed = false;
let initPromise: Promise<void> | null = null;
let webUnlockInstalled = false;
let appStateInstalled = false;

/** Причины паузы. Рекламы нет - остаётся свёрнутая вкладка. */
export type AudioPauseReason = 'hidden' | 'ad';
const pauseReasons = new Set<AudioPauseReason>();

// ─── Разблокировка веб-аудио первым жестом ───────────────

let webGestureSeen = false;
let startOnGesture: (() => void) | null = null;

export function hasGameAction() { return webGestureSeen; }

function registerAction() {
  webGestureSeen = true;
  if (startOnGesture) {
    const start = startOnGesture;
    startOnGesture = null;
    start();
  }
}

export function afterFirstAction(start: () => void) {
  if (webGestureSeen) start();
  else startOnGesture = start;
  return () => { if (startOnGesture === start) startOnGesture = null; };
}
let webGestureWatchInstalled = false;

const UNLOCK_EVENT_TYPES = ['pointerdown', 'touchstart', 'keydown', 'click'] as const;

function installEarlyGestureWatch() {
  if (webGestureWatchInstalled || Platform.OS !== 'web') return;
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  webGestureWatchInstalled = true;
  const mark = registerAction;
  window.addEventListener('pointerdown', mark, { passive: true });
  window.addEventListener('touchstart', mark, { passive: true });
  window.addEventListener('keydown', mark);
  window.addEventListener('click', mark);
}

// Ставится при первом import модуля (раньше любых эффектов экранов).
installEarlyGestureWatch();

function installWebUnlock() {
  if (webUnlockInstalled || Platform.OS !== 'web') return;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  webUnlockInstalled = true;

  const unlock = () => {
    if (pauseReasons.size > 0) return;
    void resumeAudio().then(() => {
      if (audioContext && audioContext.state === 'running') {
        for (const type of UNLOCK_EVENT_TYPES) window.removeEventListener(type, unlock);
      }
    });
  };

  for (const type of UNLOCK_EVENT_TYPES) {
    window.addEventListener(
      type,
      unlock,
      type === 'pointerdown' || type === 'touchstart' ? { passive: true } : undefined,
    );
  }
  // Жест уже был (тап «раньше движка») - возобновляем немедленно.
  const activation = (typeof navigator !== 'undefined'
    ? (navigator as Navigator & { userActivation?: { hasStickyActivation?: boolean } | null }).userActivation
    : null);
  const sticky = activation?.hasStickyActivation === true;
  if (webGestureSeen || sticky) unlock();
}

/** Источник для decodeAudioData: на native - модуль, на web - URI. */
function resolveSource(source: number): number | string {
  if (Platform.OS !== 'web') return source;
  try {
    return Asset.fromModule(source).uri;
  } catch {
    return source;
  }
}

/**
 * Свёрнутая вкладка - звук замолкает, возврат - оживает. AppState
 * работает и на native, и на web (Page Visibility API под капотом RN-web).
 */
function installAppStateHandling() {
  if (appStateInstalled) return;
  appStateInstalled = true;

  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void resumeAudio('hidden');
    } else {
      pauseAudio('hidden');
    }
  });
}

/** Запрос звука, пришедший до готовности движка (самый первый тап). */
let pendingSound: { key: AudioKey; opts?: PlayOpts } | null = null;

function flushPendingSound() {
  const pending = pendingSound;
  pendingSound = null;
  if (pending) playSound(pending.key, pending.opts);
}

/**
 * Нативный модуль звука подгружается лениво: без него (Expo Go, браузер
 * без Web Audio) игра продолжает работать молча, бандл не падает.
 */
function loadAudioContextCtor(): (new () => AudioContext) | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- ленивая загрузка: без модуля игра работает молча
    const mod: unknown = require('react-native-audio-api');
    const ctor = (mod as { AudioContext?: new () => AudioContext }).AudioContext;
    return typeof ctor === 'function' ? ctor : null;
  } catch {
    return null;
  }
}

export function initAudio(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const AudioContextCtor = loadAudioContextCtor();
      if (!AudioContextCtor) {
        failed = true;
        initialized = true;
        flushPendingSound();
        console.warn('[audio] react-native-audio-api недоступен - играем без звука');
        return;
      }
      audioContext = new AudioContextCtor();
      installWebUnlock();
      installAppStateHandling();

      initialized = true;
      flushPendingSound();
      // До первого тапа нужен только щелчок. Остальные эффекты греем
      // с первого действия. Если звук нужен раньше, playSound использует
      // тот же кеш, в том числе ещё выполняющиеся запросы.
      void getBuffersFor('click').catch(() => {});
    } catch (e) {
      failed = true;
      initialized = true;
      console.warn('[audio] engine unavailable', e);
    }
  })();

  return initPromise;
}

let warming = false;
export async function warmRoundSounds() {
  if (warming || !effectsEnabled || !audioContext || failed) return;
  warming = true;
  const keys = Object.keys(SOUND_SOURCES) as AudioKey[];
  while (keys.length && effectsEnabled) {
    await Promise.all(keys.splice(0, 3).map(key => getBuffersFor(key).catch(() => [])));
    if (keys.length) await new Promise(resolve => setTimeout(resolve, 55));
  }
  warming = false;
}

/** Декоды по ключу: in-flight промисы (мимо buffers - для ретрая). */
const keyDecodes = new Map<AudioKey, Promise<AudioBuffer[]>>();

function getBuffersFor(key: AudioKey): Promise<AudioBuffer[]> {
  const cached = buffers.get(key);
  if (cached) return Promise.resolve(cached);

  const inflight = keyDecodes.get(key);
  if (inflight) return inflight;

  const decode = (async () => {
    const context = audioContext;
    if (!context) return [];
    const raw = SOUND_SOURCES[key];
    const list = Array.isArray(raw) ? raw : [raw];
    const decoded = await Promise.all(
      list.map(async (s) => {
        try {
          return await context.decodeAudioData(resolveSource(s));
        } catch (e) {
          console.warn(`[audio] failed to load "${key}"`, e);
          return null;
        }
      }),
    );
    const ok = decoded.filter((b): b is AudioBuffer => b !== null);
    if (ok.length === 0) {
      keyDecodes.delete(key); // повторная попытка на следующем play
      return [];
    }
    buffers.set(key, ok);
    return ok;
  })();
  keyDecodes.set(key, decode);
  void decode.then((res) => {
    if (res.length > 0 && keyDecodes.get(key) === decode) keyDecodes.delete(key);
  });
  decode.catch(() => {});
  return decode;
}

/**
 * Приостановить звук (свёрнутая вкладка): играющие эффекты гасим, контекст
 * suspend-им; новых playSound не будет, пока пауза не снята.
 */
export function pauseAudio(reason: AudioPauseReason): void {
  pauseReasons.add(reason);
  if (!audioContext) return;

  stopAllSounds();
  if (audioContext.state === 'running') {
    void audioContext.suspend().catch(() => {});
  }
}

/** Снять паузу. Без аргумента - снимает все причины. */
export function resumeAudio(reason?: AudioPauseReason): Promise<void> {
  if (reason) {
    pauseReasons.delete(reason);
  }

  if (pauseReasons.size > 0) return Promise.resolve();
  if (!audioContext || audioContext.state !== 'suspended') return Promise.resolve();
  return audioContext.resume().catch(() => {});
}

/** Готов ли движок: контекст создан. */
export function isAudioReady(): boolean {
  return initialized && audioContext !== null;
}

/** Движок недоступен - звуковой канал молчит (игра работает). */
export function isEngineFailed(): boolean {
  return failed;
}

/**
 * Общий AudioContext приложения - единственный. Фоновая музыка играет на
 * нём же (musicPlayer), поэтому suspend свёрнутой вкладки замораживает
 * и музыку, а после возврата она продолжается с той же позиции.
 */
export function getAudioContext(): AudioContext | null {
  return audioContext;
}

/** Источник для decodeAudioData из musicPlayer. */
export function resolveAssetSource(source: number): number | string {
  return resolveSource(source);
}

const EFFECTS_KEY = '@laberint_effects_enabled';
let effectsEnabled = true;

export function areEffectsEnabled() { return effectsEnabled; }

export async function loadEffectsSetting() {
  effectsEnabled = (await AsyncStorage.getItem(EFFECTS_KEY).catch(() => null)) !== '0';
}

export function setEffectsEnabled(on: boolean) {
  effectsEnabled = on;
  if (!on) stopEffects();
  void AsyncStorage.setItem(EFFECTS_KEY, on ? '1' : '0').catch(() => {});
}

let soundEpoch = 0;
const lastPlayed = new Map<AudioKey, number>();
const cooldowns: Partial<Record<AudioKey, number>> = {
  step: 160, snowStep: 470, rustle: 510, bonk: 720, star: 180, magic: 360, wrong: 420, dogAlert: 900, sniff: 450,
};

export function stopAllSounds(): void {
  stopSpeech();
  stopEffects();
}

function stopEffects() {
  soundEpoch++;
  lastPlayed.clear();
  pendingSound = null;
  for (const source of [...activeSources]) {
    try {
      source.stop();
    } catch {
      // уже остановлен
    }
    activeSources.delete(source);
  }
}

// ─── Произвольные записи (голос, стихи) ─────────────────
// Не SFX: своего ключа в SOUND_SOURCES у них нет, кэш - по asset-модулю.
const assetBuffers = new Map<number, AudioBuffer>();
const assetInflight = new Map<number, Promise<AudioBuffer | null>>();

function getAssetBuffer(source: number): Promise<AudioBuffer | null> {
  const cached = assetBuffers.get(source);
  if (cached) return Promise.resolve(cached);
  const inflight = assetInflight.get(source);
  if (inflight) return inflight;
  const decode = (async () => {
    const context = audioContext;
    if (!context) return null;
    try {
      const buffer = await context.decodeAudioData(resolveSource(source));
      // Длинные стихи не должны навсегда занимать память на телефоне.
      if (assetBuffers.size >= 24) assetBuffers.delete(assetBuffers.keys().next().value!);
      assetBuffers.set(source, buffer);
      return buffer;
    } catch {
      return null;
    } finally {
      assetInflight.delete(source);
    }
  })();
  assetInflight.set(source, decode);
  return decode;
}

// Все записи речи, включая стихи, идут через один канал. Последний запрос
// отменяет предыдущую цепочку даже при медленном декодировании первого слова.
let speechEpoch = 0;
let narration: AudioBufferSourceNode | null = null;
let musicBus: GainNode | null = null;
let effectBus: GainNode | null = null;
let speaking = false;
let quiet = false;

function balance() {
  if (!audioContext) return;
  const now = audioContext.currentTime;
  const ramp = (bus: GainNode | null, level: number) => {
    if (!bus) return;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(level, now, level < 1 ? 0.035 : 0.22);
  };
  ramp(musicBus, quiet ? 0.16 : speaking ? 0.28 : 1);
  ramp(effectBus, speaking ? 0.42 : 1);
}

function bus(music: boolean): GainNode {
  const ctx = audioContext!;
  const node = ctx.createGain();
  node.gain.value = music ? (quiet ? 0.16 : speaking ? 0.28 : 1) : speaking ? 0.42 : 1;
  node.connect(ctx.destination);
  return node;
}

export function musicOutput(): GainNode {
  return musicBus ??= bus(true);
}

export function softenMusic(value: boolean): void {
  quiet = value;
  balance();
}

export function stopSpeech(): void {
  speechEpoch++;
  const previous = narration;
  narration = null;
  if (previous) {
    try { previous.stop(); } catch { /* Уже закончилась. */ }
  }
  if (speaking) {
    speaking = false;
    balance();
  }
}

export function playSpeech(sequence: readonly (number | undefined)[], delay = 0): void {
  if (!audioContext || failed || pauseReasons.size || !sequence.some(Boolean)) return;
  const ctx = audioContext;
  stopSpeech();
  const ticket = speechEpoch;
  if (ctx.state === 'suspended') void resumeAudio();
  const clips = sequence.filter((item): item is number => item !== undefined).map(getAssetBuffer);
  async function next(i: number) {
    if (ticket !== speechEpoch || pauseReasons.size) return;
    if (i >= clips.length) {
      stopSpeech();
      return;
    }
    const buffer = await clips[i];
    if (ticket !== speechEpoch || pauseReasons.size) return;
    if (!buffer) { void next(i + 1); return; }
    try {
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(ctx.destination);
      narration = node;
      speaking = true;
      balance();
      node.onEnded = () => {
        try { node.disconnect(); } catch { /* Контекст уже закрыт. */ }
        if (narration !== node) return;
        narration = null;
        void next(i + 1);
      };
      node.start(ctx.currentTime + (i === 0 ? delay : 0.045));
    } catch { stopSpeech(); }
  }
  void next(0);
}

/** Равнизу 0.5..2 звучит уже как артефакт - зажимаем. */
function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  return Math.min(2, Math.max(0.5, rate));
}

/**
 * Воспроизвести звук: новый source-узел на каждый вызов (накладываются).
 * У ключа с вариантами выбирается случайный - звук не приедается.
 * Первый тап до готовности движка запоминается и играется сразу после init.
 */
export function playSound(key: AudioKey, opts?: PlayOpts): void {
  if (failed || pauseReasons.size > 0) return;
  registerAction();
  if (!effectsEnabled) return;

  if (!audioContext) {
    if (initPromise) pendingSound = { key, opts };
    return;
  }

  const cooldown = cooldowns[key];
  const now = Date.now();
  if (cooldown && now - (lastPlayed.get(key) ?? 0) < cooldown) return;
  if (cooldown) lastPlayed.set(key, now);
  const epoch = soundEpoch;
  void getBuffersFor(key)
    .then((list) => {
      if (epoch !== soundEpoch || pauseReasons.size || list.length === 0) return;
      const variantIdx = list.length === 1 ? 0 : Math.floor(Math.random() * list.length);
      startSource(key, list[variantIdx]!, variantIdx, opts);
    })
    .catch(() => {});
}

function startSource(
  key: AudioKey,
  buffer: AudioBuffer,
  variantIdx: number,
  opts?: PlayOpts,
): void {
  if (!audioContext) return;

  try {
    if (audioContext.state === 'suspended') {
      void resumeAudio();
    }

    const raw = SOUND_PARAMS[key];
    const defaults = Array.isArray(raw) ? (raw[variantIdx] ?? raw[0]) : raw;
    const params = defaults ?? {};
    const volume = opts?.volume ?? params.volume;
    const rate = clampRate(opts?.rate ?? params.rate);

    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;

    const gain = audioContext.createGain();
    gain.gain.value = Math.min(1, Math.max(0, volume));

    source.connect(gain);
    gain.connect(effectBus ??= bus(false));

    activeSources.add(source);
    source.onEnded = () => {
      activeSources.delete(source);
      try {
        source.disconnect();
        gain.disconnect();
      } catch {
        // узел уже отключён - не страшно
      }
    };

    source.start(audioContext.currentTime);
  } catch (e) {
    console.warn(`[audio] failed to play "${key}"`, e);
  }
}
