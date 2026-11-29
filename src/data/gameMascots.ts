/**
 * Все коты сайта (showcase/src/assets/mascot) - в игре по тем же правилам:
 * сторона берётся из имени файла (top/bottom/left/right), «уголковые» на сайте
 * (mascot-corner) - у нижнего края. Соотношение сторон - высота / ширина из
 * размеров картинки (нужно MascotPeek, web не читает размеры сам).
 *
 * Раскладка: 29 котов по 15 игровым экранам, в каждой по два (одной игре - один).
 */
import type { ImageSourcePropType } from 'react-native';
import type { Props as MascotProps } from '../components/mascot/MascotPeek';
import type { ScreenPresetKey } from './screenBackgrounds';

type Side = 'top' | 'bottom' | 'left' | 'right';
type Cat = { source: ImageSourcePropType; side: Side; ratio: number; corner?: boolean };

const CATS: Cat[] = [
  { source: require('../../assets/images/mascot-game/cat-peek-bottom-upside-7.webp'), side: 'bottom', ratio: 0.717 },
  { source: require('../../assets/images/mascot-game/cat-peek-left-hero-left.webp'), side: 'left', ratio: 1.146 },
  { source: require('../../assets/images/mascot-game/cat-peek-right-book-9.webp'), side: 'right', ratio: 0.844, corner: true },
  { source: require('../../assets/images/mascot-game/cat-peek-right-hero-s1.webp'), side: 'right', ratio: 0.867 },
  { source: require('../../assets/images/mascot-game/cat-peek-right-letter-b-20.webp'), side: 'right', ratio: 0.811 },
  { source: require('../../assets/images/mascot-game/cat-peek-right-peek-c3.webp'), side: 'right', ratio: 1.268 },
  { source: require('../../assets/images/mascot-game/cat-peek-right-pencil-5.webp'), side: 'right', ratio: 1.651 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-beret-23.webp'), side: 'top', ratio: 0.894 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-book-11.webp'), side: 'top', ratio: 1.429, corner: true },
  { source: require('../../assets/images/mascot-game/cat-peek-top-book-17.webp'), side: 'top', ratio: 1.034 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-book-glasses-8.webp'), side: 'top', ratio: 1.118 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-book-scarf-18.webp'), side: 'top', ratio: 0.911, corner: true },
  { source: require('../../assets/images/mascot-game/cat-peek-top-brushes-e3.webp'), side: 'top', ratio: 0.722 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-face-1.webp'), side: 'top', ratio: 0.95 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-letter-a-12.webp'), side: 'top', ratio: 1.006 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-letter-a-13.webp'), side: 'top', ratio: 1.304 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-letter-a-14.webp'), side: 'top', ratio: 1.078 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-numbers-r3.webp'), side: 'top', ratio: 0.883 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-open-book-10.webp'), side: 'top', ratio: 1.091, corner: true },
  { source: require('../../assets/images/mascot-game/cat-peek-top-paint-21.webp'), side: 'top', ratio: 0.989 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-paint-22.webp'), side: 'top', ratio: 1.2 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-paint-e2.webp'), side: 'top', ratio: 0.706 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-paws-3.webp'), side: 'top', ratio: 0.761 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-reading-19.webp'), side: 'top', ratio: 1.0, corner: true },
  { source: require('../../assets/images/mascot-game/cat-peek-top-round-16.webp'), side: 'top', ratio: 0.839 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-sleep-q1.webp'), side: 'top', ratio: 0.928 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-sleep-q2.webp'), side: 'top', ratio: 0.894 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-star-d1.webp'), side: 'top', ratio: 1.622 },
  { source: require('../../assets/images/mascot-game/cat-peek-top-wink-c2.webp'), side: 'top', ratio: 1.593 },
];

/** Игровые пресеты ScreenBackground, в порядке раздачи котов. */
const GAME_PRESETS: ScreenPresetKey[] = [
  'study', 'bubbles', 'match3', 'game', 'buildWord', 'buildSentence', 'missingLetter',
  'memory', 'traceLetter', 'snake', 'mosaic', 'zaitsevCubes', 'spotIt', 'drawLetter', 'letterPiano',
];

/** Место кота на краю: разное у каждого (g - номер игры, k - номер кота в ней). */
function placeFor(cat: Cat, g: number, k: number): MascotProps['place'] {
  if (cat.corner) return { bottom: 0, right: '8%' };
  switch (cat.side) {
    case 'left':
      return { left: 0, top: `${35 + ((g * 11 + k * 17) % 35)}%` };
    case 'right':
      return { right: 0, top: `${35 + ((g * 13 + k * 19) % 35)}%` };
    case 'top':
      return { top: 0, left: `${25 + ((g * 7 + k * 23) % 45)}%` };
    case 'bottom':
      return { bottom: 0, left: `${15 + ((g * 5 + k * 29) % 55)}%` };
  }
}

const GAME_MASCOTS: Partial<Record<ScreenPresetKey, MascotProps[]>> = {};

CATS.forEach((cat, i) => {
  const g = i % GAME_PRESETS.length;
  const k = Math.floor(i / GAME_PRESETS.length);
  const preset = GAME_PRESETS[g];
  const list = GAME_MASCOTS[preset] ?? [];
  list.push({
    source: cat.source,
    side: cat.corner ? 'bottom' : cat.side,
    ratio: cat.ratio,
    place: placeFor(cat, g, k),
    auto: {
      delayMs: 6000 + g * 1500 + k * 12000,
      everyMs: 36000 + ((g * 3 + k * 7) % 8) * 2000,
      showMs: 3000,
    },
  });
  GAME_MASCOTS[preset] = list;
});

export default GAME_MASCOTS;
