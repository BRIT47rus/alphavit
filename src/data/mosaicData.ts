/**
 * Данные для игры «Мозаика» (mosaic.tsx).
 *
 * Картинки берутся из assets/images/words/ - те же файлы, что использует
 * Алфавит (src/data/alphabet.ts, LETTER_VARIANTS). Слово и эмодзи соответствуют
 * файлу: КОТ - k2.jpg, ДОМ - d1.jpeg и т. д.
 */

import { tabDepthFor } from '../utils/mosaicPath';
import type { Lang } from '../i18n/language';
import * as EN from './mosaicDataEn';

export type MosaicLevel = 2 | 3 | 4; // размер сетки (N×N)

export type MosaicImage = {
  /** Слово целиком (озвучка и подпись на карточке победы) */
  text: string;
  emoji: string;
  /** require(...) на картинку из assets/images/words/ */
  image: number;
};

export type Piece = {
  /** id = row * level + col - он же индекс правильной ячейки на холсте */
  id: number;
  row: number;
  col: number;
};

export function mosaicImagesFor(lang: Lang): MosaicImage[] {
  return lang === 'en' ? EN.MOSAIC_IMAGES : MOSAIC_IMAGES;
}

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

/** Перемешать (Фишер–Йетс) - возвращает новый массив */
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
 * row/col у куска - его ПРАВИЛЬНАЯ позиция в картинке; id совпадает
 * с индексом ячейки на холсте (row * n + col), так что проверка попадания -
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
  // маловероятно, но всё же: если перемешивание дало исходный порядок - меняем первые два
  const sameOrder = out.every((p, i) => p.id === i);
  if (sameOrder && out.length > 1) {
    out = [...out];
    [out[0], out[1]] = [out[1], out[0]];
  }
  return out;
}

// ─── Раскладка экрана ──────────────────────────────────────

/** Минимальная сторона тела кусочка в колонках: тап-зона ребёнка (не резать) */
export const MOSAIC_PIECE_MIN = 44;
/** Минимальная ячейка холста: пол доски = MOSAIC_MIN_CELL × level */
export const MOSAIC_MIN_CELL = 56;
/** Минимальный зазор между боксами кусочков в колонках + место на «разброс» */
const SIDE_GAP_MIN = 12;
/** Поля у внешнего края боковой колонки (выступы крайних кусочков) */
export const SIDE_EDGE_PAD = 6;

export type MosaicSidePlan = {
  /** Плотные ровные колонки без наклона и сдвига. */
  compact?: boolean;
  /** Сторона тела кусочка, px */
  piece: number;
  /** Зазор между боксами кусочков (вмещает пазловые выступы соседей) */
  gap: number;
  /** Подколонок в каждой боковой группе (1..3) */
  cols: number;
  /** Рядов в самой высокой подколонке */
  rows: number;
  /** Ширина группы: cols боксов + зазоры между ними */
  sideW: number;
  /** Высота самой высокой группы: rows боксов + зазоры */
  sideH: number;
};

export type MosaicLayoutPlan = {
  /**
   * 'side' - кусочки разложены в колонках слева и справа от холста;
   * 'tray' - лоток снизу (fallback: портретные окна и тесные роли,
   * где боковые колонки не оставляют холсту места).
   */
  mode: 'side' | 'tray';
  /** Сторона квадратного холста, px */
  boardSize: number;
  /** Сторона тела кусочка (колонки или лоток) */
  pieceSize: number;
  /** Зазор между кусочками (колонки/лоток), px */
  gap: number;
  /** Лоток: сколько рядов займёт (mode='tray') */
  rows: number;
  /** Лоток: кусочков в ряду (mode='tray') */
  perRow: number;
  /** План боковых колонок (mode='side') */
  side: MosaicSidePlan | null;
};

