import * as Haptics from 'expo-haptics';
import { getSettings } from './storage';
import { playSound, stopAllSounds, setLoopsMuted, setTonesMuted, playLetterAsset, stopLetterSources, playWordAsset, stopWordSources, playActionAsset, stopActionSources, playSyllableAsset, stopSyllableSources, type AudioKey, type PlayOpts } from './audioEngine';
import { getLetterAudio, getWordAudio } from './letterAudio';
import { getRuTranslation } from './ruWordAudio';
import { getActionAudio } from './actionAudio';
import { getSyllableAudio } from './syllableAudio';
import { VOWELS } from '../data/alphabet';
import { checkVoiceGesture } from './phantomAudioGuard';
import { Speech } from './speech';

// ─────────────────────────────────────────────────────────
// Звуковые эффекты приложения.
//
// Сам звук живёт в audioEngine (react-native-audio-api):
// один AudioContext, предзагруженные WAV-буферы, новый source-узел
// на каждое воспроизведение. Здесь - только имена, настройка
// «звук вкл/выкл» и вибрация (она от аудио не зависит).
//
// Громкость и питч UI-звуков подобраны для детского слуха
// (таблица SOUND_PARAMS в audioEngine.ts, замеры - SOUNDS_AUDIT.md):
// - 2026-10-30 все файлы перегенерированы владельцем (mp3, внешняя генерация),
//   части файлов - варианты (pop/pop2, win/win2…): случайный выбор живёт в
//   audioEngine, сигнатура playSfx(name) не меняется;
// - громкость выставлена заново по замерам ffprobe ebur128 (Mmax), rate = 1;
// Если файл дополнительно обработан, громкость правится
// в SOUND_PARAMS, а не тут - иначе будет двойное приглушение.
// ─────────────────────────────────────────────────────────

export type SoundName =
  | 'click'
  | 'correct'
  | 'wrong'
  | 'star'
  | 'win'
  | 'pop'
  | 'bonk'
  // Новые события 2026-10-30 (файлы перегенерированы владельцем полностью):
  | 'hiss' // старт раунда змейки («шшш»)
  | 'chomp' // съедание буквы в змейке
  | 'step' // каждый 3-й шаг змейки (TODO 3.2 закрыт)
  | 'whoosh' // полёт слога (build-word) / слова (build-sentence) в слот
  | 'pet' // поглаживание змейки
  | 'slide' // кусочек мозаики встал на место
  | 'toggle' // тумблеры родзон (parents / parent-zone)
  | 'explosion' // детонация бомбы (match3)
  | 'big_bomb' // мега-бомба (match3, взрыв всего поля)
  | 'bonus' // золотое слово (build-word, каждое 5-е)
  | 'magic' // волшебный квадрат bubbles
  | 'lightning' // молния bubbles
  | 'rainbow'; // радуга-погода bubbles

/** Имена → ключи аудио-движка (1:1; варианты - внутри движка) */
const AUDIO_KEYS: Record<SoundName, AudioKey> = {
  click: 'click',
  correct: 'correct',
  wrong: 'wrong',
  star: 'star',
  win: 'win',
  pop: 'pop',
  bonk: 'bonk',
  hiss: 'hiss',
  chomp: 'chomp',
  step: 'step',
  whoosh: 'whoosh',
  pet: 'pet',
  slide: 'slide',
  toggle: 'toggle',
  explosion: 'explosion',
  big_bomb: 'big_bomb',
  bonus: 'bonus',
  magic: 'magic',
  lightning: 'lightning',
  rainbow: 'rainbow',
};

/** Загрузить настройки звука один раз (кэш) */
let soundEnabledCache = true;
let soundLoaded = false;

export async function loadSoundSettings() {
  const s = await getSettings();
  soundEnabledCache = s.soundEnabled;
  setLoopsMuted(!s.soundEnabled); // лупы погоды (bubbles/snake) глушит тот же тумблер
  setTonesMuted(!s.soundEnabled); // ноты пианино - тоже «звук» (не «музыка-фон»)
  soundLoaded = true;
}

