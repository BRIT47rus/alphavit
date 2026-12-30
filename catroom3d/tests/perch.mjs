import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group, Object3D, Vector3} from '../vendor/three.module.js';
import {createPerch, perchFlight} from '../src/perch.js';

function setup(scale) {
  const tower = new Group(), seat = new Object3D();
  tower.position.set(3.28, 0, -3.14);
  seat.name = 'PerchSeat';
  seat.position.set(.14, 2.445, .18);
  tower.add(seat);
  const cat = {
    group:new Group(), motion:new Group(), shadow:new Group(), state:'idle',
    gesture(name){this.habit=name},
    faceYaw(angle){this.group.rotation.y=angle},
  };
  cat.group.add(cat.motion,cat.shadow);
  cat.group.position.set(2.27,.026,-2.02);
  cat.group.scale.setScalar(scale);
  cat.shadow.material = {opacity:.78};
  const reduced={matches:false}, events=[];
  const perch=createPerch({cat,tower,reduced,audio:{purr:()=>events.push('purr')},release:()=>events.push('end')});
  const frames=count=>{for(let i=0;i<count;i++)perch.update(1/60)};
  return {cat,seat,reduced,perch,events,frames};
}

test('Отрыв и касание совпадают с кадрами Jump. При спуске дуга проходит тот же путь', () => {
  const height=2.419;
  assert.equal(perchFlight(.88,false,height).altitude,0);
  assert.equal(perchFlight(1.59,false,height).altitude,height);
  assert.ok(perchFlight(1.4,false,height).altitude>height+.35);
  for(let frame=0;frame<=60;frame++){
    const time=frame/24;
    const up=perchFlight(time,false,height), down=perchFlight(2.5-time,true,height);
    assert.ok(Math.abs(up.altitude-down.altitude)<1e-8);
    assert.ok(Math.abs(up.fraction-down.fraction)<1e-8);
  }
});

test('Лапы и тень над подушкой при обоих масштабах. Возврат на исходное место', () => {
  for(const size of [1.12,1.21]){
    const {cat,seat,perch,events,frames}=setup(size);
    const start=cat.group.position.clone();
    assert.ok(perch.start());
    assert.ok(!perch.start());
    frames(156);
    assert.equal(cat.habit,'Sit');
    const top=seat.getWorldPosition(new Vector3());
    assert.ok(cat.motion.getWorldPosition(new Vector3()).distanceTo(top)<1e-6);
    assert.ok(cat.shadow.getWorldPosition(new Vector3()).distanceTo(top)<.01);
    assert.ok(cat.group.position.equals(start));
    frames(300);
    assert.ok(!perch.active);
    assert.ok(cat.motion.getWorldPosition(new Vector3()).equals(start));
    assert.deepEqual(events,['purr','end']);
  }
});

test('Повторный тап на площадке, отмена в воздухе и уменьшенное движение', () => {
  const {cat,perch,events,frames,reduced}=setup(1.21);
  perch.start();frames(144);
  perch.descend();
  assert.equal(cat.habit,'Jump');
  frames(74);
  assert.ok(cat.motion.position.y>0);
  perch.cancel();perch.cancel();frames(180);
  assert.equal(cat.habit,null);
  assert.equal(cat.motion.position.length(),0);
  assert.deepEqual(events,['purr','end']);
  perch.start();frames(120);reduced.matches=true;frames(1);
  assert.ok(!perch.active && !perch.start());
  assert.equal(cat.shadow.position.y,.061);
});
