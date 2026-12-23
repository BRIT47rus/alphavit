/**
 * Данные сезонных кластеров витрины (2026-12-07): 23 февраля и 8 марта.
 * Слова короткие (до 7 букв), чтобы контуры прописей и карточки не переносились.
 * Открытки (папе/маме) собираются в браузере тем же механизмом, что письмо Деду
 * Морозу (novogodnie.js, атрибуты data-pismo).
 */

/* 23 февраля: прописи (контур + строчка) и карточки слов. */
export const FEB_PROPIS = ['ПАПА', 'ДЕД', 'ФЛАГ', 'САМОЛЁТ'];

export const FEB_CARDS = [
  { word: 'ПАПА', emoji: '👔', img: 'words/papa' },
  { word: 'ДЕД', emoji: '👴', img: 'words/ded' },
  { word: 'ФЛАГ', emoji: '🚩', img: 'words/flag' },
  { word: 'САМОЛЁТ', emoji: '✈️', img: 'words/samolyot' },
  { word: 'РАКЕТА', emoji: '🚀', img: 'words/raketa' },
  { word: 'МЕДАЛЬ', emoji: '🎖️', img: 'words/medal' },
  { word: 'ЗВЕЗДА', emoji: '⭐', img: 'words/zvezda' },
  { word: 'ПОДАРОК', emoji: '🎁', img: 'words/podarok' },
];

/* 8 марта: прописи и карточки слов. */
export const MART_PROPIS = ['МАМА', 'БАБУШКА', 'ЦВЕТОК', 'ТЮЛЬПАН'];

export const MART_CARDS = [
  { word: 'МАМА', emoji: '👩', img: 'words/mama' },
  { word: 'БАБУШКА', emoji: '👵', img: 'words/babushka' },
  { word: 'ЦВЕТОК', emoji: '🌸', img: 'words/tsvetok' },
  { word: 'ТЮЛЬПАН', emoji: '🌷', img: 'words/tyulpan' },
  { word: 'СЕРДЦЕ', emoji: '❤️', img: 'words/serdce' },
  { word: 'ПОДАРОК', emoji: '🎁', img: 'words/podarok' },
  { word: 'ШАРФ', emoji: '🧣', img: 'words/sharf' },
  { word: 'ПИРОГ', emoji: '🍰', img: 'words/pirog' },
];
