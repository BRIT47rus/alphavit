import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { withButtonIcons } from './button-icons.mjs';
import { alphabet, wordPuzzle } from './letter-puzzles.mjs';
import { LETTER_NOTES } from '../src/data/letterNotes.mjs';
import { PROPISI } from '../src/data/pechat.mjs';

const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');

test('Язык страницы не зависит от часового пояса, при смене языка остаются метки кампании', t => {
  for (const [page, target] of [['/', '/en/'], ['/en/', '/']]) {
    const source = read('pages' + page + 'index.html');
    assert.doesNotMatch(source, /location\.replace|resolvedOptions\(\)\.timeZone/);
    const url = 'https://bukwosha.ru' + page + '?utm_source=мир&utm_campaign=а%20б&yclid=42&token=secret&lesson=1#games';
    const {window} = new JSDOM(read('partials/pwa.html') + '<a href="' + target + '" data-lang-choice></a>'.repeat(2), {url, runScripts: 'outside-only'});
    t.after(() => window.close());
    window.matchMedia = () => ({matches: false, addEventListener() {}});
    window.eval(read('scripts/main.js'));
    for (const a of window.document.querySelectorAll('a')) {
      const switched = new URL(a.href);
      assert.equal(switched.pathname, target);
      assert.equal(switched.hash, '#games');
      assert.deepEqual(Object.fromEntries(switched.searchParams), {utm_source:'мир', utm_campaign:'а б', yclid:'42'});
    }
  }
});

test('Оба футера ведут на канал RUTUBE, а поиск сохраняет доступное имя', () => {
  for (const locale of ['', '.en']) {
    const body = withButtonIcons(read('partials/header' + locale + '.html') + read('partials/footer' + locale + '.html'));
    const doc = JSDOM.fragment(body);
    const links = doc.querySelectorAll('footer a[href="https://rutube.ru/channel/33399876/"]');
    assert.equal(links.length, 1);
    assert.match(links[0].textContent, /RUTUBE/);
    assert(links[0].relList.contains('noopener') && links[0].relList.contains('noreferrer'));
    assert(links[0].querySelector('svg[aria-hidden=true]'));
    assert.equal(doc.querySelectorAll('.site-search button[aria-label] svg[aria-hidden=true]').length, 2);
    assert.equal(doc.querySelectorAll('iframe, script[src*="rutube"]').length, 0);
  }
});

test('Все 33 буквы идут по алфавиту, в каждой загадке пропущена ровно одна нужная буква', () => {
  assert.equal(alphabet.length, 33);
  assert.equal(alphabet.slice(26).join(''), 'ЩЪЫЬЭЮЯ');
  assert.deepEqual(new Set(alphabet), new Set(PROPISI.map(p => p.letter)));
  const words = new Set();
  for (const letter of alphabet) {
    const puzzle = JSDOM.fragment(wordPuzzle(letter));
    const gap = puzzle.querySelector('.word-puzzle__gap');
    gap.textContent = letter;
    const word = puzzle.querySelector('.word-puzzle__word').textContent;
    assert.equal(word, puzzle.querySelector('details .word-puzzle__word').textContent);
    assert.equal(puzzle.querySelector('mark').textContent, letter);
    assert(LETTER_NOTES[letter].words.every(w => w.includes(letter)));
    words.add(word);
  }
  assert.equal(words.size, 33);
});
