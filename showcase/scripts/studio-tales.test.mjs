import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {taleSources} from './tale-editor.mjs';
import {DUET_SLUGS} from './skazki-pages.mjs';
import {applyTaleEdits,newTales} from '../src/scripts/public-tales.js';

const editor = readFileSync(new URL('../src/scripts/studio-tales.js',import.meta.url),'utf8');
const original = taleSources().find(item => item.path.endsWith('/gusi-lebedi/'));
const draft = {title:'На звёздной тропе',body:'Маленький котёнок нашёл на дорожке светящуюся звезду.'};
const tick = () => new Promise(resolve => setImmediate(resolve));
const ok = data => ({ok:true,json:async()=>data});

function admin(t, request) {
  const {window} = new JSDOM('<section id="tales"></section>',{url:'https://bukwosha.ru/upravlenie/',runScripts:'outside-only'});
  t.after(()=>window.close());
  window.fetch = async url => {
    assert.equal(url, '/js/tale-sources.json');
    return ok([original]);
  };
  window.confirm = () => true;
  window.eval(editor);
  const $ = selector => window.document.querySelector(selector);
  const root = $('#tales');
  const panel = window.BukwoshaStudioPanels.tales(root,request);
  function input(selector,text) {
    $(selector).value = text;
    $(selector).dispatchEvent(new window.Event('input'));
  }
  return {panel,$,input,root,window};
}

test('В сборку редактора входят 38 обычных сказок с прозой и стихами', () => {
  const stories = taleSources();
  assert.equal(stories.length,38);
  assert.equal(new Set(stories.map(s=>s.path)).size, stories.length);
  for (const {path,title,body} of stories) {
    assert.match(path,/^\/skazki\/(narodnye|avtorskie|zarubezh)\/[a-z0-9-]+\/$/);
    assert.ok(!DUET_SLUGS.includes(path.split('/').at(-2)));
    assert.ok(title.length >= 2 && title.length <= 110);
    assert.ok(body.length >= 20 && body.length <= 70000 && body.split('\n').length <= 4001);
    assert.doesNotMatch(body,/[<>]/);
    assert.doesNotMatch(body.replaceAll('\n',''),/\p{Cc}/u);
    assert.ok(Buffer.byteLength(JSON.stringify({title,body,path})) < 192*1024-256);
  }
  assert.match(stories.find(s=>s.path.includes('rybake')).body, /[^\n]\n[^\n]/);
});

test('Исходник, предпросмотр, черновик, публикация, возврат и удаление',async t=>{
  const calls = [];
  let row;
  const {panel,$,input,root} = admin(t,async req=>{
    calls.push(req);
    if (req.action === 'tales.list') return {items:[]};
    if (req.action === 'tales.save') row = {id:10,revision:1,path:req.path,draft:req.draft,live:null};
    if (req.action === 'tales.publish') row = {...row,revision:2,live:row.draft};
    if (req.action === 'tales.unpublish') row = {...row,revision:3,live:null};
    if (req.action === 'tales.delete') row = null;
    return {changedId:10,items:row?[row]:[]};
  });
  await panel.load();
  $('#te-list button').click();
  await tick();
  assert.equal($('#te-title').readOnly,true);
  assert.equal($('#te-body').value,original.body);
  input('#te-body','<img src=x>Читаем новый текст вместе!');
  assert.equal($('#te-save').disabled,true);
  $('#te-preview-toggle').click();
  assert.equal($('#te-preview img'),null);
  assert.match($('#te-preview p').textContent,/<img/);
  $('#te-preview-toggle').click();
  input('#te-body',draft.body);
  assert.equal(panel.dirty(),true);
  assert.equal($('#te-publish').disabled,true);
  $('#te-save').click();
  assert.equal(panel.busy(),true);
  await tick();
  assert.equal(panel.dirty(),false);
  assert.equal(calls.at(-1).path,original.path);
  assert.equal(calls.at(-1).draft.body,draft.body);
  assert.equal($('#te-publish').disabled,false);
  $('#te-publish').click();
  await tick();
  assert.equal(calls.at(-1).revision,1);
  assert.equal(calls.at(-1).draft,undefined);
  assert.equal($('#te-delete').hidden,true);
  assert.equal($('#te-remove').textContent,'Вернуть исходник на сайт');
  $('#te-remove').click();
  await tick();
  assert.equal(calls.at(-1).revision,2);
  assert.equal($('#te-delete').hidden,false);
  $('#te-delete').click();
  await tick();
  assert.equal(calls.at(-1).revision,3);
  assert.equal($('#te-title').readOnly,false);
  assert.equal($('#te-body').value,'');
  panel.reset();
  assert.equal(root.textContent,'');
});

