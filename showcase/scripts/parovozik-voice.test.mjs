import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {JSDOM} from 'jsdom';

const source = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const retry = '/audio/frazy/ne-tot-vagon-popytay-eshchyo.mp3';

function openTrain(t) {
  const {window} = new JSDOM(source('pages/parovozik-zvukov.html'), {runScripts:'outside-only'});
  t.after(() => window.close());
  const played = [], timers = [];
  window.setTimeout = fn => timers.push(fn);
  window.matchMedia = () => ({matches:true});
  window.Audio = class {
    constructor(src) { this.src = src; }
    play() { played.push({src:this.src, end:this.onended, error:this.onerror}); }
    pause() {}
  };
  window.eval(source('scripts/parovozik-zvukov.js'));
  const control = key => window.document.querySelector('[data-pz-' + key + ']');
  const flush = () => timers.splice(0).forEach(fn => fn());
  assert.equal(played.length, 0);
  control('start').click();
  const sound = played[0].src;
  assert.match(sound, /^\/audio\/zvuki\//);
  function choose(right) {
    const word = control('word-text').textContent;
    const letter = control('sound-letter').textContent;
    const position = word.startsWith(letter) ? 1 : word.endsWith(letter) ? 3 : 2;
    control('cargo').dispatchEvent(new window.KeyboardEvent('keydown', {key:'Enter'}));
    window.document.querySelector('[data-pos="' + (right ? position : position % 3 + 1) + '"]').click();
    return played.at(-1);
  }
  return {window, control, choose, played, sound, flush};
}

test('Сначала вопрос и две попытки, затем звук после последнего слова подсказки', t => {
  const {played, choose, sound, flush, control} = openTrain(t);
  played.at(-1).end(); flush();
  assert.match(played.at(-1).src, /^\/audio\/words\//);
  played.at(-1).end(); flush();
  assert.equal(played.at(-1).src, '/audio/frazy/gde-spryatalsya-zvuk.mp3');
  choose(false).end(); flush();
  assert.equal(played.at(-1).src, retry);
  const second = choose(false);
  flush();
  assert.equal(played.at(-1).src, retry);
  second.end();
  assert.equal(played.at(-1).src, sound);
  const count = played.length;
  second.end();
  assert.equal(played.length, count);
  choose(true).end(); flush();
  assert.match(played.at(-1).src, /^\/audio\/words\//);
  control('next').click();
  assert.match(played.at(-1).src, /^\/audio\/zvuki\//);
});

for (const action of ['repeat', 'hide', 'correct', 'error']) {
  test('Нет запоздалой подсказки после ' + action, t => {
    const {window, played, choose, control, flush} = openTrain(t);
    choose(false).end();
    const pending = choose(false);
    if (action === 'repeat') control('repeat').click();
    if (action === 'hide') window.document.dispatchEvent(new window.Event('visibilitychange'));
    if (action === 'correct') choose(true);
    const count = played.length;
    if (action === 'error') pending.error();
    pending.end(); flush();
    assert.equal(played.length, count);
  });
}
