import { AppState, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import type {
  AudioBuffer,
  AudioBufferSourceNode,
  AudioContext,
  GainNode,
  OscillatorNode,
} from 'react-native-audio-api';

// ─────────────────────────────────────────────────────────
// Единая точка входа для всех звуковых эффектов.
//
// • ОДИН AudioContext на всё приложение (создаётся в initAudio).
// • Все WAV предзагружаются и декодируются в AudioBuffer один раз.
// • На каждый playSound создаётся новый AudioBufferSourceNode
//   (он одноразовый - повторный start() запрещён), буферы переиспользуются.
// • Любая ошибка (нет файла / нет нативного модуля в Expo Go) тихо
//   проглатывается: игра продолжает работать без звука.
// ─────────────────────────────────────────────────────────

/**
 * Реестр звуков: ключ → bundled asset ИЛИ массив вариантов.
 *
 * Варианты (2026-10-30, владелец перегенерировал весь набор): файлы с одной
 * базой и номером в конце (`pop.mp3` + `pop2.mp3`) - одна группа; при каждом
 * `playSound` выбирается случайный вариант, чтобы звук не приедался.
 * Сигнатура `playSfx('pop')` в экранах не меняется - варианты живут здесь.
 *
 * Формат - mp3 (как весь голосовой блок приложения, Audio2.md; Chrome
 * декодирует mp3 в `decodeAudioData`, m4a/AAC - нет). Расширение `.mp3`
 * честное: файлы внешней генерации (Lavf-максер), `generate-sfx.js` их
 * не воспроизводит.
 *
 * ⚠ 2026-10-30, пр. 18: старые `win/bonk/correct/pop` (и перезаписанные
 * `click/star/wrong`) заменены перегенерацией владельца - это осознанное
 * исключение, история прежних файлов в git (`click_v4/star_v2/wrong_v3`).
 * Сироты (не попадают ни в какую группу, не играются):
 * `slide2/slide3` - почти беззвучные варианты группы slide (−34.5/−48.2 LUFS
 * Momentary против −24.9/−20.1 у slide/slide4; усиление на +10…+26 dB
 * подняло бы шум mp3-декода) - кандидат на перезапись владельцем.
 */
type AudioSource = number | number[];

const SOUND_SOURCES = {
  click: require('../../assets/sounds/click.mp3'),
  correct: require('../../assets/sounds/correct.mp3'),
  wrong: require('../../assets/sounds/wrong.mp3'),
  star: require('../../assets/sounds/star.mp3'),
  // «Фанфары» - два варианта; порядок массива = порядок в SOUND_PARAMS
  win: [
    require('../../assets/sounds/win.mp3'),
    require('../../assets/sounds/win2.mp3'),
  ],
  pop: [
    require('../../assets/sounds/pop.mp3'),
    require('../../assets/sounds/pop2.mp3'),
  ],
  bonk: require('../../assets/sounds/bonk.mp3'),
  // Новые события 2026-10-30 (см. интеграцию в snake/match3/bubbles/…):
  hiss: [
    require('../../assets/sounds/hiss.mp3'),
    require('../../assets/sounds/hiss2.mp3'),
    require('../../assets/sounds/hiss3.mp3'),
  ],
  chomp: [
    require('../../assets/sounds/chomp.mp3'),
    require('../../assets/sounds/chomp2.mp3'),
  ],
  explosion: require('../../assets/sounds/explosion.mp3'),
  big_bomb: require('../../assets/sounds/big_bomb.mp3'),
  bonus: require('../../assets/sounds/bonus.mp3'),
  magic: require('../../assets/sounds/magic.mp3'),
  lightning: [
    require('../../assets/sounds/lightning.mp3'),
    require('../../assets/sounds/lightning2.mp3'),
  ],
  rainbow: [
    require('../../assets/sounds/rainbow.mp3'),
    require('../../assets/sounds/rainbow2.mp3'),
  ],
  slide: [
    require('../../assets/sounds/slide.mp3'),
    require('../../assets/sounds/slide4.mp3'),
  ],
  step: [
    require('../../assets/sounds/step.mp3'),
    require('../../assets/sounds/step2.mp3'),
    require('../../assets/sounds/step3.mp3'),
  ],
  toggle: require('../../assets/sounds/toggle.mp3'),
  whoosh: [
    require('../../assets/sounds/whoosh.mp3'),
    require('../../assets/sounds/whoosh2.mp3'),
    require('../../assets/sounds/whoosh3.mp3'),
  ],
  pet: require('../../assets/sounds/pet.mp3'),
} as const satisfies Record<string, AudioSource>;

export type AudioKey = keyof typeof SOUND_SOURCES;

/**
 * Параметры воспроизведения одного звука.
 *
 * `volume` - **абсолютный** итоговый gain (0..1), а не множитель.
 * `rate` - playbackRate источника: ниже 1 = питч и темп ниже, выше 1 = выше.
 */
export type PlayOpts = {
  volume?: number;
  rate?: number;
};

/**
 * Громкость и питч UI-звуков подобраны для детского слуха (2–7 лет):
 * слуховой канал ребёнка резонирует в 2–5 кГц, поэтому «писклявое» - это
 * не вкусовщина, а измеримая доля энергии выше 2 кГц (см. SOUNDS_AUDIT.md,
 * замеры - `node scripts/analyze-sfx.js`).
 *
 * `volume` здесь - АБСОЛЮТНЫЙ итоговый gain, а не множитель: таблица -
 * единственный источник правды, двойное приглушение исключено по построению.
 *
 * ⚠ 2026-10-30 (перегенерация владельцем): ВСЕ файлы заменены на mp3
 * внешней генерации (было: синтез генератором). Прежние абсолютные числа
 * (click 0.05, star 0.472…) к новым файлам неприменимы и стёрты -
 * громкость выставлена заново по замерам ffprobe ebur128:
 * `gain_dB = цель − Mmax(файла)`, где Mmax - максимум Momentary (400 мс),
 * громкость активной части файла (Integrated разбавляется 1-секундным
 * хвостом тишины). Цели - иерархия громкости: клики/UI −26 LUFS, события
 * −20…−22, награды −19, «большие» события (win) −17. Пики держатся ниже
 * −0.5 dBFS (slide.mp3 упёрся в пик: gain 0.962 вместо 1.10, остаточный
 * разброс внутри группы 0.24 dB - см. SFX-отчёт).
 *
 * ⚠ Варианты: после gain все варианты группы играют на одном уровне.
 * Группам, где разброс исходных файлов >2 dB (chomp, rainbow, slide, step,
 * whoosh), назначены ИНДИВИДУАЛЬНЫЕ gain - массив в том же порядке, что
 * массив SOUND_SOURCES; меньше 2 dB разброса - один gain на группу.
 *
 * `rate = 1` у всех: файлы перегенерированы нужной высоты, опускать питч
 * кодом поверх - двойная правка (AGENTS пр. 15).
 */
const SOUND_PARAMS: Record<
  AudioKey,
  { volume: number; rate: number } | { volume: number; rate: number }[]
> = {
  // ❗ самый частый звук (~150 вызовов 'click' по коду): тихий опорный клик,
  //    файл −18.81 LUFS Mmax → цель −26.
  click: { volume: 0.437, rate: 1 },
  // «Тёплое арпеджио» верного ответа: файл −16.90 → цель −19.
  correct: { volume: 0.785, rate: 1 },
  // «Плюх / не туда»: файл очень громкий (−3.87) → цель −20.
  wrong: { volume: 0.156, rate: 1 },
  // Награда-звезда (серия, порталы, кубики): файл −14.99 → цель −19.
  star: { volume: 0.63, rate: 1 },
  // ❗ фанфары победы - ДВА варианта: файл −6.54 / −8.22, разброс 1.68 dB
  //    (< 2) → один gain по win (после gain: −17 / −18.7).
  win: { volume: 0.3, rate: 1 },
  // Шарик лопнул - ДВА варианта: −13.71 / −12.17, разброс 1.54 (< 2) →
  // один gain по pop (после gain: −20 / −18.5).
  pop: { volume: 0.484, rate: 1 },
  // Глухой удар о стену: файл −17.03 → цель −20.
  bonk: { volume: 0.71, rate: 1 },
  // Старт раунда змейки «шшш» - ТРИ варианта: −7.78/−8.25/−8.55, разброс
  // 0.77 (< 2) → один gain по среднему (−20…−20.8 после gain).
  //   volume был 0.245 → −30 % (задача 2026-11-02, владелец): 0.172.
  hiss: { volume: 0.172, rate: 1 },
  // Змейка съела букву - ДВА варианта с разбросом 4.82 dB → индивидуальные:
  // оба играют на −20.
  chomp: [
    { volume: 0.44, rate: 1 },
    { volume: 0.253, rate: 1 },
  ],
  // Взрыв бомбы (match3, ряд/колонка): файл −14.95 → цель −19.
  explosion: { volume: 0.628, rate: 1 },
  // Мега-бомба (взрыв всего поля): файл −18.38 → цель −19 (пик −2.4 dBFS
  // позволяет только +0.6 dB усиления; ниже просто не выйти).
  big_bomb: { volume: 0.931, rate: 1 },
  // Золотое слово (build-word, каждое 5-е): файл −13.79 → цель −19.
  bonus: { volume: 0.549, rate: 1 },
  // Волшебный квадрат bubbles: файл −11.54 → цель −19.
  magic: { volume: 0.424, rate: 1 },
  // Молния bubbles - ДВА варианта: −3.50/−4.52, разброс 1.02 (< 2) → один
  // gain по среднему (после gain: −20 / −21). В файлах пик декодирования
  // +1.8 dBFS - сверху разрешающий gain неприменим, только приглушение.
  lightning: { volume: 0.15, rate: 1 },
  // Радуга (погода bubbles) - ДВА варианта, разброс 4.24 dB → индивидуальные:
  // оба играют на −19.
  rainbow: [
    { volume: 0.672, rate: 1 },
    { volume: 0.412, rate: 1 },
  ],
  // Кусочек мозаики встал на место - два РАБОЧИХ варианта (slide2/slide3 -
  // сироты-тихони, в группу не входят): −24.90/−20.09, разброс 4.81 dB →
  // индивидуальные, цель −25. slide упёрся в пик файла (−0.16 dBFS):
  // gain 0.962 → −25.24; slide4 → −25. Остаток 0.24 dB.
  slide: [
    { volume: 0.962, rate: 1 },
    { volume: 0.568, rate: 1 },
  ],
  // Каждый 3-й шаг змейки - ТРИ варианта, разброс 2.27 dB → индивидуальные:
  // все играют на −26 (фоновый «шорк», не главный голос).
  step: [
    { volume: 0.149, rate: 1 },
    { volume: 0.148, rate: 1 },
    { volume: 0.115, rate: 1 },
  ],
  // Тумблер родзоны: файл −23.80 → цель −26.
  toggle: { volume: 0.776, rate: 1 },
  // Полёт слога/слова в слот - ТРИ варианта, разброс 2.86 dB → индивидуальные:
  // все на −22.
  whoosh: [
    { volume: 0.193, rate: 1 },
    { volume: 0.268, rate: 1 },
    { volume: 0.204, rate: 1 },
  ],
  // Поглаживание змейки: файл −9.70 → цель −22.
  pet: { volume: 0.243, rate: 1 },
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

/**
 * Причины, по которым звук временно выключен.
 * Набор, а не флаг: реклама и свёрнутая вкладка могут наложиться,
 * и звук должен вернуться только когда уйдут обе.
 */
export type AudioPauseReason = 'ad' | 'hidden';
const pauseReasons = new Set<AudioPauseReason>();

/** Учитывать паузу и перед переходом с записи на системную речь. */
export function isAudioPaused(): boolean {
  return pauseReasons.size > 0;
}

/**
 * На вебе браузеры не дают создать/запустить AudioContext до жеста.
 * Вешаем одноразовые слушатели: первый тап/клавиша возобновляет контекст.
 *
 * ⚠ Жест, случившийся ДО создания контекста, терять нельзя: на холодной
 * загрузке (белый экран/сплэш, потолок 8 с) ребёнок тапает раньше, чем
 * `initAudio` успевает создать AudioContext, - раньше слушатели висели
 * только после создания, первый тап пропадал, и музыка начиналась лишь со
 * следующего тапа (часто - по категории). Поэтому вотчер жестов ставится
 * на уровне модуля (до любых эффектов), а `installWebUnlock` при создании
 * контекста сразу возобновляет его, если жест уже был.
 */
let webGestureSeen = false;
let webGestureWatchInstalled = false;

/** События, которые «разблокируют» звук. click - на случай браузеров,
 *  требующих полный цикл тапа (исторически iOS Safari), а не только down. */
const UNLOCK_EVENT_TYPES = ['pointerdown', 'touchstart', 'keydown', 'click'] as const;

function installEarlyGestureWatch() {
  if (webGestureWatchInstalled || Platform.OS !== 'web') return;
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  webGestureWatchInstalled = true;
  const mark = () => {
    webGestureSeen = true;
  };
  window.addEventListener('pointerdown', mark, { passive: true });
  window.addEventListener('touchstart', mark, { passive: true });
  window.addEventListener('keydown', mark);
  window.addEventListener('click', mark);
}

// Ставится при первом import модуля (раньше любых эффектов экранов) -
// тот же приём, что в firstGesture.ts.
installEarlyGestureWatch();

function installWebUnlock() {
  if (webUnlockInstalled || Platform.OS !== 'web') return;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  webUnlockInstalled = true;

  const unlock = () => {
    // Реклама/свёрнутая вкладка - не наша блокировка: их снимает
    // resumeAudio('ad' | 'hidden'), а clear()-без-аргумента здесь опасен
    // (тап ребёнка во время ролика не должен оживлять звук).
    if (pauseReasons.size > 0) return;
    void resumeAudio().then(() => {
      // Слушатели снимаются только когда контекст реально ожил: браузер мог
      // отказать в resume - тогда следующий жест попробует снова.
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
  // Жест уже был (тап «раньше движка») - возобновляем немедленно, без
  // ожидания следующего тапа: музыка стартует сразу после снятия сплэша.
  // hasStickyActivation покрывает тапы ДО выполнения любого JS (белый экран
  // холодной загрузки): браузер помнит активацию фрейма на весь его lifetime.
  // Свойства нет в TS-либах - читаем через каст (Chrome/Edge/Firefox дают его).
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
 * Свернуть вкладку / уйти в фон - звук должен замолчать,
 * вернуться - снова зазвучать. AppState работает и на native, и на web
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
 * бандл - вместо игры без звука получался белый экран. Здесь ошибка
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
 * Контекст готов и «минимальные» проверки пройдены. Полная предзагрузка всех
 * SFX больше НЕ входит в это понятие: 39 mp3 декодируются в фоне, а каждый
 * звук при первом вызове декодируется по требованию (getBuffersFor) -
 * иначе boot (см. _layout) и первый тап ждали бы все файлы.
 */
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

      // Контекст готов - можно играть. Фоновая предзагрузка SFX идёт параллельно
      // и ничего не держит: ни boot (меню раньше), ни первый тап ребёнка.
      initialized = true;
      flushPendingSound();
      void Promise.all((Object.keys(SOUND_SOURCES) as AudioKey[]).map((k) => getBuffersFor(k)))
        .catch(() => {});
    } catch (e) {
      // Нет нативного модуля (Expo Go) или Web Audio недоступен -
      // приложение работает без звука, без крашей.
      failed = true;
      initialized = true;
      console.warn('[audio] engine unavailable', e);
    }
  })();

  return initPromise;
}

/** Декоды по ключу: in-flight/on-done промисы (мимо buffers - для ретрая при сбоях). */
const keyDecodes = new Map<AudioKey, Promise<AudioBuffer[]>>();

/**
 * Буферы одного ключа SFX: из кэша или по требованию.
 * Файлы небольшие (~10–30 КБ mp3), decodeAudioData кмс-рого; ключ декодируется
 * один раз и живёт в `buffers`. Если все варианты ключа упали - промис
 * удаляется из `keyDecodes`, следующий вызов попробует снова.
 */
function getBuffersFor(key: AudioKey): Promise<AudioBuffer[]> {
  const cached = buffers.get(key);
  if (cached) return Promise.resolve(cached);

  const inflight = keyDecodes.get(key);
  if (inflight) return inflight;

  const decode = (async () => {
    const context = audioContext;
    if (!context) return [];
    const decoded = await Promise.all(
      normalizeSources(SOUND_SOURCES[key]).map(async (s) => {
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
      keyDecodes.delete(key); // позволить повторную попытку на следующем play
      return [];
    }
    buffers.set(key, ok);
    return ok;
  })();
  keyDecodes.set(key, decode);
  // Успешный decode уходит из in-flight реестра (дальше отвечает buffers);
  // сравнение по идентичности не трёт промис более новой попытки того же ключа.
  void decode.then((list) => {
    if (list.length > 0 && keyDecodes.get(key) === decode) keyDecodes.delete(key);
  });
  decode.catch(() => {});
  return decode;
}

/**
 * Приостановить звук (реклама, свёрнутая вкладка).
 * Гасит уже играющие эффекты, записи и вешает паузу на контекст;
 * новых `playSound`/`playLoop` игнорируются, пока пауза не снята.
 *
 * ЛУПЫ (playLoop) НЕ гасятся: их узлы живут в приостановленном контексте
 * и возобновляются сами (musicPlayer устроен так же). Раньше
 * stopAllSounds() убивал loop-узел, а handle оставался у владельца
 * (bubbles/snake) - дедуп «уже играет» блокировал перезапуск, и после
 * возврата вкладки/рекламы фон замолкал до следующей смены погоды.
 */
export function pauseAudio(reason: AudioPauseReason): void {
  pauseReasons.add(reason);
  if (!audioContext) return;

  stopAllSounds(true); // keepLoops: лупы продолжают жить под suspend
  if (audioContext.state === 'running') {
    void audioContext.suspend().catch(() => {});
  }
}

/**
 * Снять паузу. Без аргумента - снимает все причины (принудительный возврат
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

/** Готов ли движок: контекст создан. Предзагрузка SFX идёт в фоне и не считается. */
export function isAudioReady(): boolean {
  return initialized && audioContext !== null;
}

/** Движок недоступен (нет нативного модуля / Web Audio) - звуковой канал молчит. */
export function isEngineFailed(): boolean {
  return failed;
}

/**
 * Общий AudioContext приложения - единственный (создаётся в `initAudio`).
 * Фоновая музыка играет на этом же контексте (`musicPlayer.ts`), поэтому
 * suspend при рекламе/фоне (`pauseAudio('ad' | 'hidden')`) автоматически
 * замораживает и её, а после возврата она продолжается с той же позиции.
 * null - движок ещё инициализируется или недоступен.
 */
export function getAudioContext(): AudioContext | null {
  return audioContext;
}

/** Источник для decodeAudioData: на native - модуль, на web - URI. */
export function resolveAssetSource(source: number): number | string {
  return resolveSource(source);
}

/** Нормализовать источник(ы) ключа в массив - варианты могут быть один файл. */
function normalizeSources(src: AudioSource): number[] {
  return Array.isArray(src) ? src : [src];
}

/**
 * Воспроизвести звук. Новый source-узел на каждый вызов -
 * поэтому звуки свободно накладываются (correct + star + win).
 *
 * Если у ключа несколько вариантов (SOUND_SOURCES[key] - массив), случайно
 * выбирается один: звук одних и тех же событий не «приедается». `Math.random`
 * здесь достаточно: это игра, а не розыгрыш призов - криптостойкость не нужна.
 * `pendingSound` хранит ТОЛЬКО ключ и opts (не выбранный вариант) - при
 * отложенном первом тапе выбор варианта случится заново, «залипания» нет.
 *
 * Без `opts` применяются SOUND_PARAMS (громкость и питч для детского слуха).
 * Явно переданные `opts.volume` / `opts.rate` имеют приоритет; у групповых
 * с индивидуальными gain вариант i берёт строку params[i] (падение длины -
 * на первую строку).
 */
export function playSound(key: AudioKey, opts?: PlayOpts): void {
  if (failed) return;
  if (pauseReasons.size > 0) return; // реклама / вкладка в фоне

  // Контекст ещё не создан: запоминаем последний запрос (это и есть «самый
  // первый тап ребёнка»), проиграем сразу после initAudio.
  if (!audioContext) {
    if (initPromise) pendingSound = { key, opts };
    return;
  }

  // Декод по требованию с кэшем: пока идёт фоновая предзагрузка, тап не ждёт
  // все 39 SFX - только свой ключ (мс-рого, файлы по 10–30 КБ).
  void getBuffersFor(key)
    .then((list) => {
      if (list.length === 0) return; // файлы не загрузились - тихо пропускаем
      const variantIdx = list.length === 1 ? 0 : Math.floor(Math.random() * list.length);
      startSource(key, list[variantIdx]!, variantIdx, opts);
    })
    .catch(() => {});
}

/** Равнизу 0.5..2 звучит уже как артефакт - зажимаем; у новых файлов всегда 1. */
function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  return Math.min(2, Math.max(0.5, rate));
}

/** Создать узлы и запустить буфер. */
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
    // Ниже 1 - питч и темп ниже. Для коротких кликов 8 % замедления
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
        // узел уже отключён - не страшно
      }
    };

    // TEMP-DEBUG (live-прогон двойной озвучки, удалить перед коммитом):
    // лог фактических запусков буферов в окно для CDP-пробы
    if (typeof globalThis !== 'undefined') {
      const g = globalThis as unknown as Record<string, unknown>;
      g.__voiceLog = (g.__voiceLog as unknown[]) ?? [];
      (g.__voiceLog as unknown[]).push({ t: Date.now(), key });
    }

    source.start(audioContext.currentTime);
  } catch (e) {
    console.warn(`[audio] failed to play "${key}"`, e);
  }
}

