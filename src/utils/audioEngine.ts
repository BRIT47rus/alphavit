import { AppState, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import type {
  AudioBuffer,
  AudioBufferSourceNode,
  AudioContext,
  GainNode,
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
  click: require('../../assets/sounds/click_v4.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  wrong: require('../../assets/sounds/wrong_v3.wav'),
  star: require('../../assets/sounds/star_v2.wav'),
  win: require('../../assets/sounds/win.wav'),
  pop: require('../../assets/sounds/pop.wav'),
  bonk: require('../../assets/sounds/bonk.wav'),
} as const;

export type AudioKey = keyof typeof SOUND_SOURCES;

/**
 * Параметры воспроизведения одного звука.
 *
 * `volume` — **абсолютный** итоговый gain (0..1), а не множитель.
 * `rate` — playbackRate источника: ниже 1 = питч и темп ниже, выше 1 = выше.
 */
export type PlayOpts = {
  volume?: number;
  rate?: number;
};

/**
 * Громкость и питч UI-звуков подобраны для детского слуха (2–7 лет):
 * слуховой канал ребёнка резонирует в 2–5 кГц, поэтому «писклявое» — это
 * не вкусовщина, а измеримая доля энергии выше 2 кГц (см. SOUNDS_AUDIT.md,
 * замеры — `node scripts/analyze-sfx.js`).
 *
 * `volume` здесь — АБСОЛЮТНЫЙ итоговый gain, все прошлые проценты («−30 %»,
 * «×0.8») уже вписаны в число, а исходное значение — в комментарии. Так
 * невозможно применить приглушение дважды: таблица — единственный источник правды.
 *
 * Звуки, которые звучат нормально (win, correct, bonk), перечислены с rate 1
 * и прежней громкостью — их никто не трогал, но таблица полная, чтобы
 * не было «а что если ключа нет».
 *
 * ⚠️ 2026-10-27 (вторая итерация): click / star / wrong пересобраны заново
 * (файлы `*_v2.wav`), а не подкручены по питчу. Поэтому `rate` у них теперь
 * ровно 1 — опускать питч больше нечего, файл уже нужной высоты. Громкость
 * НЕ выставлена в 1.0, хотя новый файл сам по себе мягче: файлы
 * нормализованы по ПИКУ (normalize 0.85 в генераторе), а мягкая атака
 * снижает RMS, поэтому «тихий на слух» файл на gain 1.0 звучал бы ГРОМЧЕ
 * прежнего. Громкость выровнена по замеру (RMS + A-взвешивание,
 * `node scripts/analyze-sfx.js`), разница с прежним балансом — в комментариях.
 *
 * ⚠️ 2026-10-27 (четвёртая итерация): click стал «механическим клацем»
 * (`click_v4.wav`) и ОЧЕНЬ тихим — gain 0.05, то есть −26 dB от файла
 * (−38.7 dB итог). Это намеренно: 77 вызовов на всех экранах. Все остальные
 * звуки одновременно приглушены на 20 % (×0.8) — их характер не менялся.
 */
const SOUND_PARAMS: Record<AudioKey, { volume: number; rate: number }> = {
  // ❗ самый частый звук (77 вызовов) — «механический клац»: ноготь по пластику.
  //    528 Гц, центроид 563, >2 кГц — 0 %, атака 8 мс, 55 мс (было «бусина»
  //    441 Гц / 80 мс / атака 12 мс).
  //    2026-10-27 (четвёртая правка): владелец попросил «ОЧЕНЬ тихо, ≈5 %»
  //    и характер «клац» вместо «бусины». 5 % = gain 0.05 = −26 dB — это
  //    итог −38.7 dB (файл −12.7 dB). Прежний клик был −21.0 dB, то есть
  //    стал тише на 17.7 dB: слышен в тишине и в наушниках, при 77 вызовах
  //    не накапливается вовсе. Если окажется «слишком тихо» — 0.07…0.08.
  //    Приглушение ЖИВЁТ ЗДЕСЬ, а не в файле: файл нормализован как все
  //    (пик 0.85), иначе при перегенерации 5 % применились бы дважды.
  click: { volume: 0.05, rate: 1 },
  // ❗ награда — «тёплый ксилофон», две ноты C5 → E5:
  //    657 Гц, центроид 615, >2 кГц — 0 % (было 1270 Гц и 6 % «звона»).
  //    2026-10-27 (четвёртая правка): −20 % ко ВСЕМ событийным звукам —
  //    0.59 × 0.8 = 0.472. Характер не тронут, файл тот же.
  star: { volume: 0.472, rate: 1 },
  // ⚠️ шумовой всплеск «лопанья» с шипением выше 4 кГц.
  //    0.6 → −30 % = 0.42, затем ×0.8 = 0.336.
  pop: { volume: 0.336, rate: 0.92 },
  // ⚠️ арпеджио C5-E5-G5 — характер тёплый, но верхняя гармоника ярковата.
  //    было 0.7 → −15 % = 0.595, затем ×0.8 = 0.476.
  correct: { volume: 0.476, rate: 0.96 },
  // ✅ фанфара: доминанта 1044 Гц, 8.9 % выше 2 кГц — празднично, не пискляво.
  //    0.8 × 0.8 = 0.64.
  win: { volume: 0.64, rate: 1 },
  // ✅ «плюх / не туда» — НЕПРЕРЫВНОЕ нисходящее глиссандо 400 → 250 Гц:
  //    323 Гц, центроид 352, >2 кГц — 0 %, атака 16 мс, 180 мс.
  //    Прежнее двухнотье A4→F4 читалось как «отключение USB» — две чистые
  //    ноты подряд это буквально системный звук отключения устройства.
  //    Громкость: 0.5 → ×0.8 = 0.4.
  wrong: { volume: 0.4, rate: 1 },
  // ✅ глухой удар 180 → 90 Гц. 0.65 × 0.8 = 0.52.
  bonk: { volume: 0.52, rate: 1 },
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
let pendingSound: { key: AudioKey; opts?: PlayOpts } | null = null;

function flushPendingSound() {
  const pending = pendingSound;
  pendingSound = null;
  if (pending) playSound(pending.key, pending.opts);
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

/** Движок недоступен (нет нативного модуля / Web Audio) — звуковой канал молчит. */
export function isEngineFailed(): boolean {
  return failed;
}

/**
 * Общий AudioContext приложения — единственный (создаётся в `initAudio`).
 * Фоновая музыка играет на этом же контексте (`musicPlayer.ts`), поэтому
 * suspend при рекламе/фоне (`pauseAudio('ad' | 'hidden')`) автоматически
 * замораживает и её, а после возврата она продолжается с той же позиции.
 * null — движок ещё инициализируется или недоступен.
 */
export function getAudioContext(): AudioContext | null {
  return audioContext;
}

/** Источник для decodeAudioData: на native — модуль, на web — URI. */
export function resolveAssetSource(source: number): number | string {
  return resolveSource(source);
}

/**
 * Воспроизвести звук. Новый source-узел на каждый вызов —
 * поэтому звуки свободно накладываются (correct + star + win).
 *
 * Без `opts` применяются SOUND_PARAMS (громкость и питч для детского слуха).
 * Явно переданные `opts.volume` / `opts.rate` имеют приоритет.
 */
export function playSound(key: AudioKey, opts?: PlayOpts): void {
  if (failed) return;
  if (pauseReasons.size > 0) return; // реклама / вкладка в фоне

  // Движок ещё создаётся или идёт предзагрузка: запоминаем последний запрос
  // (это и есть «самый первый тап ребёнка») и проиграем его после initAudio.
  if (!audioContext || !initialized) {
    if (initPromise) pendingSound = { key, opts };
    return;
  }

  const buffer = buffers.get(key);
  if (!buffer) return; // файл не загрузился — тихо пропускаем

  startSource(key, buffer, opts);
}

/** playbackRate за пределами 0.5..2 звучит уже как артефакт — зажимаем. */
function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  return Math.min(2, Math.max(0.5, rate));
}

/** Создать узлы и запустить буфер. */
function startSource(key: AudioKey, buffer: AudioBuffer, opts?: PlayOpts): void {
  if (!audioContext) return;

  try {
    if (audioContext.state === 'suspended') {
      void resumeAudio();
    }

    const params = SOUND_PARAMS[key];
    const volume = opts?.volume ?? params.volume;
    const rate = clampRate(opts?.rate ?? params.rate);

    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    // Ниже 1 — питч и темп ниже. Для коротких кликов 8 % замедления
    // не слышно как «медленнее», зато уходит резкость.
    source.playbackRate.value = rate;

    const gain = audioContext.createGain();
    gain.gain.value = Math.min(1, Math.max(0, volume));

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
 * Озвучка БУКВ и СЛОВ записанными файлами (assets/audio/bukvi/, карта —
 * letterAudio.ts), фраз-действий (assets/audio/actions/, карта —
 * actionAudio.ts), стихов (assets/audio/styhi/, карта — rhymeAudio.ts)
 * и слогов игр (assets/audio/slogi/, карта — syllableAudio.ts).
 *
 * Пять ОТДЕЛЬНЫХ каналов поверх общего контекста: записи играют с
 * громкостью 1
 * и rate 1 (файлы уже записаны в естественном темпе), поэтому они НЕ вносятся
 * в SOUND_PARAMS — та таблица про UI-эффекты.
 *
 * Зачем раздельно, а не «одна дорожка»: слово стартует через 200 мс после
 * конца буквы, и если бы оба шли по одному каналу, остановка предыдущего
 * источника в `playLetterAsset` обрывала бы только что запущенное слово.
 *
 * «Играет только последняя запись своего канала»: новый тап останавливает
 * предыдущий источник того же канала (ребёнок быстро тапает по сетке —
 * наложения не скапливаются, как Speech.stop() перед каждой новой фразой).
 * Буферы декодируются один раз и кэшируются по asset-модулю.
 */
type AssetChannel = {
  buffers: Map<number, AudioBuffer>;
  current: AudioBufferSourceNode | null;
  gain: GainNode | null;
  label: string;
};

function makeChannel(label: string): AssetChannel {
  return { buffers: new Map(), current: null, gain: null, label };
}

const letterChannel = makeChannel('letter');
const wordChannel = makeChannel('word');
const actionChannel = makeChannel('action');
const rhymeChannel = makeChannel('rhyme');
const syllableChannel = makeChannel('syllable');

function stopChannel(channel: AssetChannel): void {
  const source = channel.current;
  const gain = channel.gain;
  channel.current = null;
  channel.gain = null;
  if (!source) return;
  try {
    source.stop();
  } catch {
    // уже остановлен
  }
  try {
    source.disconnect();
    gain?.disconnect();
  } catch {
    // узел уже отключён — onEnded почистит
  }
}

/** Остановить играющую букву (новый тап, реклама, уход с экрана). */
export function stopLetterSources(): void {
  stopChannel(letterChannel);
}

/** Остановить играющее слово (новый тап, уход с экрана, «Показать все»). */
export function stopWordSources(): void {
  stopChannel(wordChannel);
}

/** Остановить играющую фразу-действие (уход с экрана, новый тап). */
export function stopActionSources(): void {
  stopChannel(actionChannel);
}

/** Остановить играющий стих (уход с экрана, закрытие модалки). */
export function stopRhymeSources(): void {
  stopChannel(rhymeChannel);
}

/** Остановить играющий слог (уход с экрана, новый тап). */
export function stopSyllableSources(): void {
  stopChannel(syllableChannel);
}

/**
 * Сыграть asset-модуль на канале. true — файл сыграл (или уже играет),
 * false — файла не удалось декодировать / движок недоступен / пауза —
 * вызывающий код делает TTS fallback.
 */
async function playAssetOn(channel: AssetChannel, source: number): Promise<boolean> {
  if (failed) return false;
  if (pauseReasons.size > 0) return false; // реклама / вкладка в фоне

  // Первый тап может прийти до окончания предзагрузки SFX: дожидаемся
  // инициализации (идемпотентно), чтобы не терять самое первое слово.
  if (!audioContext || !initialized) {
    await initAudio();
    if (!audioContext || !initialized) return false;
  }
  const context = audioContext;

  try {
    let buffer = channel.buffers.get(source);
    if (!buffer) {
      buffer = await context.decodeAudioData(resolveSource(source));
      channel.buffers.set(source, buffer);
    }
    if (pauseReasons.size > 0) return false; // пауза пришла во время декодирования

    if (context.state === 'suspended') {
      void resumeAudio();
    }

    stopChannel(channel);

    const node = context.createBufferSource();
    node.buffer = buffer;
    const gain = context.createGain();
    gain.gain.value = 1;
    node.connect(gain);
    gain.connect(context.destination);

    channel.current = node;
    channel.gain = gain;
    // В activeSources — чтобы stopAllSounds (реклама, свёрнутая вкладка,
    // уход с экрана) глушил запись вместе с эффектами.
    activeSources.add(node);
    node.onEnded = () => {
      activeSources.delete(node);
      if (channel.current === node) {
        channel.current = null;
        channel.gain = null;
      }
      try {
        node.disconnect();
        gain.disconnect();
      } catch {
        // узел уже отключён
      }
    };
    node.start(context.currentTime);
    return true;
  } catch (e) {
    console.warn(`[audio] failed to play ${channel.label}`, e);
    return false;
  }
}

/** Сыграть asset-модуль буквы (см. playAssetOn). */
export async function playLetterAsset(source: number): Promise<boolean> {
  return playAssetOn(letterChannel, source);
}

/** Сыграть asset-модуль слова (отдельный канал — не обрывает букву). */
export async function playWordAsset(source: number): Promise<boolean> {
  return playAssetOn(wordChannel, source);
}

/** Сыграть asset-модуль фразы-действия («Молодец!», задания; отдельный канал). */
export async function playActionAsset(source: number): Promise<boolean> {
  return playAssetOn(actionChannel, source);
}

/** Сыграть asset-модуль стиха (styhi/, отдельный канал — не обрывается заданиями). */
export async function playRhymeAsset(source: number): Promise<boolean> {
  return playAssetOn(rhymeChannel, source);
}

/** Сыграть asset-модуль слога (slogi/, отдельный канал — не обрывает букву/слово). */
export async function playSyllableAsset(source: number): Promise<boolean> {
  return playAssetOn(syllableChannel, source);
}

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
  stopLetterSources();
  stopWordSources();
  stopActionSources();
  stopRhymeSources();
  stopSyllableSources();
}
