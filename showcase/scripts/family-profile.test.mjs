import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {avatars, startPersonal} from '../src/scripts/family-profile.js';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const header = read('../src/partials/header.html');
const cabinet = read('../src/pages/roditelyam.html').replace('<!--HEADER-->',header);
const tick = () => new Promise(resolve=>setImmediate(resolve));
const initial = {nickname:'',avatar:'star-d1',revision:0};
const profile = {nickname:'Семья Ветровых',avatar:'book-glasses-8',revision:4};
const letter = {id:12,publishedAt:1800000000,title:'Новости',body:'Играем вместе',read:false,href:'/igry/#games',cta:'Играть'};
const failure = (code,status) => Object.assign(new Error(code),{code,status});

function browser(t, html=cabinet) {
  const {window:w} = new JSDOM(html,{url:'https://bukwosha.ru/roditelyam/',pretendToBeVisual:true});
  t.after(()=>w.close());
  const $ = selector => w.document.querySelector(selector);
  const all = selector => [...w.document.querySelectorAll(selector)];
  const changed = (key='bukwosha_profile_changed') => w.dispatchEvent(new w.StorageEvent('storage',{key}));
  return {w,$,all,changed,link:$('[data-account-link]')};
}

async function personal(t, responses, html) {
  const view = browser(t,html);
  const {w,$} = view;
  const calls = [];
  const stop = startPersonal(w.document,async body => {
    calls.push(body);
    const reply = responses.shift();
    if (reply instanceof Error) throw reply;
    return reply;
  });
  await tick();
  return {...view,calls,stop,edit:$('[data-edit-parent]'),news:$('[data-show-news]'),
    input:$('#parent-editor [name=nickname]'),save:$('#parent-editor button[type=submit]'),
    status:$('[data-personal-status]'),retry:$('[data-personal-retry]')};
}

test('private letters have a separate receipt even when an announcement has the same ID',async t=>{
  const direct = {...letter,personal:true};
  const {news,$,calls,stop} = await personal(t,[
    {profile,familyId:8,notices:[direct,letter]},
    {profile,familyId:8,notices:[{...direct,read:true},letter]},
  ]);
  assert.equal($('[data-family-number]').textContent,'Семья №8');
  news.click();
  assert.match($('#family-inbox article').textContent,/Только для вашей семьи/);
  $('#family-inbox button').click();
  await tick();
  assert.deepEqual(calls.at(-1),{action:'readLetter',id:12});
  assert.equal($('[data-unread]').textContent,'1');
  stop();
  assert.equal($('[data-family-number]').textContent,'');
});

