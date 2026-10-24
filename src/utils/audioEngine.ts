import { AppState, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import type {
  AudioBuffer,
  AudioBufferSourceNode,
  AudioContext,
} from 'react-native-audio-api';

// ─────────────────────────────────────────────────────────
// Единая точка входа для всех звуковых эффектов.
//
// • ОДИН AudioContext на всё приложение (создаётся в initAudio).
// • Все WAV предзагружаются и декодируются в AudioBuffer один раз.
// • На каждый playSound создаётся новый AudioBufferSourceNode
//   (он одноразовый — повторный start() запрещён), буферы переиспользуются.
// • Любая ошибка (нет файла / нет нативного модуля в Expo Go) тихо
//   проглатывается: игра продолжает работать без звука.
// ─────────────────────────────────────────────────────────

/** Реестр звуков: ключ → bundled asset. */
const SOUND_SOURCES = {
  click: require('../../assets/sounds/click.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  star: require('../../assets/sounds/star.wav'),
  win: require('../../assets/sounds/win.wav'),
  pop: require('../../assets/sounds/pop.wav'),
  bonk: require('../../assets/sounds/bonk.wav'),
} as const;

export type AudioKey = keyof typeof SOUND_SOURCES;

/** Баланс громкости: короткие клики не должны бить по ушам. */
const DEFAULT_VOLUME: Record<AudioKey, number> = {
  click: 0.55,
  correct: 0.7,
  wrong: 0.6,
  star: 0.6,
  win: 0.8,
  pop: 0.6,
  bonk: 0.65,
};

let audioContext: AudioContext | null = null;
const buffers = new Map<AudioKey, AudioBuffer>();
const activeSources = new Set<AudioBufferSourceNode>();
let initialized = false;
let failed = false;
let initPromise: Promise<void> | null = null;
let webUnlockInstalled = false;
let appStateInstalled = false;

/**
 * Причины, по которым звук временно выключен.
 * Набор, а не флаг: реклама и свёрнутая вкладка могут наложиться,
 * и звук должен вернуться только когда уйдут обе.
 */
export type AudioPauseReason = 'ad' | 'hidden';
const pauseReasons = new Set<AudioPauseReason>();

/**
 * На вебе браузеры не дают создать/запустить AudioContext до жеста.
 * Вешаем одноразовые слушатели: первый тап/клавиша возобновляет контекст.
 */
function installWebUnlock() {
  if (webUnlockInstalled || Platform.OS !== 'web') return;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  webUnlockInstalled = true;

  const unlock = () => {
    void resumeAudio();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('touchstart', unlock);
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
  window.addEventListener('touchstart', unlock, { passive: true });
}

/** Источник для decodeAudioData: на native — модуль, на web — URI. */
function resolveSource(source: number): number | string {
  if (Platform.OS !== 'web') return source;
  try {
    return Asset.fromModule(source).uri;
  } catch {
    return source;
  }
}

/**
 * Свернуть вкладку / уйти в фон — звук должен замолчать,
 * вернуться — снова зазвучать. AppState работает и на native, и на web
 * (react-native-web строит его на Page Visibility API).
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

/** Запрос звука, пришедший до готовности движка (например, самый первый тап). */
let pendingSound: { key: AudioKey; volume?: number } | null = null;

function flushPendingSound() {
  const pending = pendingSound;
  pendingSound = null;
  if (pending) playSound(pending.key, pending.volume);
}

/**
 * Нативный модуль звука подгружается лениво, а не статическим import.
 * Статический import выполнялся при загрузке бандла: если модуля нет
 * (Expo Go, сборка без prebuild, браузер без Web Audio), падал весь
 * бандл — вместо игры без звука получался белый экран. Здесь ошибка
 * остаётся внутри try/catch, и игра продолжает работать молча.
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

/**
 * Создать AudioContext и предзагрузить все звуки.
 * Идемпотентно: повторные вызовы возвращают тот же промис.
 * Рендер не блокируется — вызывать «fire and forget».
 */
export function initAudio(): Promise<void> {
  if (initialized) return Promise.resolve();
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const AudioContextCtor = loadAudioContextCtor();
      if (!AudioContextCtor) {
        failed = true;
        console.warn('[audio] react-native-audio-api недоступен — играем без звука');
        return;
      }
      audioContext = new AudioContextCtor();
      installWebUnlock();
      installAppStateHandling();

      const entries = Object.entries(SOUND_SOURCES) as [AudioKey, number][];
      await Promise.all(
        entries.map(async ([key, source]) => {
          try {
            const buffer = await audioContext!.decodeAudioData(resolveSource(source));
            buffers.set(key, buffer);
          } catch (e) {
            console.warn(`[audio] failed to preload "${key}"`, e);
          }
        }),
      );

      initialized = true;
      flushPendingSound();
    } catch (e) {
      // Нет нативного модуля (Expo Go) или Web Audio недоступен —
      // приложение работает без звука, без крашей.
      failed = true;
      console.warn('[audio] engine unavailable', e);
    }
  })();

  return initPromise;
}

