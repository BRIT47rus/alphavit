/**
 * Данные для игры «Мозаика» (mosaic.tsx).
 *
 * Картинки берутся из assets/images/words/ — те же файлы, что использует
 * Алфавит (src/data/alphabet.ts, LETTER_VARIANTS). Слово и эмодзи соответствуют
 * файлу: КОТ — k2.jpg, ДОМ — d1.jpeg и т. д.
 */

import { tabDepthFor } from '../utils/mosaicPath';

export type MosaicLevel = 2 | 3 | 4; // размер сетки (N×N)

export type MosaicImage = {
  /** Слово целиком (озвучка и подпись на карточке победы) */
  text: string;
  emoji: string;
  /** require(...) на картинку из assets/images/words/ */
  image: number;
};

export type Piece = {
  /** id = row * level + col — он же индекс правильной ячейки на холсте */
  id: number;
  row: number;
  col: number;
};

export const MOSAIC_IMAGES: MosaicImage[] = [
  { text: 'КОТ', emoji: '🐱', image: require('../../assets/images/words/k2.webp') },
  { text: 'ДОМ', emoji: '🏠', image: require('../../assets/images/words/d1.webp') },
  { text: 'РЫБА', emoji: '🐟', image: require('../../assets/images/words/r1.webp') },
  { text: 'АРБУЗ', emoji: '🍉', image: require('../../assets/images/words/a1.webp') },
  { text: 'БАНАН', emoji: '🍌', image: require('../../assets/images/words/b1.webp') },
  { text: 'ГРИБ', emoji: '🍄', image: require('../../assets/images/words/g1.webp') },
  { text: 'ДЕЛЬФИН', emoji: '🐬', image: require('../../assets/images/words/d2.webp') },
  { text: 'ЁЖИК', emoji: '🦔', image: require('../../assets/images/words/ye1.webp') },
  { text: 'ЖИРАФ', emoji: '🦒', image: require('../../assets/images/words/je1.webp') },
  { text: 'ЗЕБРА', emoji: '🦓', image: require('../../assets/images/words/z1.webp') },
  { text: 'ЛЕВ', emoji: '🦁', image: require('../../assets/images/words/l1.webp') },
  { text: 'МЕДВЕДЬ', emoji: '🐻', image: require('../../assets/images/words/m2.webp') },
  { text: 'СЛОН', emoji: '🐘', image: require('../../assets/images/words/c1.webp') },
  { text: 'СОБАКА', emoji: '🐶', image: require('../../assets/images/words/c3.webp') },
  { text: 'ЯБЛОКО', emoji: '🍎', image: require('../../assets/images/words/ya1.webp') },
  { text: 'РАКЕТА', emoji: '🚀', image: require('../../assets/images/words/r3.webp') },
  { text: 'ЧЕРЕПАХА', emoji: '🐢', image: require('../../assets/images/words/ch2.webp') },
  { text: 'УЛИТКА', emoji: '🐌', image: require('../../assets/images/words/u2.webp') },
  // Волна 2026-11-13 (P2 аудита): добрали пул до 22 существующими webp
  // из LETTER_VARIANTS, новых картинок не рисовали.
  { text: 'БАБОЧКА', emoji: '🦋', image: require('../../assets/images/words/b2.webp') },
  { text: 'ПИНГВИН', emoji: '🐧', image: require('../../assets/images/words/p1.webp') },
  { text: 'СОВА', emoji: '🦉', image: require('../../assets/images/words/c2.webp') },
  { text: 'ТИГР', emoji: '🐯', image: require('../../assets/images/words/t1.webp') },
];

/** Перемешать (Фишер–Йетс) — возвращает новый массив */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Кусочки N×N в перемешанном порядке.
 * row/col у куска — его ПРАВИЛЬНАЯ позиция в картинке; id совпадает
 * с индексом ячейки на холсте (row * n + col), так что проверка попадания —
 * просто `cellIndex === piece.id`.
 * Гарантируем, что порядок хотя бы в одной позиции отличается от исходного
 * (ребёнку не должно доставаться уже собранное).
 */
export function makePieces(level: MosaicLevel): Piece[] {
  const pieces: Piece[] = [];
  for (let row = 0; row < level; row++) {
    for (let col = 0; col < level; col++) {
      pieces.push({ id: row * level + col, row, col });
    }
  }
  let out = shuffle(pieces);
  // маловероятно, но всё же: если перемешивание дало исходный порядок — меняем первые два
  const sameOrder = out.every((p, i) => p.id === i);
  if (sameOrder && out.length > 1) {
    out = [...out];
    [out[0], out[1]] = [out[1], out[0]];
  }
  return out;
}

// ─── Раскладка экрана ──────────────────────────────────────

export type MosaicLayoutPlan = {
  /** Сторона квадратного холста, px */
  boardSize: number;
  /** Сторона кусочка в лотке, px */
  pieceSize: number;
  /** Зазор между кусочками, px */
  gap: number;
  /** Сколько рядов займёт лоток */
  rows: number;
  /** Кусочков в ряду лотка */
  perRow: number;
};

