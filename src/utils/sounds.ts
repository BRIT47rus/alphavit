import * as Haptics from 'expo-haptics';
import { getSettings } from './storage';
import { playSound, stopAllSounds, setLoopsMuted, setTonesMuted, playLetterAsset, stopLetterSources, playWordAsset, stopWordSources, playActionAsset, stopActionSources, playRhymeAsset, stopRhymeSources, playSyllableAsset, stopSyllableSources, playVerseAsset, stopVerseSources, playSentenceAsset, stopSentenceSources, playVerseZaitsevAsset, stopVerseZaitsevSources, type AudioKey, type PlayOpts } from './audioEngine';
import { getLetterAudio, getWordAudio } from './letterAudio';
import { getActionAudio } from './actionAudio';
import { getRhymeAudio } from './rhymeAudio';
import { getSyllableAudio } from './syllableAudio';
import { getVerseAudio } from './verseAudio';
import { getSentenceAudio } from './sentenceAudio';
import { getVerseZaitsevAudio } from './verseZaitsevAudio';
import { VOWELS } from '../data/alphabet';
import { pemuchkaFor } from '../data/pemuchka';
import { checkVoiceGesture } from './phantomAudioGuard';
import { Speech } from './speech';
import { getRuTranslation } from './ruWordAudio';
import { getLang } from '../i18n/language';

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
 * Озвучить БУКВУ записанным файлом (assets/audio/bukvi/, карта letterAudio.ts).
 *
 * Возвращает true, если файл реально играет, false - если файла для буквы
 * нет / движок недоступен / звук в паузе - тогда вызывающий код делает
 * TTS fallback (старое поведение). Общий AudioContext, второй не создаётся;
 * новый вызов останавливает предыдущую букву («слышна только последняя»).
 *
 * Тумблер «Включить озвучку» (родзона) действует и здесь: файлы букв -
 * это «голос читает буквы», как TTS, а не SFX. Вибрации у букв нет.
 */
export async function playLetterSound(letter: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('letter', letter);
  const source = getLetterAudio(letter);
  if (source === null) {
    // EN-режим без записи (карта полная - страховка): буква говорит TTS
    // en-US, как в en-game. RU: вызывающий код делает TTS-фолбэк сам
    // (прежнее поведение, не менять).
    if (getLang() === 'en') {
      Speech.speak(letter, { language: 'en-US', pitch: 1.1, rate: 0.85 });
      return true;
    }
    return false;
  }
  return playLetterAsset(source);
}

/** Остановить играющую букву (уход с экрана, прерывание цепочки). */
export function stopLetterSound(): void {
  stopLetterSources();
}

/**
 * Озвучить СЛОВО записанным файлом (assets/audio/bukvi/words/, карта
 * WORD_AUDIO в letterAudio.ts).
 *
 * Возвращает true, если файл реально играет, false - если записи для слова
 * нет / движок недоступен / звук в паузе: тогда вызывающий код говорит слово
 * через TTS (как раньше). Канал отдельный от букв, поэтому слово не обрывает
 * имя буквы, которое ещё доигрывает.
 *
 * Тумблер «Включить озвучку» действует и здесь - это «голос читает слова».
 * Вибрации у слов нет.
 */
export async function playWordSound(word: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('word', word);
  const source = getWordAudio(word);
  if (source === null) {
    // EN-режим без записи (moon/tree/flower/carrot - записи пока нет,
    // см. en-game/README «открытые вопросы»): слово говорит TTS en-US.
    // RU: вызывающий код делает TTS-фолбэк сам (прежнее поведение).
    if (getLang() === 'en') {
      Speech.speak(word, { language: 'en-US', pitch: 1.1, rate: 0.85 });
      return true;
    }
    return false;
  }
  return playWordAsset(source);
}

/** Остановить играющее слово (уход с экрана, прерывание цепочки). */
export function stopWordSound(): void {
  stopWordSources();
}