export type LoopHandle = {
  stop: () => void;
};

/**
 * Тумблер «Включить озвучку» гасит и лупы (погодные фоны bubbles/snake).
 * Флаг ставит sounds.ts вместе с кэшем настроек (setLoopsMuted) - сам
 * движок не импортирует sounds.ts (у того обратная зависимость), а семантика
 * та же, что у playSfx: гейтятся НОВЫЕ запуски, уже играющий луп не обрываем.
 */
let loopsMuted = false;

/** Гейт лупов тумблером звука (вызывается из sounds.ts при загрузке/смене настроек). */
export function setLoopsMuted(muted: boolean): void {
  loopsMuted = muted;
}

const loopBuffers = new Map<number, AudioBuffer>();
/** Все живые loop-узлы - stopAllSounds(true) (pauseAudio) их обходит. */
const loopSources = new Set<AudioBufferSourceNode>();

// ─── Синтезированные ноты (playTone, «Пианино» 2026-11-13) ───
// Отдельный реестр живых осцилляторов: activeSources типизирован как буферные
// источники; ноты в него не кладём, но stopAllSounds (реклама, свёрнутая
// вкладка, уход с экрана) должен глушить и их - нота «повисает» максимум на
// durationMs, однако в рекламной паузе это лишний звук поверх ролика.

