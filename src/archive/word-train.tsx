import { petScene } from '../utils/petRewards';
import { petWin } from '../utils/petRewards';
/**
 * «Поезд слов» (word-train, 2026-12-08) - скин «Собери слово»: то же
 * правило - собрать слово из слогов по порядку, но слоги теперь ВАГОНЫ,
 * а слово - состав. Наверху карточка-картинка слова (тап - услышать),
 * в центре - станция: локомотив 🚂 и пустые вагоны (пунктир, номера),
 * внизу - «депо» с перемешанными вагонами-слогами.
 *
 * Тап по верному вагону - он прицепляется к хвосту (пружинка + толчок
 * состава + пар 💨 над локомотивом), звучит запись слога. Промах -
 * вагон трясётся, с 2-го подряд - маскот грустит и пульсирует верный
 * вагон («попробуй этот слог»), с 4-го - верный прицепляем сами (не
 * наказываем). Тап по прицепленному вагону - отцепить назад, по пустому -
 * услышать номер места (slot1..4, как в «Собери слово»).
 *
 * Слово собрано: состав «трогается» (лёгкое покачивание), залп пара,
 * конфетти, «Молодец! Ты собрал слово!» → слоги по порядку → слово
 * целиком (тайминги - из карт длительностей, как в build-word), звёзды
 * как там же: +1, каждое пятое - золотое (+2 и перезвон). Дальше ведут
 * «🎵 Стих» и «Далее ➡» (авто-перехода нет); 30-секундная страховка
 * «залип в празднике» снимается тапом по стиху.
 *
 * Пул слов/озвучка/подсказки/бездействие - 1:1 с «Собери слово»
 * (BUILD_WORDS + «Сложность слов» родзоны, без повтора 3 недавних).
 * НОВЫХ звуков и картинок нет. RU-игра: EN-меню не видит. Пока
 * премиум (видео, звёзды или подписка) - PREMIUM_GAMES (см. premium.ts).
 *
 * Механика монтируется prefetch-ом из меню - задание звучит только
 * через playVoiceSequence (гейт «первый тап» встроен, правило 16).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { useReduceMotion } from '../utils/motion';
import { useTimers } from '../hooks/useTimers';
import { Speech } from '../utils/speech';
import {
  playSfx,
  refreshSoundSettings,
  playActionSound,
  stopActionSound,
  playSyllableSound,
  stopSyllableSound,
  playWordSound,
  stopWordSound,
  playVerseSound,
  stopVerseSound,
} from '../utils/sounds';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { reportMissingVoice } from '../utils/studyHelpers';
import { ymGameWin } from '../utils/metrikaGame';
import { getWordDuration } from '../utils/letterAudio';
import RsyPlaceholder from '../components/ads/RsyPlaceholder';
import SideAdBanners from '../components/ads/SideAdBanners';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import { adaptiveRsySize, BANNER_SAFE_GAP, isRsySurfaceEnabled } from '../utils/rsyLayout';
import { useSubscriptionActive } from '../utils/subscription';
import { isYandexPlatform } from '../utils/yandex';
import { preloadForRoute } from '../utils/mediaPreloader';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, BUTTON_STYLES } from '../utils/sharedStyles';
import { shuffle } from '../utils/randomize';
import { syllableColor } from '../utils/buildWordColors';
import { hexToRgba } from '../utils/studyColors';
import { ACTION_DURATIONS_MS } from '../utils/actionAudio';
import { SYLLABLE_DURATIONS_MS } from '../utils/syllableAudio';
import { addStars, getSettings, getCachedSettings } from '../utils/storage';
import { BUILD_WORDS, indicesForSyllableCounts, type BuildWord } from '../data/buildWords';
import { getBuildWordImage } from '../data/buildWordImages';
import type { ShuffledSyllable } from './buildWord/types';
import BackButton from '../components/BackButton';
import FlowButton from '../components/common/FlowButton';
import MusicButton from '../components/MusicButton';
import Mascot, { type MascotPose } from '../components/Mascot';
import ScreenBackground from '../components/ScreenBackground';
import { SkiaConfettiOnDemand as Confetti } from '../components/skia/SkiaEffects';

// ─── Тайминги победной цепочки (математика 1:1 с build-word) ──────
// «Молодец! Ты собрал слово!» → слоги по очереди → СЛОВО ЦЕЛИКОМ.
// Паузы - из карт длительностей записей (ACTION/SYLLABLE_DURATIONS_MS),
// а не из констант: наложения словить легко (см. комментарий у
// PRAISE_GAP_MS в build-word.tsx).
const PRAISE_GAP_MS = 200; // после похвалы перед первым слогом цепочки
const SYL_GAP_MS = 200; // между слогами победной цепочки
const WIN_DELAY_FLOOR_MS = 300; // нижняя граница «последний слог договорён»
const NEXT_WORD_FALLBACK_MS = 30000; // страховка «залип в празднике»

/** Длительность записи фразы-действия (мс); нет ключа - оценка 800 мс. */
const actionDur = (k: string) => ACTION_DURATIONS_MS[k] ?? 800;

/** Длительность записи слога (мс); нет ключа - оценка 700 мс. */
const sylDur = (s: string) => SYLLABLE_DURATIONS_MS[s.toLowerCase()] ?? 700;

const HINT_AFTER = 2; // ошибок подряд → пульс верного вагона
const AUTO_PLACE_AFTER = 4; // ошибок подряд → прицепляем верный сами
const IDLE_HINT_MS = 8000; // бездействие → авто-подсказка
const STEAM_LIFE_MS = 900; // жизнь облачка пара 💨

/** Состояние раунда одним объектом - placed и shuffled всегда согласованы */
type RoundState = {
  shuffled: ShuffledSyllable[];
  placed: (ShuffledSyllable | null)[];
};

let nextId = 1;