test('gallery, nickname and revision belong to the parent regardless of the learning profile',async t=>{
  const saved = {nickname:'Семья О’Нил-7',avatar:'wink-c2',revision:1};
  const {w,$,all,calls,changed,link,edit,input,save,status} = await personal(t,[
    {profile:initial,notices:[letter]}, {profile:saved}, {profile:{...initial,revision:2}},
  ]);
  assert.deepEqual(calls,[{action:'load'}]);
  assert.ok($('[data-parent-name]').hidden);
  assert.equal(link.querySelector('img'),null);
  assert.ok(link.hasAttribute('data-news'));
  assert.equal(all('.parent-avatars input').length,0);
  const storage = w.localStorage;
  storage.setItem('bukwosha_family','1');
  storage.setItem('bukwosha_treker_1','{"А":1}');
  let childSaves = 0;
  w.document.addEventListener('family:progress',()=>childSaves++);
  edit.click();
  assert.equal(w.document.activeElement,input);
  assert.equal(edit.getAttribute('aria-expanded'),'true');
  const choices = all('.parent-avatars input[type=radio]');
  const phpKeys = read('../backend/auth/family-lib.php').split('const FAMILY_AVATARS = [')[1].split('];')[0];
  assert.deepEqual(choices.map(r=>r.value),[...phpKeys.matchAll(/'([^']+)'/g)].map(m=>m[1]));
  assert.equal(choices.length,12);
  for (const choice of choices) {
    assert.equal(choice.getAttribute('aria-label'),avatars[choice.value]);
    const file = 'cat-peek-top-'+choice.value+'.webp';
    assert.equal(choice.nextElementSibling.getAttribute('src'),'/img/mascot/'+file);
    assert.ok(existsSync(new URL('../src/assets/mascot/'+file,import.meta.url)),file);
  }
  input.value = '  '+saved.nickname+'  ';
  $('.parent-avatars [value=wink-c2]').click();
  assert.match($('[data-avatar-preview]').src,/wink-c2\.webp$/);
  storage.setItem('bukwosha_family','3');
  changed('bukwosha_family');
  assert.equal(calls.length,1);
  save.click();
  save.click();
  await tick();
  assert.deepEqual(calls[1],{action:'profile',nickname:saved.nickname,avatar:saved.avatar,revision:0});
  assert.equal(calls.length,2);
  assert.equal($('[data-parent-name]').textContent,saved.nickname);
  assert.equal($('[data-parent-name]').hidden,false);
  assert.equal(link.querySelector('img').src,$('[data-parent-avatar]').src);
  assert.match(link.querySelector('img').src,/wink-c2\.webp$/);
  assert.ok(!link.outerHTML.includes(saved.nickname));
  assert.equal($('[data-unread]').textContent,'1');
  assert.equal(w.document.activeElement,edit);
  assert.match(status.textContent,/Сохранено/);
  assert.equal(childSaves,0);
  assert.equal(storage.getItem('bukwosha_family'),'3');
  assert.equal(storage.getItem('bukwosha_treker_1'),'{"А":1}');
  assert.deepEqual(Object.keys(storage).sort(),['bukwosha_family','bukwosha_profile_changed','bukwosha_treker_1']);
  assert.match(storage.getItem('bukwosha_profile_changed'),/^\d+$/);
  edit.click();
  assert.equal(input.value,saved.nickname);
  $('[data-reset-parent]').click();
  assert.equal(input.value,'');
  assert.equal($('.parent-avatars :checked').value,'star-d1');
  assert.equal(calls.length,2);
  save.click();
  await tick();
  assert.deepEqual(calls[2],{action:'profile',nickname:'',avatar:'star-d1',revision:1});
  assert.ok($('[data-parent-name]').hidden);
  assert.match($('[data-parent-avatar]').src,/star-d1\.webp$/);
});

test('invalid names stay local, cancelling discards the preview, another tab waits for editing to end',async t=>{
  const newer = {...profile,nickname:'Аня',revision:5};
  const {w,$,edit,news,input,save,calls,changed} = await personal(t,[{profile,notices:[]},{profile:newer,notices:[]}]);
  edit.click();
  for (const value of ['@почта','-первый','🐱','Иван<123>','Я'.repeat(25),'А\u202eБ']) {
    input.value = value;
    save.click();
    assert.equal(input.getAttribute('aria-invalid'),'true',value);
  }
  input.value = 'Несохранённое';
  $('.parent-avatars [value=paint-22]').click();
  w.confirm = ()=>false;
  news.click();
  assert.equal($('#parent-editor').hidden,false);
  assert.equal($('#family-inbox').hidden,true);
  $('[data-cancel-parent]').click();
  assert.equal(w.document.activeElement,edit);
  edit.click();
  assert.equal(input.value,profile.nickname);
  assert.equal($('.parent-avatars :checked').value,profile.avatar);
  assert.equal(input.hasAttribute('aria-invalid'),false);
  input.value = 'Мой черновик';
  changed();
  w.document.dispatchEvent(new w.Event('visibilitychange'));
  await tick();
  assert.equal(input.value,'Мой черновик');
  assert.equal(calls.length,1);
  $('[data-cancel-parent]').click();
  await tick();
  assert.deepEqual(calls,[{action:'load'},{action:'load'}]);
  assert.equal($('[data-parent-name]').textContent,newer.nickname);
  assert.equal(w.localStorage.getItem('bukwosha_profile_changed'),null);
});

test('profile failures retain the draft until explicit reload and submit the latest revision',async t=>{
  const latest = {...profile,nickname:'Лена',revision:9};
  const {w,$,input,edit,save,status,retry,calls} = await personal(t,[
    failure('offline'), {profile,notices:[]}, failure('invalid',400), failure('conflict',409),
    {profile:latest,notices:[]}, {profile:{...latest,nickname:'Я'.repeat(24),revision:10}},
  ]);
  assert.equal(retry.hidden,false);
  assert.ok(edit.disabled);
  retry.click();
  await tick();
  edit.click();
  input.value = 'Лиса';
  save.click();
  await tick();
  assert.match(status.textContent,/Проверьте имя/);
  assert.equal(input.value,'Лиса');
  assert.equal(retry.hidden,true);
  save.click();
  await tick();
  assert.match(status.textContent,/другом устройстве/);
  assert.equal(input.value,'Лиса');
  assert.equal(calls[3].revision,4);
  w.confirm = ()=>false;
  retry.click();
  assert.equal(calls.length,4);
  w.confirm = ()=>true;
  retry.click();
  await tick();
  assert.equal($('[data-parent-name]').textContent,'Лена');
  edit.click();
  input.value = 'Я'.repeat(24);
  save.click();
  await tick();
  assert.deepEqual(calls.at(-1),{action:'profile',revision:9,nickname:'Я'.repeat(24),avatar:profile.avatar});
  assert.equal($('[data-parent-name]').textContent,'Я'.repeat(24));
});

test('inbox renders text and safe internal links only, reading requires an explicit mark',async t=>{
  const blocked = ['https://example.org/','//example.org/','javascript:alert(1)','/auth/','/upravlenie/',
    '/payment/','/igry/../','/igry/?query=x','/img/','/igry/#//outside'];
  const notices = [letter,...blocked.map((href,i)=>({...letter,id:20+i,read:true,href,
    title:'<b>Заголовок</b>',body:'<img src="https://example.org/">'}))];
  const {w,$,all,calls,news,link,status} = await personal(t,[
    {profile,notices},{profile,notices:notices.map(n=>({...n,read:true}))},
  ]);
  news.click();
  assert.equal(news.getAttribute('aria-expanded'),'true');
  assert.equal(calls.length,1);
  assert.equal($('[data-unread]').textContent,'1');
  assert.equal(all('#family-inbox article').length,notices.length);
  assert.equal($('#family-inbox img, #family-inbox h3 b'),null);
  assert.deepEqual(all('#family-inbox a').map(a=>a.getAttribute('href')),[letter.href]);
  assert.equal(all('#family-inbox button').length,1);
  const mark = $('#family-inbox button');
  mark.click();
  mark.click();
  await tick();
  assert.deepEqual(calls,[{action:'load'},{action:'read',id:letter.id}]);
  assert.match(status.textContent,/отмечено/);
  assert.equal($('#family-inbox button'),null);
  assert.match($('#family-inbox small').textContent,/Прочитано/);
  assert.ok($('[data-unread]').hidden);
  assert.equal(link.hasAttribute('data-news'),false);
  assert.equal(link.hasAttribute('aria-description'),false);
  assert.match(w.localStorage.getItem('bukwosha_profile_changed'),/^\d+$/);
});

test('an archived letter disappears on retry and pages without a cabinet request only the summary',async t=>{
  const {news,$,status,retry} = await personal(t,[{profile,notices:[letter]},failure('gone',409),{profile,notices:[]}]);
  news.click();
  $('#family-inbox button').click();
  await tick();
  assert.match(status.textContent,/убрано/);
  retry.click();
  await tick();
  assert.equal($('#family-inbox article'),null);
  assert.match($('#family-inbox').textContent,/Пока писем нет/);
  const compact = await personal(t,[{avatar:'https://example.org/',unread:1},{avatar:'wink-c2',unread:0}],header);
  assert.equal(compact.link.querySelector('img'),null);
  assert.ok(compact.link.hasAttribute('data-news'));
  compact.changed();
  await tick();
  assert.deepEqual(compact.calls,[{action:'summary'},{action:'summary'}]);
  assert.match(compact.link.querySelector('img').src,/wink-c2\.webp$/);
  assert.equal(compact.link.hasAttribute('data-news'),false);
  compact.stop();
  assert.equal(compact.link.querySelector('img'),null);
});

test('clearing a cabinet prevents delayed replies and storage events from restoring private data',async t=>{
  const late = Promise.withResolvers();
  const {link,$,edit,input,save,stop,changed,calls} = await personal(t,[{profile,notices:[letter]},late.promise]);
  edit.click();
  input.value = 'Черновик';
  save.click();
  stop();
  late.resolve({profile,notices:[letter]});
  changed();
  await tick();
  assert.equal(calls.length,2);
  assert.ok($('[data-personal-panel]').hidden);
  assert.equal($('[data-parent-name]').textContent,'');
  assert.equal(input.value,'');
  assert.equal($('#family-inbox').textContent,'');
  assert.equal(link.querySelector('img'),null);
  assert.equal(link.hasAttribute('data-news'),false);
  assert.match($('[data-parent-avatar]').src,/star-d1\.webp$/);
  assert.ok($('#parent-editor').hidden);
  assert.equal($('.parent-avatars input'),null);
  assert.equal($('[data-avatar-preview]').hasAttribute('src'),false);
  assert.equal($('[data-unread]').textContent,'');
});

test('an expired session removes existing personal data on refresh',async t=>{
  for (const status of [401,403]) {
    const {$,news,link,calls,changed} = await personal(t,[{profile,notices:[letter]},failure('denied',status)]);
    news.click();
    assert.ok($('#family-inbox article'));
    changed();
    await tick();
    assert.ok($('[data-personal-panel]').hidden);
    assert.equal($('#family-inbox').textContent,'');
    assert.equal($('[data-parent-name]').textContent,'');
    assert.equal(link.querySelector('img'),null);
    assert.equal(link.hasAttribute('data-news'),false);
    changed();
    assert.equal(calls.length,2);
  }
});

// Run the unchanged classic script against local DOM, mock routes and a controlled
// clock. The data module replaces only cloud sync, which has its own test suite.
const accountScript = new Function('window','document','location','history','localStorage','sessionStorage',
  'fetch','setTimeout','clearTimeout',read('../src/scripts/account.js'));
const gift = () => {
  const expiresAt = Date.now()+86400000;
  return {active:true,device:'enabled',expiresAt,giftActive:true,giftExpiresAt:expiresAt};
};
async function account(t, replies) {
  const view = browser(t);
  const {w,$} = view;
  const {document,localStorage} = w;
  const script = document.createElement('script');
  script.dataset.sync = 'data:text/javascript,export function startSync(){}';
  Object.defineProperty(document,'currentScript',{value:script});
  const calls = [], timers = new Map();
  const schedule = (fn,delay) => { timers.set(fn,delay); return fn; };
  async function fetch(path, options) {
    const reply = data => ({ok:true,json:async()=>data});
    if (path==='/auth/status.php') return reply({authenticated:true,csrf:'test',account_key:'test'});
    if (path==='/auth/council.php') return reply({unread:[]});
    if (path!=='/auth/plus.php') throw Error('Unexpected endpoint '+path);
    calls.push(options);
    const answer = await replies.shift();
    if (answer instanceof Error) throw answer;
    return reply(answer);
  }
  accountScript(w,document,w.location,w.history,localStorage,w.sessionStorage,fetch,schedule,fn=>timers.delete(fn));
  await tick();
  const poll = async () => {
    assert.equal(timers.size,1);
    const [fn,delay] = [...timers][0];
    assert.ok(delay>0 && delay<=60000);
    timers.delete(fn);
    await fn();
  };
  return {...view,api:w.BukwoshaAccount,calls,timers,poll,localStorage,status:$('[data-plus-status]'),
    subscribed:()=>document.documentElement.classList.contains('is-subscriber')};
}

test('a future gift is shown without enabling a fourth paid device',async t=>{
  const paid = {active:true,device:'limit',expiresAt:Date.now()+86400000,giftScheduled:true,giftExpiresAt:Date.now()+864000000};
  const {status,subscribed} = await account(t,[paid]);
  assert.match(status.textContent,/три устройства.*Затем подарок/);
  assert.equal(subscribed(),false);
});

test('a site gift is granted without device activation, then automatically revoked on the next poll',async t=>{
  const {api,$,calls,link,timers,poll,localStorage,status,subscribed} = await account(t,[{active:false},gift(),{active:false}]);
  assert.equal(subscribed(),false);
  await api.refresh();
  assert.equal(subscribed(),true);
  assert.match(status.textContent,/Подарок/);
  assert.ok(link.hasAttribute('data-plus'));
  assert.ok($('[data-plus-enable]').hidden);
  assert.equal($('[data-plus-code]').hidden,false);
  assert.equal(localStorage.length,0);
  await poll();
  assert.equal(subscribed(),false);
  assert.equal(link.hasAttribute('data-plus'),false);
  assert.match(status.textContent,/Бесплатный доступ/);
  assert.equal(timers.size,0);
  assert.equal(calls.length,3);
  for (const options of calls) {
    assert.equal(options.method,'POST');
    assert.equal(options.headers['X-Bukwosha-CSRF'],'test');
    assert.deepEqual(JSON.parse(options.body),{action:'load',device_id:''});
  }
});

test('a failed gift check removes temporary access, retries and preserves separately paid device access',async t=>{
  const {link,poll,status,localStorage,subscribed} = await account(t,[gift(),failure('offline'),gift(),{active:false}]);
  assert.ok(subscribed());
  await poll();
  assert.equal(subscribed(),false);
  assert.equal(link.hasAttribute('data-plus'),false);
  assert.match(status.textContent,/Не удалось/);
  await poll();
  assert.ok(subscribed());
  localStorage.setItem('bukvosha_subscription','active');
  localStorage.setItem('bukvosha_subscription_until',String(Date.now()+86400000));
  await poll();
  assert.equal(link.hasAttribute('data-plus'),false);
  assert.equal(subscribed(),true);
  assert.equal(localStorage.getItem('bukvosha_subscription'),'active');
});

test('an older gift response cannot bring back access after revocation',async t=>{
  const late = Promise.withResolvers();
  const {api,link,timers,subscribed} = await account(t,[gift(),late.promise,{active:false}]);
  const stale = api.refresh();
  await api.refresh();
  assert.equal(subscribed(),false);
  late.resolve(gift());
  await stale;
  assert.equal(link.hasAttribute('data-plus'),false);
  assert.equal(subscribed(),false);
  assert.equal(timers.size,0);
});