/**
 * Тумблер «Включить озвучку» глушит и ноты (пианино - это «звук», а не
 * «музыка-фон»). Флаг ставит sounds.ts вместе с кэшем настроек
 * (setTonesMuted) - сам движок не импортирует sounds.ts (у того обратная
 * зависимость), семантика та же, что у setLoopsMuted: гейтятся НОВЫЕ запуски,
 * уже играющая нота не обрывается.
 */
let tonesMuted = false;

/** Гейт нот тумблером звука (вызывается из sounds.ts при загрузке/смене настроек). */
export function setTonesMuted(muted: boolean): void {
  tonesMuted = muted;
}

const activeOscillators = new Set<OscillatorNode>();

/** Параметры ноты: тембр, абсолютная громкость и огибающая (attack/release). */
export type ToneOpts = {
  /** Тембр: 'triangle' - «мягче» sine, «теплее» - ксилофон (по умолчанию). */
  type?: 'sine' | 'triangle' | 'square' | 'sawtooth';
  /** Абсолютный итоговый gain (0..1) - как в PlayOpts.volume. */
  volume?: number;
  /** Атака в мс (по умолчанию 10 - без «щелчка» в начале). */
  attackMs?: number;
  /** Спад в мс (по умолчанию 100 - без «щелчка» в конце). */
  releaseMs?: number;
};