/**
 * Озвучить РУССКИЙ ПЕРЕВОД английского слова (EN-режим, задача владельца
 * 2026-11-24, game/missing-letter/draw-letter/snake): запись из русской
 * азбуки - карта RU_TRANSLATION_AUDIO (ruWordAudio.ts), файлы
 * assets/audio/ru/words/. Канал - словесный: новый вызов останавливает
 * предыдущее слово канала, поэтому EN-слово и перевод, сыгранные подряд,
 * друг друга не глушат (последовательность строит вызывающий по
 * длительностям карт).
 *
 * Записи нет (asset null), но слово в карте есть - говорит TTS ru-RU
 * по русскому тексту (фолбэк до записи владельца; слово при этом значится
 * в en-game/docs/TRANSLATIONS.md - «Нужно записать»). Нет слова в карте -
 * false: вызывающий молчит (перевод не выдумываем). В EN-режиме общий
 * гейт Speech молчит на кириллице - поэтому фолбэк идёт через
 * Speech.speakRussian (обход гейта, принудительный ru-RU).
 * Тумблер «Включить озвучку» действует и здесь.
 */
export async function playRuWordSound(enWord: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  const translation = getRuTranslation(enWord);
  if (!translation) return false;
  checkVoiceGesture('word', translation.ru);
  if (translation.asset !== null) return playWordAsset(translation.asset);
  Speech.speakRussian(translation.ru);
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
 * Озвучить СТИХ буквы файлом (assets/audio/styhi/, карта RHYME_AUDIO в
 * rhymeAudio.ts) - вместо TTS-прочтения в RhymeModal.
 *
 * Возвращает true, если файл реально играет, false - если записи для буквы
 * нет / движок недоступен / звук в паузе: тогда вызывающий код читает стих
 * TTS, как раньше. Канал отдельный от фраз и слов.
 * Тумблер «Включить озвучку» действует и здесь - стих это «голос».
 */
export async function playRhymeSound(letter: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('rhyme', letter);
  const source = getRhymeAudio(letter);
  if (source === null) return false;
  return playRhymeAsset(source);
}

/** Остановить играющий стих (уход с экрана, закрытие модалки стиха). */
export function stopRhymeSound(): void {
  stopRhymeSources();
}

/**
 * Озвучить СЛОГ записью (assets/audio/slogi/, карта SYLLABLE_AUDIO в
 * syllableAudio.ts) - build-word и zaitsev-cubes.
 *
 * Приоритет источников:
 *  1. slogi/<слог>.mp3 - обычные склады;
 *  2. одинарная гласная ('у','о','е',…) - записи слога нет, играет запись
 *     БУКВЫ из bukvi/ через playLetterSound (для гласных имя = звук);
 *  3. false - записи нет совсем: вызывающий код говорит слог через TTS.
 *
 * Возвращает true, если что-то реально играет. Канал отдельный от
 * букв/слов/фраз, поэтому слог не обрывает запись, которая доигрывает.
 * Тумблер «Включить озвучку» действует и здесь - слоги это «голос».
 * Вибрации нет. rate 1: растяжка mp3 невозможна, «медленные» чтения
 * (долгий тап, 💡) остаются на TTS.
 */
export async function playSyllableSound(
  syllable: string,
  hold?: { source: number; prepare: import('./audioEngine').PrepareSyllable },
): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('syllable', syllable);
  const source = hold?.source ?? getSyllableAudio(syllable);
  if (source !== undefined) return playSyllableAsset(source, hold?.prepare);
  const syl = syllable.toLowerCase();
  // Одинарная гласная: играет имя БУКВЫ (для гласных имя = звук);
  // в EN-режиме набор гласных латинский (AEIOU, как в en-game).
  const isSingleVowel =
    syl.length === 1 &&
    (getLang() === 'en' ? 'AEIOU'.includes(syl.toUpperCase()) : VOWELS.includes(syl.toUpperCase()));
  if (isSingleVowel) {
    return playLetterSound(syl.toUpperCase());
  }
  if (getLang() === 'en') {
    // EN-слог (как в en-game, «3 в ряд»): односложный «слог», совпадающий
    // с целым словом (CAT, FISH, HOUSE…), играет запись СЛОВА - отдельный
    // файл слога не нужен и не дублируется; остальное - TTS en-US.
    const wordSource = getWordAudio(syllable);
    if (wordSource !== null) return playWordAsset(wordSource);
    Speech.speak(syl, { language: 'en-US', pitch: 1.1, rate: 0.85 });
    return true;
  }
  return false;
}

/** Остановить играющий слог (уход с экрана, прерывание цепочки). */
export function stopSyllableSound(): void {
  stopSyllableSources();
}

