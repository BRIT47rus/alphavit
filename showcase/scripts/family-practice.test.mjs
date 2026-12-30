import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';

import { PERVYE_BUKVY } from '../src/data/pervye-bukvy.mjs';
import { PAROLI } from '../src/data/paroli.mjs';
import { pervyeBukvyPages } from './pervye-bukvy-pages.mjs';
import { paroliPages } from './paroli-pages.mjs';
import { kruzhochkiPages } from './kruzhochki-pages.mjs';
import { tverdyeMyagkiePages } from './tverdye-myagkie-pages.mjs';
import { volshebnayaMozaikaPages } from './volshebnaya-mozaika-pages.mjs';
import { MINI_TEXTS, tekstyPages } from './teksty-pages.mjs';
import { skazkiPages } from './skazki-pages.mjs';

const site = 'https://bukwosha.ru';
const read = page => JSDOM.fragment(page.html);
const pageAt = (generate, path) => read(generate(site).find(p => p.url === path));

test('разборы используют картинки и ответ первой строки каждого выпуска', () => {
  const followUps = new Set();
  for (const [data, generate] of [[PERVYE_BUKVY, pervyeBukvyPages], [PAROLI, paroliPages]]) {
    const pages = generate(site);
    for (const sheet of data) {
      const doc = read(pages.find(p => p.url.endsWith('/' + sheet.slug + '/')));
      const first = sheet.items[0];
      const parts = [...doc.querySelectorAll('.password-parts span')];
      const clues = first.clues || [first.a, first.b];
      assert.deepEqual(parts.map(p => p.textContent.replaceAll('·', '').toLowerCase()), clues.map(w => w.w.toLowerCase()));
      assert.equal(parts.map(p => p.querySelector('mark').textContent).join(''), first.answer);
      assert.equal(doc.querySelector('details:not([open]) .password-sum b').textContent, first.answer);
      followUps.add(doc.querySelector('[aria-labelledby="how"] details + details p').textContent);
    }
  }
  assert.equal(followUps.size, PERVYE_BUKVY.length + PAROLI.length);
});

test('слова для прослушивания распределены по позиции звука и снабжены записями', () => {
  const pages = kruzhochkiPages(site);
  for (const [slug, letter] of [['s', 'с'], ['l', 'л'], ['r', 'р']]) {
    const doc = read(pages.find(p => p.url.endsWith('/zvuk-' + slug + '/')));
    const buttons = [...doc.querySelectorAll('[data-kz-listen]')];
    const words = buttons.map(b => b.getAttribute('aria-label').split('«')[1].split('»')[0]);
    assert.equal(new Set(words).size, 4);
    for (const btn of buttons) {
      const image = btn.querySelector('img').getAttribute('src').split('/').pop();
      assert.equal(btn.dataset.audio, '/audio/words/' + image.replace('.webp', '.mp3'));
    }
    const answer = doc.querySelector('.kz-listen + details p').textContent.toLowerCase();
    const pairs = [true, false].map(first => words.filter(w => w.startsWith(letter) === first));
    assert.deepEqual(pairs.map(p => p.length), [2, 2]);
    assert.equal(answer, `в начале — ${pairs[0].join(', ')}. в середине — ${pairs[1].join(', ')}.`);
  }
});

test('подсказки к начальному звуку совпадают с ответами игры', () => {
  for (const page of tverdyeMyagkiePages(site)) {
    assert.doesNotMatch(page.html, /после А, О, У, Ы, Э/i);
    if (!page.url.endsWith('/pary-p-i-b/') && !page.url.endsWith('/pary-r-i-k/')) continue;
    const doc = read(page);
    const feedback = doc.querySelector('[aria-labelledby="how"] details').textContent;
    for (const key of ['T', 'M']) {
      const cards = [...doc.querySelectorAll(`[data-tm-card][data-answer="${key}"]`)];
      assert.equal(cards.length, 3);
      assert.ok(feedback.includes(cards.map(c => c.dataset.prompt.toLowerCase()).join(', ')));
    }
  }
});

test('фрагмент шляпки показывает те же буквы и цвета, что и игровое поле', () => {
  const doc = pageAt(volshebnayaMozaikaPages, '/pechat/volshebnaya-mozaika/gribok/');
  const grid = [...doc.querySelectorAll('[data-mz-cell]')];
  const cells = [...doc.querySelectorAll('.mz-fragment .mz-mini__cell')];
  assert.equal(cells.length, 15);
  cells.forEach((cell, i) => {
    const target = grid[(3 + Math.floor(i / 5)) * 15 + 5 + i % 5];
    assert.equal(cell.textContent, target.dataset.letter.toUpperCase());
    assert.equal(cell.dataset.color, target.dataset.color || 'blank');
  });
});

test('восемь рассказов можно перечитать без разметки, обсуждение сказки отделено от текста', () => {
  const doc = pageAt(tekstyPages, '/poleznoe/teksty-dlya-chteniya-po-slogam/');
  const stories = [...doc.querySelectorAll('.tx-story')];
  assert.deepEqual(stories.map(s => s.querySelector('details p').textContent),
    [...MINI_TEXTS.first, ...MINI_TEXTS.stories].map(t => t.lines.join(' ')));
  for (const story of stories) assert.match(story.querySelector('p + p').textContent, /\?/);
  const tale = pageAt(skazkiPages, '/skazki/zarubezh/stoykiy-olovyannyy-soldatik/');
  assert.equal(tale.querySelectorAll('[aria-labelledby="talk"] details').length, 4);
  assert.equal(tale.querySelector('.tale-text #talk'), null);
});