export type ToneHandle = { stop: () => void };

/** Живые затяжные ноты (startTone/stopTone). Отдельно от activeOscillators,
 *  чтобы playTone мог отслеживать свои источники, а stopAllTones гасил
 *  только sustain-ноты, запущенные экраном. */
const activeTones = new Set<ToneHandle>();

/**
 * Начать затяжную ноту (sustain). Возвращает handle с `stop()` - релиз
 * огибающей. Экран «Пианино» держит ноту, пока палец на клавише.
 *
 * Гейты: failed / пауза / tonesMuted / нет контекста.
 */
export function startTone(frequency: number, opts?: ToneOpts): ToneHandle | null {
  if (failed || tonesMuted) return null;
  if (pauseReasons.size > 0) return null;
  const context = audioContext;
  if (!context) return null;

  try {
    if (context.state === 'suspended') {
      void resumeAudio();
    }

    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = opts?.type ?? 'triangle';
    osc.frequency.value = frequency;

    const now = context.currentTime;
    const attack = Math.max(0, (opts?.attackMs ?? 10) / 1000);
    const release = Math.max(0.01, (opts?.releaseMs ?? 100) / 1000);
    const vol = Math.min(1, Math.max(0, opts?.volume ?? 0.2));

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);

    osc.connect(gain);
    gain.connect(context.destination);

    let stopped = false;
    const handle: ToneHandle = {
      stop: () => {
        if (stopped) return;
        stopped = true;
        activeTones.delete(handle);
        const t = context.currentTime;
        try {
          gain.gain.cancelScheduledValues(t);
          gain.gain.setValueAtTime(gain.gain.value, t);
          gain.gain.linearRampToValueAtTime(0, t + release);
          osc.stop(t + release);
        } catch {
          // уже остановлен
        }
        osc.onEnded = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // узел уже отключён
          }
        };
      },
    };

    activeTones.add(handle);
    osc.onEnded = () => {
      activeTones.delete(handle);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // узел уже отключён
      }
    };

    osc.start(now);
    return handle;
  } catch (e) {
    console.warn('[audio] failed to start tone', e);
    return null;
  }
}

