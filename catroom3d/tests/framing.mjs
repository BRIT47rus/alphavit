import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detailFrame} from '../src/framing.js';

function projectCenter(name, width, height, insets, unit, panel) {
  const {right, up, zoom} = detailFrame(name, width, height, insets, unit, panel);
  const x = width / 2 - right * unit * zoom;
  const y = (height + insets.top - insets.bottom) / 2 + .32 * unit + up * unit * zoom;
  return {x, y, zoom};
}

test('На телефоне открытый сундук помещается между показателями и игрушками', () => {
  const unit = 320 / 11;
  const {x,y,zoom} = projectCenter('toybox',320,568,{top:120,bottom:112},unit,{left:6,top:321});
  assert.equal(x,160);
  assert.ok(zoom > 1.8);
  assert.ok(y - unit * zoom > 120 && y + unit * zoom < 321);
});

test('При повороте телефона шкаф остаётся слева от панели и виден целиком', () => {
  const unit = 24;
  const {x,y,zoom} = projectCenter('wardrobe',568,320,{top:60,bottom:6},unit,{left:379,top:98});
  assert.ok(x + 1.2 * unit * zoom < 379 && x - 1.2 * unit * zoom > 0);
  assert.ok(y - 1.2 * unit * zoom > 60 && y + 1.2 * unit * zoom < 314);
  assert.ok(zoom > 2);
});

test('Котёнок в центре доступной области при разной высоте меню', () => {
  for (const [width,height,top,bottom,unit] of [[320,568,120,112,29],[568,320,60,6,24],[1090,740,85,110,52]]) {
    const {x,y,zoom} = projectCenter('kitten',width,height,{top,bottom},unit);
    assert.equal(x,width/2);
    assert.equal(y,(top+height-bottom)/2);
    assert.ok(zoom > 2 && zoom <= 3.35);
  }
});

test('Окно и когтеточка в центре телефона, на широком экране остаётся место для комнаты', () => {
  for(const name of ['perch','window']){
    const phone=projectCenter(name,320,568,{top:120,bottom:112},320/11);
    assert.ok(Math.abs(phone.x-160)<18);
    const wide=projectCenter(name,960,640,{top:86,bottom:106},43);
    assert.ok(wide.x>520 && wide.x<=624);
    assert.ok(wide.y-2.25*43*wide.zoom>86);
  }
});
