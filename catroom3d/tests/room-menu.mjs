import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {labelAction, wireRoomMenu} from '../src/room-menu.js';
import {roomPicture} from '../src/room-pictures.js';

test('У шести комнат разные иллюстрации и доступный переключатель в шапке',t=>{
  const {window}=new JSDOM(readFileSync(new URL('../index.html',import.meta.url),'utf8'));
  t.after(()=>window.close());
  const button=window.document.getElementById('roomSwitch');
  assert.equal(button.getAttribute('aria-controls'),'album');
  assert.match(button.getAttribute('aria-label'),/Выбрать комнату/);
  const pics=['hall','kitchen','bath','bedroom','games','attic'].map(roomPicture);
  assert.equal(new Set(pics).size,6);
  for(const pic of pics){
    const root=new window.DOMParser().parseFromString(pic,'image/svg+xml').documentElement;
    assert.equal(root.localName,'svg');
    assert.equal(root.getAttribute('aria-hidden'),'true');
    assert.equal(root.getAttribute('viewBox'),'0 0 128 80');
  }
  assert.equal(roomPicture('unknown'),'');
});

function openRoom(t) {
  const {window} = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  globalThis.document = window.document;
  t.after(() => { window.close(); delete globalThis.document; });
  const menu = wireRoomMenu();
  return Object.assign(id => document.getElementById(id), {menu});
}

test('С панели открывается только один раздел. Еда стартует от видимой кнопки', t => {
  const get = openRoom(t);
  const triggers = [...document.querySelectorAll('.category')];
  assert.equal(triggers.length, 4);
  assert.ok(get('actionTray').hidden);
  assert.ok(get('roomMenu').hidden);
  for (const button of triggers) {
    get('menuBtn').click();
    assert.ok(!get('roomMenu').hidden);
    button.click();
    assert.ok(get('roomMenu').hidden);
    assert.equal(button.getAttribute('aria-expanded'), 'true');
    assert.equal(document.querySelectorAll('#actionTray section:not([hidden])').length, 1);
    assert.equal(document.querySelectorAll('.category[aria-expanded=true]').length, 1);
    assert.ok(!get(button.getAttribute('aria-controls')).hidden);
    assert.ok(!get('actionTray').hasAttribute('data-food-only'));
    get('trayClose').click();
    assert.equal(document.activeElement,button);
    get('menuClose').click();
  }
  get('menuBtn').click();
  get('careBtn').click();
  let visible;
  const fish = document.querySelector('[data-food=fish]');
  fish.onclick = () => { visible = !fish.closest('[hidden]'); };
  fish.click();
  assert.ok(visible);
  assert.ok(get('actionTray').hidden);
  assert.equal(document.activeElement, get('menuBtn'));
});

test('От миски и шкафа открывается сразу нужный раздел, закрытие возвращает в комнату', t => {
  const get=openRoom(t);
  for(const id of ['careBtn','dressBtn']){
    get.menu.open(id);
    assert.equal(get('actionTray').hasAttribute('data-food-only'),id==='careBtn');
    assert.ok(get.menu.visible);
    assert.ok(!get(get(id).getAttribute('aria-controls')).hidden);
    assert.ok(get('roomMenu').hidden);
    get('trayClose').click();
    assert.ok(!get.menu.visible);
    assert.equal(document.activeElement,get('menuBtn'));
  }
});

test('Масштаб можно менять несколько раз. Сброс, Escape и касание сцены закрывают панели', t => {
  const get = openRoom(t);
  get('menuBtn').click();
  get('placesBtn').click();
  get('cameraBtn').click();
  assert.ok(get('actionTray').hidden);
  get('near').click();
  get('far').click();
  assert.ok(!get('viewTools').hidden);
  get('viewResetBtn').click();
  assert.ok(get('viewTools').hidden);
  get('menuBtn').click();
  get('playBtn').click();
  document.dispatchEvent(new document.defaultView.KeyboardEvent('keydown', {key:'Escape'}));
  assert.equal(document.activeElement, get('playBtn'));
  assert.ok(get('actionTray').hidden);
  get('playBtn').click();
  get('scene-canvas').dispatchEvent(new document.defaultView.Event('pointerdown', {bubbles:true}));
  assert.ok(get('actionTray').hidden);
  assert.equal(get('playBtn').getAttribute('aria-expanded'), 'false');
});

test('У сна и выхода во двор меняются иконка и действие, кнопки остаются на месте', t => {
  const get = openRoom(t);
  for (const [id,icon,label] of [['sleepBtn','☀️','Встать'],['exit','🏠','Домой']]) {
    const button = get(id);
    labelAction(id,icon,label);
    assert.equal(button, get(id));
    assert.equal(button.querySelector('[aria-hidden=true]').textContent, icon);
    assert.equal(button.textContent, icon+label);
  }
});
