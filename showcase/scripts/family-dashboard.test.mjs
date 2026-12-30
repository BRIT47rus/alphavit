import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { JSDOM } from 'jsdom';
import { start, week } from '../src/scripts/family-tools.js';
import { planFor } from '../src/scripts/family-lessons.js';
import { localDay } from '../src/scripts/family-milestones.js';

const page = readFileSync(new URL('../src/pages/roditelyam.html',import.meta.url),'utf8');
const day = delta => {
  const d = new Date();
  d.setDate(d.getDate() + delta);
  return localDay(d);
};
const plan = (start,days) => JSON.stringify({start,days,history:[]});
function dashboard(t,data={},suffix='') {
  const {window} = new JSDOM(page, {url:'https://bukwosha.ru/roditelyam/#login'});
  t.after(()=>window.close());
  const {document,localStorage} = window;
  for (const [key,value] of Object.entries(data)) localStorage.setItem(key,value);
  localStorage.setItem('bukwosha_family',suffix.slice(1) || '0');
  const $ = selector => document.querySelector(selector);
  const root = $('[data-family-tools]');
  const paint = start(root,suffix);
  let saves = 0;
  document.addEventListener('family:progress',()=>saves++);
  paint(data);
  assert.equal(root.hidden,false);
  return {$,root,paint,localStorage,saves:()=>saves};
}

test('profile-specific dashboard opens the plan task, marks a day, and can undo it', t=>{
  const records={bukwosha_treker:'{"А":null}',bukwosha_adventure_v1_1:'{"garden":{"part":1}}'};
  const {$,localStorage,saves} = dashboard(t,records,'_1');
  const button = $('[data-finish-day]');
  const action = $('[data-next-day]');
  const expected = planFor(records,'_1').days[0].task;
  assert.equal(action.getAttribute('href'),expected.url);
  assert.equal($('#family-today-title').textContent,expected.title);
  assert.match($('[data-active-child]').textContent,/Лисёнок/);
  assert.equal(localStorage.getItem('bukwosha_weekplan_1'),null);
  assert.equal($('[data-week-card]').hidden,true);
  action.addEventListener('click',event=>event.preventDefault());
  action.click();
  action.click();
  assert.equal(saves(),1);
  const readPlan=()=>JSON.parse(localStorage.getItem('bukwosha_weekplan_1'));
  assert.equal(readPlan().days[0],0);
  button.focus();
  button.click();
  assert.equal(readPlan().days[0],2);
  assert.equal(button.ownerDocument.activeElement,button);
  assert.equal(button.textContent,'Снять отметку');
  assert.equal($('[data-week-card]').hidden,false);
  assert.equal(docCount(),1);
  assert.match($('[data-week-last]').textContent,/плану/);
  button.click();
  assert.equal(readPlan().days[0],0);
  assert.equal(docCount(),0);
  assert.equal(saves(),3);
  assert.equal(localStorage.getItem('bukwosha_weekplan'),null);
  function docCount(){return $('[data-week-days]').querySelectorAll('.is-done').length;}
});

test('another tab, date or child cannot silently overwrite the family plan',t=>{
  const {$,paint,localStorage,saves} = dashboard(t);
  const mark = $('[data-finish-day]');
  const other = plan(day(0),[1,0,0,0,0,0,0]);
  localStorage.setItem('bukwosha_weekplan',other);
  mark.click();
  assert.equal(saves(),0);
  assert.match($('[data-today-notice]').textContent,/изменился/);
  assert.match($('[data-today-label]').textContent,/2 мин/);
  mark.click();
  assert.equal(JSON.parse(localStorage.getItem('bukwosha_weekplan')).days[0],3);
  localStorage.setItem('bukwosha_family','1');
  mark.click();
  $('[data-days="5"]').click();
  assert.equal(saves(),1);
  assert.equal(localStorage.getItem('bukwosha_goal'),null);
  assert.match($('[data-today-notice]').textContent,/Профиль/);
  paint({bukwosha_weekplan:plan(day(1),[2,0,0,0,0,0,0])});
  assert.equal(mark.hidden,true);
  assert.equal($('[data-next-day]').getAttribute('href'),'/plan-na-nedelyu/#family-plan');
});

test('the next sticker and independent weekly score react to completions and restoration',t=>{
  const data={
    bukwosha_treker:JSON.stringify({М:day(-6),А:day(-5),О:day(-4)}),
    bukwosha_daily:JSON.stringify({days:{[day(-6)]:'letter',[day(-5)]:'game',[day(-3)]:'skazka'}}),
    bukwosha_adventure_v1:'{"garden":{"results":["solo","solo","helped"]}}',
    shelf:'["/skazki/po-slogam/repka/"]',
    bukwosha_weekplan:plan(day(-2),[2,2,0,0,0,0,0]),
  };
  const {$,paint} = dashboard(t,data);
  const title = $('#family-sticker-title'), link = $('[data-sticker-link]');
  assert.match($('[data-earned-total]').textContent,/4 из 6/);
  assert.equal(title.textContent,'Вместе с семьёй');
  assert.equal($('[data-sticker-progress]').value,6);
  assert.equal($('[data-sticker-progress]').max,7);
  $('[data-finish-day]').click();
  assert.match($('[data-earned-total]').textContent,/6 из 6/);
  assert.equal(link.getAttribute('href'),'/otchet/#family-awards');
  assert.match(link.textContent,/печати/);
  paint({bukwosha_treker:data.bukwosha_treker});
  assert.equal(title.textContent,'Друг сказок');
  assert.equal(link.getAttribute('href'),'/skazki/');
});