export function isSoundEnabled() {
  return soundEnabledCache;
}

/** Обновить кэш, если родитель поменял настройки */
export async function refreshSoundSettings() {
  const s = await getSettings();
  soundEnabledCache = s.soundEnabled;
  setLoopsMuted(!s.soundEnabled); // лупы погоды (bubbles/snake) глушит тот же тумблер
  setTonesMuted(!s.soundEnabled); // ноты пианино - тоже «звук» (не «музыка-фон»)
  soundLoaded = true;
}

/**
 * Воспроизвести звук + тактильный отклик.
 *
 * `opts.volume` / `opts.rate` - необязательное переопределение на один вызов
 * (например, тише в момент победы). Без opts работает таблица SOUND_PARAMS.
 * Вибрация от opts не зависит: она привязана к имени звука, а не к громкости.
 */
export async function playSfx(name: SoundName, opts?: PlayOpts) {
  if (!soundLoaded) await loadSoundSettings();
  // Родитель выключил звук - молчим (и не вибрируем, как раньше).
  if (!soundEnabledCache) return;

  playSound(AUDIO_KEYS[name], opts);

  // Вибрация для тактильного отклика
  try {
    switch (name) {
      case 'click':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'correct':
      case 'star':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'wrong':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case 'win':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'pop':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'bonk':
        // «Бонк» о стену - тяжёлый удар (отличается от предупреждения 'wrong')
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      // ─── Новые звуки 2026-10-30 ─────────────────────────
      case 'toggle':
      case 'hiss':
      case 'chomp':
      case 'pet':
      case 'slide':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'step':
      case 'whoosh':
        // Фоновые/переходные звуки (каждый 3-й шаг, каждый полёт слога) -
        // без вибрации, иначе «бзз» непрерывно.
        break;
      case 'explosion':
      case 'magic':
      case 'lightning':
      case 'rainbow':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'big_bomb':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      case 'bonus':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
    }
  } catch {
    // Haptics может не работать на эмуляторе - это нормально
  }
}

export function stopAllSfx() {
  stopAllSounds();
}

/**
 * Озвучить БУКВУ.
 *
 * EN-версия (2026-11-23): записей букв пока нет (карта LETTER_AUDIO пустая,
 * en-game/docs/VOICING.md) - буква произносится TTS en-US («эй», «би»…).
 * Когда появятся записи: карта заполнится, фолбэк останется как страховка.
 *
 * Возвращает true, если что-то реально играет. Общий AudioContext, второй
 * не создаётся; новый вызов останавливает предыдущую букву («слышна только
 * последняя»). Тумблер «Включить озвучку» (родзона) действует и здесь.
 * Вибрации у букв нет.
 */
export async function playLetterSound(letter: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('letter', letter);
  const source = getLetterAudio(letter);
  if (source !== null) return playLetterAsset(source);
  Speech.speak(letter, { language: 'en-US', pitch: 1.1, rate: 0.85 });
  return true;
}

/** Остановить играющую букву (уход с экрана, прерывание цепочки). */
export function stopLetterSound(): void {
  stopLetterSources();
}

/**
 * Озвучить СЛОВО.
 *
 * EN-версия (2026-11-23): записей слов пока нет (карта WORD_AUDIO пустая,
 * en-game/docs/VOICING.md) - слово произносится TTS en-US. Когда появятся
 * записи: карта заполнится, фолбэк останется как страховка. Канал отдельный
 * от букв, поэтому слово не обрывает имя буквы, которое ещё доигрывает.
 *
 * Тумблер «Включить озвучку» действует и здесь - это «голос читает слова».
 * Вибрации у слов нет.
 */
export async function playWordSound(word: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('word', word);
  const source = getWordAudio(word);
  if (source !== null) return playWordAsset(source);
  Speech.speak(word, { language: 'en-US', pitch: 1.1, rate: 0.85 });
  return true;
}

/** Остановить играющее слово (уход с экрана, прерывание цепочки). */
export function stopWordSound(): void {
  stopWordSources();
}

