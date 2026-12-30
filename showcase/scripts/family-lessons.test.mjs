import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { LETTERS } from '../src/data/propisi.mjs';
import { groups } from '../src/scripts/reading-plan.js';
import { changeDay, planFor, weekState, startPlan } from '../src/scripts/family-lessons.js';

const now = new Date(2026,11,30,0,1);
const today = '2026-12-30';
const empty = () => ({start:today, days:[0,0,0,0,0,0,0], history:[]});

test('one local week across New Year, goal slots and a separate child profile', () => {
  const data = {
    bukwosha_goal:'7', bukwosha_treker:'["А","М"]',
    bukwosha_goal_2:'2', bukwosha_treker_2:'{"А":"2026-12-30"}',
    bukwosha_weekplan_2:JSON.stringify({...empty(),days:[3,0,0,0,0,0,0]}),
  };
  const shared = planFor(data,'',now), child = planFor(data,'_2',now);
  assert.equal(child.days.length,7);
  assert.equal(child.days[6].date,'2027-01-05');
  assert.equal(child.days[0].label,'ср');
  assert.deepEqual(child.days.filter(d => d.planned).map(d => d.date),[today,'2027-01-03']);
  assert.equal(child.days[0].task.url,'/bukva/m/');
  assert.equal(shared.days[0].task.url,'/trenazher-sliyaniya/#trainer');
  assert.equal(shared.days.filter(d => d.planned).length,7);
  assert.deepEqual([shared.count,child.count],[0,1]);
  assert.equal(planFor({bukwosha_goal:'"constructor"'},'',now).goal,3);
  assert.equal(planFor({bukwosha_goal:'5'},'',now).days.filter(d => d.planned).length,5);
});

test('all next letters match the existing site paths, including Ё, Й, Ъ and Ь', () => {
  const slugs = new Map(LETTERS.map(({ch,slug,letter}) => [ch || letter,slug]));
  for (const [i,ch] of groups.letters.entries()) {
    const known = groups.letters.slice(0,i);
    const plan = planFor({bukwosha_treker:JSON.stringify(known),bukwosha_weekplan:JSON.stringify({...empty(),days:[0,0,0,0,0,1,0]})},'',now);
    assert.equal(plan.days[5].task.url,'/bukva/'+slugs.get(ch)+'/');
  }
  assert.equal(planFor({bukwosha_treker:JSON.stringify(groups.letters)},'',now).days[0].task.url,'/skazki/moya-kniga/?level=reading');
});

test('priority for an unfinished word, review after help, favourites and safe reading links', () => {
  const data = {
    bukwosha_adventure_v1:JSON.stringify({garden:{results:['helped'],part:1}}),
    petFav:'["study"]',resume:'{"path":"/skazki/po-slogam/repka/","index":4}',
  };
  const plan = planFor(data,'',now);
  assert.equal(plan.days[0].task.url,'/priklyucheniya/#slovo-roza');
  assert.equal(plan.days[4].task.title,'Продолжим с закладки');
  assert.equal(plan.days[5].task.url,'/igry/#favorites');
  data.bukwosha_adventure_v1 = JSON.stringify({garden:{results:['helped','solo']}});
  data.resume = '{"path":"//outside.test/path"}';
  const review = planFor(data,'',now);
  assert.equal(review.days[0].task.url,'/priklyucheniya/#slovo-mak');
  assert.equal(review.days[4].task.title,'Кто вытянул репку?');
  assert(review.days.every(({task}) => /^\/[a-z]/.test(task.url)));
});

test('only explicit completion marks a day, shorter mode and undo are independent', () => {
  const state = empty();
  assert.equal(changeDay(state,0,'start',today),state);
  const simpler = changeDay(state,0,'easy',today);
  const done = changeDay(simpler,0,'done',today);
  assert.deepEqual([state.days[0],simpler.days[0],done.days[0]],[0,1,3]);
  assert.equal(changeDay(done,0,'easy',today),done);
  assert.equal(changeDay(done,1,'done',today),done);
  assert.deepEqual(changeDay(done,0,'done',today),simpler);
  assert.equal(changeDay(done,6,'done','2027-01-05').days[6],2);
  assert.equal(planFor({bukwosha_weekplan:JSON.stringify({...empty(),days:[2,2,2,2,2,2,2]})},'',now).count,1);
});

test('week rolls over with unique past completions in order and at most 60 dates', () => {
  const history = Array.from({length:60},(_,i) => new Date(Date.UTC(2026,8,i+1)).toISOString().slice(0,10));
  const previous = {...empty(),days:[3,0,1,0,2,0,2],history:[...history,history[4],'invalid','2026-02-31']};
  const next = weekState(previous,'2027-01-06');
  assert.deepEqual(next,{start:'2027-01-06',days:empty().days,history:[...history.slice(3),today,'2027-01-03','2027-01-05']});
  assert.deepEqual(weekState(next,'2027-01-07'),next);
  assert.deepEqual(weekState({start:'2026-02-31',days:[2]},today),empty());
});

