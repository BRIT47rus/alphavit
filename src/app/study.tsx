import * as Speech from 'expo-speech';
import AdBanner from '../components/AdBanner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackButton from '../components/BackButton';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useResponsive } from '../utils/responsive';
import { SCREEN_STYLES, SIZES } from '../utils/sharedStyles';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Animated,
  Easing,
  Platform,
  Image,
  Modal,
} from 'react-native';

const ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');
const VOWELS = 'АЕЁИОУЫЭЮЯ'.split('');

// ─── РАЗНОЦВЕТНАЯ ПАЛИТРА ──────────────────────────────
const VOWEL_COLORS = [
  APP_THEME.accentRed,
  APP_THEME.accentTangerine,
  APP_THEME.accentGold,
  APP_THEME.accentRose,
  APP_THEME.accentPink,
];
const CONSONANT_COLORS = [
  APP_THEME.accentBlue,
  APP_THEME.accentCyan,
  APP_THEME.accentGreen,
  APP_THEME.accentPurple,
  APP_THEME.accentPeriwinkle,
  APP_THEME.accentSeaGreen,
  APP_THEME.accentIndigo,
];

const LETTER_COLORS: { [key: string]: string } = {};
const DARK_LETTER_COLORS: { [key: string]: string } = {};

function darkenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const dr = Math.floor(r * (1 - amount));
  const dg = Math.floor(g * (1 - amount));
  const db = Math.floor(b * (1 - amount));
  return '#' + [dr, dg, db].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

ALPHABET.forEach((letter, i) => {
  const palette = VOWELS.includes(letter) ? VOWEL_COLORS : CONSONANT_COLORS;
  const base = palette[i % palette.length];
  LETTER_COLORS[letter] = base;
  DARK_LETTER_COLORS[letter] = darkenHex(base, 0.28);
});

// ─── ТИП ВАРИАНТА СЛОВА ────────────────────────────────
type LetterVariant = {
  sound: string;
  word: string;
  emoji: string | number; // string = эмодзи, number = require(...)
};

// ─── ВАРИАНТЫ СЛОВ ─────────────────────────────────────
const LETTER_VARIANTS: { [key: string]: LetterVariant[] } = {
  А: [
    { sound: 'а', word: 'Арбуз', emoji: require('../../assets/images/words/a1.jpg') },
    { sound: 'а', word: 'Ананас', emoji: require('../../assets/images/words/a2.jpg') },
  ],
  Б: [
    { sound: 'бэ', word: 'Банан', emoji: require('../../assets/images/words/b1.jpg') },
    { sound: 'бэ', word: 'Бабочка', emoji: require('../../assets/images/words/b2.jpg') },
  ],
  В: [
    { sound: 'вэ', word: 'Виноград', emoji: require('../../assets/images/words/v1.jpg') },
    { sound: 'вэ', word: 'Волк', emoji: require('../../assets/images/words/v2.jpg') },
    { sound: 'вэ', word: 'Вертолёт', emoji: require('../../assets/images/words/v3.jpg') },
  ],
  Г: [
    { sound: 'гэ', word: 'Гриб', emoji: require('../../assets/images/words/g1.jpeg') },
    { sound: 'гэ', word: 'Горилла', emoji: require('../../assets/images/words/g2.jpg') },
    { sound: 'гэ', word: 'Голубь', emoji: require('../../assets/images/words/g3.jpg') },
  ],
  Д: [
    { sound: 'дэ', word: 'Дом', emoji: require('../../assets/images/words/d1.jpeg') },
    { sound: 'дэ', word: 'Дельфин', emoji: require('../../assets/images/words/d2.jpg') },
    { sound: 'дэ', word: 'Дерево', emoji: require('../../assets/images/words/d3.jpeg') },
  ],
  Е: [
    { sound: 'е', word: 'Енот', emoji: require('../../assets/images/words/e2.jpeg') },
    { sound: 'е', word: 'Единорог', emoji: require('../../assets/images/words/e3.jpeg') },
  ],
  Ё: [
    { sound: 'ё', word: 'Ёжик', emoji: require('../../assets/images/words/ye1.jpg') },
    { sound: 'ё', word: 'Ёлка', emoji: require('../../assets/images/words/ye2.jpg') },
  ],
  Ж: [
    { sound: 'жэ', word: 'Жираф', emoji: require('../../assets/images/words/je1.jpeg') },
    { sound: 'жэ', word: 'Жук', emoji: require('../../assets/images/words/j1.jpg') },
    { sound: 'жэ', word: 'Жаба', emoji: require('../../assets/images/words/j2.jpg') },
  ],
  З: [
    { sound: 'зэ', word: 'Зебра', emoji: require('../../assets/images/words/z1.jpg') },
    { sound: 'зэ', word: 'Заяц', emoji: require('../../assets/images/words/z2.jpg') },
    { sound: 'зэ', word: 'Змея', emoji: require('../../assets/images/words/z3.jpg') },
  ],
  И: [
    { sound: 'и', word: 'Индюк', emoji: require('../../assets/images/words/i1.jpg') },
    { sound: 'и', word: 'Игрушка', emoji: require('../../assets/images/words/i2.jpg') },
  ],
  Й: [
    { sound: 'й', word: 'Йогурт', emoji: require('../../assets/images/words/yo1.jpg') },
    { sound: 'й', word: 'Йога', emoji: require('../../assets/images/words/yo2.jpg') },
  ],
  К: [
    { sound: 'ка', word: 'Корова', emoji: require('../../assets/images/words/k1.jpg') },
    { sound: 'ка', word: 'Кот', emoji: require('../../assets/images/words/k2.jpg') },
    { sound: 'ка', word: 'Коала', emoji: require('../../assets/images/words/k3.jpg') },
  ],
  Л: [
    { sound: 'эль', word: 'Лев', emoji: require('../../assets/images/words/l1.jpg') },
    { sound: 'эль', word: 'Лимон', emoji: require('../../assets/images/words/l2.jpg') },
    { sound: 'эль', word: 'Леопард', emoji: require('../../assets/images/words/l3.jpg') },
  ],
  М: [
    { sound: 'эм', word: 'Мышка', emoji: require('../../assets/images/words/m1.jpg') },
    { sound: 'эм', word: 'Медведь', emoji: require('../../assets/images/words/m2.jpg') },
    { sound: 'эм', word: 'Мороженое', emoji: require('../../assets/images/words/m3.jpg') },
  ],
  Н: [
    { sound: 'эн', word: 'Носорог', emoji: require('../../assets/images/words/n2.jpg') },
    { sound: 'эн', word: 'Носки', emoji: require('../../assets/images/words/n1.jpg') },
    { sound: 'эн', word: 'Ножницы', emoji: require('../../assets/images/words/n3.jpg') },
  ],
  О: [
    { sound: 'о', word: 'Облако', emoji: require('../../assets/images/words/o1.jpg') },
    { sound: 'о', word: 'Осьминог', emoji: require('../../assets/images/words/o2.jpg') },
    { sound: 'о', word: 'Олень', emoji: require('../../assets/images/words/o3.jpg') },
  ],
  П: [
    { sound: 'пэ', word: 'Пингвин', emoji: require('../../assets/images/words/p1.jpg') },
    { sound: 'пэ', word: 'Петух', emoji: require('../../assets/images/words/p2.jpg') },
    { sound: 'пэ', word: 'Помидор', emoji: require('../../assets/images/words/p3.jpg') },
  ],
  Р: [
    { sound: 'эр', word: 'Рыба', emoji: require('../../assets/images/words/r1.jpg') },
    { sound: 'эр', word: 'Ромашка', emoji: require('../../assets/images/words/r2.jpg') },
    { sound: 'эр', word: 'Ракета', emoji: require('../../assets/images/words/r3.jpg') },
  ],
  С: [
    { sound: 'эс', word: 'Слон', emoji: require('../../assets/images/words/c1.jpg') },
    { sound: 'эс', word: 'Сова', emoji: require('../../assets/images/words/c2.jpg') },
    { sound: 'эс', word: 'Собака', emoji: require('../../assets/images/words/c3.jpg') },
    { sound: 'эс', word: 'Самолёт', emoji: require('../../assets/images/words/c4.jpg') },
  ],
  Т: [
    { sound: 'тэ', word: 'Тигр', emoji: require('../../assets/images/words/t1.jpg') },
    { sound: 'тэ', word: 'Торт', emoji: require('../../assets/images/words/t2.jpg') },
    { sound: 'тэ', word: 'Трактор', emoji: require('../../assets/images/words/t3.jpg') },
  ],
  У: [
    { sound: 'у', word: 'Утенок', emoji: require('../../assets/images/words/u1.jpg') },
    { sound: 'у', word: 'Улитка', emoji: require('../../assets/images/words/u2.jpg') },
  ],
  Ф: [
    { sound: 'эф', word: 'Фламинго', emoji: require('../../assets/images/words/f1.jpg') },
    { sound: 'эф', word: 'Фотоаппарат', emoji: require('../../assets/images/words/f2.jpg') },
    { sound: 'эф', word: 'Фонарь', emoji: require('../../assets/images/words/f3.jpg') },
  ],
  Х: [
    { sound: 'ха', word: 'Хлеб', emoji: require('../../assets/images/words/h1.jpg') },
    { sound: 'ха', word: 'Халат', emoji: require('../../assets/images/words/h2.jpg') },
    { sound: 'ха', word: 'Холодильник', emoji: require('../../assets/images/words/h3.jpg') },
  ],
  Ц: [
    { sound: 'цэ', word: 'Цветок', emoji: require('../../assets/images/words/ce1.jpg') },
    { sound: 'цэ', word: 'Цыплёнок', emoji: require('../../assets/images/words/ce2.jpg') },
    { sound: 'цэ', word: 'Цирк', emoji: require('../../assets/images/words/ce3.jpg') },
  ],
  Ч: [
    { sound: 'че', word: 'Часы', emoji: require('../../assets/images/words/ch1.jpg') },
    { sound: 'че', word: 'Черепаха', emoji: require('../../assets/images/words/ch2.jpg') },
    { sound: 'че', word: 'Чайник', emoji: require('../../assets/images/words/ch3.jpg') },
  ],
  Ш: [
    { sound: 'ша', word: 'Шапка', emoji: require('../../assets/images/words/sh1.jpg') },
    { sound: 'ша', word: 'Шар', emoji: require('../../assets/images/words/sh2.jpg') },
  ],
  Щ: [
    { sound: 'ща', word: 'Щука', emoji: require('../../assets/images/words/sha1.jpg') },
    { sound: 'ща', word: 'Щётка', emoji: require('../../assets/images/words/sha2.jpg') },
  ],
  Ъ: [
    { sound: 'твёрдый знак', word: 'Подъезд', emoji: '🏢' },
    { sound: 'твёрдый знак', word: 'Въезд', emoji: '🚪' },
  ],
  Ы: [
    { sound: 'ы', word: 'Сыр', emoji: '🧀' },
    { sound: 'ы', word: 'Мышь', emoji: '🐁' },
  ],
  Ь: [
    { sound: 'мягкий знак', word: 'Медведь', emoji: '🐻' },
    { sound: 'мягкий знак', word: 'Лось', emoji: '🫎' },
  ],
  Э: [
    { sound: 'э', word: 'Эскимо', emoji: require('../../assets/images/words/ee1.jpg') },

    { sound: 'э', word: 'Экскаватор', emoji: require('../../assets/images/words/ee2.jpg') },
  ],
  Ю: [
    { sound: 'ю', word: 'Юбка', emoji: require('../../assets/images/words/yu1.jpg') },
    { sound: 'ю', word: 'Юла', emoji: require('../../assets/images/words/yu2.jpg') },
  ],
  Я: [
    { sound: 'я', word: 'Яблоко', emoji: require('../../assets/images/words/ya1.jpg') },

    { sound: 'я', word: 'Ящерица', emoji: require('../../assets/images/words/ya2.jpg') },
  ],
};

