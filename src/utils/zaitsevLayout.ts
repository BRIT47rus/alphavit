/**
 * Раскладка экрана «Кубики Зайцева» (zaitsev-cubes.tsx).
 *
 * Чистая математика, без React: подбор размеров карточки/слотов/кубиков под
 * доступную область. Вынесена из экрана, чтобы сборка экрана читалась —
 * логика раскладки не менялась ни символьно (см. историю zaitsev-cubes.tsx).
 *
 * Измеряемый элемент (host-инстанс RN View умеет measureInWindow) — общий для
 * drag/полёта кубиков тип; экран хранит хосты кубиков в Record<number, Measurable>.
 */
import type { Responsive } from './responsive';

/** Измеряемый элемент (host-инстанс RN View умеет measureInWindow) */
export type Measurable = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };

// ─── Раскладка ────────────────────────────────────────────
export type ZaitsevLayout = {
  cubeSize: number; // сторона передней грани кубика
  depth: number; // «глубина» кубика (верхняя/правая грань)
  slotSize: number; // сторона слота
  slotStride: number; // шаг слотов (slotSize + gap)
  imageSize: number; // картинка на карточке
  textH: number; // высота строки слова на карточке
  gap: number;
  trayRows: number; // рядов в лотке (1–3, по ширине экрана)
  trayPad: number; // paddingVertical лотка (запас на тень «приземления»)
};

/**
 * Раскладка экрана: подбор cubeSize вниз от базового, пока карточка + слоты +
 * лоток (в 1–3 ряда) не влезут в availH. Рядов в лотке столько, сколько
 * кубиков влезает в ширину: «лишние» кубики уходят во второй/третий ряд,
 * а не в обрезку — на SE landscape (568×320) 11 кубиков встают в 2 ряда
 * по 6+5, на планшете — 3 ряда по 4. Модель точная: учитывает паддинг
 * карточки (16) + рамку (до 6) + отступ строки слова (4) = cardExtra, и
 * paddingVertical лотка. Картинка добирает остаток, но не ниже 44.
 * Ширина ограничивает кубики (perRowFit, хост кубика на depth шире грани)
 * и слоты отдельно.
 *
 * Проверено симуляцией на SE landscape (568×320), 667×375, 844×390,
 * 915×412, планшете (1024×768 и 768×1024) и вебе — худший раунд
 * (3 склада + 8 дистракторов = 11 кубиков) влезает без скролла.
 */
export function computeLayout(
  availW: number,
  availH: number,
  nSlots: number,
  nCubes: number,
  r: Responsive,
): ZaitsevLayout {
  const gap = r.s(8);
  const trayPad = r.s(8); // paddingVertical лотка — с запасом на тень под кубиком
  // 12+ кубиков (запас на слова из 4 слогов) — мельче база, иначе ряды не влезают
  const cubeBase = r.s(
    nCubes >= 12
      ? r.isSmall ? 48 : r.isTablet ? 76 : 64
      : r.isSmall ? 56 : r.isTablet ? 84 : 72,
  );
  const imageBase = r.s(r.isSmall ? 90 : r.isTablet ? 160 : 120);
  const textH = r.s(r.isSmall ? 28 : 40); // строка слова + эмодзи на карточке
  const imageMin = 44;
  // Разумный минимум картинки: на планшете жадный подбор крупного кубика
  // иначе зажимает картинку карточки до 47 px. Если с таким минимумом не
  // влезает ни один размер — финальный кламп вернёт imageMin (как раньше).
  const imgFloor = Math.max(imageMin, Math.round(imageBase * 0.5));
  const cardExtra = 26; // паддинг карточки 16 + золотая рамка 6 + отступ слова 4

  let cubeSize = 44;
  let slotSize = 44;
  let imageSize = imageMin;
  let trayRows = 1;
  // Шаг 1: перебор сверху вниз; значения каждой итерации запоминаем — если
  // ни один размер не влез, fallback = последняя попытка (size 44), а не
  // «1 ряд», который может быть шире экрана.
  for (let size = cubeBase; size >= 44; size -= 4) {
    const d = Math.round(size * 0.16);
    const slot = Math.max(44, Math.min(Math.round(size * 0.86), r.s(68)));
    // Сколько кубиков влезает в один ряд по ширине (хост = size + depth)
    const perRowFit = Math.max(1, Math.floor((availW + gap) / (size + d + gap)));
    const rows = Math.min(3, Math.max(1, Math.ceil(nCubes / perRowFit)));
    const band = rows * (size + d) + (rows - 1) * gap;
    const trayH = band + 2 * trayPad;
    const img = Math.max(imgFloor, Math.min(imageBase, availH - slot - trayH - textH - cardExtra));
    const cardH = img + textH + cardExtra;
    cubeSize = size;
    slotSize = slot;
    trayRows = rows;
    imageSize = img;
    if (cardH + slot + trayH <= availH) break;
  }
  // Шаг 2: ширина — слоты в строку (кубики клампятся в шаге 3 под свой perRow).
  // Слот не ниже 44 — тап-минимум для ребёнка (и slotsRow minHeight: 44).
  const maxByWidthSlots = Math.floor((availW - (nSlots - 1) * gap) / nSlots);
  slotSize = Math.max(44, Math.min(slotSize, maxByWidthSlots));
  // Шаг 3: подгонка под финальные размеры — перебираем «ряды ↓ × кубик ↓»,
  // пока карточка + слоты + лоток не влезут в availH. На обычных экранах
  // первая же итерация совпадает с шагом 1 и завершается сразу.
  let fitted = false;
  const rows0 = Math.min(3, Math.max(1, Math.ceil(nCubes / Math.max(1, Math.floor((availW + gap) / (cubeSize + Math.round(cubeSize * 0.16) + gap))))));
  for (let rows = rows0; rows >= 1 && !fitted; rows--) {
    for (let size = cubeSize; size >= 40 && !fitted; size -= 4) {
      const perRow = Math.max(1, Math.ceil(nCubes / rows));
      const maxByWidthCubes = Math.floor(((availW - (perRow - 1) * gap) / perRow) / 1.16);
      const s2 = Math.max(40, Math.min(size, maxByWidthCubes));
      const d2 = Math.round(s2 * 0.16);
      const slot2 = Math.max(44, Math.min(slotSize, Math.round(s2 * 0.9)));
      const band = rows * (s2 + d2) + (rows - 1) * gap;
      const img = Math.max(imageMin, Math.min(imageBase, availH - slot2 - (band + 2 * trayPad) - textH - cardExtra));
      const cardH = img + textH + cardExtra;
      if (cardH + slot2 + band + 2 * trayPad <= availH) {
        cubeSize = s2;
        slotSize = slot2;
        trayRows = rows;
        imageSize = img;
        fitted = true;
      }
    }
  }
  if (!fitted) {
    // Отступать больше некуда: минимальные кубики в 1 ряд, картинка — 44
    const d2 = Math.round(cubeSize * 0.16);
    trayRows = 1;
    imageSize = Math.max(imageMin, Math.min(imageBase, availH - slotSize - (cubeSize + d2 + 2 * trayPad) - textH - cardExtra));
  }
  const depth = Math.round(cubeSize * 0.16);
  return { cubeSize, depth, slotSize, slotStride: slotSize + gap, imageSize, textH, gap, trayRows, trayPad };
}