function makeRound(word: BuildWord): RoundState {
  const shuffled: ShuffledSyllable[] = shuffle(
    word.syllables.map((s, i) => ({
      id: nextId++,
      text: s.text,
      sound: s.sound,
      originalIndex: i,
      used: false,
    })),
  );
  return { shuffled, placed: Array(word.syllables.length).fill(null) };
}

// ─── Пар над локомотивом ─────────────────────────────────
/** Облачко пара 💨: всплывает над локомотивом и тает (~900 мс). */
function SteamPuff({ size, dx, reduceMotion }: { size: number; dx: number; reduceMotion: boolean }) {
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(v, { toValue: 1, duration: STEAM_LIFE_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ty = v.interpolate({ inputRange: [0, 1], outputRange: [0, -26] });
  const op = v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.9, 0.9, 0] });
  const sc = v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.3] });
  return (
    <Animated.Text
      style={{ position: 'absolute', fontSize: size, transform: [{ translateX: dx }, { translateY: ty }, { scale: sc }], opacity: op }}
    >
      💨
    </Animated.Text>
  );
}

// ─── Колёса вагона ───────────────────────────────────────
function WagonWheels({ size }: { size: number }) {
  return (
    <View style={styles.wheels}>
      <View style={[styles.wheel, { width: size, height: size, borderRadius: size / 2 }]} />
      <View style={[styles.wheel, { width: size, height: size, borderRadius: size / 2 }]} />
    </View>
  );
}

// ─── Вагон состава (прицепленный или пустое место) ────────
type TrainWagonProps = {
  index: number;
  syllable: ShuffledSyllable | null;
  /** Следующее пустое место - мягкий пульс «сюда прицепляем». */
  isNext: boolean;
  /** Цвет обводки следующего места = цвет верного слога (как в WordSlot). */
  correctColor: string | null;
  celebrating: boolean;
  /** Слог уже прозвучал в диктовке победы - вагон золотой (2026-12-08). */
  gold: boolean;
  /** Слог звучит прямо сейчас - вагон чуть крупнее. */
  speaking: boolean;
  width: number;
  height: number;
  font: number;
  reduceMotion: boolean;
  onPress: () => void;
};

function TrainWagon({ index, syllable, isNext, correctColor, celebrating, gold, speaking, width, height, font, reduceMotion, onPress }: TrainWagonProps) {
  // Появление слога: пружинка scale (null → id), как flash у WordSlot
  const fill = useRef(new Animated.Value(syllable ? 1 : 0)).current;
  // «Говорит»: вагон чуть подрастает, пока звучит его слог
  const speak = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) {
      speak.setValue(1);
      return;
    }
    Animated.spring(speak, { toValue: speaking ? 1.14 : 1, friction: 5, tension: 170, useNativeDriver: true }).start();
  }, [speaking, reduceMotion, speak]);
  const prevIdRef = useRef<number | null>(syllable ? syllable.id : null);
  // Пульс следующего пустого места
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const id = syllable ? syllable.id : null;
    const appeared = id !== null && prevIdRef.current !== id;
    prevIdRef.current = id;
    if (!appeared) return;
    if (reduceMotion) {
      fill.setValue(1);
      return;
    }
    fill.setValue(0);
    Animated.spring(fill, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }).start();
  }, [syllable, fill, reduceMotion]);

  // Пустое «следующее» место мягко дышит, пока туда можно прицеплять
  useEffect(() => {
    if (syllable || !isNext || celebrating || reduceMotion) {
      pulse.stopAnimation(() => pulse.setValue(1));
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.05, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(1);
    };
  }, [syllable, isNext, celebrating, reduceMotion, pulse]);

  // Победа: вагон подпрыгивает один раз (состав и так «едет»)
  useEffect(() => {
    if (!celebrating || !syllable || reduceMotion) return;
    Animated.sequence([
      Animated.timing(fill, { toValue: 1.18, duration: 240, useNativeDriver: true }),
      Animated.timing(fill, { toValue: 1, duration: 240, useNativeDriver: true }),
    ]).start();
  }, [celebrating, syllable, reduceMotion, fill]);

  const scale = Animated.multiply(fill.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }), speak);
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });

  return (
    <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPress}
          disabled={celebrating && !syllable}
          accessibilityRole="button"
          accessibilityLabel={
            syllable
              ? `Вагон со слогом ${syllable.text}. Нажми, чтобы отцепить`
              : `Пустое место ${index + 1} в составе`
          }
          style={[
            styles.wagonBody,
            syllable
              ? [
                  { width, height, backgroundColor: gold ? APP_THEME.goldBright : syllableColor(syllable.sound) },
                  styles.wagonFilled,
                ]
              : [
                  styles.wagonGhost,
                  {
                    width,
                    height,
                    borderColor: isNext && !celebrating ? correctColor ?? APP_THEME.accentBlue : APP_THEME.borderWarm,
                  },
                ],
          ]}
        >
          {syllable ? (
            <>
              <Text style={[styles.wagonText, { fontSize: font }]}>{syllable.text}</Text>
              {!celebrating && <Text style={[styles.wagonUndo, { fontSize: Math.max(12, font * 0.42) }]}>↩️</Text>}
            </>
          ) : (
            <View style={styles.wagonGhostInner}>
              <Text style={styles.wagonNumber}>{index + 1}</Text>
              <Text style={styles.wagonDot}>•</Text>
            </View>
          )}
        </TouchableOpacity>
        <WagonWheels size={Math.max(7, Math.round(height * 0.12))} />
      </Animated.View>
    </Animated.View>
  );
}

// ─── Вагон в депо (кнопка-слог) ──────────────────────────
/** Тип интерполяции RN Animated без обращения к нестабильному члену namespace. */
type AnimInterp = ReturnType<Animated.Value['interpolate']>;

