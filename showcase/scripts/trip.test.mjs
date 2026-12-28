import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync,readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { gameExtras,withLogoGames } from './logogames.mjs';
import { mapUrl,kitUrl,gamesUrl,topics,guideUrl,ports,extras } from './trip-content.mjs';
import { SITE_URL } from '../src/config.mjs';
import { tales,practice,related } from './workshop-pages.mjs';
import { BUKVY_ZADANIYA } from '../src/data/bukvyZadaniya.mjs';
const pages = new Map(gameExtras(SITE_URL).map(({url,html})=>[url,withLogoGames(url,html,SITE_URL)]));

test('Из прописи и раскраски можно вернуться к той же букве',()=>{
  for(const {slug} of BUKVY_ZADANIYA){
    const game='/pechat/logopediya/bukvy/'+slug+'/';
    const links=practice('letters',game);
    for(const prefix of ['/pechat/propisi/','/raskraski/']){
      const target=prefix+'bukva-'+slug+'/';
      assert.ok(links.some(([url])=>url===target));
      assert.ok(related(target,'<main></main>').includes(game+'#adventure'));
    }
  }
});

test('В каждой истории есть доступные ответы и записи слов для всех глав',()=>{
  const window={};
  runInNewContext(readFileSync(new URL('../src/scripts/quest-cues.js',import.meta.url),'utf8'),{window});
  for(const [key,url,,,chapters] of tales){
    assert.ok(pages.get(mapUrl).includes(url));
    assert.ok(pages.get(url).includes('data-chapters'));
    for(const [i,[,,word,choices,targets]] of chapters.entries()){
      assert.ok(existsSync(new URL('../src/assets/audio/words/'+word+'.mp3',import.meta.url)));
      assert.ok(window.questCues[word]);
      const chapter='tale-'+key+(i+1);
      assert.ok(existsSync(new URL('../src/assets/audio/frazy/'+chapter+'.mp3',import.meta.url)));
      assert.match(window.questCues[chapter],/^[0-3]+$/);
      if(i!==chapters.length-1)assert.ok(targets.length&&targets.every(n=>choices[n]));
    }
  }
});

test('Обе карты ведут к сказке с доступной озвучкой',()=>{
  const story='/poleznoe/zvezda-dlya-pushi/';
  const adjacent=withLogoGames('/priklyucheniya/','<head></head><div class="mw journey" data-adventure>',SITE_URL);
  for(const html of [pages.get(mapUrl),adjacent])assert.ok(html.includes('href="'+story+'"'));
  const html=pages.get(story);
  const schemas=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(schemas.some(([,body])=>JSON.parse(body)['@type']==='Game'));
  assert.ok(html.indexOf('/js/journey.js')<html.indexOf('/js/star-story.js'));
  const window={};
  runInNewContext(readFileSync(new URL('../src/scripts/quest-cues.js',import.meta.url),'utf8'),{window});
  const cues=Object.entries(window.questCues).filter(([name])=>name.startsWith('quest-'));
  assert.equal(cues.length,20);
  for(const [name,frames] of cues){
    assert.match(frames,/^[0-3]+$/);
    assert.ok(existsSync(new URL('../src/assets/audio/frazy/'+name+'.mp3',import.meta.url)),name);
  }
});

test('Награды на полке разделены по профилям и учитывают каждую локацию один раз',()=>{
  const source=readFileSync(new URL('../src/scripts/journey.js',import.meta.url),'utf8');
  const data=new Map([['bukwosha:trip:total','2'],['bukwosha_adventure_v1_2','{"stage":4,"done":[4,4,5,9]}']]);
  function child(id){
    data.set('bukwosha_family',String(id));
    const window={};
    runInNewContext(source,{window,location:{pathname:'/kot/'},localStorage:{
      getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value))
    }});
    return window.BukwoshaJourney;
  }
  const guest=child(0);
  assert.equal(guest.progress().count,2);
  const profile=child(2);
  assert.equal(profile.progress().places,5);
  assert.equal(profile.progress().friends,3);
  profile.put('bukwosha:trip:lamp','1');
  profile.put('bukwosha:logogames:sticker:voice','1');
  assert.equal(profile.progress('voice').count,6);
  assert.equal(profile.progress().count,7);
  profile.put('bukwosha:trip:total','105');
  assert.equal(profile.progress().count,105);
  assert.equal(child(1).progress().count,0);
  assert.equal(child(0).progress().count,2);
});

test('Каждый остров ведёт на второе задание, QR-код на листе ведёт туда же',()=>{
  const map=pages.get(mapUrl);
  const kit=pages.get(kitUrl);
  const links=[...map.matchAll(/data-port="(\w+)" href="([^"]+)"/g)];
  assert.equal(links.length,11);
  for(const [,id,link] of links){
    assert.ok(link.endsWith('#mission'));
    assert.ok(kit.includes('id="sheet-'+id+'"'));
    assert.ok(kit.includes('QR-код: '+SITE_URL+link+'"'));
  }
  assert.equal((kit.match(/class="sheet__qr"/g)||[]).length,28);
  assert.ok(kit.includes('id="sheet-passport"')&&kit.includes('id="sheet-stamps"'));
  for(const [id] of ports)assert.ok(kit.includes('id="sheet-diploma-'+id+'"'));
});
test('Тематические страницы ссылаются на существующие игры и листы',()=>{
  const ids=new Set([...ports,...extras].map(t=>t[0]));
  assert.equal(ids.size,20);
  for(const [slug,,,,...games] of topics){
    const html=pages.get(guideUrl(slug));
    assert.ok(html.includes('href="'+mapUrl+'"'));
    for(const id of games)assert.ok(ids.has(id));
    for(const id of games.slice(0,2))assert.ok(html.includes(kitUrl+'#sheet-'+id));
    for(const id of games.slice(2))assert.ok(pages.get(gamesUrl).includes('id="play-'+id+'"'));
  }
  for(const html of pages.values()){
    for(const [,json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(json);
  }
});
test('На месте 11 островов, 105 фигурок и 6 аксессуаров',()=>{
  const check=name=>assert.ok(existsSync(new URL('../src/assets/logogames/trip/'+name+'.webp',import.meta.url)),name);
  for(let i=0;i<11;i++)check('port-'+i);
  for(let i=0;i<6;i++)check('wear-'+i);
  [33,20,15,12,10,15].forEach((n,k)=>{for(let i=0;i<n;i++)check(`mini-${k}-${i}`);});
});
