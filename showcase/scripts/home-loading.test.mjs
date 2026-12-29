import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const home = read('pages/index.html');
const main = read('scripts/main.js');

function galleries(t) {
  const dom = new JSDOM(home + '<aside id="pwa"></aside>', { runScripts: 'outside-only', url: 'https://bukwosha.ru/' });
  t.after(() => dom.window.close());
  dom.window.matchMedia = () => ({ matches: false });
  const sliders = [...dom.window.document.querySelectorAll('[data-lazy-sliders] .slider')];
  assert.ok(sliders.length > 1);
  return { window: dom.window, sliders };
}

test('Галереи не измеряют все слайды при старте и открываются по одной при прокрутке или фокусе', t => {
  const { window, sliders } = galleries(t);
  let notify;
  const observed = new Set();
  window.IntersectionObserver = class {
    constructor(callback) { notify = callback; }
    observe(el) { observed.add(el); }
    unobserve(el) { observed.delete(el); }
  };
  let reads = 0;
  for (const img of window.document.querySelectorAll('.slider__track img')) {
    assert.equal(img.getAttribute('loading'), 'lazy');
    Object.defineProperty(img, 'offsetLeft', { get() { reads++; return 0; } });
  }
  window.eval(main);
  assert.equal(reads, 0);
  assert.equal(observed.size, sliders.length);
  const [first, second] = sliders;
  notify([{ target: first, isIntersecting: true }, { target: second, isIntersecting: false }]);
  assert.ok(first.classList.contains('is-near'));
  assert.ok(!second.classList.contains('is-near'));
  second.querySelector('.slider__btn--next').focus();
  assert.ok(second.classList.contains('is-near'));
  assert.equal(observed.size, sliders.length - 2);
});

test('Без IntersectionObserver все галереи доступны сразу', t => {
  const { window, sliders } = galleries(t);
  delete window.IntersectionObserver;
  window.eval(main);
  assert.ok(sliders.every(s => s.classList.contains('is-near')));
});