/** Остановить все затяжные ноты (sustain). */
export function stopAllTones(): void {
  for (const handle of [...activeTones]) {
    handle.stop();
  }
  activeTones.clear();
}

/**
 * Сыграть ноту синтезом фиксированной длительности (oscillator + gain с
 * ADSR-огибающей), без файлов: «Пианино» - 8 нот C4–C5.
 *
 * Гейты: failed / пауза (реклама, фон) / tonesMuted / нет контекста.
 * Реализован через startTone + setTimeout(stop), чтобы не дублировать код.
 */
export function playTone(frequency: number, durationMs: number, opts?: ToneOpts): void {
  if (failed || tonesMuted) return;
  if (pauseReasons.size > 0) return;
  const handle = startTone(frequency, opts);
  if (!handle) return;
  const dur = Math.max(50, durationMs);
  const timer = setTimeout(() => handle.stop(), dur);
  // Если нота прервётся раньше (stopAllSounds), handle.stop() - идемпотентна,
  // а таймер отработает в пустоту. clearTimeout не критичен.
  void timer;
}

/**
 * Озвучка БУКВ и СЛОВ записанными файлами (assets/audio/bukvi/, карта -
 * letterAudio.ts), фраз-действий (assets/audio/actions/, карта -
 * actionAudio.ts), стихов (assets/audio/styhi/, карта - rhymeAudio.ts),
 * слогов игр (assets/audio/slogi/, карта - syllableAudio.ts),
 * стихов слов (assets/audio/styhi_words/, карта - verseAudio.ts)
 * и целых предложений (assets/audio/sentences/, карта - sentenceAudio.ts).
 *
 * Восемь ОТДЕЛЬНЫХ каналов поверх общего контекста: записи играют с
 * громкостью 1
 * и rate 1 (файлы уже записаны в естественном темпе), поэтому они НЕ вносятся
 * в SOUND_PARAMS - та таблица про UI-эффекты.
 *
 * Зачем раздельно, а не «одна дорожка»: слово стартует через 200 мс после
 * конца буквы, и если бы оба шли по одному каналу, остановка предыдущего
 * источника в `playLetterAsset` обрывала бы только что запущенное слово.
 * Предложение целиком («мальчик играет») - свой канал, чтобы склейка
 * победных слов (wordChannel) не обрывала фразу и наоборот (build-sentence).
 *
 * «Играет только последняя запись своего канала»: новый тап останавливает
 * предыдущий источник того же канала (ребёнок быстро тапает по сетке -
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
let syllableRequest = 0;
export type PrepareSyllable = (
  context: AudioContext, node: AudioBufferSourceNode, buffer: AudioBuffer, gain: GainNode,
) => number;
const verseChannel = makeChannel('verse');
const sentenceChannel = makeChannel('sentence');
const verseZaitsevChannel = makeChannel('verseZaitsev');

// ─── LRU-бюджет декодированного PCM (слоистая предзагрузка 2026-11-09) ───
// Буферы каналов теперь пополняются не только тапами, но и фоновым прогревом
// (warmVoiceAssets → per-route preloadForRoute). Чтобы PCM не рос бесконечно
// при переходах между экранами, держим общий бюджет (~48 МБ) и выметаем самых
// «старых»: запись, к которой дольше всех не обращались, удаляется из
// channel.buffers и вернётся декодом при следующем play (tap).
// Буфер, который прямо играет, спасает own-ссылку у source-узла - выгрузка из
// Map не обрывает звук.
const PCM_CAP_BYTES = 48 * 1024 * 1024;
let voiceCacheBytes = 0;
const voiceCacheOrder: { channel: AssetChannel; source: number; bytes: number }[] = [];

function cacheVoiceBuffer(channel: AssetChannel, source: number, buffer: AudioBuffer): void {
  if (channel.buffers.has(source)) return;
  channel.buffers.set(source, buffer);

  const bytes = buffer.duration * buffer.sampleRate * buffer.numberOfChannels * 4;
  const idx = voiceCacheOrder.findIndex((e) => e.channel === channel && e.source === source);
  if (idx >= 0) voiceCacheOrder.splice(idx, 1); // вернулся после выгрузки - наверх
  else voiceCacheBytes += bytes;
  voiceCacheOrder.push({ channel, source, bytes });

  let total = voiceCacheBytes;
  while (total > PCM_CAP_BYTES && voiceCacheOrder.length > 1) {
    const oldest = voiceCacheOrder.shift();
    if (!oldest) break;
    oldest.channel.buffers.delete(oldest.source);
    total -= oldest.bytes;
  }
  voiceCacheBytes = Math.max(0, total);
}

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
    // узел уже отключён - onEnded почистит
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
  syllableRequest++;
  stopChannel(syllableChannel);
}

/** Остановить играющий стих слова (уход с экрана, «Далее»/«Другое слово»). */
export function stopVerseSources(): void {
  stopChannel(verseChannel);
}

