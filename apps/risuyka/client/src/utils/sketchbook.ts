import type { Point, StrokeData } from '../types';

export interface SketchCover {
  id: string;
  updatedAt: number;
  width: number;
  height: number;
  thumbnail: string;
}

export interface Sketch extends SketchCover {
  strokes: StrokeData[];
}

// Миниатюры лежат отдельно, чтобы при открытии альбома не читать все точки.
let connection: Promise<IDBDatabase> | undefined;

function openAlbum(): Promise<IDBDatabase> {
  if (connection) return connection;
  const pending = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('risuyka-sketchbook', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('covers', { keyPath: 'id' });
      request.result.createObjectStore('strokes');
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Альбом занят в другой вкладке'));
    request.onsuccess = () => {
      const db = request.result;
      if (connection !== pending) {
        db.close(); // Открытие завершилось уже после onblocked.
        return;
      }
      db.onversionchange = db.onclose = () => {
        db.close();
        connection = undefined;
      };
      resolve(db);
    };
  });
  connection = pending;
  pending.catch(() => {
    connection = undefined;
  });
  return pending;
}

// Все операции идут через одно соединение с общей областью транзакций.
// IndexedDB упорядочивает чтения относительно записей, включая удаление.
async function transaction<T>(mode: IDBTransactionMode, run: (tx: IDBTransaction) => T): Promise<T> {
  const db = await openAlbum();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(['covers', 'strokes'], mode);
    tx.onabort = () => reject(tx.error ?? new Error('Операция с альбомом отменена'));
    try {
      const result = run(tx);
      tx.oncomplete = () => resolve(result);
    } catch (error) {
      tx.abort(); // Даже при синхронной ошибке put обложка и рисунок остаются парой.
      reject(error);
    }
  });
}

export async function saveSketch(sketch: Sketch): Promise<void> {
  // Движок добавляет и отменяет штрихи в том же массиве, пока открывается база.
  const { strokes, ...cover } = sketch;
  const snapshot = strokes.slice();
  await transaction('readwrite', (tx) => {
    tx.objectStore('covers').put(cover);
    tx.objectStore('strokes').put(snapshot, cover.id);
  });
}

export function removeSketch(id: string): Promise<void> {
  return transaction('readwrite', (tx) => {
    tx.objectStore('covers').delete(id);
    tx.objectStore('strokes').delete(id);
  });
}

function validDimension(n: number): boolean {
  return Number.isInteger(n) && n > 0 && n <= 4096;
}

function validCover(cover: SketchCover): boolean {
  return (
    !!cover &&
    typeof cover.id === 'string' && cover.id.length > 0 &&
    Number.isFinite(cover.updatedAt) && Number.isFinite(new Date(cover.updatedAt).getTime()) &&
    validDimension(cover.width) && validDimension(cover.height) &&
    typeof cover.thumbnail === 'string' &&
    /^data:image\/(png|jpeg|webp);base64,/.test(cover.thumbnail)
  );
}

function validPoint(point: Point): boolean {
  return (
    !!point &&
    Number.isFinite(point.x) && Number.isFinite(point.y) &&
    (point.w === undefined || (Number.isFinite(point.w) && point.w >= 0))
  );
}

function validStroke(stroke: StrokeData): boolean {
  return (
    !!stroke &&
    ['brush', 'eraser', 'fill', 'stamp'].includes(stroke.tool) &&
    typeof stroke.color === 'string' &&
    Number.isFinite(stroke.size) && stroke.size >= 0 &&
    (stroke.stamp === undefined || typeof stroke.stamp === 'string') &&
    Array.isArray(stroke.points) && stroke.points.length > 0 && stroke.points.every(validPoint)
  );
}

export async function listSketches(): Promise<SketchCover[]> {
  const request = await transaction('readonly', (tx) => tx.objectStore('covers').getAll());
  const covers: SketchCover[] = request.result;
  return covers.filter(validCover).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function loadSketch(id: string): Promise<Sketch | undefined> {
  const requests = await transaction('readonly', (tx) => ({
    cover: tx.objectStore('covers').get(id),
    strokes: tx.objectStore('strokes').get(id),
  }));
  const cover: SketchCover | undefined = requests.cover.result;
  const strokes: StrokeData[] | undefined = requests.strokes.result;
  if (cover === undefined && strokes === undefined) return undefined;
  if (
    !cover || !validCover(cover) || cover.id !== id ||
    !Array.isArray(strokes) || !strokes.every(validStroke)
  ) {
    throw new Error('Не удалось прочитать рисунок');
  }
  return { ...cover, strokes };
}
