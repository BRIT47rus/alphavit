/**
 * Данные штампов рисовалки trace-letter: формочки (только обводка) и
 * эмодзи-наклейки. Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */

export type ShapeKind =
  | 'square'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'oval'
  | 'diamond'
  | 'hexagon'
  | 'pentagon'
  | 'cross'
  | 'trapezoid'
  | 'semicircle';
export type StampKind = ShapeKind | 'emoji';

export type Stamp = {
  id: number;
  kind: StampKind;
  value: string; // для эмодзи — сам эмодзи, для формочки — её вид
  x: number; // центр, px относительно холста
  y: number;
  size: number;
  color: string;
  width: number; // толщина обводки формочки
  seq: number; // порядок добавления — для общего «Отменить»
  rotation: number; // угол наклона в градусах 0..360
  editing: boolean; // true — штамп активен: можно тащить и настраивать панелью
};

// Набор формочек (только обводка) и эмодзи-наклеек
export const STAMP_SHAPES: ShapeKind[] = [
  'circle',
  'square',
  'triangle',
  'star',
  'heart',
  'oval',
  'diamond',
  'hexagon',
  'pentagon',
  'cross',
  'trapezoid',
  'semicircle',
];
export const SHAPE_LABELS: Record<ShapeKind, string> = {
  circle: 'Круг',
  square: 'Квадрат',
  triangle: 'Треугольник',
  star: 'Звезда',
  heart: 'Сердце',
  oval: 'Овал',
  diamond: 'Ромб',
  hexagon: 'Шестиугольник',
  pentagon: 'Пятиугольник',
  cross: 'Крестик',
  trapezoid: 'Трапеция',
  semicircle: 'Полукруг',
};

// Эмодзи-наклейки — предметы, природа и зверята (не смайлики), с подписями для a11y
export const STAMP_EMOJI: { char: string; label: string }[] = [
  { char: '🍄', label: 'Гриб' },
  { char: '🌲', label: 'Ёлка' },
  { char: '🌳', label: 'Дерево' },
  { char: '🏠', label: 'Дом' },
  { char: '🌈', label: 'Радуга' },
  { char: '🌸', label: 'Цветок' },
  { char: '☀️', label: 'Солнце' },
  { char: '⭐', label: 'Звезда' },
  { char: '☁️', label: 'Облако' },
  { char: '🍎', label: 'Яблоко' },
  { char: '🚗', label: 'Машинка' },
  { char: '🦋', label: 'Бабочка' },
  { char: '🎈', label: 'Шарик' },
  { char: '🎁', label: 'Подарок' },
  { char: '⚽', label: 'Мяч' },
  { char: '🚀', label: 'Ракета' },
  { char: '🐞', label: 'Божья коровка' },
  { char: '🐰', label: 'Заяц' },
  { char: '🐱', label: 'Кот' },
  { char: '🐻', label: 'Мишка' },
  { char: '🦊', label: 'Лиса' },
  { char: '🐧', label: 'Пингвин' },
];
// Эмодзи на странице палитры (остальное — по кнопке «Ещё»)
// Быстрые цвета для формочек удалены — цвет выбирается в панели под штампом