/** Остановить играющее предложение (уход с экрана, «Далее», новый раунд). */
export function stopSentenceSources(): void {
  stopChannel(sentenceChannel);
}

/**
 * Остановить играющий стих «Кубиков Зайцева» (уход с экрана, «Далее»).
 * Отдельно от verseChannel: стихи zaitsev - другие тексты (styhi_zaitsev/),
 * а на web экраны чанкуют по маршрутам, и build-word может играть свёрнутый
 * стих, когда zaitsev уже открыт - каналы не обрывают друг друга.
 */
export function stopVerseZaitsevSources(): void {
  stopChannel(verseZaitsevChannel);
}

function connectVoice(
  context: AudioContext, channel: AssetChannel, node: AudioBufferSourceNode, gain: GainNode,
) {
  node.connect(gain);
  gain.connect(context.destination);

  channel.current = node;
  channel.gain = gain;
  // В activeSources - чтобы stopAllSounds (реклама, свёрнутая вкладка,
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
}

/** Удержание слога закончилось. За 50 мс плавно переходим к окончанию
 * той же записи. Оба узла учитываются при сворачивании и рекламе. */
export function releaseSyllable(node: AudioBufferSourceNode, offset: number): void {
  const context = audioContext;
  const gain = syllableChannel.gain;
  if (!context || !gain || syllableChannel.current !== node || !node.buffer || pauseReasons.size) return;
  const tail = context.createBufferSource();
  tail.buffer = node.buffer;
  const fadeIn = context.createGain();
  const now = context.currentTime;
  const end = now + .05;
  fadeIn.gain.setValueAtTime(0, now);
  fadeIn.gain.linearRampToValueAtTime(1, end);
  connectVoice(context, syllableChannel, tail, fadeIn);
  tail.start(now, offset);
  gain.gain.setValueAtTime(1, now);
  gain.gain.linearRampToValueAtTime(0, end);
  node.stop(end);
}

