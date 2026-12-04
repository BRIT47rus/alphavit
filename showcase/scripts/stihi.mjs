/* Стихи и загадки по буквам из страницы «Стихи и загадки для букв»
 * (src/pages/poleznoe/stihi-dlya-bukv.html) - общий источник правды для
 * генераторов «Раскраски» и «Распечатай и играй». Нет данных по букве -
 * вызывающий код решает сам (раскраски падают, прописи/лабиринты - нет). */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const POEMS_FILE = fileURLToPath(new URL('../src/pages/poleznoe/stihi-dlya-bukv.html', import.meta.url));

export const readPoems = () => {
  const html = fs.readFileSync(POEMS_FILE, 'utf8');
  const map = new Map();
  for (const block of html.split('<details class="letter-item"').slice(1)) {
    const letter = (block.match(/letter-item__letter"[^>]*>([^<]+)</) || [])[1];
    const verse = (block.match(/data-panel="verse">([\s\S]*?)<\/div>/) || [])[1];
    const riddle = (block.match(/data-panel="riddle">([\s\S]*?)<\/div>/) || [])[1];
    if (!letter || !verse || !riddle) continue;
    const poems = [...verse.matchAll(/<p class="poem">([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    const riddleText = (riddle.match(/<p class="poem">([\s\S]*?)<\/p>/) || [])[1];
    const answer = (riddle.match(/riddle-answer__text">([^<]+)</) || [])[1];
    map.set(letter.trim(), { poems, riddle: riddleText, answer });
  }
  return map;
};