test('Конфликт сохраняет несохранённые правки, сброс блокирует поздние ответы',async t=>{
  const row = {id:4,revision:10,path:'',draft,live:null};
  let finish;
  const {panel,$,input,root,window} = admin(t,async req=>{
    if (req.action === 'tales.list') return {items:[{...row,draft:{title:draft.title}}]};
    if (req.action === 'tales.get') return {item:row};
    if (req.draft.body.endsWith('!')) throw Object.assign(Error(),{code:'conflict'});
    return new Promise(resolve=>{finish=resolve});
  });
  await panel.load();
  $('#te-list button').click();
  await tick();
  assert.equal($('#te-body').value,draft.body);
  input('#te-body',draft.body+'!');
  window.confirm = () => false;
  $('#te-new').click();
  assert.equal($('#te-body').value,draft.body+'!');
  $('#te-save').click();
  await tick();
  assert.equal(panel.dirty(),true);
  assert.match($('#te-status').textContent,/другая версия/);
  assert.equal($('#te-save').disabled,true);
  await panel.load();
  $('#te-list button').click();
  await tick();
  input('#te-body',draft.body+'?');
  $('#te-save').click();
  panel.reset();
  finish({items:[row],changedId:4});
  await tick();
  assert.equal(root.childElementCount,0);
  assert.equal(panel.busy(),false);
  assert.equal(panel.dirty(),false);
});

function publicPage(t,url,html,fetch) {
  const {window} = new JSDOM(html,{url:'https://bukwosha.ru'+url});
  const {document,location} = window;
  const globals = {window,document,location,fetch};
  const saved = Object.fromEntries(Object.keys(globals).map(k=>[k,globalThis[k]]));
  Object.assign(globalThis,globals);
  t.after(()=>{window.close();Object.assign(globalThis,saved)});
  const node = (tag,cls='',text='')=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
  const button = (text,onclick)=>Object.assign(node('button','mw-btn',text),{onclick});
  const link = (text,href)=>Object.assign(node('a','mw-btn',text),{href});
  return {
    hero:document.querySelector('main'),node,button,link,
    panel:title=>node('section','mw',title),note:text=>node('p','',text),
  };
}

test('Правка сохраняет иллюстрации, источник и запись. Слоги и дуэт остаются неизменными',async t=>{
  const html = '<main><section class="tale-text"><p>Старый</p><figure></figure><p>текст.</p><p class="subscribe__note">Источник</p><audio></audio></section></main>';
  let calls = 0;
  publicPage(t,original.path,html,async (url,options)=>{
    calls++;
    assert.equal(options.credentials,'omit');
    assert.equal(url,'/auth/tales.php?path='+encodeURIComponent(original.path));
    return ok({item:{...original,body:'Первая строка\nВторая строка\n\nАбзац <img src=x>.'}});
  });
  const story = document.querySelector('section');
  const figure = story.querySelector('figure'), audio = story.querySelector('audio');
  story.setAttribute('data-duet','');
  await applyTaleEdits(story,original.path,original.title);
  story.removeAttribute('data-duet');
  await applyTaleEdits(story,'/skazki/po-slogam/repka/',original.title);
  assert.equal(calls,0);
  assert.match(story.textContent,/Старый/);
  await applyTaleEdits(story,original.path,original.title);
  assert.equal(calls,1);
  assert.equal(story.querySelector('figure'),figure);
  assert.equal(story.querySelector('audio'),audio);
  assert.ok(story.querySelector('p.verse br'));
  assert.ok(story.querySelector('figure + p:not([class])'));
  assert.equal(story.querySelector('.subscribe__note').textContent,'Источник');
  assert.equal(story.querySelector('img'),null);
  assert.doesNotMatch(story.textContent,/Старый/);
  globalThis.fetch = async()=>{throw Error('Offline')};
  story.innerHTML = '<p>Статический текст</p>';
  await applyTaleEdits(story,original.path,original.title);
  assert.equal(story.textContent,'Статический текст');
});

test('Ссылка на новую сказку, страницы, ночная тема и возврат к книгам',async t=>{
  const row = {id:3,path:'',title:draft.title};
  const args = publicPage(t,'/skazki/#tale-3','<main></main>',async url=>url.endsWith('?id=3')
    ? ok({item:{...row,body:'Первый абзац. '.repeat(90)+'\n\nПоследняя строка.'}})
    : ok({items:[row]}));
  await newTales(args);
  const article = document.querySelector('article');
  assert.equal(document.querySelector('#tale-library a').hash,'#tale-3');
  assert.equal(article.querySelector('h3').textContent,row.title);
  assert.match(article.textContent,/Первый абзац/);
  assert.doesNotMatch(article.textContent,/Последняя строка/);
  const [night,previous,next] = article.querySelectorAll('button');
  night.click();
  assert.ok(article.classList.contains('mw-night'));
  next.click();
  assert.match(article.textContent,/Последняя строка/);
  previous.click();
  assert.match(article.textContent,/Первый абзац/);
  window.history.replaceState(null,'','#tale-library');
  window.dispatchEvent(new window.HashChangeEvent('hashchange'));
  assert.equal(article.hidden,true);
});