const SPARKS_COUNT = 6;
const STUDIED_KEY = '@alphabet_studied_letters';

const VIDEO_MAP: { [key: string]: any } = {
  А: require('../../assets/videos/a.mp4'),
  Б: require('../../assets/videos/b.mp4'),
  В: require('../../assets/videos/v.mp4'),
  Г: require('../../assets/videos/g.mp4'),
  Д: require('../../assets/videos/d.mp4'),
  Е: require('../../assets/videos/e.mp4'),
  Ё: require('../../assets/videos/yo.mp4'),
  Ж: require('../../assets/videos/je.mp4'),
  З: require('../../assets/videos/z.mp4'),
  И: require('../../assets/videos/i.mp4'),
  Й: require('../../assets/videos/yi.mp4'),
  К: require('../../assets/videos/k.mp4'),
  Л: require('../../assets/videos/l.mp4'),
  М: require('../../assets/videos/m.mp4'),
  Н: require('../../assets/videos/n.mp4'),
  О: require('../../assets/videos/o.mp4'),
  П: require('../../assets/videos/p.mp4'),
  Р: require('../../assets/videos/r.mp4'),
  С: require('../../assets/videos/c.mp4'),
  Т: require('../../assets/videos/t.mp4'),
  У: require('../../assets/videos/u.mp4'),
  Ф: require('../../assets/videos/f.mp4'),
  Х: require('../../assets/videos/h.mp4'),
  Ц: require('../../assets/videos/ce.mp4'),
  Ч: require('../../assets/videos/che.mp4'),
  Ш: require('../../assets/videos/she.mp4'),
  Щ: require('../../assets/videos/cha.mp4'),
  Ъ: require('../../assets/videos/tv.mp4'),
  Ы: require('../../assets/videos/ui.mp4'),
  Ь: require('../../assets/videos/mya.mp4'),
  Э: require('../../assets/videos/yeu.mp4'),
  Ю: require('../../assets/videos/yooo.mp4'),
  Я: require('../../assets/videos/ya.mp4'),
};
const SPARK_NOTES = [880, 988, 1175, 1318, 1568, 1760];

function playSparkNote(frequency: number, delay: number = 0) {
  if (Platform.OS !== 'web') return;
  try {
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.35);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + delay);
    oscillator.stop(ctx.currentTime + delay + 0.4);
    setTimeout(() => ctx.close(), 1000);
  } catch {}
}

