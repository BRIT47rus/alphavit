import * as T from 'three';
import {star} from './toymaker.js';

const duration = 4.6;
const {sin, cos, PI} = Math;
const {smoothstep, clamp} = T.MathUtils;

// Синяя птичка из сада собрана из одинаковых сфер. Копируем только
// локальные матрицы и цвета. В полёте двигаются два крыла от плеча.
function bluebird(source) {
  const mesh = new T.InstancedMesh(source.children[0].geometry,
    new T.MeshLambertMaterial(), source.children.length);
  const wings = [];
  source.children.forEach((part,i) => {
    part.updateMatrix();
    mesh.setMatrixAt(i,part.matrix);
    mesh.setColorAt(i,part.material.color);
    if (part.name === 'Wing') wings.push({i,side:Math.sign(part.position.x)});
  });
  mesh.position.y = -.26;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0,.26,0),.64);
  const wing = new T.Object3D();
  wing.scale.set(.225,.053,.155);
  const body = new T.Group();
  body.add(mesh);
  return {body, pose(t) {
    const a = t * 1.94;
    body.position.set(.56 - .89*cos(a), 2.91 + .21*cos(2*a) + .043*sin(13*t), -3.27 + .094*sin(a));
    body.rotation.set(-.06*cos(2*a), .86*sin(a)+.34*cos(a), .14*cos(a));
    const beat = .97*sin(15*t);
    for (const {i,side} of wings) {
      wing.position.set(side*(.127+.18*cos(beat)),.22+.18*sin(beat),-.045);
      wing.rotation.z = side*beat;
      wing.updateMatrix();
      mesh.setMatrixAt(i,wing.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }};
}

function nightStar(map) {
  const body = new T.Group();
  const light = star(body,0,0,0,.196);
  light.material = new T.MeshBasicMaterial({color:0xffe684,toneMapped:false});
  const glow = new T.Sprite(new T.SpriteMaterial({
    map,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  }));
  glow.position.z = -.095;
  body.add(glow);
  return {body, pose(t) {
    body.position.set(.56+.83*sin(t*1.91),2.75+.39*cos(t*3.82),-3.49);
    light.rotation.set(0,.56,.33*sin(4*t));
    glow.scale.setScalar(.91+.22*sin(t*5));
  }};
}

function raindrop() {
  const profile = [[0,-.17],[.082,-.15],[.126,-.096],[.137,-.03],[.123,.023],[.051,.13],[0,.24]];
  const body = new T.Group();
  const water = new T.Mesh(
    new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16),
    new T.MeshPhongMaterial({color:0x45b2ed,shininess:85}),
  );
  const glint = new T.Mesh(new T.SphereGeometry(.036,10,7),new T.MeshBasicMaterial({color:0xfffcf8}));
  glint.position.set(.025,.003,.121);
  glint.scale.y = 1.52;
  body.add(water,glint);
  return {body, pose(t) {
    // У переплёта капелька задерживается, собирается и скатывается дальше.
    const run = smoothstep(t,.52,1.63) + smoothstep(t,2.24,4.35);
    body.position.set(1.02+.133*sin(run*3.33),3.22-.52*run,-3.595);
    body.rotation.z = .12*cos(3.33*run);
    water.scale.y = .89+.29*Math.abs(sin(PI*run));
  }};
}

export function createWindowWatch({room,cat,life,places,reduced}) {
  const visitors = new Map();
  const gaze = {x:0,y:0};
  let guest, elapsed, previous, yaw, lastYaw, still;

  function start() {
    cancel();
    if (cat.sleeping || cat.state!=='idle' || cat.habit) return;
    const kind = life.weather==='rain' ? 'drop' : life.night ? 'star' : 'bird';
    if (!visitors.has(kind)) {
      const item = kind==='drop' ? raindrop() : kind==='star' ?
        nightStar(places.details.haloMap) : bluebird(places.details.bird);
      item.body.name = 'WindowVisitor-' + kind;
      room.group.add(item.body);
      visitors.set(kind,item);
    }
    guest = visitors.get(kind);
    guest.body.visible = true;
    elapsed = 0;
    still = reduced.matches;
    previous = cat.gaze;
    yaw = lastYaw = cat.restYaw;
    update(0);
    return kind;
  }

  function cancel() {
    if (!guest) return;
    guest.body.visible = false;
    guest = null;
    if (cat.gaze===gaze) cat.gaze = previous;
    if (cat.state==='idle' && cat.restYaw===lastYaw) cat.faceYaw(yaw);
  }

  function update(dt) {
    if (!guest) return;
    elapsed += dt;
    if (elapsed>=duration || cat.sleeping || cat.state!=='idle' || cat.habit) return cancel();
    if (still !== reduced.matches) return cancel();
    if (still && elapsed>0) return;
    const t = still ? 1.57 : elapsed;
    guest.pose(t);
    const amount = smoothstep(t,0,.38) * (1-smoothstep(t,duration-.48,duration));
    guest.body.scale.setScalar(amount);
    if (still) return;

    // Часть поворота выполняет корпус, остальное — голова в Cat.trackFace.
    const p = guest.body.position, here = cat.group.position;
    const turn = Math.atan2(p.x-here.x, here.z-p.z);
    lastYaw = PI-.55*turn;
    cat.faceYaw(lastYaw);
    gaze.x = clamp(turn*1.36,-1.23,1.23);
    gaze.y = clamp((1.68-p.y)*1.32,-1.9,-.35);
    if (cat.gaze!==gaze) previous = cat.gaze;
    cat.gaze = gaze;
  }

  return {start, update, cancel, get active(){return !!guest}};
}