/**
 * Сыграть asset-модуль на канале. true - файл сыграл (или уже играет),
 * false - файла не удалось декодировать / движок недоступен / пауза -
 * вызывающий код делает TTS fallback.
 */
async function playAssetOn(channel: AssetChannel, source: number, prepare?: PrepareSyllable): Promise<boolean> {
  const request = channel === syllableChannel && Platform.OS === 'web' ? ++syllableRequest : null;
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
      cacheVoiceBuffer(channel, source, buffer);
    }
    if (pauseReasons.size > 0) return false; // пауза пришла во время декодирования
    // Уход, отмена жеста или следующий слог могли опередить декодирование.
    if (request !== null && request !== syllableRequest) return false;

    if (context.state === 'suspended') {
      void resumeAudio();
    }

    stopChannel(channel);

    const node = context.createBufferSource();
    const gain = context.createGain();
    gain.gain.value = 1;
    node.buffer = buffer;
    const offset = prepare?.(context, node, buffer, gain) ?? 0;
    connectVoice(context, channel, node, gain);
    // TEMP-DEBUG (live-прогон двойной озвучки, удалить перед коммитом):
    // лог фактических запусков голосовых буферов в окно для CDP-пробы
    if (typeof globalThis !== 'undefined') {
      const g = globalThis as unknown as Record<string, unknown>;
      g.__voiceLog = (g.__voiceLog as unknown[]) ?? [];
      (g.__voiceLog as unknown[]).push({ t: Date.now(), ch: channel.label, src: String(source).slice(0, 60) });
    }
    node.start(context.currentTime, offset);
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

/**
 * Прогрев голосовых записей в фоновом режиме: список asset-модулей декодируется
 * в буфер канала, чтобы тап/play играл мгновенно, без network-раундтрипа и
 * decodeAudioData. Не играют ничего - только кэш; повторный вызов идемпотентен,
 * ошибки глотаются (нет сети - play декодирует по требованию, как раньше).
 * Каналы: 'letter' bukvi/, 'word' bukvi/words/, 'action' actions/, 'rhyme'
 * styhi/, 'syllable' slogi/, 'verse' styhi_words/, 'sentence' sentences/,
 * 'verseZaitsev' styhi_zaitsev/.
 * Вызывается из mediaPreloader (Tier 1 - буквы; Tier 2 - наборы экрана).
 */
export type VoiceChannelName =
  | 'letter'
  | 'word'
  | 'action'
  | 'rhyme'
  | 'syllable'
  | 'verse'
  | 'sentence'
  | 'verseZaitsev';

const VOICE_CHANNELS: Record<VoiceChannelName, AssetChannel> = {
  letter: letterChannel,
  word: wordChannel,
  action: actionChannel,
  rhyme: rhymeChannel,
  syllable: syllableChannel,
  verse: verseChannel,
  sentence: sentenceChannel,
  verseZaitsev: verseZaitsevChannel,
};

/** asset-модуль require(): number (native) или string-URI/дескриптор {uri} (web). */
export type WarmAssetSource = number | string | { uri: string };

export async function warmVoiceAssets(
  channelName: VoiceChannelName,
  sources: readonly WarmAssetSource[],
  /** Прогресс по одному файлу: ok=true декодировался, false - упал (не блокирует остальных). */
  onOne?: (ok: boolean) => void,
): Promise<void> {
  if (failed) {
    for (let i = 0; i < sources.length; i++) onOne?.(false);
    return;
  }
  if (!audioContext) await initAudio();
  if (!audioContext || failed) {
    for (let i = 0; i < sources.length; i++) onOne?.(false);
    return;
  }
  const context = audioContext;
  const channel = VOICE_CHANNELS[channelName];
  await Promise.all(
    sources.map(async (s) => {
      const key = s as number; // ключ кэша - value бандл-модуля (number на native, string на web)
      if (channel.buffers.has(key)) {
        onOne?.(true);
        return;
      }
      try {
        cacheVoiceBuffer(channel, key, await context.decodeAudioData(resolveSource(s as number)));
        onOne?.(true);
      } catch (e) {
        console.warn(`[audio] failed to warm ${channelName} mp3`, e);
        onOne?.(false);
      }
    }),
  );
}