test('activity summary uses dates from this profile only and counts each day once',()=>{
  const data={
    bukwosha_treker:'{"О":"2026-12-29","Б":"2026-12-31","М":"2026-12-31"}',
    bukwosha_weekplan:plan('2026-12-31',[2,0,0,0,0,0,0]),
    bukwosha_daily:'{"days":{"2026-12-31":"letter","2027-01-02":"game"}}',
    bukwosha_tropa:'{"lastDone":"2026-12-31"}',
    bukwosha_adventure_v1:'{"garden":{"dates":["2026-12-31"]}}',
    bukwosha_daily_1:'{"days":{"2027-01-01":"game"}}',
  };
  const now = new Date(2027,0,1,0,30);
  assert.equal(week(data,'',now).count,2);
  assert.equal(week(data,'',now).latest,'31.12 — буквы Б, М · задание дня · Тропа · Сад слов · занятие по плану');
  assert.equal(week(data,'_1',now).latest,'Сегодня — задание дня');
  assert.equal(week(data,'_2',now).latest,'');
});

test('saved actions use local book titles, account links stay hidden, and changes retain focus',t=>{
  const data={
    resume_2:'{"path":"/skazki/po-slogam/repka/","title":"Репка","index":4}',
    petFav_2:'["study"]',shelf_2:'["/skazki/po-slogam/repka/"]',
    bukwosha_weekplan_2:plan(day(-4),[0,0,0,0,0,0,0]),
  };
  const {$,root,localStorage,saves} = dashboard(t,data,'_2');
  const book=$('[data-continue-book]');
  assert.equal(book.querySelector('small').textContent,'Репка');
  assert.equal($('[data-next-day]').href,book.href);
  assert.equal($('[data-my-games]').getAttribute('href'),'/igry/#favorites');
  assert.equal($('[data-my-books]').getAttribute('href'),'/skazki/#my-shelf');
  const goal=$('[data-days="5"]');
  goal.focus();
  goal.click();
  goal.click();
  assert.equal(goal.ownerDocument.activeElement,goal);
  assert.equal(localStorage.getItem('bukwosha_goal_2'),'5');
  assert.equal(saves(),1);
  assert.equal(goal.getAttribute('aria-pressed'),'true');
  assert.match($('[data-week-score]').textContent,/из 5/);
  for (const selector of ['[data-studio-link]','[data-review-link]']) {
    const a=$(selector);
    assert(a.hidden && a.closest('[data-account-member]') && !root.contains(a));
  }
  assert.equal($('#login').nextElementSibling.dataset.publicContent,'parents');
});

test('calendar follows dashboard marks without rebuilding the report, and switching returns to the signed cabinet',async t=>{
  const records={bukwosha_treker_2:JSON.stringify({Ё:day(-1)}),bukwosha_treker:JSON.stringify({М:day(0)})};
  const {$,root,localStorage}=dashboard(t,records,'_2');
  const document=root.ownerDocument,window=document.defaultView,history=window.history;
  document.documentElement.classList.add('family-signed');
  history.replaceState(null,'','#profiles');
  let reloads=0;
  const location={pathname:'/roditelyam/',hostname:'bukwosha.ru',hash:'#profiles',reload:()=>reloads++};
  const globals={window,document,localStorage,history,location,Option:window.Option};
  const old=new Map(Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  Object.assign(globalThis,globals);
  const hooks=registerHooks({resolve(name,context,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,context);
  }});
  try {
    await import('../src/scripts/world.js');
    await Promise.all([import('../../catroom3d/src/passport.js'),import('../src/scripts/reading-diary.js')]);
    const calendar=$('#profiles .mw-calendar'),birthday=$('#profiles .mw-bday');
    const marker=$('[data-finish-day]');
    const profiles=[...$('#profiles .mw-line').querySelectorAll('button')];
    assert.equal(profiles.length,4);
    assert.equal(profiles[2].getAttribute('aria-pressed'),'true');
    assert.equal(calendar.children.length,28);
    assert.equal(calendar.querySelectorAll('.mw-on').length,1);
    birthday.open=true;
    marker.focus();
    marker.click();
    assert.equal(calendar.querySelectorAll('.mw-on').length,2);
    assert.equal(calendar.lastElementChild.className,'mw-on');
    assert.match(calendar.previousElementSibling.textContent,/— 2$/);
    marker.click();
    assert.equal(calendar.querySelectorAll('.mw-on').length,1);
    assert.equal(calendar.lastElementChild.className,'');
    assert.equal(document.activeElement,marker);
    assert.equal($('#profiles .mw-bday'),birthday);
    assert(birthday.open);
    localStorage.setItem('bukwosha_weekplan_2',plan(day(0),[2,0,0,0,0,0,0]));
    window.dispatchEvent(new window.StorageEvent('storage',{key:'bukwosha_weekplan_2'}));
    assert.equal(calendar.querySelectorAll('.mw-on').length,2);
    profiles[1].click();
    assert.equal(localStorage.getItem('bukwosha_family'),'1');
    assert.match(document.cookie,/bukwosha_family=1/);
    assert.equal(window.location.hash,'#login');
    assert.equal(reloads,1);
  } finally {
    hooks.deregister();
    for(const [key,descriptor] of old) {
      if(descriptor)Object.defineProperty(globalThis,key,descriptor);
      else delete globalThis[key];
    }
  }
});
