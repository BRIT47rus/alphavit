import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { skyMonth, startSky } from '../src/scripts/family-sky.js';
import { localDay } from '../src/scripts/family-milestones.js';

test('a 30 day local window counts overlapping sources once, including history across years', () => {
  const now = new Date(2027,0,5,0,1);
  const album = skyMonth({
    bukwosha_treker: JSON.stringify({А:'2026-12-07',Ё:'2026-12-07',Ь:'2027-01-05',X:'2026-12-08'}),
    bukwosha_tropa: JSON.stringify({completedDays:['2026-12-06','2026-12-07','2027-01-01'],lastDone:'2027-01-01'}),
    bukwosha_adventure_v1: JSON.stringify({garden:{dates:['2026-12-07','2026-12-07','2026-12-31']}}),
    bukwosha_daily: JSON.stringify({days:{'2026-12-07':true,'2027-01-02':1,'2027-01-06':1}}),
    bukwosha_weekplan: JSON.stringify({start:'2027-01-03',days:[2,0,3,3,0,0,0],history:['2026-12-07','2026-12-30']}),
  },'',now);
  assert.equal(album.days.length,30);
  assert.equal(album.days[0].key,'2026-12-07');
  assert.equal(album.days[0].weekday,0);
  assert.equal(album.days[0].events.length,5);
  assert.equal(album.days.at(-1).key,'2027-01-05');
  assert.deepEqual([album.count,album.best,album.letters,album.tasks],[7,5,3,2]);
});

test('profile suffix isolates the selected child, malformed or undated data add no stars', () => {
  const now = new Date(2024,2,1,23,59);
  const data = {
    bukwosha_daily: JSON.stringify({days:{'2024-03-01':true}}),
    bukwosha_treker_2: JSON.stringify(['А','Б']),
    bukwosha_tropa_2: JSON.stringify({lastDone:'2024-02-29'}),
    bukwosha_daily_2: '{',
    bukwosha_adventure_v1_2: JSON.stringify({garden:{dates:'2024-03-01'}}),
    bukwosha_weekplan_2: JSON.stringify({start:'2024-02-30',days:[2,2,2,2,2,2,2]}),
  };
  const album = skyMonth(data,'_2',now);
  assert.equal(album.days[0].key,'2024-02-01');
  assert.equal(album.days.at(-2).key,'2024-02-29');
  assert.equal(album.days.at(-2).events.length,1);
  assert.equal(album.days.at(-1).events.length,0);
  assert.equal(album.count,1);
  assert.equal(skyMonth(data,'_3',now).count,0);
});

test('dates have keyboard navigation, refresh preserves the selected date and updates past marks', () => {
  const {window} = new JSDOM('<div data-family-sky></div>');
  const root = window.document.querySelector('[data-family-sky]');
  const $ = query => root.querySelector(query);
  const render = startSky(root,'_1');
  const now = new Date();
  const data = {bukwosha_treker_1:JSON.stringify({А:localDay(now)})};
  render(data);
  assert.equal(root.querySelectorAll('[data-sky-day]').length,30);
  assert.equal(root.querySelectorAll('.sky-lit').length,1);
  assert.equal($('[aria-pressed=true]').getAttribute('aria-current'),'date');
  assert.match($('[data-sky-detail]').textContent,/букву А/);
  assert.equal($('[data-sky-save]').hidden,false);
  assert.equal($('[data-sky-first]').hidden,true);
  $('[data-sky-day]').click();
  assert.match($('[data-sky-detail]').textContent,/нет отметок/);
  const key = $('[aria-pressed=true]').dataset.skyDay;
  render({...data,bukwosha_tropa_1:JSON.stringify({lastDone:key})});
  assert.equal($('[aria-pressed=true]').dataset.skyDay,key);
  assert.match($('[data-sky-detail]').textContent,/Тропе/);
  const press = key => $('[aria-pressed=true]').dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true}));
  press('End');
  assert.equal(window.document.activeElement.dataset.skyDay,localDay(now));
  press('ArrowLeft');
  assert.equal(window.document.activeElement,root.querySelectorAll('[data-sky-day]')[28]);
  assert.equal(root.querySelectorAll('[tabindex="0"]').length,1);
  render({});
  assert.equal($('[data-sky-save]').hidden,true);
  assert.equal($('[data-sky-first]').hidden,false);
  assert.equal($('[data-sky-first]').getAttribute('href'),'/plan-na-nedelyu/#family-plan');
  assert.equal(root.querySelectorAll('.sky-lit').length,0);
  assert.equal(root.querySelectorAll('[data-sky-day]').length,0);
  render(data);
  assert.equal(root.querySelectorAll('[data-sky-day]').length,30);
  assert.equal($('.sky-month').hidden,false);
  window.close();
});
