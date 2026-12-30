import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {gameDestination, startVisits} from '../src/scripts/visits.js';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const tick = () => new Promise(resolve=>setImmediate(resolve));
function browser(t,html) {
  const {window:w} = new JSDOM(html,{runScripts:'outside-only',pretendToBeVisual:true,url:'https://bukwosha.ru/igry/?private=x'});
  t.after(()=>w.close());
  return w;
}

test('all current public catalogue links match client and server allowlists',t=>{
  const w = browser(t,'<a></a>');
  const link = w.document.querySelector('a');
  const portal = read('../src/scripts/portal.js').split('const games=[')[1].split('...mailCards')[0];
  const ordinary = [...portal.matchAll(/\['([a-z0-9-]+)\/?','/g)].map(m=>m[1]);
  const mail = [...read('../../catroom3d/src/post.js').matchAll(/\['(logopediya-[a-z-]+)','/g)].map(m=>m[1]);
  assert.ok(ordinary.length>=27 && mail.length>=9);
  const server = read('../backend/auth/studio-stats.php').split('const STUDIO_GAME_NAMES = [')[1].split('];')[0];
  for(const id of [...ordinary,...mail,'journey']) {
    link.href = 'https://game.bukwosha.ru/post?postGame='+id+'&private=x';
    assert.equal(gameDestination(link),id);
    link.href = 'https://game.bukwosha.ru/'+id+'/?private=x#test';
    assert.equal(gameDestination(link),id);
    assert.ok(server.includes("'"+id+"'=>"),id);
  }
});

test('actual game links send only their allowed ID even with a heartbeat in flight',async t=>{
  const w = browser(t,'<article data-game="bubbles"><a class="pet-play" href="https://game.bukwosha.ru/post?postGame=bubbles&name=private"><strong>private text</strong></a></article>');
  const doc = w.document;
  const link = doc.querySelector('a');
  const calls = [];
  w.fetch = async (url,opts)=>{calls.push({url,opts});return {status:204};};
  // Stop JSDOM navigation at window level, after document listeners have run.
  for (const name of ['click','auxclick']) w.addEventListener(name,e=>e.preventDefault());
  const click = (button=0) => doc.querySelector('strong').dispatchEvent(
    new w.MouseEvent(button===0?'click':'auxclick',{button,bubbles:true,cancelable:true}));
  startVisits(w,{presence:true,authenticated:true,csrf:'test'});
  click();
  click();
  assert.equal(calls.length,2);
  const {url,opts} = calls[1];
  assert.equal(url,'/auth/presence.php');
  assert.equal(opts.keepalive,true);
  assert.equal(opts.referrerPolicy,'origin');
  assert.equal(opts.headers['X-Bukwosha-CSRF'],'test');
  assert.deepEqual(JSON.parse(opts.body),{visitor:JSON.parse(calls[0].opts.body).visitor,area:'games',activity:'play',game:'bubbles'});
  for(const href of ['/igry/shariki/','https://game.bukwosha.ru/','https://game.bukwosha.ru.example/bubbles',
    'https://game.bukwosha.ru/post?postGame=private','https://game.bukwosha.ru/study/secret','http://game.bukwosha.ru/memory']) {
    link.href = href;
    click();
  }
  link.href = 'https://game.bukwosha.ru/memory';
  click(2);
  link.download='test';
  click();
  link.removeAttribute('download');
  link.addEventListener('click',e=>e.preventDefault(),{once:true});
  click();
  assert.equal(calls.length,2);
  click(1);
  assert.equal(JSON.parse(calls[2].opts.body).game,'memory');
  await tick();
  w.localStorage.setItem('bukwosha_presence_off','1');
  link.href = 'https://game.bukwosha.ru/study';
  click();
  w.localStorage.removeItem('bukwosha_presence_off');
  Object.defineProperty(w.navigator,'doNotTrack',{value:'1'});
  click();
  assert.equal(calls.length,3);
});

const sample = (n=7) => ({
  tracking:true,
  days:Array.from({length:n},(_,i)=>({date:'2026-11-'+String(i+1).padStart(2,'0'),guests:i,members:2,opens:i+1})),
  games:Array.from({length:6},(_,i)=>({title:i===0?'<b>Шарики</b>':'Игра '+i,opens:8-i})),
});
function panel(t,request) {
  const w = browser(t,'<section id="stats"></section>');
  const root = w.document.querySelector('#stats');
  w.eval(read('../src/scripts/studio-stats.js'));
  const api = w.BukwoshaStudioPanels.stats(root,request);
  const find = selector=>root.querySelector(selector);
  return {w,root,api,find};
}
test('lesson outcomes and search topics reset between periods, support older servers',async t=>{
  const {api,find,root}=panel(t,async ({days})=>days===30?sample(30):{
    ...sample(),steps:[{title:'Пуша',done:3,left:1}],
    search:{found:4,miss:6,partial:1,topics:Array.from({length:6},(_,i)=>({title:'<b>Тема</b> '+i,miss:1,partial:i===0?1:0}))},
  });
  await api.load();
  assert.match(find('[data-stats-steps]').textContent,/Без решения 1 \(25%\)/);
  assert.match(find('[data-stats-requests]').textContent,/Всего 11/);
  assert.equal(root.querySelectorAll('[data-stats-topics] li').length,5);
  assert.equal(find('[data-stats-topics] b b'),null);
  assert.match(find('[data-stats-insights] details').textContent,/Тема<\/b> 5/);
  assert.match(find('[data-stats-games] b').textContent,/24,2%/);
  find('[data-days="30"]').click();
  await tick();
  assert.ok(find('[data-stats-insights]').hidden);
});
test('chart controls, keyboard, totals, escaping, game list and 30-day period',async t=>{
  const calls=[];
  const {w,root,api,find} = panel(t,async ({action,days})=>{
    calls.push([action,days]);
    return sample(days);
  });
  await api.load();
  assert.equal(find('[data-metric=visits] b').textContent,'35');
  assert.equal(root.querySelectorAll('[data-stats-games] li').length,5);
  assert.equal(find('[data-stats-games] span').textContent,'<b>Шарики</b>');
  assert.equal(find('[data-stats-games] span b'),null);
  find('[data-stats-more]').click();
  assert.equal(root.querySelectorAll('[data-stats-games] li').length,6);
  find('[data-metric=opens]').click();
  assert.equal(find('[data-metric=opens] b').textContent,'28');
  find('[data-date]').click();
  assert.match(find('[data-stats-detail]').textContent,/Переходы в игры 1/);
  find('[data-date]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight'}));
  assert.equal(w.document.activeElement.dataset.date,'2026-11-02');
  find('[data-step="1"]').click();
  assert.match(find('[data-stats-detail]').textContent,/Переходы в игры 3/);
  find('[data-stats-peak]').click();
  assert.match(find('[data-stats-detail]').textContent,/Переходы в игры 7/);
  find('[data-days="30"]').click();
  await tick();
  assert.deepEqual(calls,[['stats.daily',7],['stats.daily',30]]);
  assert.equal(root.querySelectorAll('[data-date]').length,30);
  assert.equal(find('[data-date][aria-pressed="true"]').dataset.date,'2026-11-30');
  assert.equal(api.busy(),false);
  assert.equal(api.dirty(),false);
  api.reset();
  assert.equal(root.textContent,'');
});
test('late requests, missing migration, disabled, empty and access-denied states',async t=>{
  const pending = [];
  const {root,api,find} = panel(t,()=>new Promise((resolve,reject)=>pending.push({resolve,reject})));
  const slow = api.load();
  const disabled = api.load();
  pending.pop().resolve({tracking:false});
  await disabled;
  pending.pop().resolve(sample());
  await slow;
  assert.match(find('[role=status]').textContent,/выключен/);
  assert.equal(find('[data-date]'),null);
  const setup = api.load();
  pending.pop().reject({code:'stats_setup',status:503});
  await setup;
  assert.match(find('[role=status]').textContent,/studio-stats\.sql/);
  const empty = api.load();
  pending.pop().resolve({tracking:true,games:[],days:[{date:'2026-11-01',guests:0,members:0,opens:0}]});
  await empty;
  assert.match(find('[data-stats-caption]').textContent,/пока нет/);
  assert.ok(find('[data-stats-peak]').hidden);
  assert.equal(find('[data-date] i').style.height,'0%');
  const stale = api.load();
  api.reset();
  pending.pop().resolve(sample());
  await stale;
  assert.equal(root.innerHTML,'');
  const forbidden = api.load();
  pending.pop().reject({status:403});
  await forbidden;
  assert.equal(root.innerHTML,'');
});
