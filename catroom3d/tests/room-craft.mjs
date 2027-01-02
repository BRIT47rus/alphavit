import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

const hooks=registerHooks({resolve(name,ctx,next){
  if(name==='three'||name.startsWith('three/addons/')){
    const file=name==='three'?'three.module.js':name.slice(6);
    return {url:new URL('../vendor/'+file,import.meta.url).href,shortCircuit:true};
  }
  return next(name,ctx);
}});
const T=await import('three');
const {createRoomCraft}=await import('../src/room-craft.js');
const {treasureChest}=await import('../src/treasure-chest.js');
hooks.deregister();

const rooms={kitchen:'Toast',bath:'Sailboat',bedroom:'MoonCushion',games:'Pinwheel',attic:'Compass'};
function setup(){
  const areas=Object.fromEntries(['hall',...Object.keys(rooms)].map(key=>[key,new T.Group()]));
  return {areas,craft:createRoomCraft(areas)};
}
function pose(mesh){
  mesh.updateMatrix();
  return mesh.matrix.toArray();
}

test('Крышка несёт карту, открывается по касанию и возвращается при уходе с чердака',()=>{
  const {areas,craft}=setup();
  const chest=treasureChest(areas.attic);
  craft.update('attic',0);
  const lid=areas.attic.getObjectByName('TreasureLid');
  const map=lid.getObjectByName('TreasureMap');
  const origin=map.getWorldPosition(new T.Vector3());
  assert.ok(origin.distanceTo(new T.Vector3(-2.8,1.134,0))<1e-6);
  assert.equal(lid.parent.userData.interactive,'treasure');
  chest.open();chest.update(.24,false);
  assert.ok(lid.rotation.z>0&&lid.rotation.z<1.28);
  assert.ok(map.getWorldPosition(new T.Vector3()).y>origin.y);
  chest.update(3.5,false);
  assert.equal(lid.rotation.z,0);
  chest.open();chest.update(.01,true);
  assert.equal(lid.rotation.z,1.28);
  chest.close();
  assert.ok(origin.distanceTo(map.getWorldPosition(new T.Vector3()))<1e-6);
});

test('Детали появляются при первом визите, занимают два меша и пропускают тапы',t=>{
  const {areas,craft}=setup();
  craft.update('hall',.016);
  for(const area of Object.values(areas))assert.equal(area.children.length,0);
  for(const key of Object.keys(rooms)){
    craft.update(key,.016);
    const meshes=areas[key].children;
    assert.equal(meshes.length,2);
    let triangles=0;
    for(const mesh of meshes){
      assert.ok(mesh.isMesh && mesh.material.vertexColors && mesh.userData.noHit);
      assert.equal(mesh.geometry.groups.length,0);
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
      assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
      triangles+=mesh.geometry.index.count/3;
      const {min,max}=new T.Box3().setFromObject(mesh);
      assert.ok(min.x> -3.88 && min.y>0 && min.z> -3.88 && max.x<3.88 && max.y<3.88 && max.z<3.88);
      const hits=[];
      mesh.raycast(null,hits);
      assert.deepEqual(hits,[]);
    }
    t.diagnostic(key+' '+triangles+' triangles');
    assert.ok(triangles<=2200);
    const original=[...meshes];
    craft.update('hall',.016);
    craft.update(key,.016);
    assert.equal(meshes.length,original.length);
    meshes.forEach((mesh,i)=>assert.equal(mesh,original[i]));
  }
});

test('Короткий отклик предмета можно повторить и отключить во всех комнатах',()=>{
  const {areas,craft}=setup();
  const control=setup();
  for(const [key,name] of Object.entries(rooms)){
    craft.update(key,0,0,true);
    const mesh=areas[key].getObjectByName(name);
    const rest=pose(mesh);
    craft.react(key);
    craft.update(key,.26);
    control.craft.update(key,.26);
    const idle=control.areas[key].getObjectByName(name);
    assert.notDeepEqual(pose(mesh),pose(idle));
    craft.update(key,2);
    control.craft.update(key,2);
    assert.deepEqual(pose(mesh),pose(idle));
    craft.update(key,.24,0,true);
    assert.deepEqual(pose(mesh),rest);
    craft.react(key);
    craft.update(key,.31,0,true);
    assert.deepEqual(pose(mesh),rest);
    craft.react(key);
    craft.update(key,.23);
    control.craft.update(key,.23);
    assert.notDeepEqual(pose(mesh),pose(idle));
  }
});

test('Свет на подушке следует за сумерками даже при отключённом движении',()=>{
  const {areas,craft}=setup();
  craft.update('bedroom',0,0,true);
  const moon=areas.bedroom.getObjectByName('MoonCushion');
  const day=moon.material.emissiveIntensity;
  craft.update('bedroom',1,1,true);
  assert.ok(moon.material.emissiveIntensity>day);
});