test('profile controls keep focus on repaint, dispatch only on changes and reject stale edits', () => {
  const dom = new JSDOM('<section id="family-plan" hidden></section>',{url:'https://bukwosha.ru/plan-na-nedelyu/'});
  try {
    const {document,localStorage} = dom.window;
    const root = document.querySelector('#family-plan');
    const storageKey = 'bukwosha_weekplan_1';
    const get = selector => root.querySelector(selector);
    let saves = 0;
    document.addEventListener('family:progress',()=>saves++);
    localStorage.setItem('bukwosha_family','1');
    const paint = startPlan(root,'_1');
    paint({});
    assert(!root.hidden);
    assert.equal(localStorage.getItem(storageKey),null);
    const buttons = root.querySelectorAll('.fl-week button');
    buttons[1].click();
    assert(get('.fl-done').hidden);
    buttons[0].click();
    const easy = get('.fl-easy');
    easy.focus();
    easy.click();
    const raw = localStorage.getItem(storageKey);
    assert.equal(JSON.parse(raw).days[0],1);
    paint({[storageKey]:raw});
    assert.equal(document.activeElement,easy);
    get('.fl-done').click();
    assert.equal(get('.fl-open').textContent,'Ещё позаниматься');
    assert.equal(JSON.parse(localStorage.getItem(storageKey)).days[0],3);
    localStorage.setItem(storageKey,raw);
    get('.fl-done').click();
    assert.equal(localStorage.getItem(storageKey),raw);
    localStorage.setItem('bukwosha_family','2');
    get('.fl-done').click();
    assert.equal(localStorage.getItem('bukwosha_weekplan_2'),null);
    assert.equal(saves,2);
  } finally { dom.window.close(); }
});

test('a clock one day behind keeps the saved week and previews it without editing a completed day', () => {
  const dom = new JSDOM('<section></section>',{url:'https://bukwosha.ru/plan-na-nedelyu/'});
  try {
    const {document,localStorage} = dom.window;
    const root = document.querySelector('section');
    const paint = startPlan(root,'');
    const here = new Date();
    const tomorrow = new Date(Date.UTC(here.getFullYear(),here.getMonth(),here.getDate()+1)).toISOString().slice(0,10);
    const plan = {...empty(),start:tomorrow,days:[3,0,0,0,0,0,0]};
    const data = {bukwosha_weekplan:JSON.stringify(plan)};
    localStorage.setItem('bukwosha_weekplan',data.bukwosha_weekplan);
    paint(data);
    const start = tomorrow.slice(8)+'.'+tomorrow.slice(5,7);
    assert(root.querySelector('.fl-total b').textContent.endsWith('План начнётся '+start+'.'));
    assert(root.querySelector('.fl-feedback').textContent.includes(start));
    assert(!root.querySelector('[aria-current]'));
    assert(root.querySelector('.fl-done').hidden);
    assert(root.querySelector('.fl-easy').hidden);
    assert(root.querySelector('.fl-open').getAttribute('href').startsWith('/bukva/'));
    assert.equal(localStorage.getItem('bukwosha_weekplan'),data.bukwosha_weekplan);
    const next = planFor(data,'',new Date(tomorrow+'T12:00:00'));
    assert.equal(next.count,1);
    assert.deepEqual(next.state,plan);
  } finally { dom.window.close(); }
});

test('a completed day stays credited when the tracker changes the suggested lesson', () => {
  const dom = new JSDOM('<section></section>',{url:'https://bukwosha.ru/plan-na-nedelyu/'});
  try {
    const {document,localStorage} = dom.window;
    const root = document.querySelector('section');
    const paint = startPlan(root,'');
    paint({});
    root.querySelector('.fl-done').click();
    const link = root.querySelector('.fl-open');
    assert.equal(link.getAttribute('href'),'/bukva/a/');
    const saved = localStorage.getItem('bukwosha_weekplan');
    paint({bukwosha_weekplan:saved,bukwosha_treker:JSON.stringify({'А':JSON.parse(saved).start})});
    assert.equal(link.getAttribute('href'),'/bukva/m/');
    assert.equal(link.textContent,'Ещё позаниматься');
    assert(root.querySelector('.fl-date').textContent.includes('День отмечен'));
    assert.equal(localStorage.getItem('bukwosha_weekplan'),saved);
  } finally { dom.window.close(); }
});
