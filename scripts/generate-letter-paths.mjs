// Генератор словаря SVG-путей заглавных букв русского алфавита (33 штуки).
//
// Зачем: LivingAlphabetLetter клипит анимацию по контуру буквы. Шрифтового
// ассета в проекте нет (Skia-текст/MakeFromText требует шрифт), поэтому пути
// глифов вынесены в статичный словарь src/constants/alphabetLetterPaths.ts -
// рантайм не зависит ни от шрифтов браузера, ни от шрифтового файла.
//
// Донор: Nunito Bold (округлый детский шрифт) из @expo-google-fonts/nunito,
// лицензия SIL OFL 1.1 - пути глифов свободно используются в приложении.
// Сам файл шрифта в проект НЕ входит и не коммитится.
//
// Запуск (регенерация, например при смене шрифта-донора):
//   npm.cmd install --no-save --no-package-lock @expo-google-fonts/nunito opentype.js
//   node scripts/generate-letter-paths.mjs
//
// Нормализация: общий масштаб для всех 33 глифов (сохраняет пропорции букв),
// каждый путь перенесён так, что начинается в (0,0); в данных - ширина/высота
// глифа для центрирования в компоненте.

import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';
const ALPHABET = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ё', 'Ж', 'З', 'И', 'Й', 'К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т', 'У', 'Ф', 'Х', 'Ц', 'Ч', 'Ш', 'Щ', 'Ъ', 'Ы', 'Ь', 'Э', 'Ю', 'Я'];

const candidates = [
  'node_modules/@expo-google-fonts/nunito/700Bold/Nunito_700Bold.ttf',
  'node_modules/@expo-google-fonts/nunito/400Regular/Nunito_400Regular.ttf',
];
const fontPath = candidates.find((p) => existsSync(p));
if (!fontPath) {
  console.error('Не найден TTF Nunito. Установите: npm.cmd install --no-save --no-package-lock @expo-google-fonts/nunito opentype.js');
  process.exit(1);
}
const fontFile = readFileSync(fontPath);
const font = opentype.parse(fontFile.buffer.slice(fontFile.byteOffset, fontFile.byteOffset + fontFile.byteLength));

// Базис: глифы при fontSize 1000, baseline на y=0 (Y растёт вниз, как в SVG).
const BASE = 1000;

/**
 * Собираю d-строку сам из commands, а НЕ toPathData: toPathData opentype.js
 * склеивает соседние числа («62.7» + «0» -> «62.70») и SVG-парсер Skia
 * читает это как одно число - путь становится невалидным
 * (MakeFromSVGString -> null, буква не рисуется).
 */
const r1 = (n) => Math.round(n * 10) / 10;
function commandsToD(cmds) {
  let d = '';
  for (const c of cmds) {
    if (c.type === 'M') d += `M${r1(c.x)} ${r1(c.y)}`;
    else if (c.type === 'L') d += `L${r1(c.x)} ${r1(c.y)}`;
    else if (c.type === 'Q') d += `Q${r1(c.x1)} ${r1(c.y1)} ${r1(c.x)} ${r1(c.y)}`;
    else if (c.type === 'C') d += `C${r1(c.x1)} ${r1(c.y1)} ${r1(c.x2)} ${r1(c.y2)} ${r1(c.x)} ${r1(c.y)}`;
    else if (c.type === 'Z') d += 'Z';
  }
  return d;
}

const basePaths = new Map();
const baseBoxes = new Map();
for (const letter of ALPHABET) {
  const p = font.getPath(letter, 0, 0, BASE);
  const b = p.getBoundingBox();
  if (!Number.isFinite(b.x1) || !Number.isFinite(b.y1)) {
    console.error(`Пустой глиф: ${letter}`);
    process.exit(1);
  }
  basePaths.set(letter, p);
  baseBoxes.set(letter, b);
}

// Общий вертикальный размах всех глифов (бревис Й/Ё сверху, хвост Ц/Щ/Д снизу).
let globalMinY = Infinity;
let globalMaxY = -Infinity;
for (const b of baseBoxes.values()) {
  globalMinY = Math.min(globalMinY, b.y1);
  globalMaxY = Math.max(globalMaxY, b.y2);
}
// Единый масштаб: общая высота алфавита -> BASE единиц.
const scale = BASE / (globalMaxY - globalMinY);
const fontSize = Math.round(BASE * scale);

const entries = ALPHABET.map((letter) => {
  const b = baseBoxes.get(letter);
  // Сдвиг: левый край и верх глифа -> (0, 0).
  const dx = -b.x1 * scale;
  const dy = -b.y1 * scale;
  const p = font.getPath(letter, dx, dy, fontSize);
  const d = commandsToD(p.commands);
  const w = +((b.x2 - b.x1) * scale).toFixed(1);
  const h = +((b.y2 - b.y1) * scale).toFixed(1);
  return `  '${letter}': { d: '${d}', w: ${w}, h: ${h} },`;
});

const year = new Date().getFullYear();
const out = `/**
 * SVG-пути заглавных букв русского алфавита (33 глифа) для Skia-масок
 * LivingAlphabetLetter (анимация внутри силуэта буквы).
 *
 * СГЕНЕРИРОВАНО скриптом scripts/generate-letter-paths.mjs - не править руками.
 * Донор: Nunito Bold (@expo-google-fonts/nunito, лицензия SIL OFL 1.1).
 * Единый масштаб для всех букв (пропорции шрифта сохранены); каждый путь
 * начинается в (0,0) - в компоненте центрируется по w/h и масштабируется
 * под размер клетки.
 *
 * Регенерация: npm.cmd install --no-save --no-package-lock @expo-google-fonts/nunito opentype.js
 * затем node scripts/generate-letter-paths.mjs (обновлено ${year}).
 */

export type LetterPathEntry = {
  /** SVG-путь глифа, координаты от (0,0). */
  d: string;
  /** Ширина глифа в координатах пути. */
  w: number;
  /** Высота глифа в координатах пути. */
  h: number;
};

export const ALPHABET_LETTER_PATHS: Readonly<Record<string, LetterPathEntry>> = {
${entries.join('\n')}
};
`;

const dest = path.resolve('src/constants/alphabetLetterPaths.ts');
mkdirSync(path.dirname(dest), { recursive: true });
writeFileSync(dest, out, 'utf8');
console.log(`Готово: ${dest} (${ALPHABET.length} букв, общий масштаб ${scale.toFixed(3)}, fontSize ${fontSize})`);