/**
 * Озвучить СТИХ СЛОВА записью (assets/audio/styhi_words/, карта VERSE_AUDIO
 * в verseAudio.ts) - кнопка «🎵 Стих» на празднике «Собери слово».
 *
 * Не путать с playRhymeSound: там стихи на БУКВЫ Алфавита (styhi/, study).
 *
 * Возвращает true, если файл реально играет, false - если записи для слова
 * нет / движок недоступен / звук в паузе: тогда вызывающий код молчит
 * (TTS-подмены нет - решение владельца). Канал отдельный от букв/слов/фраз,
 * поэтому стих не обрывает запись, которая доигрывает.
 * Тумблер «Включить озвучку» действует и здесь - стих это «голос».
 */
export async function playVerseSound(word: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('verse', word);
  const source = getVerseAudio(word);
  if (source === undefined) return false;
  return playVerseAsset(source);
}

/** Остановить играющий стих слова (уход с экрана, «Далее», «Другое слово»). */
export function stopVerseSound(): void {
  stopVerseSources();
}

/**
 * Озвучить ПРЕДЛОЖЕНИЕ целиком записью (assets/audio/sentences/,
 * карта SENTENCE_AUDIO в sentenceAudio.ts) - один mp3 = одна фраза
 * («мальчик играет»), не склейка слов. build-sentence: победная цепочка
 * и тап по карточке.
 *
 * Ключ - sentence.id из buildSentences.ts ('kot-spit'; файл на диске -
 * 'kot_spit.mp3'). Возвращает true,
 * если файл реально играет, false - если записи для id нет / движок
 * недоступен / звук в паузе: тогда вызывающий код ставит reportMissingVoice
 * (TTS-подмены в build-sentence нет - решение владельца, голос = 0 робота).
 * Канал отдельный от букв/слов/фраз, поэтому фраза не обрывает слово,
 * которое доигрывает, и наоборот.
 *
 * Тумблер «Включить озвучку» действует и здесь - это «голос». Вибрации нет.
 * rate 1: записи в естественном темпе.
 */
export async function playSentenceSound(sentenceId: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  checkVoiceGesture('sentence', sentenceId);
  const source = getSentenceAudio(sentenceId);
  if (source === null) return false;
  return playSentenceAsset(source);
}

/** Остановить играющее предложение (уход с экрана, «Далее», новый раунд). */
export function stopSentenceSound(): void {
  stopSentenceSources();
}

/**
 * «Почемучка»: записанный факт про слово картинки (data/pemuchka.ts). Канал
 * предложений (отдельный от букв и слов). Нет записи - false, TTS-подмены нет.
 * Тумблер «Включить озвучку» действует. Остановка - stopSentenceSound().
 */
export async function playPemuchkaSound(word: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  const fact = pemuchkaFor(word);
  if (!fact) return false;
  checkVoiceGesture('sentence', word);
  return playSentenceAsset(fact.source);
}

/**
 * Озвучить СТИХ СЛОВА «Кубиков Зайцева» записью (assets/audio/styhi_zaitsev/,
 * карта VERSE_ZAITSEV_AUDIO в verseZaitsevAudio.ts) - кнопка «🎵 Стих» на
 * карточке победы zaitsev-cubes.
 *
 * НЕ путать с playVerseSound (styhi_words/, стихи build-word - другие
 * тексты: verses zaitsevData.ts отличаются от buildWords.ts).
 *
 * Возвращает true, если файл реально играет, false - если записи для слова
 * нет / движок недоступен / звук в паузе: тогда вызывающий код ставит
 * reportMissingVoice (TTS-подмены на экране нет - решение владельца).
 * Канал отдельный от стихов build-word (verseZaitsevChannel), от слов, букв
 * и фраз - стих не обрывает запись, которая доигрывает.
 * Тумблер «Включить озвучку» действует и здесь - стих это «голос».
 * Вибрации нет, rate 1 (записи в естественном темпе).
 */
export async function playVerseZaitsevSound(word: string): Promise<boolean> {
  if (!soundLoaded) await loadSoundSettings();
  if (!soundEnabledCache) return false;
  const source = getVerseZaitsevAudio(word);
  if (source === null) return false;
  return playVerseZaitsevAsset(source);
}

/** Остановить играющий стих «Кубиков Зайцева» (уход с экрана, «Далее»). */
export function stopVerseZaitsevSound(): void {
  stopVerseZaitsevSources();
}
