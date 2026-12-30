import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { startExtras } from '../src/scripts/family-extras.js';

const html = readFileSync(new URL('../src/pages/roditelyam.html', import.meta.url), 'utf8');
const tick = () => new Promise(resolve=>setImmediate(resolve));

function setup(suffix = '') {
  const { window } = new JSDOM(html, { url:'https://bukwosha.ru/roditelyam/' });
  const panel = window.document.querySelector('[data-extra-tools]');
  return {window, update:startExtras(panel, suffix), $:s=>panel.querySelector(s)};
}

test('ideas only use selected profile letters and preserve activity after a sync', async () => {
  const {window,update,$} = setup('_2');
  const data = {bukwosha_treker:'{"А":123}',bukwosha_treker_2:'{"Ё":null,"Ь":234,"extra":111}'};
  update(data);
  $('[data-tool=ideas]').click();
  await tick();
  assert.equal($('.fx-letter').textContent,'Ё');
  const variants = new Set();
  for (const n of [2,5,10]) {
    $('[data-duration="'+n+'"]').click();
    for (let i=0;i<4;i++) {
      variants.add($('[data-idea-name]').textContent);
      $('[data-idea-next]').click();
    }
  }
  assert.equal(variants.size,12);
  $('[data-idea-next]').click();
  update({...data});
  assert.equal($('.fx-letter').textContent,'Ь');
  update({bukwosha_treker_2:'{"Ъ":null}'});
  assert.equal($('.fx-letter').textContent,'Ъ');
  assert.equal(window.localStorage.length,0);
  window.close();
});

test('ideas have a fallback, collapse repeatedly and restore focus on Escape',async()=>{
  const {window,update,$} = setup();
  update({bukwosha_treker:'bad data'});
  const trigger = $('[data-tool=ideas]');
  trigger.click();
  await tick();
  assert.equal($('.fx-letter').textContent,'М');
  assert.equal(trigger.getAttribute('aria-expanded'),'true');
  $('[data-tool-close]').dispatchEvent(new window.KeyboardEvent('keydown',{bubbles:true,key:'Escape'}));
  assert.equal(window.document.activeElement, trigger);
  assert.equal(trigger.getAttribute('aria-expanded'),'false');
  trigger.click();
  trigger.click();
  await tick();
  assert.ok($('[data-tool-window]').hidden);
  assert.ok($('#family-ideas').hidden);
  window.close();
});

test('only the last tool stays open, edits to the schedule survive switching',async()=>{
  const {window,update,$} = setup();
  update({});
  await import('../src/scripts/family-schedule.js');
  await import('../src/scripts/family-sky.js');
  $('[data-tool=sky]').click();
  $('[data-tool=schedule]').click();
  await tick();
  assert.ok($('#family-sky').hidden);
  assert.equal($('[data-tool-title]').textContent,'Расписание');
  $('[data-schedule-time]').value = '12:47';
  $('[data-tool=ideas]').click();
  await tick();
  $('[data-tool=schedule]').click();
  await tick();
  assert.equal($('[data-schedule-time]').value,'12:47');
  assert.equal($('[data-tool-status]').textContent,'');
  window.close();
});
