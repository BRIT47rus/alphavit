import { SIZES } from './sharedStyles';

/**
 * Раскладка центральной зоны шапки змейки (волна «snake-header-overflow»,
 * 2026-11-18). Чистая функция - тестируется без рендера
 * (src/utils/snakeHeader.test.ts).
 *
 * Проблема, которую закрывает: в портрете телефона зоны «Назад»/правая
 * задавались `flex: 0` - на вебе это CSS-шорткат `flex: 0 1 0%`, зоны
 * схлопывались в нулевую ширину, центральная зона занимала всю строку,
 * и «живот» (эмодзи + слово + N/M) наезжал на кнопку «Назад» и правую
 * группу (замеры 2026-11-18: +32 px и +127 px на 320×568).
 *
 * Формула (ТЗ Q2/Q3/Q5, решения по умолчанию):
 * - centralWidth = ширина − 2·padding − «Назад» − правая группа − 2·gap(8);
 * - emojiSize   = max(20, min(cap, ⌊centralWidth·0.18⌋)), cap = 28 (телефон, ширина < 1024) / 36 (планшет/десктоп);
 * - fontSize    = clamp(12, ⌊centralWidth·0.05⌋, 22);
 * - showNM      = centralWidth ≥ 130 - на очень узких центральных зонах
 *   счётчик N/M скрывается (прогресс виден по буквам слова; a11y-метка
 *   «Собрано X из Y» переезжает на текст слова). 130 - ширина, при которой
 *   6-буквенное слово + эмодзи + счётчик ещё помещаются с запасом;
 * - letterSpacing = 1 на узких (fontSize 12), иначе 2 - разделять буквы
 *   без marginHorizontal (margin на вложенных Text на нативе ненадёжен).
 */

export type SnakeHeaderLayout = {
  /** Доступная ширина центральной зоны («живота»). */
  centralWidth: number;
  /** Размер эмодзи слова (fontSize глифа). */
  emojiSize: number;
  /** Размер букв слова. */
  fontSize: number;
  /** Разрядка между буквами слова. */
  letterSpacing: number;
  /** Показывать ли счётчик N/M рядом со словом. */
  showNM: boolean;
  /** Зазор между зонами шапки. */
  gap: number;
};

const NARROW_CENTRAL = 130;

export function computeSnakeHeaderLayout(
  width: number,
  backSize: number,
  rightGroupWidth: number,
  padding: number,
): SnakeHeaderLayout {
  const gap = SIZES.paddingSm;
  const inner = Math.max(0, width - 2 * padding);
  const centralWidth = Math.max(0, inner - backSize - rightGroupWidth - 2 * gap);
  const emojiCap = width < 1024 ? 28 : 36;
  const emojiSize = Math.max(20, Math.min(emojiCap, Math.floor(centralWidth * 0.18)));
  const fontSize = Math.max(12, Math.min(22, Math.floor(centralWidth * 0.05)));
  const showNM = centralWidth >= NARROW_CENTRAL;
  const letterSpacing = showNM ? 2 : 1;
  return { centralWidth, emojiSize, fontSize, letterSpacing, showNM, gap };
}
