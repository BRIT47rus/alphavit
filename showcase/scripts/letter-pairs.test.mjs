import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const source = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const storageKey = 'bukwosha_letter_pairs_v1';
const slugs = ['b-i-d', 'p-i-t', 'sh-i-shch', 'e-i-yo', 'i-i-y', 'z-i-v'];

function open(t, slug = '', stored = {}, blocked = false) {
  const page = slug ? 'trenazhor-' + slug : 'otchet';
  const html = source('pages/' + page + '.html');
  const {window} = new JSDOM(html, {url: 'https://bukwosha.ru/' + page + '/', runScripts: 'outside-only'});
  t.after(() => window.close());
  const {document, localStorage} = window;
  const $ = selector => document.querySelector(selector);
  for (const [k,v] of Object.entries(stored)) localStorage.setItem(k,v);
  if (blocked) Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  const pending = [];
  const voice = [];
  window.Audio = class {
    constructor(url) { this.url = url; }
    play() { voice.push(this.url); this.onended(); }
    pause() {}
  };
  window.setTimeout = (fn, delay) => { if (delay === 600) pending.push(fn); };
  window.eval(source('scripts/letter-pairs.js'));
  if (slug) window.eval(source('scripts/trenazhor-bukvy.js'));
  assert.equal(voice.length, 0);
  function play(button, size, wrong) {
    const words = [];
    assert.equal($(button).hidden, false);
    $(button).click();
    for (let i=0; i<size; i++) {
      const word = $('[data-trainer-word]').textContent;
      words.push(word);
      assert.equal($('[data-trainer-counter]').textContent, (i+1) + ' из ' + size);
      const chooseWrong = wrong?.(word, i) || false;
      const choice = [...document.querySelectorAll('[data-trainer-choice]')]
        .find(el => (el.dataset.trainerChoice !== word[0]) === chooseWrong);
      choice.click();
      choice.click();
      assert.equal(pending.length, 1, 'двойное нажатие даёт один ответ');
      pending.shift()();
    }
    assert.equal($('[data-trainer-result]').hidden, false);
    assert.equal(new Set(words).size, size);
    assert.equal(new Set(words.map(word => word[0])).size, 2);
    assert.ok(!words.includes('Йорж'));
    return words;
  }
  return { $, window, localStorage, play, api:window.BukwoshaLetterPairs };
}

const start = '[data-trainer-start]';
const more = '[data-trainer-restart]';
const again = '[data-trainer-result] [data-trainer-repeat]';
const quick = '[data-trainer-intro] [data-trainer-repeat]';

test('Один промах, даже в нескольких раундах, не даёт рекомендации. Прерванный раунд не меняет счёт', t => {
  const {play, $, localStorage, api} = open(t, 'b-i-d');
  play(start, 7, (_, i) => i === 1);
  play(more, 7, (_, i) => i === 2);
  assert.equal($(again).hidden, true);
  assert.equal(api.read('б-д').score, 6);
  const old = localStorage.getItem(storageKey);
  $(more).click();
  $('[data-trainer-choice]').click();
  assert.equal(localStorage.getItem(storageKey), old);
});

for (const slug of slugs) {
  test(slug + ' · 7 слов → рекомендация из отчёта → 3 слова → сравнение результатов', t => {
    const trainer = open(t, slug, {bukwosha_family: '2'});
    const pair = trainer.$('[data-pair]').dataset.pair;
    const letter = pair[2].toUpperCase();
    let remaining = 2;
    trainer.play(start, 7, word => word[0] === letter && remaining-- > 0);
    assert.equal(trainer.$(again).hidden, false);
    assert.equal(trainer.$('[data-trainer-result] a').getAttribute('href'), '/otchet/#letter-pairs');
    const stored = {...trainer.localStorage};
    assert.deepEqual(Object.keys(stored).sort(), ['bukwosha_family', storageKey + '_2']);
    assert.deepEqual(JSON.parse(stored[storageKey + '_2']), {[pair]:{size:7,score:5,focus:1}});
    const report = open(t, '', stored);
    assert.match(report.$('[data-pair-results]').textContent, /Стоит повторить/);
    assert.equal(report.$('[data-pair-results] a').getAttribute('href'), '/trenazhor-' + slug + '/#repeat');
    const drill = open(t, slug, stored);
    const words = drill.play(quick, 3);
    assert.equal(words.filter(w => w[0] === letter).length, 2);
    assert.equal(drill.$(again).hidden, true);
    const after = open(t, '', {...drill.localStorage});
    assert.match(after.$('[data-pair-results]').textContent, /Уже увереннее.*Было 5 из 7. Теперь 3 из 3/);
    assert.doesNotMatch(after.$('[data-pair-results]').textContent, /Стоит повторить/);
    drill.play(more, 7);
  });
}

test('Смешанные результаты сохраняют рекомендацию до чистого раунда, пары и профили независимы', t => {
  const {api, localStorage} = open(t, 'p-i-t', {bukwosha_family:'1'});
  api.finish('п-т', 7, [2,0]);
  api.finish('з-в', 7, [1,0]);
  assert.equal(api.finish('п-т', 3, [0,1]).result.focus, 0);
  assert.equal(api.read('з-в').focus, undefined);
  const old = localStorage.getItem(storageKey + '_1');
  localStorage.setItem('bukwosha_family','2');
  assert.equal(api.finish('п-т', 3, [0,0]), null);
  assert.equal(localStorage.getItem(storageKey + '_1'), old);
  assert.equal(localStorage.getItem(storageKey + '_2'), null);
  const report = open(t, '', {...localStorage});
  assert.equal(report.$('[data-pair-results]').hidden, true);
  assert.equal(report.$('[data-pair-more]').open, true);
  assert.equal(report.$('[data-pair-more]').querySelectorAll('a').length, 6);
});

test('Испорченные данные и блокировка хранилища не мешают повторению', t => {
  const damaged = open(t, '', {[storageKey]: '{"б-д":{"size":7,"score":15},"x":{"size":7,"score":0}}'});
  assert.equal(damaged.$('[data-pair-results]').hidden, true);
  const trainer = open(t, 'e-i-yo', {}, true);
  trainer.play(start, 7, () => true);
  assert.match(trainer.$('[data-trainer-score]').textContent, /не смог сохранить/);
  trainer.play(again, 3);
  assert.equal(trainer.$(again).hidden, true);
});