/**
 * Раскладка «Мозаики» (адаптив 2026-11-16).
 *
 * Основной режим - 'side': холст занимает максимум доступного места
 * (квадрат по центру, потолок min(H·0.92, W·0.92)), а кусочки разложены
 * в колонках СЛЕВА и СПРАВА от холста (пополам, 1–3 подколонки с каждой
 * стороны, зазор вмещает пазловые выступы). Перебор идёт от самого крупного
 * холста вниз; для каждого размера холста кусочки пробуются от крупного
 * к мелкому (потолок idealPiece / 0.78 ячейки, пол - тап-зона 44 px).
 * Первый влезший вариант - лучший (холст максимален, затем кусочки).
 *
 * Если обычные колонки не влезли, пробуем плотные колонки без разброса,
 * затем лоток снизу. В первую очередь сохраняем зоны нажатия от 44 px.
 *
 * Кусок в колонках намеренно МЕНЬШЕ ячейки (≤ 0.78): при snap кусочек
 * «вырастает» до размера ячейки (targetScale = cell/ps).
 * Зазор в колонках/лотке = ДВА пазловых выступа (0.2 кусочка × 2 + 2 px),
 * чтобы выступы соседей не сливались; минимум 12 px - запас на «разброс».
 */
export function computeMosaicLayout(
  count: number,
  level: MosaicLevel,
  availW: number,
  availH: number,
  idealPiece: number,
  columnHeight = availH,
): MosaicLayoutPlan {
  const lv = level;
  const W = Math.max(1, availW);
  const H = Math.max(1, availH);

  /** gap между боксами: два пазловых выступа (свой и соседа) + 2 px воздуха */
  const gapFor = (piece: number) =>
    Math.max(SIDE_GAP_MIN, Math.ceil(tabDepthFor(piece) * 2) + 2);

  // ── Fallback-логика лотка (прежний алгоритм, волна D) ────────────────
  const trayFor = (piece: number) => {
    const gap = gapFor(piece);
    // боксы кусочков шире тел на выступ с каждой стороны - ёмкость ряда
    // считаем по `piece + 2·tab`, иначе крайние выступы вылезают за отступ
    const cap = Math.max(1, Math.floor((W + gap - tabDepthFor(piece) * 2) / (piece + gap)));
    const capCount = Math.max(1, Math.min(count, cap));
    const rows = Math.ceil(count / capCount);
    // ряды выравниваем: 4 куска при ёмкости 3 - это 2+2, а не 3+1
    const perRow = Math.max(1, Math.min(cap, Math.ceil(count / rows)));
    const trayH = rows * piece + (rows - 1) * gap + 2 * tabDepthFor(piece);
    return { piece, gap, rows, perRow, trayH };
  };

  const PIECE_SCALES = [0.72, 0.62, 0.55];
  const TRAY_MIN_PIECE = 30;

  const trayFit = (board: number, minPiece: number) => {
    const cell = board / lv;
    for (const scale of PIECE_SCALES) {
      let piece = Math.max(minPiece, Math.min(Math.floor(cell * scale), idealPiece));
      let t = trayFor(piece);
      // мелочь (2×2 / 3×3): если все куски почти влезают в один ряд -
      // чуть уменьшаем их, чтобы лоток не разъезжался на два ряда
      if (count <= 9 && t.rows > 1 && t.rows <= 2) {
        const gap = gapFor(piece);
        const oneRow = Math.floor((W - (count - 1) * gap) / count);
        if (oneRow >= minPiece && oneRow >= piece * 0.85) {
          piece = oneRow;
          t = trayFor(piece);
        }
      }
      if (board * 1.045 + 4 + t.trayH <= H) return t;
    }
    return null;
  };

  const trayCeil = Math.min(H * 0.78, W * 0.92, 44 * lv * 8);
  const trayFloor = Math.min(trayCeil, Math.max(44 * lv, 88));
  let tray = { board: 0, piece: 0, gap: 0, rows: 0, perRow: 0 };
  for (const minPiece of [MOSAIC_PIECE_MIN, TRAY_MIN_PIECE]) {
    for (let board = Math.floor(trayCeil); board >= trayFloor; board--) {
      const t = trayFit(board, minPiece);
      if (t) {
        tray = { board, piece: t.piece, gap: t.gap, rows: t.rows, perRow: t.perRow };
        break;
      }
    }
    if (tray.board) break;
  }
  if (tray.board === 0) {
    // Совсем тесно (крошечный landscape): минимальный холст и мелкий лоток.
    // Холст обязан влезть по высоте ВМЕСТЕ с лотком - иначе (4×4 на 568×320)
    // нижний ряд кусочков уезжает за экран
    const t = trayFor(TRAY_MIN_PIECE);
    tray = {
      board: Math.floor(Math.max(44, Math.min(trayFloor, W, (H - t.trayH - 4) / 1.045))),
      piece: t.piece,
      gap: t.gap,
      rows: t.rows,
      perRow: t.perRow,
    };
  }

  // ── Колонки слева/справа: перебор холста сверху вниз ────────────────
  const sideCeil = Math.floor(Math.min(H * 0.92, W * 0.92));
  const sideFloor = Math.min(sideCeil, MOSAIC_MIN_CELL * lv);
  const leftCount = Math.ceil(count / 2);
  const rightCount = count - leftCount;

  for (let board = sideCeil; board >= sideFloor; board -= 4) {
    const cell = board / lv;
    // кусочек: не крупнее 0.78 ячейки и idealPiece, не мельче тап-зоны
    const pieceCap = Math.min(
      idealPiece,
      Math.max(MOSAIC_PIECE_MIN, Math.floor(cell * 0.78)),
    );
    for (let piece = pieceCap; piece >= MOSAIC_PIECE_MIN; piece -= 2) {
      const tab = tabDepthFor(piece);
      const box = piece + tab * 2;
      const gap = gapFor(piece);
      for (let cols = 1; cols <= 3; cols++) {
        const rows = Math.max(Math.ceil(leftCount / cols), Math.ceil(rightCount / cols));
        const sideH = rows * box + (rows - 1) * gap;
        const sideW = cols * box + (cols - 1) * gap;
        // высота: группа + выступы крайних кусочков сверху и снизу;
        // ширина: холст + две группы (с их выступами и полями у края)
        const fitsH = sideH + tab * 2 <= H;
        const fitsW = board + (sideW + tab * 2 + SIDE_EDGE_PAD * 2) * 2 <= W;
        if (fitsH && fitsW && board >= tray.board) {
          return {
            mode: 'side',
            boardSize: board,
            pieceSize: piece,
            gap,
            rows: 0,
            perRow: 0,
            side: { piece, gap, cols, rows, sideW, sideH },
          };
        }
      }
    }
  }

  // Без разброса выступы соседей помещаются в один зазор. Абсолютные
  // колонки занимают и вертикальные поля контента, в отличие от лотка.
  const piece = MOSAIC_PIECE_MIN;
  const gap = gapFor(piece);
  const pitch = piece + gap;
  for (let cols = 1; cols <= 3; cols++) {
    const rows = Math.ceil(leftCount / cols);
    const sideH = rows * pitch;
    const sideW = cols * pitch;
    const board = Math.min(sideCeil, Math.floor((W - 2 * (sideW + 2 * SIDE_EDGE_PAD)) / 1.09));
    if (sideH <= columnHeight && board >= Math.max(tray.board, lv * MOSAIC_PIECE_MIN)) {
      return {
        mode: 'side', boardSize: board, pieceSize: piece, gap, rows: 0, perRow: 0,
        side: { compact: true, piece, gap, cols, rows, sideW, sideH },
      };
    }
  }

  return {
    mode: 'tray',
    boardSize: tray.board,
    pieceSize: tray.piece,
    gap: tray.gap,
    rows: tray.rows,
    perRow: tray.perRow,
    side: null,
  };
}

/**
 * Детерминированный «разброс» кусочка в боковой колонке: сдвиг ±6/±4 px
 * и поворот ±3° по целочисленному хешу id (как пазловая форма в
 * `mosaicPath.ts` - без Math.random, не «прыгает» при перерисовке).
 * Поворот экран гасит при reduceMotion (используя rotate = 0).
 */
export function pieceScatter(id: number): { x: number; y: number; rotate: number } {
  const channel = (salt: number): number => {
    let h = ((id + 1) * 374761393) ^ (salt * 668265263);
    h = h >>> 0;
    h = h ^ (h >>> 13);
    h = Math.imul(h, 1274126177) >>> 0;
    return (h % 2000) / 2000; // 0..1
  };
  const x = Math.round((channel(1) * 2 - 1) * 6);
  const y = Math.round((channel(2) * 2 - 1) * 4);
  const rotate = Math.round((channel(3) * 2 - 1) * 3);
  return { x, y, rotate };
}
