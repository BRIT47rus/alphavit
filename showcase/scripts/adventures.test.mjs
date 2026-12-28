// node --test showcase/scripts/adventures.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { alphabet, themes, roomUrl, paperUrl, rounds } from './adventure-data.mjs';
import { paperSets } from './adventure-paper.mjs';
import { gameExtras, withLogoGames } from './logogames.mjs';
import { PERVYE_BUKVY } from '../src/data/pervye-bukvy.mjs';
import { PAROLI } from '../src/data/paroli.mjs';
import { VB_SHEETS } from '../src/data/volshebnaya-bukva.mjs';
import { AVTO_SOUNDS } from '../src/data/avtomatizatsiya.mjs';

const site='https://bukwosha.ru';
const asset = path => assert.ok(existsSync(new URL('../src/assets/'+path,import.meta.url)),path);

test('В комнате у каждого занятия есть свой предмет, лист А4 и две соседние темы',()=>{
  const pages=gameExtras(site);
  const room=pages.find(p=>p.url===roomUrl).html;
  const print=pages.find(p=>p.url===paperUrl).html;
  const prizes=new Set();
  for(const [id,[,,prize,,paper,...related]] of Object.entries(themes)){
    assert.ok(room.includes(`data-furniture="${id}"`));
    assert.ok(print.includes(`id="paper-${paper}"`));
    assert.equal(new Set([id,...related]).size,3);
    related.forEach(s=>assert.ok(themes[s]));
    prizes.add(prize);
  }
  assert.equal(prizes.size,11);
  for(const html of [room,print]){
    for(const [,file] of html.matchAll(/<img [^>]*src="\/img\/([^"]+)"/g))asset(file);
    for(const [,json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(json);
  }
});

test('Все буквы имеют модели и бумажные развёртки',()=>{
  assert.equal(new Set(alphabet).size,33);
  const sheets=paperSets.find(s=>s.id==='abc').pages;
  [...alphabet].forEach((letter,i)=>{
    asset(`logogames/play/abc-${i}.webp`);
    assert.equal(sheets[i][0],'Буква '+letter);
  });
  assert.equal(paperSets.flatMap(s=>s.pages).length,50);
});

test('Буквы и последние слоги дают пароль, альтернативные ответы принимаются',()=>{
  for (const [id,sheets] of [['key',PERVYE_BUKVY],['syllables',PAROLI]]){
    for(const sheet of sheets) for(const task of rounds(id,sheet.slug)){
      assert.equal(task.clues.map(c=>id==='key'?c.name[0]:c.parts.at(-1)).join(''),task.name);
    }
  }
  for(const sheet of VB_SHEETS) rounds('magic',sheet.slug).forEach((task,i)=>{
    assert.equal(task.spells.length,1+sheet.items[i].alts.length);
    for(const spell of task.spells){
      assert.equal(spell.add+task.name,spell.name);
      assert.ok(spell.icon || spell.img);
    }
  });
});

test('В каждом выпуске поезда можно выбирать между разными ответами',()=>{
  for(const sound of AVTO_SOUNDS) for(let i=1;i<=(sound.issues?.length||1);i++){
    const items=rounds('voice',sound.slug,i);
    assert.ok(items.length>=2);
    assert.equal(new Set(items.map(t=>t.name)).size,items.length);
    for(const t of items)assert.ok(t.name && (t.img || t.icon || t.name.length<=3),t.name);
  }
});

test('На старом адресе остаётся упражнение и появляются игра, разметка и ссылки',()=>{
  const url='/pechat/volshebnaya-bukva/vypusk-1/';
  const h=withLogoGames(url,'<head></head><body><main><h1>Выпуск 1</h1><section class="section-card" id="game"></section></main></body>',site);
  assert.ok(h.includes('id="game"'));
  assert.ok(h.includes('id="adventure"'));
  assert.ok(h.includes(roomUrl) && h.includes(paperUrl+'#paper-memory'));
  const schema=JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(schema['@type'],'Game');
  assert.equal(schema.url,site+url+'#adventure');
});