/** Совместимость: прогрев 33 букв = warmVoiceAssets('letter', …). */
export async function warmLetterAssets(sources: number[]): Promise<void> {
  return warmVoiceAssets('letter', sources);
}

/** Сыграть asset-модуль слова (отдельный канал - не обрывает букву). */
export async function playWordAsset(source: number): Promise<boolean> {
  return playAssetOn(wordChannel, source);
}

/** Сыграть asset-модуль фразы-действия («Молодец!», задания; отдельный канал). */
export async function playActionAsset(source: number): Promise<boolean> {
  return playAssetOn(actionChannel, source);
}

/** Сыграть asset-модуль стиха (styhi/, отдельный канал - не обрывается заданиями). */
export async function playRhymeAsset(source: number): Promise<boolean> {
  return playAssetOn(rhymeChannel, source);
}

/** Сыграть asset-модуль слога (slogi/, отдельный канал - не обрывает букву/слово). */
export async function playSyllableAsset(source: number, prepare?: PrepareSyllable): Promise<boolean> {
  return playAssetOn(syllableChannel, source, prepare);
}

/** Сыграть asset-модуль стиха слова (styhi_words/, отдельный канал). */
export async function playVerseAsset(source: number): Promise<boolean> {
  return playAssetOn(verseChannel, source);
}

/** Сыграть asset-модуль предложения целиком (sentences/, отдельный канал - не обрывает слово/букву). */
export async function playSentenceAsset(source: number): Promise<boolean> {
  return playAssetOn(sentenceChannel, source);
}

/** Сыграть asset-модуль стиха «Кубиков Зайцева» (styhi_zaitsev/, отдельный канал). */
export async function playVerseZaitsevAsset(source: number): Promise<boolean> {
  return playAssetOn(verseZaitsevChannel, source);
}

/**
 * Зацикленное воспроизведение произвольного asset-модуля
 * (фоновая музыка / погодный фон). Буфер декодируется один раз и кэшируется.
 */
export async function playLoop(
  source: number,
  volume = 0.4,
  segmentMs?: number,
): Promise<LoopHandle | null> {
  if (loopsMuted) return null; // тумблер «Включить озвучку» выключен - тишина
  if (!audioContext || failed) return null;
  if (pauseReasons.size > 0) return null; // реклама / вкладка в фоне
  const context = audioContext;

  try {
    let buffer = loopBuffers.get(source);
    if (!buffer) {
      // PCM дорогой (15 с × 44.1 кГц × stereo × float32 ≈ 5.3 МБ на файл):
      // держим «текущий + один предыдущий», а не все 9 погод (~26 МБ за
      // сессию). Следующий луп заранее не известен, поэтому второй слот -
      // удаляем самый старый перед set.
      if (loopBuffers.size >= 2) {
        const oldest = loopBuffers.keys().next().value;
        if (oldest !== undefined && oldest !== source) loopBuffers.delete(oldest);
      }
      buffer = await context.decodeAudioData(resolveSource(source));
      loopBuffers.set(source, buffer);
    }

    if (context.state === 'suspended') {
      void resumeAudio();
    }

    const node = context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    // segmentMs - зациклить только начало записи (протяжный согласный из
    // слога: «м-м-м» до гласной, приём как в тренажёре сайта)
    if (segmentMs !== undefined) {
      node.loopStart = 0;
      node.loopEnd = Math.min(buffer.duration, segmentMs / 1000);
    }

    const gain = context.createGain();
    gain.gain.value = volume;
    node.connect(gain);
    gain.connect(context.destination);

    activeSources.add(node);
    loopSources.add(node);
    node.start(context.currentTime);

    return {
      stop: () => {
        activeSources.delete(node);
        loopSources.delete(node);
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

/** Остановить все звучащие источники.
 *
 * `keepLoops` - аддитивно для pauseAudio: loop-узлы (playLoop) НЕ
 * останавливаются и остаются в activeSources - они продолжают жить в
 * приостановленном контексте, а handle у владельца остаётся валидным.
 * Каналы записей (буквы/слова/фразы/стихи букв/слоги/стихи слов/предложения)
 * глушатся всегда.
 * Без аргументов поведение прежнее: останавливает вообще всё.
 */
export function stopAllSounds(keepLoops = false): void {
  for (const source of [...activeSources]) {
    if (keepLoops && loopSources.has(source)) continue;
    try {
      source.stop();
    } catch {
      // уже остановлен
    }
    activeSources.delete(source);
  }
  // Затяжные ноты (sustain) и осцилляторы playTone глушатся всегда
  // (loop-исключение их не касается).
  stopAllTones();
  for (const osc of [...activeOscillators]) {
    try {
      osc.stop();
    } catch {
      // уже остановлен
    }
    activeOscillators.delete(osc);
  }
  stopLetterSources();
  stopWordSources();
  stopActionSources();
  stopRhymeSources();
  stopSyllableSources();
  stopVerseSources();
  stopSentenceSources();
  stopVerseZaitsevSources();
}
