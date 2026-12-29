import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';
import {bukvaPages} from './bukva-pages.mjs';
import {LETTERS} from '../src/data/propisi.mjs';

const origin = 'https://bukwosha.ru';
const pages = bukvaPages(origin);
const tracker = readFileSync(new URL('../src/pages/treker-bukv.html', import.meta.url), 'utf8');

test('У каждой из 33 букв есть ручная отметка и ссылка на одну коллекцию', () => {
  for (const {letter,slug} of LETTERS) {
    const {html} = pages.find(page => page.url === '/bukva/' + slug + '/');
    assert(html.includes('data-collect-letter="' + letter + '" hidden'));
    assert(html.includes('href="/treker-bukv/#collection"'));
    assert(html.includes('type="module" src="/js/treker.js"'));
    assert(tracker.includes('data-letter="' + letter + '" data-slug="' + slug + '"'));
  }
});

test('Отметка летит в коллекцию после подарка, остаётся в профиле и не выдаёт повторных наград', async () => {
  const {window} = new JSDOM(pages.find(page => page.url === '/bukva/yo/').html, {url: origin + '/bukva/yo/'});
  const {localStorage, document, Event, CustomEvent, HTMLElement, HTMLDialogElement} = window;
  const $ = selector => document.querySelector(selector);
  const read = key => JSON.parse(localStorage.getItem(key+'_2'));
  const total = () => read('bukwosha_pet_v1').tasks;
  let reloads = 0;
  const location = {hostname: 'bukwosha.ru', pathname: '/bukva/yo/', reload() { reloads++; }};
  Object.assign(globalThis, {window, localStorage, document, Event, CustomEvent, location});
  localStorage.setItem('bukwosha_family', '2');
  localStorage.setItem('bukwosha_treker', '["Б"]');
  const motion = new window.EventTarget();
  window.matchMedia = () => motion;
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')); };
  HTMLElement.prototype.getBoundingClientRect = function () {
    return {left:16, top:this.hasAttribute('data-letter-sticker') ? 18 : 230, width:48, height:48, bottom:66};
  };
  const flights = [];
  HTMLElement.prototype.animate = function (frames) {
    const job = {frames,cancel(){this.cancelled = true;}};
    if (this.classList.contains('letter-flying')) flights.push(job);
    return job;
  };
  const hooks = registerHooks({resolve(name,context,next) {
    if (name === '/kot/src/book.js') return {shortCircuit:true,url:new URL('../../catroom3d/src/book.js',import.meta.url).href};
    return next(name,context);
  }});
  try {
    await import('../src/scripts/treker.js?article');
    const add = $('[data-collect-letter]');
    assert(!add.hidden);
    assert.equal(read('bukwosha_treker'), null);
    add.click();
    assert.equal(total(), 1);
    assert.equal(add.getAttribute('aria-disabled'), 'true');
    assert.match(read('bukwosha_treker')['Ё'],/^\d{4}-\d{2}-\d{2}$/);
    assert.equal(flights.length,0);
    $('dialog').close();
    assert.equal($('.letter-flying').textContent, 'Ё');
    assert.equal(flights.length,1);
    add.click();
    assert.equal(total(),1);
    assert.equal(flights.length,1);
    flights[0].onfinish();
    assert(!$('.letter-flying'));
    assert.equal($('[data-letter-sticker]').textContent,'Ё');

    document.body.innerHTML = new window.DOMParser().parseFromString(tracker,'text/html').body.innerHTML;
    location.pathname = '/treker-bukv/';
    await import('../src/scripts/treker.js?tracker');
    const box = letter => $('[data-letter="' + letter + '"]');
    assert(box('Ё').checked);
    box('Ё').click();
    assert.deepEqual(read('bukwosha_treker'), {});
    box('Ё').click();
    assert.equal(total(),1);
    assert($('.letter-flying'));
    box('А').click();
    assert.equal(flights.at(-2).cancelled,true);
    assert.equal(document.querySelectorAll('.letter-flying').length,1);
    assert.equal($('.letter-flying').textContent,'А');
    assert.equal($('[data-treker-practice]').pathname,'/bukva/b/');
    motion.matches = true;
    motion.dispatchEvent(new Event('change'));
    assert(!$('.letter-flying'));
    const before = flights.length;
    box('Е').click();
    assert.equal(flights.length,before);
    assert.equal($('[data-letter-sticker]').textContent,'Е');
    assert.deepEqual(Object.keys(read('bukwosha_treker')),['Ё','А','Е']);
    assert.equal(localStorage.getItem('bukwosha_treker'), '["Б"]');
    // В другой вкладке добавили старые отметки без даты.
    localStorage.setItem('bukwosha_treker_2','["Щ","Ж"]');
    window.dispatchEvent(new Event('storage'));
    assert(box('Щ').checked && !box('А').checked);
    box('А').click();
    assert.equal(read('bukwosha_treker')['Щ'],null);
    const tasks = total();
    localStorage.setItem('bukwosha_family','3');
    box('Ю').click();
    assert.equal(reloads,1);
    assert(!('Ю' in read('bukwosha_treker')));
    assert.equal(total(),tasks);
    assert.equal(localStorage.getItem('bukwosha_treker_3'),null);
  } finally { hooks.deregister(); window.close(); }
});
