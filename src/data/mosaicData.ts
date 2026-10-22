/**
 * Данные для игры «Мозаика» (mosaic.tsx).
 *
 * Картинки берутся из assets/images/words/ — те же файлы, что использует
 * Алфавит (src/data/alphabet.ts, LETTER_VARIANTS). Слово и эмодзи соответствуют
 * файлу: КОТ — k2.jpg, ДОМ — d1.jpeg и т. д.
 */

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
  { text: 'КОТ', emoji: '🐱', image: require('../../assets/images/words/k2.jpg') },
  { text: 'ДОМ', emoji: '🏠', image: require('../../assets/images/words/d1.jpeg') },
  { text: 'РЫБА', emoji: '🐟', image: require('../../assets/images/words/r1.jpg') },
  { text: 'АРБУЗ', emoji: '🍉', image: require('../../assets/images/words/a1.jpg') },
  { text: 'БАНАН', emoji: '🍌', image: require('../../assets/images/words/b1.jpg') },
  { text: 'ГРИБ', emoji: '🍄', image: require('../../assets/images/words/g1.jpeg') },
  { text: 'ДЕЛЬФИН', emoji: '🐬', image: require('../../assets/images/words/d2.jpg') },
  { text: 'ЁЖИК', emoji: '🦔', image: require('../../assets/images/words/ye1.jpg') },
  { text: 'ЖИРАФ', emoji: '🦒', image: require('../../assets/images/words/je1.jpeg') },
  { text: 'ЗЕБРА', emoji: '🦓', image: require('../../assets/images/words/z1.jpg') },
  { text: 'ЛЕВ', emoji: '🦁', image: require('../../assets/images/words/l1.jpg') },
  { text: 'МЕДВЕДЬ', emoji: '🐻', image: require('../../assets/images/words/m2.jpg') },
  { text: 'СЛОН', emoji: '🐘', image: require('../../assets/images/words/c1.jpg') },
  { text: 'СОБАКА', emoji: '🐶', image: require('../../assets/images/words/c3.jpg') },
  { text: 'ЯБЛОКО', emoji: '🍎', image: require('../../assets/images/words/ya1.jpg') },
  { text: 'РАКЕТА', emoji: '🚀', image: require('../../assets/images/words/r3.jpg') },
  { text: 'ЧЕРЕПАХА', emoji: '🐢', image: require('../../assets/images/words/ch2.jpg') },
  { text: 'УЛИТКА', emoji: '🐌', image: require('../../assets/images/words/u2.jpg') },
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
 * Подбираем размеры: холст — квадрат по центру, лоток внизу.
 * boardSize = min(availW, availH*0.55), но если лотку с кусочками (мин. ~44 px)
 * не хватает места — уменьшаем холст, пока всё не влезет.
 * На крупных экранах лоток — не больше 2 рядов (ребёнку легко дотянуться).
 */
export function computeMosaicLayout(
  count: number,
  availW: number,
  availH: number,
  minCell: number,
  idealPiece: number,
): MosaicLayoutPlan {
  const gap = 8;
  const boardCeil = Math.min(availW, availH * 0.55);
  const boardFloor = Math.max(minCell * 2, Math.min(availW, availH * 0.3));

  const fitTray = (maxTrayH: number) => {
    let piece = Math.min(idealPiece, Math.floor((availW - gap) / 1) - gap); // не шире экрана
    piece = Math.max(44, piece);
    for (; piece >= 44; piece -= 4) {
      const perRow = Math.max(1, Math.min(count, Math.floor((availW + gap) / (piece + gap))));
      const rows = Math.ceil(count / perRow);
      if (rows > 2 && piece > 44) continue; // на широких экранах держим лоток ≤ 2 рядов
      const trayH = rows * piece + (rows + 1) * gap;
      if (trayH <= maxTrayH) return { piece, rows, perRow, trayH };
    }
    // совсем тесно — один ряд мелких кусочков, сколько влезет по ширине
    const perRow = Math.max(1, Math.min(count, Math.floor((availW + gap) / (44 + gap))));
    const rows = Math.ceil(count / perRow);
    return { piece: 44, rows, perRow, trayH: rows * 44 + (rows + 1) * gap };
  };

  // стартуем с потолка холста и «уступаем» место лотку по 16 px
  for (let board = boardCeil; board >= boardFloor; board -= 16) {
    const trayMaxH = availH - board - gap * 2;
    const t = fitTray(Math.max(trayMaxH, 60));
    if (t.trayH <= availH - board - gap * 2 + 1 || board === boardFloor) {
      return { boardSize: Math.floor(board), pieceSize: t.piece, gap, rows: t.rows, perRow: t.perRow };
    }
  }
  const t = fitTray(availH - boardFloor - gap * 2);
  return { boardSize: Math.floor(boardFloor), pieceSize: t.piece, gap, rows: t.rows, perRow: t.perRow };
}
