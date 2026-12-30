import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../vendor/three.module.js';
import {createCuriosity} from '../src/curiosity.js';
import {createBallOffer,offerDistance} from '../src/offer-ball.js';

function setup(owned){
  const events=[];
  const cat={
    group:new Group(),motion:new Group(),idleTime:0,state:'idle',faceYaw(){},
    async moveTo(x,z,{autonomous}){
      assert.equal(autonomous,true);
      this.group.position.set(x,0,z);
      return true;
    }
  };
  cat.group.add(cat.motion);
  const ball=new Group();
  ball.position.set(1.34,.36,1.86);
  ball.visible=owned;
  const rolling={ball,reset(id){assert.equal(id,'ball');ball.visible=true},stop(){}};
  const walk={starters:()=>[],visitPath:p=>[{x:p.x,z:p.z}]};
  const peek={begin(){events.push('peek');this.active=true},update(){this.active=false},cancel(){this.active=false}};
  const life=createCuriosity(cat,walk,{
    rolling,offer:createBallOffer(cat,rolling),offerDistance,peek,hidingPlaces:[{x:-3.49,z:1.96,yaw:.68}],
    invite:()=>events.push('play')
  });
  async function frames(seconds){
    for(let i=0;i<seconds*30;i++){
      life.update(1/30,false);
      await Promise.resolve();
    }
  }
  return {ball,cat,life,events,frames};
}

test('Один круг до сна. Временный мяч уходит, свой остаётся у ребёнка',async()=>{
  for(const owned of [false,true]){
    const {cat,ball,life,frames,events}=setup(owned);
    await frames(8);
    assert.ok(life.offered&&ball.visible);
    assert.ok(Math.abs(ball.position.distanceTo(cat.group.position.clone().setY(.36))-offerDistance)<.001);
    await frames(40);
    assert.deepEqual(events,['play','peek']);
    assert.equal(ball.visible,owned);
    assert.equal(life.active,false);
    assert.equal(cat.group.position.x,-.05);
  }
});

test('Отмена во время переноски, переход в ночь и касание в конце приглашения',async()=>{
  for(const owned of [false,true]){
    const {cat,ball,life,frames,events}=setup(owned);
    const original=ball.position.clone();
    await frames(5.5);
    assert.ok(life.carrying&&cat.hug>0);
    life.cancel();
    assert.equal(ball.visible,owned);
    assert.ok(ball.position.equals(original));
    assert.equal(cat.hug,0);
    cat.night=true;
    await frames(30);
    assert.deepEqual(events,[]);
  }
  const {ball,life,frames}=setup(false);
  await frames(13.2);
  assert.ok(life.offered&&ball.scale.x<1);
  life.cancel(true);
  assert.equal(ball.scale.x,1);
  assert.ok(life.offered&&ball.visible);
  life.update(.04,true);
  assert.ok(!life.active&&!ball.visible);
});