export default function StudyScreen() {
  const router = useRouter();
  const r = useResponsive();
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [studied, setStudied] = useState<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const [showAllIndex, setShowAllIndex] = useState(0);
  const showAllTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── ПОДСКАЗКИ ДЛЯ ПЕРВОГО ИСПОЛЬЗОВАНИЯ ─────────────
  const [showLetterHint, setShowLetterHint] = useState(false);
  const [showImageHint, setShowImageHint] = useState(false);

  // ─── ФИЛЬТР ГЛАСНЫЕ/СОГЛАСНЫЕ ─────────────────────────
  const [filterType, setFilterType] = useState<'all' | 'vowels' | 'consonants'>('all');
  const filteredAlphabet = ALPHABET.filter((letter) => {
    if (filterType === 'vowels') return VOWELS.includes(letter);
    if (filterType === 'consonants') return !VOWELS.includes(letter);
    return true;
  });

  // ─── СТИХИ/ПЕСЕНКИ НА БУКВУ ────────────────────────────
  // ─── СТИХИ/ПЕСЕНКИ НА БУКВУ ────────────────────────────
  const RHYMES: { [key: string]: string } = {
    А: 'Арбуз на солнышке лежит,\nПолосатенький, блестит.\nСладкий, красный, как костёр —\nСъешь кусочек — ах, восторг!',

    Б: 'Бабочка летит по кругу,\nМашет крыльями подруге.\nСела бабочка на цветок —\nОтдохнула там чуток.',

    В: 'Воробей на ветке пел,\nВоробей летать умел.\nВот вспорхнул и полетел,\nПесню спеть нам захотел.',

    Г: 'Гриб под ёлочкой растёт,\nГриб в корзинку нас зовёт.\nМы грибок возьмём домой —\nБудет суп варить с тобой!',

    Д: 'Дом стоит с трубой и крышей,\nДом уютный, дом повыше.\nВ доме — мама, папа, я,\nНаша дружная семья.',

    Е: 'Ель зелёная стоит,\nЕль на солнышко глядит.\nВетки ель распушила,\nВсех ребят развеселила.',

    Ё: 'Ёжик по лесу идёт,\nЁжик яблочко несёт.\nЁжик, ёжик, не спеши —\nЯблочко нам покажи!',

    Ж: 'Жук на листике сидит,\nЖук усами шевелит.\n«Жу-жу-жу!» — жужжит он нам,\n«Я летать умею сам!»',

    З: 'Зайка серенький сидит,\nЗайка ушками вертит.\nЗайка прыгает, играет,\nЗайка травку щиплет — знает!',

    И: 'Индюк важно так шагает,\nГоловой своей качает.\nПерья пышные раскрыл —\nВсем нам хвостик показал.',

    Й: 'Йогурт в баночке живёт,\nЙогурт просится к нам в рот.\nЙогурт сладкий и полезный —\nСъесть его нам интересно!',

    К: 'Кот на коврике лежит,\nКот усами шевелит.\nКот мурлычет: «Мур-мур-мур!» —\nЗначит, кот не очень хмур.',

    Л: 'Лев — большой и смелый кот,\nЛев в лесу один живёт.\nЛев в лесу — царь всех зверей,\nЛев — и нет его сильней!',

    М: 'Мышка серая бежит,\nМышка хвостиком дрожит:\n«Пи-пи-пи! — она пищит, —\nКот за мной, ой-ой, бежит!»',

    Н: 'Носорог большой и сильный,\nОн почти как целый слон.\nУ него на носу рожок —\nЗначит, он вооружён.',

    О: 'Облачко плывёт по небу,\nОблачко — как белый снег.\nОблачко — как вата в небе,\nОблачко — пушистый мех.',

    П: 'Пингвинёнок шёл по льдинке,\nПингвинёнок — как с картинки.\nШапка, шарфик — он одет —\nХолода ему не вред!',

    Р: 'Рыбка плавает в водичке,\nРыбка хвостиком вильнёт.\nРыбка — серебристая,\nВ речке рыбка живёт!',

    С: 'Солнце светит ярко-ярко,\nСолнце греет нас теплом.\nСолнце — жёлтое, как мячик, —\nМы на солнышке растём!',

    Т: 'Тигр важный, полосатый,\nКак большая кошка, мягкий.\nТигр хвостиком виляет,\nТигр нас не обижает.',

    У: 'Утка плавает в пруду,\nУтка крякает: «Кря-кря!»\nУтка с утятами вместе —\nМаленькая дружная семья.',

    Ф: 'Флаг на палочке висит,\nФлаг на солнышке блестит.\nФлаг — как радуга, цветной,\nФлаг красивый и живой.',

    Х: 'Хомяк в клетке жил да был,\nХомяк щёчки набил.\nОн зерно в них собирал,\nСпать на зиму запасал.',

    Ц: 'Цапля по болоту ходит,\nЦапля лягушек находит.\nЦапля — важная птица:\nНа одной ноге стоит.',

    Ч: 'Черепаха по дорожке\nМедленно-медленно ползёт.\nДомик свой, как черепашка,\nНа спине она несёт.',

    Ш: 'Шарик лёгкий, шарик красный\nРвётся в небо от руки.\n«Отпусти меня! — он просит, —\nПолечу я в облака!»',

    Щ: 'Щенок весёлый, как мячик,\nЩенок с бантиком на шее.\nЩенок прыгает и скачет,\nЩенок лает: «Гав-гав-гав!»',

    Ъ: 'Твёрдый знак в словах стоит,\nТвёрдо с нами говорит:\n«Съел, подъехал, объявление —\nЯ — твёрдый знак, без сомнения!»',

    Ы: 'Ы — простая буква, знай!\nЫ в словах: сыр, дым, давай!\nМышь, тыква, рыба, дымок —\nЫ — весёлый наш дружок!',

    Ь: 'Мягкий знак в конце стоит,\nМягко-мягко так звучит.\nМедведь, лось, метель, постель —\nВсё смягчает он теперь.',

    Э: 'Эхо по лесу гуляет,\nЭхо песни повторяет.\nКрикнем: «Э-эй!» — оно в ответ:\n«Э-эй! Э-эй!» — как наш секрет.',

    Ю: 'Юла крутится, поёт,\nЮла весело живёт.\nПокрути её рукой —\nЗапоёт она с тобой!',

    Я: 'Яблоко с ветки упало,\nЯблоко в травку попало.\nЯблоко красное, сладкое,\nЯблоко сочное, гладкое.',
  };
  const [isRhymePlaying, setIsRhymePlaying] = useState(false);
  const [showRhymeModal, setShowRhymeModal] = useState(false);
  const [currentRhyme, setCurrentRhyme] = useState('');

  const [hintsShown, setHintsShown] = useState<{ letter: boolean; image: boolean }>({
    letter: false,
    image: false,
  });
  const [activeLetterPos, setActiveLetterPos] = useState<{ x: number; y: number } | null>(null);
  const [cardColumnPos, setCardColumnPos] = useState<{
    x: number;
    y: number;
    width: number;
  } | null>(null);
  const letterPositionsRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  const HINT_KEY = '@alphabet_hints_shown';

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HINT_KEY);
        if (raw) {
          setHintsShown(JSON.parse(raw));
        }
      } catch {}
    })();
  }, []);

  const saveHintsShown = async (next: { letter: boolean; image: boolean }) => {
    try {
      await AsyncStorage.setItem(HINT_KEY, JSON.stringify(next));
    } catch {}
  };

  // ─── ВОСПРОИЗВЕДЕНИЕ СТИХА/ПЕСЕНКИ ───────────────────
  const playRhyme = useCallback((letter: string) => {
    const rhyme = RHYMES[letter];
    if (!rhyme) return;
    playSfx('click');
    Speech.stop();
    setIsRhymePlaying(true);
    setCurrentRhyme(rhyme);
    setShowRhymeModal(true);
    Speech.speak(rhyme, {
      language: 'ru-RU',
      pitch: 1.2,
      rate: 0.9,
      onDone: () => setIsRhymePlaying(false),
      onError: () => setIsRhymePlaying(false),
    });
  }, []);

  // Подсказка на букву — при первом клике на букву
  const showLetterHintOnce = useCallback(() => {
    setHintsShown((prev) => {
      if (!prev.letter && activeLetterPos) {
        setShowLetterHint(true);
        const next = { ...prev, letter: true };
        saveHintsShown(next);
        setTimeout(() => setShowLetterHint(false), 3500);
        return next;
      }
      return prev;
    });
  }, [activeLetterPos]);

  // Установить позицию активной буквы из сохранённых
  const updateActiveLetterPos = useCallback((letter: string) => {
    const pos = letterPositionsRef.current.get(letter);
    if (pos) {
      setActiveLetterPos(pos);
    }
  }, []);

  // Подсказка на картинку — при первом заходе в study
  const showImageHintOnce = useCallback(() => {
    setHintsShown((prev) => {
      if (!prev.image && cardColumnPos) {
        setShowImageHint(true);
        const next = { ...prev, image: true };
        saveHintsShown(next);
        setTimeout(() => setShowImageHint(false), 3500);
        return next;
      }
      return prev;
    });
  }, [cardColumnPos]);

  // Показать подсказку на картинку при первом заходе в study
  useEffect(() => {
    const timer = setTimeout(() => {
      showImageHintOnce();
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  const [playingLetter, setPlayingLetter] = useState<string | null>(null);
  const [expandedLetter, setExpandedLetter] = useState<string | null>(null);
  const [variantIndices, setVariantIndices] = useState<{ [key: string]: number }>({});

  const [bgGlowColor, setBgGlowColor] = useState<string>(APP_THEME.accentBlue);
  const bgGlowOpacity = useRef(new Animated.Value(0)).current;

  const [starVisible, setStarVisible] = useState(false);
  const starX = useRef(new Animated.Value(0)).current;
  const starY = useRef(new Animated.Value(0)).current;
  const starOpacity = useRef(new Animated.Value(0)).current;
  const starScale = useRef(new Animated.Value(1)).current;

  const [wordChars, setWordChars] = useState<string[]>([]);
  const wordCharsAnims = useRef<Animated.Value[]>([]);
  const [wordKey, setWordKey] = useState(0);

  const carouselX = useRef(new Animated.Value(0)).current;
  const carouselOpacity = useRef(new Animated.Value(1)).current;

  // ─── НОВЫЕ АНИМАЦИИ ДЛЯ КАРТИНКИ (Сценарий 5) ──────────
  const imageScale = useRef(new Animated.Value(1)).current;
  const imageOpacity = useRef(new Animated.Value(1)).current;

  const cellSource = playingLetter ? VIDEO_MAP[playingLetter] || null : null;
  const expandedSource = expandedLetter ? VIDEO_MAP[expandedLetter] || null : null;

  const cellPlayer = useVideoPlayer(cellSource, (p) => {
    p.loop = true;
  });

  const expandedPlayer = useVideoPlayer(expandedSource, (p) => {
    p.loop = true;
  });

  useEffect(() => {
    if (!cellPlayer) return;
    const t = setTimeout(() => {
      try {
        cellPlayer.loop = true;
        if (cellSource) cellPlayer.play();
        else cellPlayer.pause();
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [cellPlayer, cellSource]);

  useEffect(() => {
    if (!cellPlayer) return;
    try {
      cellPlayer.muted = !!expandedLetter;
    } catch {}
  }, [cellPlayer, expandedLetter]);

  useEffect(() => {
    if (!expandedPlayer) return;
    const t = setTimeout(() => {
      try {
        expandedPlayer.loop = true;
        if (expandedSource) expandedPlayer.play();
        else expandedPlayer.pause();
      } catch {}
    }, 200);
    return () => clearTimeout(t);
  }, [expandedPlayer, expandedSource]);

  const flipValuesRef = useRef<{ [key: string]: Animated.Value }>({});
  if (Object.keys(flipValuesRef.current).length === 0) {
    Object.keys(VIDEO_MAP).forEach((letter) => {
      flipValuesRef.current[letter] = new Animated.Value(0);
    });
  }
  const flipValues = flipValuesRef.current;

  const expandScale = useRef(new Animated.Value(0)).current;
  const expandOpacity = useRef(new Animated.Value(0)).current;

  const letterScales = useRef(
    Array.from({ length: ALPHABET.length }, () => new Animated.Value(0)),
  ).current;
  const cardFlash = useRef(new Animated.Value(0)).current;
  const variantPulse = useRef(new Animated.Value(1)).current;

  const sparks = useRef(
    Array.from({ length: SPARKS_COUNT }, () => ({
      progress: new Animated.Value(0),
      angle: 0,
    })),
  ).current;

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STUDIED_KEY);
        if (raw) {
          const arr = JSON.parse(raw) as string[];
          setStudied(new Set(arr));
        }
      } catch {}
    })();
  }, []);

  const saveStudied = async (next: Set<string>) => {
    try {
      await AsyncStorage.setItem(STUDIED_KEY, JSON.stringify([...next]));
    } catch {}
  };

  const lettersPerRowForDelay = r.isWeb ? 7 : r.isTablet ? 11 : r.isSmall ? 7 : 9;

  useEffect(() => {
    letterScales.forEach((v) => v.setValue(0));
    const timers: ReturnType<typeof setTimeout>[] = [];
    letterScales.forEach((v, i) => {
      const row = Math.floor(i / lettersPerRowForDelay);
      const col = i % lettersPerRowForDelay;
      const delay = (row + col) * 35;
      const t = setTimeout(() => {
        Animated.spring(v, {
          toValue: 1,
          friction: 5,
          tension: 90,
          useNativeDriver: true,
        }).start();
      }, delay);
      timers.push(t);
    });
    return () => timers.forEach(clearTimeout);
  }, [letterScales, lettersPerRowForDelay]);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      return () => {
        Speech.stop();
        try {
          cellPlayer?.pause();
        } catch {}
        try {
          expandedPlayer?.pause();
        } catch {}
        Animated.timing(bgGlowOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start();
      };
    }, [cellPlayer, expandedPlayer, bgGlowOpacity]),
  );

  const startWordTyping = useCallback((text: string) => {
    const chars = text.split('');
    wordCharsAnims.current = chars.map(() => new Animated.Value(0));
    setWordChars(chars);
    setWordKey((prev) => prev + 1);

    chars.forEach((_, i) => {
      setTimeout(
        () => {
          const anim = wordCharsAnims.current[i];
          if (anim) {
            Animated.spring(anim, {
              toValue: 1,
              friction: 4,
              tension: 100,
              useNativeDriver: true,
            }).start();
          }
        },
        60 + i * 45,
      );
    });
  }, []);

  const updateBgGlow = useCallback(
    (letter: string) => {
      const color = LETTER_COLORS[letter] || APP_THEME.accentBlue;
      setBgGlowColor(color);
      Animated.timing(bgGlowOpacity, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    },
    [bgGlowOpacity],
  );

  const animateStarFly = useCallback(
    (startX: number, startY: number, endX: number, endY: number) => {
      setStarVisible(true);
      starX.setValue(startX);
      starY.setValue(startY);
      starOpacity.setValue(0);
      starScale.setValue(0.5);

      Animated.parallel([
        Animated.timing(starOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(starScale, {
          toValue: 1.4,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start(() => {
        Animated.parallel([
          Animated.timing(starX, {
            toValue: endX,
            duration: 800,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(starY, {
            toValue: endY,
            duration: 800,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(starOpacity, {
            toValue: 0,
            duration: 300,
            delay: 550,
            useNativeDriver: true,
          }),
          Animated.timing(starScale, {
            toValue: 0.6,
            duration: 800,
            useNativeDriver: true,
          }),
        ]).start(() => setStarVisible(false));
      });
    },
    [starX, starY, starOpacity, starScale],
  );

  const openExpanded = useCallback(
    (letter: string) => {
      playSfx('click');
      setExpandedLetter(letter);
      expandScale.setValue(0.85);
      expandOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(expandOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(expandScale, {
          toValue: 1,
          friction: 5,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [expandOpacity, expandScale],
  );

  const closeExpanded = useCallback(() => {
    Animated.parallel([
      Animated.timing(expandOpacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(expandScale, {
        toValue: 0.85,
        duration: 220,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setExpandedLetter(null);
      expandScale.setValue(0);
      expandOpacity.setValue(0);
    });
  }, [expandOpacity, expandScale]);

  const handleBack = useCallback(() => {
    try {
      playSfx('click');
    } catch {}
    try {
      cellPlayer?.pause();
    } catch {}
    try {
      expandedPlayer?.pause();
    } catch {}
    try {
      router.back();
    } catch {}
  }, [cellPlayer, expandedPlayer, router]);

  const handleLetterPress = (letter: string, index: number) => {
    const hasVideo = !!VIDEO_MAP[letter];
    const isNewlyStudied = !studied.has(letter);

    if (expandedLetter) {
      closeExpanded();
      return;
    }

    if (hasVideo && playingLetter === letter) {
      openExpanded(letter);
      return;
    }

    playSfx('click');
    Speech.stop();
    setActiveLetter(letter);

    updateBgGlow(letter);

    const variants = LETTER_VARIANTS[letter] || [];
    const variantIdx = variantIndices[letter] || 0;
    const data = variants[variantIdx] || {
      sound: letter,
      word: letter,
      emoji: '❓',
    };

    Speech.speak(`${data.sound}, ${data.word}`, {
      language: 'ru-RU',
      pitch: 1.1,
      rate: 0.85,
    });

    startWordTyping(`${letter} — ${data.word}`);

    cardFlash.setValue(0);
    Animated.sequence([
      Animated.timing(cardFlash, {
        toValue: 1,
        duration: 150,
        useNativeDriver: false,
      }),
      Animated.timing(cardFlash, {
        toValue: 0,
        duration: 400,
        useNativeDriver: false,
      }),
    ]).start();

    sparks.forEach((spark, i) => {
      spark.angle = (i / SPARKS_COUNT) * Math.PI * 2;
      spark.progress.setValue(0);
    });
    sparks.forEach((spark, i) => {
      setTimeout(() => {
        playSparkNote(SPARK_NOTES[i % SPARK_NOTES.length], 0);
        Animated.timing(spark.progress, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }, i * 25);
    });

    if (isNewlyStudied) {
      const cellPitch = cellSize + gap;
      const row = Math.floor(index / lettersPerRowForDelay);
      const col = index % lettersPerRowForDelay;
      const startX = gridLayout.x + col * cellPitch + gap / 2 + cellSize / 2 - 15;
      const startY = gridLayout.y + row * cellPitch + gap / 2 + cellSize / 2 - 15;
      const endX = r.width - 100;
      const endY = 40;
      animateStarFly(startX, startY, endX, endY);
    }

    setStudied((prev) => {
      if (prev.has(letter)) return prev;
      const next = new Set(prev);
      next.add(letter);
      saveStudied(next);
      return next;
    });

    if (playingLetter && playingLetter !== letter) {
      const prevFlip = flipValues[playingLetter];
      if (prevFlip) {
        Animated.timing(prevFlip, {
          toValue: 0,
          duration: 400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }).start();
      }
    }

    if (hasVideo) {
      const flip = flipValues[letter];
      if (flip) {
        flip.setValue(0);
        Animated.timing(flip, {
          toValue: 1,
          duration: 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }).start();
        // Показать подсказку о повторном клике после переворота
        setTimeout(() => {
          updateActiveLetterPos(letter);
          setTimeout(() => showLetterHintOnce(), 100);
        }, 600);
      }
      setPlayingLetter(letter);
    } else {
      if (playingLetter) {
        setPlayingLetter(null);
        try {
          cellPlayer?.pause();
        } catch {}
      }
    }
  };

  // ─── ПОВТОРИТЬ СЛОВО ──────────────────────────────────
  const handleRepeatWord = useCallback(() => {
    if (!activeLetter) return;
    playSfx('click');
    Speech.stop();
    const variants = LETTER_VARIANTS[activeLetter] || [];
    const variantIdx = variantIndices[activeLetter] || 0;
    const data = variants[variantIdx] || { sound: activeLetter, word: activeLetter };
    Speech.speak(`${data.sound}, ${data.word}`, {
      language: 'ru-RU',
      pitch: 1.1,
      rate: 0.85,
    });
    startWordTyping(`${activeLetter} — ${data.word}`);
  }, [activeLetter, variantIndices, startWordTyping]);

  // ─── ПОКАЗАТЬ ВСЕ (последовательный показ букв) ─────────
  const stopShowAll = useCallback(() => {
    if (showAllTimerRef.current) {
      clearTimeout(showAllTimerRef.current);
      showAllTimerRef.current = null;
    }
    setShowAll(false);
    setShowAllIndex(0);
    Speech.stop();
    setActiveLetter(null);
  }, []);

  const handleShowAll = useCallback(() => {
    if (showAll) {
      stopShowAll();
      return;
    }
    playSfx('click');
    Speech.stop();
    setShowAll(true);
    setShowAllIndex(0);
    setActiveLetter(ALPHABET[0]);

    let idx = 0;
    const showNext = () => {
      if (idx >= ALPHABET.length) {
        setShowAll(false);
        setShowAllIndex(0);
        setActiveLetter(null);
        return;
      }
      const letter = ALPHABET[idx];
      setActiveLetter(letter);
      updateBgGlow(letter);

      const variants = LETTER_VARIANTS[letter] || [];
      const variantIdx = variantIndices[letter] || 0;
      const data = variants[variantIdx] || { sound: letter, word: letter };
      Speech.speak(`${data.sound}, ${data.word}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.85,
      });
      startWordTyping(`${letter} — ${data.word}`);

      idx++;
      setShowAllIndex(idx);
      showAllTimerRef.current = setTimeout(showNext, 2200);
    };

    showAllTimerRef.current = setTimeout(showNext, 400);
  }, [showAll, stopShowAll, variantIndices, updateBgGlow, startWordTyping]);

  // Cleanup showAll при уходе с экрана
  useEffect(() => {
    return () => {
      if (showAllTimerRef.current) {
        clearTimeout(showAllTimerRef.current);
        showAllTimerRef.current = null;
      }
    };
  }, []);

  const handleVariantPress = useCallback(() => {
    if (!activeLetter) return;
    if (expandedLetter) {
      closeExpanded();
      return;
    }

    playSfx('click');
    const variants = LETTER_VARIANTS[activeLetter] || [];
    if (variants.length <= 1) return;

    const currentIdx = variantIndices[activeLetter] || 0;
    const nextIdx = (currentIdx + 1) % variants.length;

    Animated.parallel([
      Animated.timing(carouselX, {
        toValue: -100,
        duration: 220,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(carouselOpacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVariantIndices((prev) => ({ ...prev, [activeLetter]: nextIdx }));
      carouselX.setValue(100);

      Animated.parallel([
        Animated.timing(carouselX, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(carouselOpacity, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start();

      const nextVariant = variants[nextIdx];

      startWordTyping(`${activeLetter} — ${nextVariant.word}`);

      Speech.stop();
      Speech.speak(`${nextVariant.sound}, ${nextVariant.word}`, {
        language: 'ru-RU',
        pitch: 1.1,
        rate: 0.85,
      });

      bgGlowOpacity.setValue(0.7);
      Animated.timing(bgGlowOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();

      variantPulse.setValue(1);
      Animated.sequence([
        Animated.timing(variantPulse, {
          toValue: 1.03,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.spring(variantPulse, {
          toValue: 1,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [
    activeLetter,
    expandedLetter,
    variantIndices,
    carouselX,
    carouselOpacity,
    startWordTyping,
    variantPulse,
    closeExpanded,
    bgGlowOpacity,
  ]);

  const activeVariants = activeLetter ? LETTER_VARIANTS[activeLetter] || [] : [];
  const activeVariantIdx = activeLetter ? variantIndices[activeLetter] || 0 : 0;
  const activeData = activeLetter ? activeVariants[activeVariantIdx] || null : null;
  const hasMultipleVariants = activeVariants.length > 1;

  const activeLetterColor = activeLetter ? LETTER_COLORS[activeLetter] : APP_THEME.accentBlue;

  // ─── ПРУЖИННОЕ ПОЯВЛЕНИЕ КАРТИНКИ (Сценарий 5) ─────────
  useEffect(() => {
    if (!activeLetter) return;
    imageScale.setValue(0.7);
    imageOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(imageScale, {
        toValue: 1,
        friction: 4,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.timing(imageOpacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeLetter, activeVariantIdx, imageScale, imageOpacity]);

  // ─── РАЗМЕРЫ ──────────────────────────────────────────
  const topBarH = r.s(r.isSmall ? 44 : 52);
  const paddingH = r.padding;
  const paddingV = r.padding / 2;

  const lettersPerRow = r.isWeb ? 7 : r.isTablet ? 11 : r.isSmall ? 7 : 9;
  const rows = Math.ceil(ALPHABET.length / lettersPerRow);
  const gap = r.isWeb ? 10 : r.isSmall ? 2 : r.s(3);

  const contentMaxW = r.contentMaxWidth;
  const contentW = Math.min(r.width, contentMaxW);

  const cardRatio = r.isWeb ? 0.3 : 0.25;
  const gridRatio = 1 - cardRatio;

  const gapBetweenCols = r.s(14);
  const rightColW = (contentW - paddingH * 2) * gridRatio - gapBetweenCols;

  const bannerHeight = r.isWeb ? 56 : 0;
  const gridH = r.height - topBarH - paddingV * 2 - bannerHeight - (r.isWeb ? 24 : 0);

  const cellByW = (rightColW - lettersPerRow * gap) / lettersPerRow;
  const cellByH = (gridH - rows * gap) / rows;

  const maxCellSize = r.isWeb ? 150 : r.isTablet ? 100 : 999;
  const cellSize = Math.max(28, Math.min(Math.floor(Math.min(cellByW, cellByH)), maxCellSize));
  const cellFont = Math.floor(cellSize * 0.55);

  // ─── РАЗМЕРЫ ЛЕВОЙ КАРТОЧКИ ──────────────────────────
  const bigLetterSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.09), 120)
    : r.s(r.isSmall ? 50 : r.isTablet ? 90 : 70);

  const bigWordSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.026), 32)
    : r.s(r.isSmall ? 16 : r.isTablet ? 26 : 22);

  const emojiSize = r.isWeb
    ? Math.min(Math.floor(contentW * 0.2), 240)
    : r.s(r.isSmall ? 90 : r.isTablet ? 160 : 130);

  const cornerSize = r.isWeb ? 30 : r.s(r.isSmall ? 18 : 24);
  const cornerThickness = r.isWeb ? 4 : r.s(r.isSmall ? 3 : 4);

  const cardBorderWidth = r.isWeb ? 2 : 2;

  const placeholderEmojiSize = r.isWeb ? 140 : r.s(r.isSmall ? 40 : 60);
  const placeholderTextSize = r.isWeb ? 22 : r.s(r.isSmall ? 12 : 14);

  const backBtnW = r.s(r.isSmall ? 46 : 56);
  const backBtnH = r.s(r.isSmall ? 40 : 46);
  const backBtnRadius = r.s(14);
  const backArrowSize = r.s(r.isSmall ? 22 : 26);

  const sparkSize = Math.max(8, Math.floor(cellSize * 0.18));
  const sparkTravel = cellSize * 0.9;

  const flashBg = cardFlash.interpolate({
    inputRange: [0, 1],
    outputRange: [APP_THEME.surface, APP_THEME.surfaceLight],
  });

  const cellRadius = cellSize * 0.28;

  const expandedSize = Math.min(r.width, r.height) * 0.72;
  const expandedRadius = r.s(24);
  const closeBtnSize = r.s(48);

  const dotSize = r.s(r.isSmall ? 6 : 8);
  const dotGap = r.s(6);

  const starSize = r.s(r.isSmall ? 28 : 40);

  const [gridLayout, setGridLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const bgGlowAlpha = bgGlowOpacity.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.22],
  });

  return (
    <GradientBackground>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: bgGlowColor,
            opacity: bgGlowAlpha,
          },
        ]}
      />

      <SafeAreaView style={styles.safeArea}>
        {/* ВЕРХНЯЯ ПАНЕЛЬ */}
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <BackButton />
        </View>

        {/* ─── ПРОГРЕСС-БАР ИЗУЧЕНИЯ ─────────────────────── */}
        <View style={[styles.progressBarContainer, { paddingHorizontal: paddingH }]}>
          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${(studied.size / ALPHABET.length) * 100}%` },
              ]}
            />
          </View>
          <Text style={styles.progressBarText}>
            Изучено: {studied.size} / {ALPHABET.length}
          </Text>
        </View>

        {/* ─── ФИЛЬТР ГЛАСНЫЕ/СОГЛАСНЫЕ ───────────────────── */}
        <View style={[styles.filterContainer, { paddingHorizontal: paddingH }]}>
          {(
            [
              { key: 'all', label: 'Все', emoji: '🔤' },
              { key: 'vowels', label: 'Гласные', emoji: '🅰️' },
              { key: 'consonants', label: 'Согласные', emoji: '🔡' },
            ] as const
          ).map((f) => (
            <TouchableOpacity
              key={f.key}
              onPress={() => {
                playSfx('click');
                setFilterType(f.key);
              }}
              style={[styles.filterButton, filterType === f.key && styles.filterButtonActive]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={f.label}
            >
              <Text style={styles.filterEmoji}>{f.emoji}</Text>
              <Text style={styles.filterLabel}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ─── КНОПКИ УПРАВЛЕНИЯ ─────────────────────────── */}
        <View style={[styles.controlButtons, { paddingHorizontal: paddingH }]}>
          <TouchableOpacity
            onPress={handleRepeatWord}
            disabled={!activeLetter}
            style={[
              styles.controlButton,
              styles.repeatButton,
              !activeLetter && styles.controlButtonDisabled,
            ]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Повторить слово"
          >
            <Text style={styles.controlButtonEmoji}>🔄</Text>
            <Text style={styles.controlButtonText}>Повторить</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => activeLetter && playRhyme(activeLetter)}
            disabled={!activeLetter || isRhymePlaying}
            style={[
              styles.controlButton,
              styles.rhymeButton,
              (!activeLetter || isRhymePlaying) && styles.controlButtonDisabled,
            ]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Стих или песенка на букву"
          >
            <Text style={styles.controlButtonEmoji}>🎵</Text>
            <Text style={styles.controlButtonText}>{isRhymePlaying ? 'Играет...' : 'Стих'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleShowAll}
            style={[
              styles.controlButton,
              styles.showAllButton,
              showAll && styles.controlButtonActive,
            ]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={showAll ? 'Остановить' : 'Показать все буквы'}
          >
            <Text style={styles.controlButtonEmoji}>{showAll ? '⏹️' : '▶️'}</Text>
            <Text style={styles.controlButtonText}>{showAll ? 'Стоп' : 'Показать все'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.contentWrapper}>
          <View
            style={[
              styles.content,
              {
                maxWidth: contentMaxW,
                paddingHorizontal: paddingH,
                paddingBottom: paddingV,
              },
            ]}
          >
            {/* ─── ЛЕВАЯ КОЛОНКА — КАРТОЧКА-РАМКА ──────── */}
            <Animated.View
              onLayout={(e) => {
                setCardColumnPos({
                  x: e.nativeEvent.layout.x,
                  y: e.nativeEvent.layout.y,
                  width: e.nativeEvent.layout.width,
                });
              }}
              style={[
                styles.displayColumn,
                {
                  marginRight: gapBetweenCols,
                  flex: cardRatio,
                  backgroundColor: flashBg,
                  borderColor: hexToRgba(activeLetterColor, 0.5),
                  borderWidth: cardBorderWidth,
                  transform: [{ scale: variantPulse }],
                },
              ]}
            >
              {/* Уголки рамки */}
              <View
                style={[
                  styles.corner,
                  styles.cornerTL,
                  {
                    width: cornerSize,
                    height: cornerSize,
                    borderTopWidth: cornerThickness,
                    borderLeftWidth: cornerThickness,
                    borderColor: activeLetterColor,
                  },
                ]}
              />
              <View
                style={[
                  styles.corner,
                  styles.cornerTR,
                  {
                    width: cornerSize,
                    height: cornerSize,
                    borderTopWidth: cornerThickness,
                    borderRightWidth: cornerThickness,
                    borderColor: activeLetterColor,
                  },
                ]}
              />
              <View
                style={[
                  styles.corner,
                  styles.cornerBL,
                  {
                    width: cornerSize,
                    height: cornerSize,
                    borderBottomWidth: cornerThickness,
                    borderLeftWidth: cornerThickness,
                    borderColor: activeLetterColor,
                  },
                ]}
              />
              <View
                style={[
                  styles.corner,
                  styles.cornerBR,
                  {
                    width: cornerSize,
                    height: cornerSize,
                    borderBottomWidth: cornerThickness,
                    borderRightWidth: cornerThickness,
                    borderColor: activeLetterColor,
                  },
                ]}
              />

              {/* Контент карточки */}
              <TouchableOpacity
                onPress={handleVariantPress}
                activeOpacity={0.9}
                style={styles.variantTapArea}
              >
                {activeData ? (
                  <>
                    {/* ─── ВЕРХНЯЯ ЗОНА — КАРТИНКА (Сценарий 2 + 5) ─── */}
                    <Animated.View
                      style={{
                        flex: 0.55,
                        width: '100%',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: imageOpacity,
                        transform: [{ scale: imageScale }],
                        zIndex: 2,
                      }}
                    >
                      {typeof activeData.emoji === 'string' ? (
                        <Text
                          pointerEvents="none"
                          style={{
                            fontSize: emojiSize,
                            textAlign: 'center',
                          }}
                        >
                          {activeData.emoji}
                        </Text>
                      ) : (
                        <View pointerEvents="none" style={{ width: '100%', height: '100%' }}>
                          <Image
                            source={activeData.emoji}
                            style={{
                              width: '100%',
                              height: '100%',
                            }}
                            resizeMode="contain"
                          />
                        </View>
                      )}
                    </Animated.View>

                    {/* ─── НИЖНЯЯ ЗОНА — БУКВА + СЛОВО (Сценарий 2) ─── */}
                    <Animated.View
                      style={{
                        flex: 0.45,
                        width: '100%',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: carouselOpacity,
                        transform: [{ translateX: carouselX }],
                        zIndex: 2,
                      }}
                    >
                      {/* Большая буква */}
                      <Text
                        style={[
                          styles.bigLetter,
                          {
                            fontSize: bigLetterSize,
                            color: activeLetterColor,
                            lineHeight: bigLetterSize * 1.05,
                          },
                        ]}
                      >
                        {activeLetter}
                      </Text>

                      {/* Слово */}
                      <View style={styles.wordRow}>
                        {wordChars.map((ch, i) => {
                          const anim = wordCharsAnims.current[i];
                          if (!anim) return null;
                          const displayCh = ch === ' ' ? '\u00A0' : ch;
                          return (
                            <Animated.Text
                              key={`${wordKey}-${i}`}
                              style={[
                                styles.wordChar,
                                {
                                  fontSize: bigWordSize,
                                  opacity: anim,
                                  transform: [
                                    {
                                      translateY: anim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [30, 0],
                                      }),
                                    },
                                    {
                                      scale: anim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0.5, 1],
                                      }),
                                    },
                                  ],
                                },
                              ]}
                            >
                              {displayCh}
                            </Animated.Text>
                          );
                        })}
                      </View>

                      {/* Точки-индикаторы вариантов */}
                      {hasMultipleVariants && (
                        <View style={[styles.dotsRow, { marginTop: r.s(8) }]}>
                          {activeVariants.map((_, i) => (
                            <View
                              key={i}
                              style={{
                                width: dotSize,
                                height: dotSize,
                                borderRadius: dotSize / 2,
                                marginHorizontal: dotGap / 2,
                                backgroundColor:
                                  i === activeVariantIdx ? activeLetterColor : APP_THEME.borderWarm,
                              }}
                            />
                          ))}
                        </View>
                      )}
                    </Animated.View>
                  </>
                ) : (
                  <View style={{ zIndex: 2, alignItems: 'center' }}>
                    <Text
                      style={{
                        fontSize: placeholderEmojiSize,
                        marginBottom: r.s(6),
                      }}
                    >
                      👆
                    </Text>
                    <Text
                      style={{
                        fontSize: placeholderTextSize,
                        color: APP_THEME.textSecondary,
                        textAlign: 'center',
                      }}
                    >
                      Нажми на букву
                    </Text>
                    {studied.size > 0 && (
                      <Text
                        style={[
                          styles.progressLabel,
                          {
                            fontSize: placeholderTextSize * 0.85,
                            marginTop: 12,
                          },
                        ]}
                      >
                        Изучено: {studied.size} / {ALPHABET.length}
                      </Text>
                    )}
                  </View>
                )}
              </TouchableOpacity>
            </Animated.View>

            {/* ─── ПРАВАЯ КОЛОНКА ────────────────────── */}
            <View style={[styles.lettersColumn, { flex: gridRatio }]}>
              <View style={styles.grid} onLayout={(e) => setGridLayout(e.nativeEvent.layout)}>
                {filteredAlphabet.map((letter, index) => {
                  const isActive = activeLetter === letter;
                  const isStudied = studied.has(letter) && !isActive;
                  const hasVideo = !!VIDEO_MAP[letter];
                  const isFlipped = hasVideo && flipValues[letter];

                  const letterColor = LETTER_COLORS[letter] || APP_THEME.accentBlue;
                  const finalBg = isStudied ? DARK_LETTER_COLORS[letter] : letterColor;

                  const frontRotate = isFlipped
                    ? flipValues[letter].interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '180deg'],
                      })
                    : undefined;

                  const backRotate = isFlipped
                    ? flipValues[letter].interpolate({
                        inputRange: [0, 1],
                        outputRange: ['180deg', '360deg'],
                      })
                    : undefined;

                  return (
                    <View
                      key={index}
                      onLayout={(e) => {
                        letterPositionsRef.current.set(letter, {
                          x: e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2,
                          y: e.nativeEvent.layout.y,
                        });
                        if (letter === activeLetter) {
                          setActiveLetterPos({
                            x: e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2,
                            y: e.nativeEvent.layout.y,
                          });
                        }
                      }}
                      style={{
                        width: cellSize,
                        height: cellSize,
                        margin: gap / 2,
                        justifyContent: 'center',
                        alignItems: 'center',
                        zIndex: playingLetter === letter ? 100 : 1,
                      }}
                    >
                      {isActive &&
                        !(hasVideo && playingLetter === letter) &&
                        sparks.map((spark, si) => {
                          const dx = Math.cos(spark.angle) * sparkTravel;
                          const dy = Math.sin(spark.angle) * sparkTravel;
                          const translateX = spark.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, dx],
                          });
                          const translateY = spark.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, dy],
                          });
                          const opacity = spark.progress.interpolate({
                            inputRange: [0, 0.6, 1],
                            outputRange: [1, 0.9, 0],
                          });
                          const scale = spark.progress.interpolate({
                            inputRange: [0, 0.4, 1],
                            outputRange: [0.4, 1.2, 0.6],
                          });
                          return (
                            <Animated.Text
                              key={si}
                              pointerEvents="none"
                              style={{
                                position: 'absolute',
                                fontSize: sparkSize,
                                opacity,
                                transform: [{ translateX }, { translateY }, { scale }],
                              }}
                            >
                              ✨
                            </Animated.Text>
                          );
                        })}

                      <Animated.View
                        style={{
                          transform: [{ scale: letterScales[index] }],
                        }}
                      >
                        {hasVideo ? (
                          <View
                            style={{
                              width: cellSize,
                              height: cellSize,
                              position: 'relative',
                            }}
                          >
                            <Animated.View
                              style={[
                                styles.flipFace,
                                {
                                  width: cellSize,
                                  height: cellSize,
                                  borderRadius: cellRadius,
                                  backgroundColor: finalBg,
                                  transform: [{ rotateY: frontRotate as any }],
                                },
                                isActive && styles.letterButtonActive,
                              ]}
                            >
                              <Text
                                style={{
                                  fontSize: cellFont,
                                  fontWeight: 'bold',
                                  color: APP_THEME.surface,
                                }}
                              >
                                {letter}
                              </Text>
                            </Animated.View>

                            <Animated.View
                              style={[
                                styles.flipFace,
                                styles.flipBack,
                                {
                                  width: cellSize,
                                  height: cellSize,
                                  borderRadius: cellRadius,
                                  transform: [{ rotateY: backRotate as any }],
                                },
                              ]}
                            >
                              {playingLetter === letter && cellSource && (
                                <VideoView
                                  player={cellPlayer}
                                  style={{
                                    width: cellSize,
                                    height: cellSize,
                                  }}
                                  contentFit="cover"
                                  nativeControls={false}
                                />
                              )}
                            </Animated.View>

                            <TouchableOpacity
                              onPress={() => handleLetterPress(letter, index)}
                              style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                borderRadius: cellRadius,
                              }}
                              activeOpacity={0.85}
                              accessibilityRole="button"
                              accessibilityLabel={`Буква ${letter}`}
                            />
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={[
                              styles.letterButton,
                              {
                                width: cellSize,
                                height: cellSize,
                                borderRadius: cellRadius,
                                backgroundColor: finalBg,
                              },
                              isActive && styles.letterButtonActive,
                            ]}
                            onPress={() => handleLetterPress(letter, index)}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityLabel={`Буква ${letter}`}
                          >
                            <Text
                              style={{
                                fontSize: cellFont,
                                fontWeight: 'bold',
                                color: APP_THEME.surface,
                              }}
                            >
                              {letter}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </Animated.View>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        {/* ─── ПОДСКАЗКА НА БУКВУ (над нажатой буквой) ──── */}
        {showLetterHint && activeLetterPos && (
          <View style={styles.hintOverlay} pointerEvents="none">
            <View
              style={[
                styles.hintArrow,
                {
                  left: activeLetterPos.x - 20,
                  top: activeLetterPos.y - 55,
                },
              ]}
            >
              <Svg width={40} height={40} viewBox="0 0 24 24">
                <Path
                  d="M12 4 L12 20 M12 20 L5 13 M12 20 L19 13"
                  stroke={APP_THEME.accentYellow}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </Svg>
            </View>
            <View
              style={[
                styles.hintText,
                {
                  left: Math.max(10, activeLetterPos.x - 60),
                  top: activeLetterPos.y - 100,
                },
              ]}
            >
              <Text style={styles.hintTextInner}>Нажми ещё раз!</Text>
            </View>
          </View>
        )}

        {/* ─── ПОДСКАЗКА НА КАРТИНКУ (над левой колонкой) ── */}
        {showImageHint && cardColumnPos && (
          <View style={styles.hintOverlay} pointerEvents="none">
            <View
              style={[
                styles.hintArrow,
                {
                  left: cardColumnPos.x + cardColumnPos.width / 2 - 20,
                  top: cardColumnPos.y - 55,
                },
              ]}
            >
              <Svg width={40} height={40} viewBox="0 0 24 24">
                <Path
                  d="M20 12 L4 12 M4 12 L11 5 M4 12 L11 19"
                  stroke={APP_THEME.accentYellow}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </Svg>
            </View>
            <View
              style={[
                styles.hintText,
                {
                  left: Math.max(10, cardColumnPos.x + cardColumnPos.width / 2 - 60),
                  top: cardColumnPos.y - 100,
                },
              ]}
            >
              <Text style={styles.hintTextInner}>Нажми на картинку!</Text>
            </View>
          </View>
        )}

        {/* БАННЕР СНИЗУ */}
        {r.isWeb && <AdBanner height={bannerHeight} />}

        {/* ЛЕТЯЩАЯ ЗВЕЗДА */}
        {starVisible && (
          <Animated.Text
            pointerEvents="none"
            style={[
              styles.flyingStar,
              {
                fontSize: starSize,
                opacity: starOpacity,
                transform: [{ translateX: starX }, { translateY: starY }, { scale: starScale }],
              },
            ]}
          >
            ⭐
          </Animated.Text>
        )}

        {/* МОДАЛЬНОЕ ОКНО СО СТИХОМ */}
        {showRhymeModal && (
          <Modal
            visible={showRhymeModal}
            transparent
            animationType="fade"
            onRequestClose={() => setShowRhymeModal(false)}
          >
            <TouchableOpacity
              style={styles.rhymeModalOverlay}
              activeOpacity={1}
              onPress={() => {
                setShowRhymeModal(false);
                Speech.stop();
                setIsRhymePlaying(false);
              }}
            >
              <View style={styles.rhymeModalCard}>
                <Text style={styles.rhymeModalTitle}>🎵 Стих на букву {activeLetter}</Text>
                <Text style={styles.rhymeModalText}>{currentRhyme}</Text>
                <TouchableOpacity
                  style={styles.rhymeModalCloseButton}
                  onPress={() => {
                    setShowRhymeModal(false);
                    Speech.stop();
                    setIsRhymePlaying(false);
                  }}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Закрыть"
                >
                  <Text style={styles.rhymeModalCloseText}>Закрыть</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Modal>
        )}

        {/* БОЛЬШОЙ РЕЖИМ ВИДЕО */}
        {expandedLetter && expandedSource && (
          <Animated.View
            style={[StyleSheet.absoluteFill, styles.expandedOverlay, { opacity: expandOpacity }]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closeExpanded}
            />

            <Animated.View
              style={[
                styles.expandedBox,
                {
                  width: expandedSize,
                  height: expandedSize,
                  borderRadius: expandedRadius,
                  transform: [{ scale: expandScale }],
                },
              ]}
            >
              <VideoView
                player={expandedPlayer}
                style={{
                  width: expandedSize,
                  height: expandedSize,
                  borderRadius: expandedRadius,
                }}
                contentFit="contain"
                nativeControls={false}
              />

              <TouchableOpacity
                style={[
                  styles.expandedClose,
                  {
                    width: closeBtnSize,
                    height: closeBtnSize,
                    borderRadius: closeBtnSize / 2,
                    top: r.s(12),
                    right: r.s(12),
                  },
                ]}
                onPress={closeExpanded}
                activeOpacity={0.85}
              >
                <Text style={[styles.expandedCloseText, { fontSize: closeBtnSize * 0.5 }]}>✕</Text>
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
  },

  contentWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
  },

  displayColumn: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: SIZES.radiusLg,
    overflow: 'hidden',
    ...SIZES.shadowMd,
    position: 'relative',
  },

  corner: {
    position: 'absolute',
    zIndex: 3,
  },
  cornerTL: { top: 6, left: 6 },
  cornerTR: { top: 6, right: 6 },
  cornerBL: { bottom: 6, left: 6 },
  cornerBR: { bottom: 6, right: 6 },

  variantTapArea: {
    flex: 1,
    width: '100%',
    zIndex: 2,
  },

  bigLetter: {
    fontWeight: 'bold',
    textAlign: 'center',
    textShadowColor: 'rgba(255, 255, 255, 0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  wordRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: '100%',
    marginTop: 4,
  },
  wordChar: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },

  progressLabel: {
    color: APP_THEME.textSecondary,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  lettersColumn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  letterButton: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
    position: 'relative',
  },
  letterButtonActive: {
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  flipFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    overflow: 'hidden',
    ...SIZES.shadowMd,
  },
  flipBack: {
    backgroundColor: APP_THEME.playerBg,
  },
  flyingStar: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1000,
    textShadowColor: 'rgba(255,200,0,0.8)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  expandedOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    backgroundColor: 'rgba(0,0,0,0.75)',
  },
  expandedBox: {
    backgroundColor: APP_THEME.playerBg,
    overflow: 'hidden',
    ...SIZES.shadowXl,
    position: 'relative',
  },
  expandedClose: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowLg,
  },
  expandedCloseText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },

  // ─── Прогресс-бар изучения ──────────────────────────────
  progressBarContainer: {
    paddingTop: 6,
    paddingBottom: 6,
  },
  progressBarTrack: {
    height: 14,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 7,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentGreen,
    borderRadius: 5,
  },
  progressBarText: {
    fontSize: 11,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },

  // ─── Кнопки управления ─────────────────────────────────
  controlButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 8,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowMd,
  },
  repeatButton: {
    backgroundColor: APP_THEME.accentBlue,
  },
  showAllButton: {
    backgroundColor: APP_THEME.accentPurple,
  },
  controlButtonActive: {
    backgroundColor: APP_THEME.accentRed,
  },
  controlButtonDisabled: {
    opacity: 0.5,
  },
  controlButtonEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  controlButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  rhymeButton: {
    backgroundColor: APP_THEME.accentGreen,
  },

  // ─── Фильтр гласные/согласные ─────────────────────────
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 6,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  filterButtonActive: {
    backgroundColor: APP_THEME.accentYellow,
    borderColor: APP_THEME.accentGold,
  },
  filterEmoji: {
    fontSize: 14,
    marginRight: 4,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  // Модальное окно со стихом
  rhymeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  rhymeModalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: APP_THEME.surface,
    borderRadius: 28,
    padding: 28,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: APP_THEME.accentPurple,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 16,
  },
  rhymeModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: APP_THEME.accentPurple,
    marginBottom: 16,
    textAlign: 'center',
  },
  rhymeModalText: {
    fontSize: 19,
    fontWeight: '500',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 24,
  },
  rhymeModalCloseButton: {
    backgroundColor: APP_THEME.accentPurple,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  rhymeModalCloseText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  // ─── Подсказки для первого использования ──────────────
  hintOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  hintArrow: {
    position: 'absolute',
    width: 40,
    height: 40,
  },
  hintText: {
    position: 'absolute',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SIZES.radiusSm,
  },
  hintTextInner: {
    color: APP_THEME.accentYellow,
    fontSize: 14,
    fontWeight: 'bold',
  },
});