/**
 * Подбираем размеры: холст — крупный квадрат по центру, лоток внизу.
 *
 * Холст стараемся сделать максимально большим: до 98 % доступной ширины
 * и до 68 % высоты (но не больше, чем нужно для ячейки minCell), а лотку
 * отдаём остаток. Куски в лотке намеренно МЕНЬШЕ ячейки поля (~72 %):
 * при snap кусочек «вырастает» до размера ячейки (targetScale = cell/ps).
 *
 * Если лоток не влезает по высоте — сначала уменьшаем кусочки (0.72 → 0.62
 * → 0.55 от ячейки), и только потом сам холст. Так на маленьких экранах
 * (iPhone SE, landscape) картинка остаётся крупной, а лоток ужимается.
 * `gap` в лотке = ДВА пазловых выступа (0.2 от кусочка × 2 + 2 px): бокс
 * кусочка торчит на выступ в каждую сторону, поэтому соседи сближаются на
 * `2 · tabDepth` — при меньшем зазоре выступы сливаются в одно пятно.
 * Высота лотка в расчёте включает выступы (2 × tabDepth) — в экране лоток
 * получает `paddingVertical: tabDepth`, чтобы выступы верхнего/нижнего ряда
 * не наезжали на холст.
 */
export function computeMosaicLayout(
  count: number,
  availW: number,
  availH: number,
  minCell: number,
  idealPiece: number,
): MosaicLayoutPlan {
  const level = Math.max(1, Math.round(Math.sqrt(Math.max(count, 1))));
  const W = Math.max(1, availW);
  const H = Math.max(1, availH);

  /** gap в лотке — два пазловых выступа (свой и соседа) + 2 px воздуха */
  const gapFor = (piece: number) => Math.max(6, Math.ceil(tabDepthFor(piece) * 2) + 2);

  /** Лоток под данный размер кусочка: сколько в ряду, сколько рядов, высота */
  const trayFor = (piece: number) => {
    const gap = gapFor(piece);
    // боксы кусочков шире тел на выступ с каждой стороны — ёмкость ряда
    // считаем по `piece + 2·tab`, иначе крайние выступы вылезают за отступ
    const cap = Math.max(1, Math.floor((W + gap - tabDepthFor(piece) * 2) / (piece + gap)));
    const capCount = Math.max(1, Math.min(count, cap));
    const rows = Math.ceil(count / capCount);
    // ряды выравниваем: 4 куска при ёмкости 3 — это 2+2, а не 3+1
    const perRow = Math.max(1, Math.min(cap, Math.ceil(count / rows)));
    // (rows + 1) * gap — запас на округления flexWrap и «дыхание» лотка,
    // 2 * tabDepth — пазловые выступы торчат за сетку лотка сверху и снизу
    const trayH = rows * piece + (rows + 1) * gap + 2 * tabDepthFor(piece);
    return { piece, gap, rows, perRow, trayH };
  };

  // Потолок холста: волна D — холст крупнее на больших экранах (решение
  // владельца: «контент с которым взаимодействуют должен быть крупным»).
  // Было 68 % высоты и потолок «5 ячеек» — на 1280×720 это давало 380×380
  // и пустоту вокруг. Теперь 78 % высоты и «8 ячеек»: арбузом не становится
  // (ограничения D3.5), но мелкий холст при большом окне уходит.
  const boardCeil = Math.min(H * 0.78, W * 0.92, minCell * level * 8);
  // Пол: ячейка не мельче minCell
  const boardFloor = Math.min(boardCeil, Math.max(minCell * level, 88));

  // Доля от ячейки для кусочка в лотке: обычная, затем всё компактнее
  const PIECE_SCALES = [0.72, 0.62, 0.55];
  const MIN_PIECE = 30;

  /** Лучший вариант под этот размер холста или null, если лоток не влезает */
  const fit = (board: number) => {
    const cell = board / level;
    for (const scale of PIECE_SCALES) {
      let piece = Math.max(MIN_PIECE, Math.min(Math.floor(cell * scale), idealPiece));
      let t = trayFor(piece);
      // мелочь (2×2 / 3×3): если все куски почти влезают в один ряд —
      // чуть уменьшаем их, чтобы лоток не разъезжался на два ряда
      if (count <= 9 && t.rows > 1 && t.rows <= 2) {
        const gap = gapFor(piece);
        const oneRow = Math.floor((W - (count - 1) * gap) / count);
        if (oneRow >= MIN_PIECE && oneRow >= piece * 0.85) {
          piece = oneRow;
          t = trayFor(piece);
        }
      }
      if (board + t.trayH <= H) return t;
    }
    return null;
  };

  // Идём от самого крупного холста вниз: первый вариант, который влез, — лучший
  for (let board = boardCeil; board >= boardFloor; board -= 4) {
    const t = fit(board);
    if (t) {
      return {
        boardSize: Math.floor(board),
        pieceSize: t.piece,
        gap: t.gap,
        rows: t.rows,
        perRow: t.perRow,
      };
    }
  }

  // Совсем тесно (крошечный landscape): минимальный холст и мелкий лоток.
  // Холст обязан влезть по высоте ВМЕСТЕ с лотком — иначе (4×4 на 568×320)
  // нижний ряд кусочков уезжает за экран
  const t = trayFor(MIN_PIECE);
  const board = Math.max(minCell, Math.min(boardFloor, W, H - t.trayH));
  return {
    boardSize: Math.floor(board),
    pieceSize: t.piece,
    gap: t.gap,
    rows: t.rows,
    perRow: t.perRow,
  };
}