/**
 * Озвучить РУССКИЙ ПЕРЕВОД английского слова (EN-версия, задача владельца
 * 2026-11-24, missing-letter и game): запись из русской азбуки - карта
 * RU_TRANSLATION_AUDIO (ruWordAudio.ts), файлы assets/audio/ru/words/.
 * Канал - словесный: новый вызов останавливает предыдущее слово канала,
 * поэтому EN-слово и перевод, сыгранные подряд, друг друга не глушат
 * (последовательность строит вызывающий по длительностям карт).
 *
 * Записи нет (asset null), но слово в карте есть - говорит TTS ru-RU
 * по русскому тексту (фолбэк до записи владельца; слово при этом значится
 * в docs/TRANSLATIONS.md - «Нужно записать»). Нет слова в карте - false:
 * вызывающий пишет его в TRANSLATIONS.md и молчит (перевод не выдумываем).
 * Тумблер «Включить озвучку» действует и здесь.
 */
export async function playRuWordSound(enWord: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  const translation = getRuTranslation(enWord);
  if (!translation) return false;
  checkVoiceGesture('word', translation.ru);
  if (translation.asset !== null) return playWordAsset(translation.asset);
  Speech.speak(translation.ru, { language: 'ru-RU', pitch: 1.1, rate: 0.9 });
  return true;
}

/**
 * Озвучить фразу-действие файлом (assets/audio/actions/, карта
 * ACTION_AUDIO в actionAudio.ts) - «Молодец!», задания, кот змейки.
 * Ключ - имя файла без .mp3 (см. actionAudio.ts).
 *
 * Возвращает true, если файл реально играет, false - если ключа нет
 * (динамическая фраза) / движок недоступен / звук в паузе: тогда вызывающий
 * код говорит фразу через TTS, как раньше. Канал отдельный от букв/слов.
 *
 * Тумблер «Включить озвучку» действует и здесь - фразы это «голос».
 * Вибрации нет.
 */
export async function playActionSound(key: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('action', key);
  const source = getActionAudio(key);
  if (source === null) return false;
  return playActionAsset(source);
}

/** Остановить играющую фразу-действие (уход с экрана, прерывание цепочки). */
export function stopActionSound(): void {
  stopActionSources();
}

/**
 * Озвучить СЛОГ (кусок английского слова: «BUT», «TER», «FLY»).
 *
 * EN-версия (2026-11-23): записей слогов пока нет (карта SYLLABLE_AUDIO
 * пустая, docs/VOICING.md § 4) - слог произносится TTS en-US; одинарная
 * гласная играется как БУКВА (playLetterSound). Односложный «слог»,
 * совпадающий с целым словом (CAT, FISH…), играет ЗАПИСЬ СЛОВА из
 * WORD_AUDIO - файлы не дублируются.
 *
 * Возвращает true, если что-то реально играет. Канал отдельный от
 * букв/слов/фраз, поэтому слог не обрывает запись, которая доигрывает.
 * Тумблер «Включить озвучку» действует и здесь - слоги это «голос».
 * Вибрации нет.
 */
export async function playSyllableSound(syllable: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('syllable', syllable);
  const source = getSyllableAudio(syllable);
  if (source !== undefined) return playSyllableAsset(source);
  const syl = syllable.toLowerCase();
  if (syl.length === 1 && VOWELS.includes(syl.toUpperCase())) {
    return playLetterSound(syl.toUpperCase());
  }
  // Односложный «слог» = целое слово (CAT, FISH, HOUSE…): играет ЗАПИСЬ
  // СЛОВА - отдельный файл слога не нужен и не дублируется.
  const wordSource = getWordAudio(syllable);
  if (wordSource !== null) return playWordAsset(wordSource);
  Speech.speak(syllable, { language: 'en-US', pitch: 1.1, rate: 0.85 });
  return true;
}

/** Остановить играющий слог (уход с экрана, прерывание цепочки). */
export function stopSyllableSound(): void {
  stopSyllableSources();
}
