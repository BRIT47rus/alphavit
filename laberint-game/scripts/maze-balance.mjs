// Node 24. Воспроизводимые замеры основных лабиринтов без браузера.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { LEVELS } = require('../src/data/levels.ts');
const { buildLevel, isOpen, longestReturn } = require('../src/utils/mazeEngine.ts');

const screens = [
  ['Компьютер', {}],
  ['Телефон вертикально', { portrait: true }],
  ['Телефон горизонтально', { phoneWide: true }],
];
const summary = [];
const range = values => Math.min(...values) + '–' + Math.max(...values);
for (const [screen, view] of screens) {
  for (const difficulty of ['easy', 'medium']) {
    const results = LEVELS.map(({ number, letter, word }) => {
      const maze = buildLevel(letter, word, { ...view, difficulty });
      const forks = maze.path.filter(cell =>
        ['up', 'right', 'down', 'left'].filter(d => isOpen(maze, cell, d)).length >= 3);
      return {
        Уровень: number,
        Слово: word,
        Шаги: maze.path.length - 1,
        Развилки: forks.length,
        Возврат: longestReturn(maze, maze.path),
      };
    });
    const mode = difficulty === 'easy' ? 'Лёгкая' : 'Средняя';
    if (process.argv.includes('--words')) {
      console.log(screen, mode);
      console.table(results);
    }
    summary.push({
      Экран: screen,
      Сложность: mode,
      Шаги: range(results.map(r => r.Шаги)),
      Развилки: range(results.map(r => r.Развилки)),
      Возврат: range(results.map(r => r.Возврат)),
    });
  }
}
console.table(summary);