/**
 * Приостановить звук (реклама, свёрнутая вкладка).
 * Гасит уже играющие эффекты и вешает паузу на контекст;
 * новые `playSound` игнорируются, пока пауза не снята.
 */
export function pauseAudio(reason: AudioPauseReason): void {
  pauseReasons.add(reason);
  if (!audioContext) return;

  stopAllSounds();
  if (audioContext.state === 'running') {
    void audioContext.suspend().catch(() => {});
  }
}

/**
 * Снять паузу. Без аргумента — снимает все причины (принудительный возврат
 * звука, например после жеста, снимающего автоплей-блокировку браузера).
 */
export function resumeAudio(reason?: AudioPauseReason): Promise<void> {
  if (reason) {
    pauseReasons.delete(reason);
  } else {
    pauseReasons.clear();
  }

  if (pauseReasons.size > 0) return Promise.resolve();
  if (!audioContext || audioContext.state !== 'suspended') return Promise.resolve();
  return audioContext.resume().catch(() => {});
}

/** Готов ли движок: контекст создан и игровые звуки декодированы. */
export function isAudioReady(): boolean {
  return initialized && buffers.size > 0;
}

/**
 * Воспроизвести звук. Новый source-узел на каждый вызов —
 * поэтому звуки свободно накладываются (correct + star + win).
 */
export function playSound(key: AudioKey, volume?: number): void {
  if (failed) return;
  if (pauseReasons.size > 0) return; // реклама / вкладка в фоне

  // Движок ещё создаётся или идёт предзагрузка: запоминаем последний запрос
  // (это и есть «самый первый тап ребёнка») и проиграем его после initAudio.
  if (!audioContext || !initialized) {
    if (initPromise) pendingSound = { key, volume };
    return;
  }

  const buffer = buffers.get(key);
  if (!buffer) return; // файл не загрузился — тихо пропускаем

  startSource(key, buffer, volume);
}

/** Создать узлы и запустить буфер. */
function startSource(key: AudioKey, buffer: AudioBuffer, volume?: number): void {
  if (!audioContext) return;

  try {
    if (audioContext.state === 'suspended') {
      void resumeAudio();
    }

    const source = audioContext.createBufferSource();
    source.buffer = buffer;

    const gain = audioContext.createGain();
    gain.gain.value = volume ?? DEFAULT_VOLUME[key] ?? 1;

    source.connect(gain);
    gain.connect(audioContext.destination);

    activeSources.add(source);
    source.onEnded = () => {
      activeSources.delete(source);
      try {
        source.disconnect();
        gain.disconnect();
      } catch {
        // узел уже отключён — не страшно
      }
    };

    source.start(audioContext.currentTime);
  } catch (e) {
    console.warn(`[audio] failed to play "${key}"`, e);
  }
}

export type LoopHandle = {
  stop: () => void;
};

const loopBuffers = new Map<number, AudioBuffer>();

/**
 * Зацикленное воспроизведение произвольного asset-модуля
 * (фоновая музыка / погодный фон). Буфер декодируется один раз и кэшируется.
 */
export async function playLoop(source: number, volume = 0.4): Promise<LoopHandle | null> {
  if (!audioContext || failed) return null;
  if (pauseReasons.size > 0) return null; // реклама / вкладка в фоне
  const context = audioContext;

  try {
    let buffer = loopBuffers.get(source);
    if (!buffer) {
      buffer = await context.decodeAudioData(resolveSource(source));
      loopBuffers.set(source, buffer);
    }

    if (context.state === 'suspended') {
      void resumeAudio();
    }

    const node = context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;

    const gain = context.createGain();
    gain.gain.value = volume;
    node.connect(gain);
    gain.connect(context.destination);

    activeSources.add(node);
    node.start(context.currentTime);

    return {
      stop: () => {
        activeSources.delete(node);
        try {
          node.stop();
          node.disconnect();
          gain.disconnect();
        } catch {
          // уже остановлен
        }
      },
    };
  } catch (e) {
    console.warn('[audio] failed to play loop', e);
    return null;
  }
}

/** Остановить все звучащие эффекты (например, при выходе с экрана). */
export function stopAllSounds(): void {
  for (const source of activeSources) {
    try {
      source.stop();
    } catch {
      // уже остановлен
    }
  }
  activeSources.clear();
}