type DepotWagonProps = {
  syl: ShuffledSyllable;
  color: string;
  width: number;
  height: number;
  font: number;
  hintId: number | null;
  celebrating: boolean;
  /** Стиль тряски (интерполяция родителя) - только у «того самого» вагона. */
  shakeStyle: { transform: { translateX: AnimInterp }[] } | null;
  /** Пульс подсказки (интерполяция родителя). */
  hintStyle: { transform: { scale: AnimInterp }[] } | null;
  reduceMotion: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

function DepotWagon({
  syl,
  color,
  width,
  height,
  font,
  hintId,
  celebrating,
  shakeStyle,
  hintStyle,
  reduceMotion,
  onPress,
  onLongPress,
}: DepotWagonProps) {
  // Long press (повтор слога) отменяет обычный тап - как SyllableButton
  const longPressedRef = useRef(false);
  const isHint = hintId === syl.id && !syl.used;

  return (
    <Animated.View style={[shakeStyle, syl.used ? styles.depotUsedWrap : null, hintStyle]}>
      <Pressable
        disabled={syl.used || celebrating}
        delayLongPress={400}
        onPress={() => {
          if (longPressedRef.current) return;
          onPress();
        }}
        onLongPress={() => {
          longPressedRef.current = true;
          onLongPress();
        }}
        onPressIn={() => {
          longPressedRef.current = false;
        }}
        accessibilityRole="button"
        accessibilityLabel={`Вагон со слогом ${syl.text}`}
        accessibilityState={{ disabled: syl.used || celebrating }}
        style={[
          styles.wagonBody,
          {
            width,
            height,
            backgroundColor: syl.used ? hexToRgba(color, 0.35) : color,
          },
          isHint && !syl.used && styles.depotHint,
        ]}
      >
        <Text style={[styles.wagonText, { fontSize: font }, syl.used ? styles.depotUsedText : null]}>{syl.text}</Text>
        {syl.used && <Text style={[styles.depotUsedCheck, { fontSize: Math.max(12, font * 0.42) }]}>✅</Text>}
      </Pressable>
      <WagonWheels size={Math.max(6, Math.round(height * 0.11))} />
    </Animated.View>
  );
}

// ─── Экран ───────────────────────────────────────────────
export default function WordTrainScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const { schedule, clearAll } = useTimers();

  const portraitPhone = r.isMobilePhone && r.height > r.width;

  // «Сложность слов» (родзона): пул греется на старте, первое слово уже
  // из разрешённого набора (как в build-word).
  const poolRef = useRef<number[]>(indicesForSyllableCounts(getCachedSettings()?.syllableCounts));
  const [wordIndex, setWordIndex] = useState(() => {
    const pool = poolRef.current;
    return pool[Math.floor(Math.random() * pool.length)] ?? 0;
  });
  const [round, setRound] = useState<RoundState>(() => makeRound(BUILD_WORDS[wordIndex]));
  const [celebrating, setCelebrating] = useState(false);
  const [hintSyllableId, setHintSyllableId] = useState<number | null>(null);
  const [wrong, setWrong] = useState({ id: 0, token: 0 });
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [steams, setSteams] = useState<number[]>([]);
  const steamIdRef = useRef(0);
  const [showWinButtons, setShowWinButtons] = useState(false);
  /** Индекс слога, который сейчас диктуется в победе (-1 - никакого). Золото - до него включительно. */
  const [voiced, setVoiced] = useState(-1);
  const [mascotPose, setMascotPose] = useState<MascotPose>('idle');
  const [liveMsg, setLiveMsg] = useState({ n: 0, text: '' });

  // Синхронное зеркало раунда: обработчики тапов читают его, а не стейт
  // из замыкания - быстрый второй тап не видит устаревший placed/shuffled
  const roundRef = useRef<RoundState>(round);
  const setRoundSync = useCallback((next: RoundState) => {
    roundRef.current = next;
    setRound(next);
  }, []);

  const word = BUILD_WORDS[wordIndex];
  const totalSlots = word.syllables.length;
  const nextEmpty = round.placed.findIndex((p) => p === null);
  const wordImage = useMemo(() => getBuildWordImage(word.text), [word.text]);

  const wordIndexRef = useRef(wordIndex);
  const celebratingRef = useRef(false);
  const wrongStreakRef = useRef(0);
  const queueRef = useRef<number[]>([]);
  const recentWordsRef = useRef<string[]>([]);
  const taskVoiceRef = useRef<VoiceSequenceHandle | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chugLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  const announce = useCallback((text: string) => {
    setLiveMsg((m) => ({ n: m.n + 1, text }));
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  // ─── Анимации (RN Animated: один экран, копеечный бюджет) ──
  // Состав: толчок при сцепке + «трогаемся» на празднике (одно значение)
  const trainX = useRef(new Animated.Value(0)).current;
  // Тряска неверного вагона в депо (токен в wrong, стиль - только у него)
  const shakeX = useRef(new Animated.Value(0)).current;
  // Пульс верного вагона-подсказки в депо
  const hintPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (wrong.token === 0 || reduceMotion) return;
    shakeX.setValue(0);
    Animated.sequence([
      Animated.timing(shakeX, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -1, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0.5, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  }, [wrong, reduceMotion, shakeX]);

  // Подсказка: пульс верного вагона, пока его не прицепили
  useEffect(() => {
    if (hintSyllableId === null || reduceMotion) {
      hintPulse.stopAnimation(() => hintPulse.setValue(0));
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintPulse, { toValue: 1, duration: 340, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(hintPulse, { toValue: 0, duration: 340, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      hintPulse.setValue(0);
    };
  }, [hintSyllableId, reduceMotion, hintPulse]);

  const shakeTranslate = shakeX.interpolate({ inputRange: [-1, 1], outputRange: [-7, 7] });
  const hintScale = hintPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });

  /** Облачко пара: пуш + самоудаление через STEAM_LIFE_MS. */
  const pushSteam = useCallback(
    (delayMs = 0) => {
      const id = steamIdRef.current++;
      const add = () => setSteams((cur) => [...cur, id]);
      if (delayMs > 0) schedule(add, delayMs);
      else add();
      schedule(() => setSteams((cur) => cur.filter((x) => x !== id)), delayMs + STEAM_LIFE_MS);
    },
    [schedule],
  );

  /** Гасим все голосовые каналы + TTS (раздача слова, «Стих», «Далее»). */
  const stopVoices = useCallback(() => {
    Speech.stop();
    stopActionSound();
    stopSyllableSound();
    stopWordSound();
    stopVerseSound();
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = null;
  }, []);

  /** Следующее слово - случайное, без повтора текущего и трёх предыдущих. */
  const pickNextWord = useCallback((current: number): number => {
    if (queueRef.current.length === 0) {
      const allowed = poolRef.current;
      const pool = allowed.filter(
        (i) => i !== current && !recentWordsRef.current.includes(BUILD_WORDS[i].text),
      );
      const others = allowed.filter((i) => i !== current);
      queueRef.current =
        pool.length > 0 ? shuffle(pool) : others.length > 0 ? shuffle(others) : [current];
    }
    const idx = queueRef.current.shift() as number;
    recentWordsRef.current = [BUILD_WORDS[idx].text, ...recentWordsRef.current].slice(0, 3);
    return idx;
  }, []);

  /** Авто-подсказка: подсветить и озвучить нужный слог. */
  const triggerHint = useCallback(() => {
    if (celebratingRef.current) return;
    const state = roundRef.current;
    const empty = state.placed.findIndex((p) => p === null);
    if (empty === -1) return;
    const correct = state.shuffled.find((x) => !x.used && x.originalIndex === empty);
    if (!correct) return;
    setHintSyllableId(correct.id);
    Speech.stop();
    void playActionSound('poprobuietotslog').then((played) => {
      if (!played) reportMissingVoice('action', 'poprobuietotslog');
    });
  }, []);

  /** Таймер бездействия: 8 секунд без тапов - маскот задумался + подсказка. */
  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = null;
    setMascotPose((p) => (p === 'thinking' ? 'idle' : p));
    if (celebratingRef.current) return;
    idleTimerRef.current = schedule(() => {
      idleTimerRef.current = null;
      setMascotPose('thinking');
      triggerHint();
    }, IDLE_HINT_MS);
  }, [schedule, triggerHint]);

  /** Поезд въезжает справа - в начале каждого раунда (800 мс, выезд к станции). */
  const arriveTrain = useCallback(() => {
    if (reduceMotion) {
      trainX.setValue(0);
      return;
    }
    trainX.setValue(r.width);
    Animated.timing(trainX, { toValue: 0, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [trainX, reduceMotion, r.width]);

  /** Остановить «трогаемся»-цикл состава (праздник кончился). */
  const chugStop = useCallback(() => {
    chugLoopRef.current?.stop();
    chugLoopRef.current = null;
    trainX.setValue(0);
  }, [trainX]);

  /** Поезд уезжает влево - после озвучки победы (700 мс). */
  const departTrain = useCallback(() => {
    if (reduceMotion) return;
    chugStop();
    Animated.timing(trainX, { toValue: -r.width, duration: 700, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start();
  }, [chugStop, trainX, reduceMotion, r.width]);

  /** Раздать новое слово: гасим голос, снимаем анимации, сбрасываем раунд. */
  const dealWord = useCallback(
    (index: number) => {
      stopVoices();
      clearAll();
      chugStop();
      wordIndexRef.current = index;
      celebratingRef.current = false;
      wrongStreakRef.current = 0;
      const fresh = makeRound(BUILD_WORDS[index]);
      roundRef.current = fresh;
      setWordIndex(index);
      setRound(fresh);
      setCelebrating(false);
      setHintSyllableId(null);
      setWrong({ id: 0, token: 0 });
      setSteams([]);
      setShowWinButtons(false);
      setVoiced(-1);
      setMascotPose('idle');
      resetIdleTimer();
      // Новый раунд - поезд въезжает справа (2026-12-08)
      arriveTrain();
      // Задание раунда: «Собери слово!» + слово - обе записи mp3
      // (гейт «первый тап» встроен в playVoiceSequence - prefetch молчит)
      const w = BUILD_WORDS[index];
      schedule(() => {
        taskVoiceRef.current = playVoiceSequence([
          { kind: 'action', key: 'soberislovo' },
          { kind: 'word', word: w.text },
        ]);
      }, 250);
    },
    [stopVoices, clearAll, chugStop, resetIdleTimer, schedule, arriveTrain],
  );

  /** Победа: состав трогается, пар, конфетти, похвала → слоги → слово. */
  const win = useCallback(() => {
    celebratingRef.current = true;
    setCelebrating(true);
    ymGameWin();
    petScene('word-train', word.text);
    petWin('word-train', 'words');
    playSfx('win');
    setConfettiTrigger((c) => c + 1);
    setMascotPose('win');
    announce(`Слово ${word.text} собрано`);

    if (!reduceMotion) {
      // Паровоз стоит на месте на победе (без покачивания состава): пар - только над ним
      pushSteam();
      pushSteam(260);
      pushSteam(520);
    }

    // Звёзды: как в «Собери слово» - каждое пятое слово золотое (+2 и перезвон)
    const isGolden = (wordIndexRef.current + 1) % 5 === 0;
    if (isGolden) schedule(() => playSfx('bonus'), 600);
    void addStars(isGolden ? 2 : 1).catch(() => {});

    // Победная цепочка: похвала, когда запись последнего слога договорена
    const lastSylSound = word.syllables[totalSlots - 1]?.sound ?? '';
    const winDelay = Math.max(WIN_DELAY_FLOOR_MS, sylDur(lastSylSound) + 100);
    schedule(() => {
      Speech.stop();
      stopActionSound();
      void playActionSound('molodectusobralslovo').then((played) => {
        if (!played) reportMissingVoice('action', 'molodectusobralslovo');
      });
    }, winDelay);

    // Похвала → 200 мс → слог1 → 200 мс → слог2 → … → 100 мс → слово целиком
    let t = winDelay + actionDur('molodectusobralslovo') + PRAISE_GAP_MS;
    word.syllables.forEach((s, i) => {
      const at = t;
      schedule(() => {
        setVoiced(i);
        Speech.stop();
        stopSyllableSound();
        void playSyllableSound(s.sound).then((played) => {
          if (!played) reportMissingVoice('syllable', s.sound);
        });
      }, at);
      t += sylDur(s.sound) + SYL_GAP_MS;
    });
    schedule(() => {
      // Слово целиком: все вагоны золотые, без «увеличения» (слоги отзвучали)
      setVoiced(totalSlots);
      Speech.stop();
      stopWordSound();
      void playWordSound(word.text.toLowerCase()).then((played) => {
        if (!played) reportMissingVoice('word', word.text.toLowerCase());
      });
    }, t + 100);

    // Поезд уезжает влево, когда слово договорено (длительность записи слова)
    const wordDur = getWordDuration(word.text.toLowerCase()) ?? 1000;
    schedule(() => departTrain(), t + 100 + wordDur + 150);

    // Кнопки победы - после первой волны праздника
    schedule(() => setShowWinButtons(true), 600);
    // Страховка «залип в празднике» - снимается тапом по «🎵 Стих»/«Далее»
    schedule(() => dealWord(pickNextWord(wordIndexRef.current)), NEXT_WORD_FALLBACK_MS);
  }, [word, totalSlots, reduceMotion, schedule, departTrain, pushSteam, dealWord, pickNextWord, announce]);

  /** Прицепить вагон (общее для верного тапа и авто-подсказки). */
  const couple = useCallback(
    (syl: ShuffledSyllable, slotIndex: number) => {
      wrongStreakRef.current = 0;
      setHintSyllableId(null);
      playSfx('correct');
      Speech.stop();
      // Слог файлом из slogi/ (хвост прошлого гасим - каналы независимы)
      stopSyllableSound();
      void playSyllableSound(syl.sound).then((played) => {
        if (!played) reportMissingVoice('syllable', syl.sound);
      });
      setRoundSync({
        placed: roundRef.current.placed.map((p, i) => (i === slotIndex ? { ...syl, used: true } : p)),
        shuffled: roundRef.current.shuffled.map((x) => (x.id === syl.id ? { ...x, used: true } : x)),
      });
      // Пар над локомотивом при прицеплении (без толчка состава - паровоз не прыгает)
      if (!reduceMotion) {
        pushSteam();
      }
      setMascotPose('happy');
      schedule(() => {
        if (!celebratingRef.current) setMascotPose('idle');
      }, 700);
      if (slotIndex === totalSlots - 1) win();
    },
    [setRoundSync, reduceMotion, pushSteam, schedule, totalSlots, win],
  );

  /** Тап по вагону в депо. */
  const handleDepotPress = useCallback(
    (s: ShuffledSyllable) => {
      if (celebratingRef.current) return;
      const state = roundRef.current;
      const live = state.shuffled.find((x) => x.id === s.id);
      if (!live || live.used) return;
      const empty = state.placed.findIndex((p) => p === null);
      if (empty === -1) return;
      resetIdleTimer();

      if (live.originalIndex === empty) {
        couple(live, empty);
        return;
      }

      // Промах: мягкая реакция без словесного «Не так»
      const misses = wrongStreakRef.current + 1;
      if (misses >= AUTO_PLACE_AFTER) {
        // Не наказываем - прицепляем верный вагон сами
        const correct = state.shuffled.find((x) => !x.used && x.originalIndex === empty);
        if (correct) couple(correct, empty);
        return;
      }

      wrongStreakRef.current = misses;
      playSfx('wrong');
      setWrong((prev) => ({ id: s.id, token: prev.token + 1 }));
      announce('Попробуй ещё');
      if (misses >= HINT_AFTER) {
        // Маскот коротко грустит и подсвечивает верный вагон
        setMascotPose('sad');
        schedule(() => setMascotPose((p) => (p === 'sad' ? 'idle' : p)), 800);
        triggerHint();
      }
    },
    [resetIdleTimer, couple, schedule, triggerHint, announce],
  );

  /** Long press по вагону депо - повтор слога записью. */
  const handleDepotLongPress = useCallback(
    (s: ShuffledSyllable) => {
      if (celebratingRef.current) return;
      const live = roundRef.current.shuffled.find((x) => x.id === s.id);
      if (!live || live.used) return;
      Speech.stop();
      void playSyllableSound(live.sound).then((played) => {
        if (!played) reportMissingVoice('syllable', live.sound);
      });
      resetIdleTimer();
    },
    [resetIdleTimer],
  );

  /** Тап по вагону состава: отцепить назад; по пустому - номер места. */
  const handleTrainWagonPress = useCallback(
    (slotIndex: number) => {
      if (celebratingRef.current) return;
      resetIdleTimer();
      const p = roundRef.current.placed[slotIndex];
      if (p) {
        playSfx('click');
        setHintSyllableId(null);
        setRoundSync({
          placed: roundRef.current.placed.map((x, i) => (i === slotIndex ? null : x)),
          shuffled: roundRef.current.shuffled.map((x) => (x.id === p.id ? { ...x, used: false } : x)),
        });
        return;
      }
      // Пустое место: озвучка номера (slot1..4), ничего не заполняет
      Speech.stop();
      void playActionSound(`slot${slotIndex + 1}`).then((played) => {
        if (!played) reportMissingVoice('action', `slot${slotIndex + 1}`);
      });
    },
    [resetIdleTimer, setRoundSync],
  );

  /** Тап по карточке - услышать слово ещё раз (mp3 из bukvi/words/). */
  const handleWordPress = useCallback(() => {
    if (celebratingRef.current) return;
    resetIdleTimer();
    Speech.stop();
    void playWordSound(word.text).then((played) => {
      if (!played) reportMissingVoice('word', word.text);
    });
  }, [word, resetIdleTimer]);

  /** 🔊 Повторить задание (на празднике заблокирована). */
  const handleRepeat = useCallback(() => {
    if (celebratingRef.current) return;
    playSfx('click');
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = playVoiceSequence([
      { kind: 'action', key: 'soberislovo' },
      { kind: 'word', word: word.text },
    ]);
    resetIdleTimer();
  }, [word, resetIdleTimer]);

  /** 🔄 Другое слово (на празднике заблокирована - там свои кнопки). */
  const handleSkip = useCallback(() => {
    if (celebratingRef.current) return;
    playSfx('click');
    dealWord(pickNextWord(wordIndexRef.current));
  }, [dealWord, pickNextWord]);

  /** «🎵 Стих» - стих про собранное слово (запись styhi_words/). */
  const handleVerse = useCallback(() => {
    if (!celebrating || !word.verse) return;
    playSfx('click');
    // Ребёнок активен: снимаем и хвост победной речи, и 30-с страховку
    clearAll();
    // Хвост диктовки отменён - поезд уезжает сейчас, стих играет без него
    departTrain();
    setShowWinButtons(true);
    Speech.stop();
    stopActionSound();
    stopSyllableSound();
    stopWordSound();
    taskVoiceRef.current?.cancel();
    taskVoiceRef.current = null;
    void playVerseSound(word.text).then((played) => {
      if (!played) reportMissingVoice('verse', word.text);
    });
  }, [celebrating, word, clearAll, departTrain]);

  /** «Далее ➡» - раздать следующее слово. */
  const handleNext = useCallback(() => {
    playSfx('click');
    dealWord(pickNextWord(wordIndexRef.current));
  }, [dealWord, pickNextWord]);

  // Первый раунд: поезд въезжает справа при открытии экрана
  useEffect(() => {
    arriveTrain();
    // Одноразово на монтирование: раунды дальше въезжают из dealWord
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Фокус экрана: прогрев медиа, «Сложность слов» из родзоны, возврат
  // посреди праздника - раздать слово заново (как build-word).
  useFocusEffect(
    useCallback(() => {
      preloadForRoute('word-train');
      refreshSoundSettings();

      let cancelled = false;
      getSettings().then((s) => {
        if (cancelled) return;
        const nextPool = indicesForSyllableCounts(s.syllableCounts);
        const samePool =
          nextPool.length === poolRef.current.length &&
          nextPool.every((i, k) => i === poolRef.current[k]);
        poolRef.current = nextPool;
        if (samePool) return;
        queueRef.current = [];
        recentWordsRef.current = [];
        if (!nextPool.includes(wordIndexRef.current)) {
          dealWord(pickNextWord(wordIndexRef.current));
        }
      });

      if (celebratingRef.current) {
        dealWord(pickNextWord(wordIndexRef.current));
      }
      resetIdleTimer();

      return () => {
        cancelled = true;
        clearAll();
        chugStop();
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
        taskVoiceRef.current?.cancel();
        taskVoiceRef.current = null;
        Speech.stop();
        stopActionSound();
        stopSyllableSound();
        stopWordSound();
        stopVerseSound();
      };
    }, [dealWord, pickNextWord, clearAll, chugStop, resetIdleTimer]),
  );

  // ─── Геометрия ────────────────────────────────────────────
  const paddingH = r.padding;
  // Горизонтальный телефон (2026-12-08): слева картинка и кнопки, справа поезд и депо;
  // по бокам - узкие баннеры РСЯ 120×240 (в поле окна, контент не сдвигают)
  const landscapePhone = r.isMobilePhone && r.width > r.height;
  const landSideW = 120;
  const landSideGap = 16;
  const landLeftW = r.s(128);
  const landContentW = r.width - 2 * (landSideW + landSideGap);
  // Колонки stageLand стоят в одну строку с gap и паддингами: без вычета
  // сумма шире контейнера, колонки наезжают друг на друга (паровозик и
  // рельсы уезжают влево за карточку)
  const landRightW = landContentW - landLeftW - r.s(12) - SIZES.paddingMd - SIZES.paddingSm * 2;
  const availW = landscapePhone ? landRightW : r.width - paddingH * 2;
  const maxSlots = Math.max(totalSlots, 2);
  const locoSize = r.s(portraitPhone ? 34 : 44);
  const wagonGap = r.s(4);
  // Вагон: минимум 46 (детская тап-зона), потолок 96
  const wagonW = Math.max(
    46,
    Math.min(Math.floor((availW - locoSize - wagonGap * (maxSlots + 2)) / maxSlots), 96),
  );
  const wagonH = portraitPhone
    ? Math.max(48, Math.min(84, Math.floor(r.height * 0.14)))
    : Math.max(52, Math.min(92, Math.floor(r.height * 0.16)));
  // Шрифт слога: по длиннейшему слогу слова (0.62em/буква жирных капса)
  const maxSylLen = useMemo(
    () => Math.max(...word.syllables.map((s) => s.text.length)),
    [word],
  );
  const wagonFont = Math.max(
    15,
    Math.min(Math.floor(wagonH * 0.4), Math.floor((wagonW - 12) / (0.62 * maxSylLen))),
  );
  // Вагоны депо - чуть ниже и компактнее
  const depotW = Math.min(wagonW, Math.floor((availW - r.s(16)) / Math.max(totalSlots, 2)) - r.s(6));
  const depotH = Math.round(wagonH * 0.8);
  const depotFont = Math.max(
    14,
    Math.min(Math.floor(depotH * 0.42), Math.floor((depotW - 12) / (0.62 * maxSylLen))),
  );
  // Картинка слова (2026-12-08): крупнее прежнего - ребёнок видит, что собираем
  // 2026-12-11 (QA-3, RuStore): на ландшафтном телефоне (S22, H≈411)
  // карточка перекрывает слоты. Уменьшен cardSize с 88 до 72.
  const cardSize = r.s(portraitPhone ? 84 : landscapePhone ? 72 : 116);
  // Баннер внизу - как в «Собери слово»: портрет телефона и десктоп вне Яндекс Игр
  const subscriptionActive = useSubscriptionActive();
  const desktopRsy = r.isWeb && !r.isMobilePhone && !subscriptionActive && !isYandexPlatform();
  const rsyShown = isRsySurfaceEnabled() && (portraitPhone || desktopRsy);
  const rsySize = adaptiveRsySize(r, portraitPhone);
  const rsyGapTop = rsyShown ? BANNER_SAFE_GAP : 0;
  const rsyAreaH = rsyShown ? rsyGapTop + rsySize.height : 0;
  // Цвет обводки следующего пустого места = цвет верного вагона (как в WordSlot)
  const nextCorrect = round.shuffled.find((x) => !x.used && x.originalIndex === nextEmpty);
  const nextColor = nextCorrect ? syllableColor(nextCorrect.sound) : null;

  // Части поля - одни и те же элементы для портрета (колонка) и горизонтали (две колонки)
  const cardEl = (
    <TouchableOpacity
      onPress={handleWordPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Карточка слова. Нажми, чтобы услышать слово ${word.text}`}
      style={[
        styles.card,
        celebrating && styles.cardWin,
        // 2026-12-11 (QA-3, RuStore): на ландшафтном телефоне ограничиваю
        // высоту карточки, чтобы не перекрывала слоты.
        landscapePhone && { maxHeight: Math.round(r.height * 0.45) },
      ]}
    >
      {wordImage ? (
        <Image
          source={wordImage}
          style={{ width: cardSize, height: cardSize, borderRadius: SIZES.radiusMd }}
          contentFit="cover"
        />
      ) : (
        <Text style={{ fontSize: cardSize * 0.72 }}>{word.emoji}</Text>
      )}
      {/* Подпись всегда в вёрстке (прозрачна до победы) - высота карточки не меняется */}
      <Text style={[styles.cardWord, { fontSize: r.s(portraitPhone ? 20 : 24), opacity: celebrating ? 1 : 0 }]}>{word.text}</Text>
    </TouchableOpacity>
  );

  const stationEl = (
    <View style={styles.station}>
      <View style={styles.steamHost}>
        {steams.map((id, i) => (
          <SteamPuff key={id} size={r.s(20)} dx={(i % 3 - 1) * r.s(7)} reduceMotion={reduceMotion} />
        ))}
      </View>
      <Animated.View style={[styles.trainRow, { transform: [{ translateX: trainX }] }]}>
        <Text style={{ fontSize: locoSize }}>🚂</Text>
        {round.placed.map((syl, i) => (
          <TrainWagon
            key={i}
            index={i}
            syllable={syl}
            isNext={i === nextEmpty}
            correctColor={nextColor}
            celebrating={celebrating}
            gold={voiced >= i}
            speaking={voiced === i}
            width={wagonW}
            height={wagonH}
            font={wagonFont}
            reduceMotion={reduceMotion}
            onPress={() => handleTrainWagonPress(i)}
          />
        ))}
      </Animated.View>
      <View style={styles.rails} />
    </View>
  );

  // Место под депо держим всегда: на победе оно гаснет, а не исчезает - колонка не прыгает
  const depotEl = (
    <View
      pointerEvents={celebrating ? 'none' : 'auto'}
      style={[styles.depot, { padding: r.s(10), gap: r.s(10), opacity: celebrating ? 0 : 1 }]}
    >
      {round.shuffled.map((syl) => (
        <DepotWagon
          key={syl.id}
          syl={syl}
          color={syllableColor(syl.sound)}
          width={depotW}
          height={depotH}
          font={depotFont}
          hintId={hintSyllableId}
          celebrating={celebrating}
          shakeStyle={wrong.id === syl.id && wrong.token > 0 && !syl.used ? { transform: [{ translateX: shakeTranslate }] } : null}
          hintStyle={hintSyllableId === syl.id && !syl.used ? { transform: [{ scale: hintScale }] } : null}
          reduceMotion={reduceMotion}
          onPress={() => handleDepotPress(syl)}
          onLongPress={() => handleDepotLongPress(syl)}
        />
      ))}
    </View>
  );

  // Кнопки победы: место зарезервировано (фикс. высота, прозрачность до победы)
  const winEl = (
    <View
      pointerEvents={celebrating && showWinButtons ? 'auto' : 'none'}
      style={[
        styles.winRow,
        landscapePhone && styles.winCol,
        { height: landscapePhone ? r.s(112) : r.s(56), opacity: celebrating && showWinButtons ? 1 : 0 },
      ]}
    >
      {word.verse && (
        <TouchableOpacity
          onPress={handleVerse}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Стих про слово"
          style={[BUTTON_STYLES.primary, styles.verseBtn, { borderRadius: SIZES.radiusLg }]}
        >
          <Text style={BUTTON_STYLES.text}>🎵 Стих</Text>
        </TouchableOpacity>
      )}
      <FlowButton
        title="Далее ➡"
        onPress={handleNext}
        reduceMotion={reduceMotion}
        accessibilityLabel="Дальше - новое слово"
        pillStyle={{ borderRadius: SIZES.radiusLg }}
      />
    </View>
  );

  return (
    <ScreenBackground preset="game">
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад · 🔄 другое слово · 🔊 повтор · музыка */}
        <View style={[SCREEN_STYLES.topBar, styles.topBar]}>
          <BackButton />
          <View style={styles.topBarCenter}>
            <TouchableOpacity
              style={[styles.roundBtn, { width: r.s(44), height: r.s(44) }]}
              onPress={handleSkip}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Другое слово"
            >
              <Text style={{ fontSize: r.s(20) }}>🔄</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roundBtn, { width: r.s(44), height: r.s(44) }]}
              onPress={handleRepeat}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Повторить задание"
            >
              <Text style={{ fontSize: r.s(20) }}>🔊</Text>
            </TouchableOpacity>
          </View>
          <MusicButton hideOnPhone />
        </View>

        {landscapePhone ? (
          <View style={styles.stageLand}>
            <View style={[styles.leftCol, { width: landLeftW }]}>
              {cardEl}
              {winEl}
            </View>
            <View style={[styles.rightCol, { width: landRightW }]}>
              {stationEl}
              {depotEl}
            </View>
          </View>
        ) : (
          <View style={styles.stage}>
            {cardEl}
            {stationEl}
            {depotEl}
            {winEl}
          </View>
        )}

        {/* Боковые баннеры РСЯ на горизонтали - в пустых полях окна, контент не сдвигают */}
        {landscapePhone && (
          <SideAdBanners side="left" contentWidth={landContentW} width={landSideW} height={240} minGap={landSideGap} minEdge={8} blockId={RSY_SIDE_ID} />
        )}
        {landscapePhone && (
          <SideAdBanners side="right" contentWidth={landContentW} width={landSideW} height={240} minGap={landSideGap} minEdge={8} blockId={RSY_SIDE_ID} />
        )}
        {/* Баннер РСЯ внизу - место занято всегда (как в «Собери слово») */}
        {rsyShown && (
          <View style={[styles.rsyArea, { height: rsyAreaH, paddingTop: rsyGapTop }]}>
            <RsyPlaceholder width={rsySize.width} height={rsySize.height} />
          </View>
        )}

        {/* Маскот: грустит на промахах, задумывается при простое */}
        <View pointerEvents="none" style={[styles.mascotHost, { top: r.s(56), right: r.s(10) }]}>
          <Mascot pose={mascotPose} size={r.s(40)} reduceMotion={reduceMotion} />
        </View>

        {/* Скрытый aria-live: анонсы для скринридера (как в typewriter) */}
        <View style={styles.srOnly} accessibilityLiveRegion="polite" aria-live="polite">
          <Text key={liveMsg.n}>{liveMsg.text}</Text>
        </View>

        {/* Конфетти на победе (телефоны без Skia - тихо, RN-фолбэк в плане волны 5) */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
      </SafeAreaView>
    </ScreenBackground>
  );
}

// ─── Стили (только токены APP_THEME / SIZES) ──────────────
const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { height: 52, paddingHorizontal: SIZES.paddingSm, alignItems: 'center' },
  topBarCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SIZES.paddingSm },
  roundBtn: {
    backgroundColor: APP_THEME.accentBlue,
    borderRadius: SIZES.radiusRound,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingLg,
    paddingHorizontal: SIZES.paddingSm,
  },
  card: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    borderColor: APP_THEME.borderWarm,
    alignItems: 'center',
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingMd,
    ...SIZES.shadowMd,
  },
  cardWin: {
    borderColor: APP_THEME.accentGreen,
    backgroundColor: APP_THEME.successBg,
  },
  cardWord: {
    marginTop: SIZES.paddingXs,
    fontWeight: '900',
    color: APP_THEME.textPrimary,
  },
  station: { alignItems: 'center' },
  steamHost: { position: 'absolute', top: -SIZES.paddingSm, left: 0, zIndex: 5 },
  trainRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SIZES.paddingXs,
  },
  rails: {
    alignSelf: 'stretch',
    height: 4,
    borderRadius: 2,
    backgroundColor: APP_THEME.borderWarm,
    marginTop: 2,
    marginHorizontal: -SIZES.paddingSm,
  },
  wagonBody: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: SIZES.radiusSm,
  },
  wagonFilled: {
    ...SIZES.shadowSm,
  },
  wagonGhost: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 3,
    borderStyle: 'dashed',
    ...SIZES.shadowSm,
  },
  wagonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  wagonGhostInner: { flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' },
  wagonNumber: {
    position: 'absolute',
    top: 4,
    left: 6,
    fontSize: 14,
    fontWeight: '600',
    color: APP_THEME.slotNumberText,
  },
  wagonDot: { color: APP_THEME.borderWarm },
  wagonUndo: { position: 'absolute', top: 2, right: 4, opacity: 0.7 },
  wheels: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginTop: 2 },
  wheel: { backgroundColor: APP_THEME.borderWarm },
  depot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-end',
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusLg,
    ...SIZES.shadowSm,
  },
  depotUsedWrap: { opacity: 0.55 },
  depotUsedText: { opacity: 0.35 },
  depotHint: { borderWidth: 3, borderColor: APP_THEME.accentGold },
  depotUsedCheck: { position: 'absolute', top: 2, right: 4 },
  winRow: { flexDirection: 'row', gap: SIZES.paddingMd, alignItems: 'center' },
  verseBtn: { backgroundColor: APP_THEME.accentViolet },
  mascotHost: { position: 'absolute' },
  rsyArea: { alignItems: 'center', justifyContent: 'center' },
  stageLand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingMd,
    paddingHorizontal: SIZES.paddingSm,
  },
  leftCol: { alignItems: 'center', gap: SIZES.paddingSm },
  winCol: { flexDirection: 'column', gap: SIZES.paddingXs },
  rightCol: { alignItems: 'center', gap: SIZES.paddingMd },
  srOnly: { position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 },
});
