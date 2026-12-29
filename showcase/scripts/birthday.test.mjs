import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';

const root=new URL('../../catroom3d/',import.meta.url);
const hooks=registerHooks({resolve(name,context,next){
  if(name==='three')return {url:new URL('vendor/three.module.js',root).href,shortCircuit:true};
  if(name.startsWith('/kot/src/'))return {url:new URL(name.slice(5),root).href,shortCircuit:true};
  return next(name,context);
}});
const {window}=new JSDOM('<main><div class="page"><div class="page-panel"></div></div></main><div id="travelHud"><div id="travelName"></div><div id="travelTask"></div><div id="travelActions"></div><button id="travelBack"></button><button id="travelEnd"></button></div>',{url:'https://bukwosha.ru/roditelyam/#birthday'});
const {localStorage,document,location,Option}=window;
const noop=()=>{};
Object.assign(globalThis,{window,document,localStorage,location,Option,matchMedia:()=>({matches:true}),
  Image:class {set src(value){this.onload()}}});
window.HTMLDialogElement.prototype.showModal=function(){this.open=true};
window.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose()};
window.HTMLElement.prototype.scrollIntoView=noop;
window.HTMLCanvasElement.prototype.getContext=()=>({
  beginPath:noop,ellipse:noop,moveTo:noop,lineTo:noop,fill:noop,stroke:noop,roundRect:noop,
  createLinearGradient:()=>({addColorStop:noop}),quadraticCurveTo:noop,fillText:noop,drawImage:noop
});
localStorage.setItem('bukwosha_family','2');
const find=q=>document.querySelector(q);
const snapshot=()=>JSON.stringify(localStorage);
test.after(()=>{window.close();hooks.deregister()});

test('В кабинете можно подготовить открытку без сохранения имени, даты или достижений',async()=>{
  await import('../src/scripts/world.js');
  const {today}=await import('/kot/src/passport.js');
  await import('../src/scripts/reading-diary.js');
  assert.ok(find('#birthday').open);
  const [day,month]=document.querySelectorAll('#birthday select');
  const [save,clear,card]=document.querySelectorAll('#birthday button');
  const original=snapshot();
  assert.equal(find('#birthday a').getAttribute('href'),'/kot/?birthday-preview');
  await card.onclick();
  const input=find('#birthday-card input');
  input.value='Ника';input.oninput();
  assert.match(find('#birthday-card canvas').getAttribute('aria-label'),/Ника/);
  assert.equal(snapshot(),original);
  find('#birthday-card').close();
  assert.equal(input.value,'');
  assert.equal(find('#birthday-card'),null);
  month.value='02';month.onchange();day.value='29';save.click();
  assert.equal(localStorage.getItem('petBirthday_2'),'"02-29"');
  assert.equal(localStorage.getItem('petBirthday'),null);
  const [m,d]=today().split('-');
  month.value=m;month.onchange();day.value=d;save.click();
  assert.equal(find('#birthday a').getAttribute('href'),'/kot/?birthday');
  clear.click();
  assert.equal(find('#birthday a').getAttribute('href'),'/kot/?birthday-preview');
});

test('Предпросмотр открывает торт и подарок без звука на старте и без наград',async()=>{
  const T=await import('three');
  const {createJourneys,hangBirthdayStars}=await import('../../catroom3d/src/journeys.js');
  const scene=new T.Scene(),sound=[];
  const cat={group:new T.Group(),faceYaw:noop,cancelWalk:noop,wake:noop,celebrate:noop};
  const trip=createJourneys({world:{scene,focusTrip:noop,resetCamera:noop},cat,stars:noop,remember:noop,layout:noop,open:noop,
    rest:noop,isolate:noop,editing:()=>false,ready:()=>true,audio:{chime:()=>sound.push('chime'),purr:()=>sound.push('purr')},clap:()=>sound.push('clap')});
  trip.start('birthday');
  assert.equal(trip.active,false);
  const before=snapshot();
  trip.start('birthday',{preview:true});
  assert.equal(trip.active,true);
  trip.tick(.12);
  assert.deepEqual(sound,[]);
  const candle=find('#travelActions button:last-child');
  assert.match(candle.textContent,/Задуть/);
  candle.click();trip.tick(.32);
  assert.match(candle.textContent,/Открыть подарок/);
  assert.deepEqual(sound,['purr']);
  await candle.onclick();
  assert.ok(find('#birthday-card').open);
  assert.equal(find('#birthday-card input').value,'');
  find('#birthday-card').close();
  trip.stop();
  assert.equal(snapshot(),before);
  const chain=hangBirthdayStars(scene,3.98,-3.45);
  assert.equal(chain.children.length,25);
  scene.updateMatrixWorld(true);
  for(const star of chain.children)assert.ok(star.matrixWorld.elements.every(Number.isFinite));
});
