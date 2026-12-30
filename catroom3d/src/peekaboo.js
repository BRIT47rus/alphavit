import {Euler, Quaternion, QuaternionKeyframeTrack, VectorKeyframeTrack} from 'three';

// Слева от ребёнка — шкафчик, справа — домик. Если проход к одному из
// них закрыт игрушками, планировщик пробует второе место.
export const hidingPlaces = [
  {x:-3.49, z:1.96, yaw:.68, side:1},
  {x:2.35, z:-3.48, yaw:.68, side:-1},
];

const duration = 3.75;
// Секунды, спрятался, выглянул одним глазом, раскрыл обе лапки.
const beats = [
  [0,    0, 0, 0],
  [.25, .1, 0, 0],
  [.66, .9, 0, 0],
  [.86,  1, 0, 0],
  [1.1,  1, 0, 0],
  [1.5,  0, 1, 0],
  [1.8,  0, 1, 0],
  [2.12, 1, 0, 0],
  [2.28, 1, 0, 0],
  [2.71, 0, 0, 1],
  [3.1,  0, 0, 1],
  [3.52, 0, 0,.1],
  [duration,0,0,0],
];

// Сохраняем работу стоп, ушей и хвоста из Sit. Для лапок и корпуса у V5
// свои ключи. Кроссфейд при касании выполняет тот же микшер, что и у ходьбы.
function makeClip(cat, name, side) {
  const clip = cat._clips.get('Sit').clone();
  const times = new Float32Array(beats.map(([time]) => time));
  clip.name = name;
  for (const track of clip.tracks) {
    track.scale(duration / clip.duration);
    if (track.name.endsWith('.morphTargetInfluences')) {
      const keys = cat._face.morphTargetDictionary;
      const width = track.getValueSize();
      track.times = times;
      const neutral = track.values.slice(0,width);
      track.values = new Float32Array(width * beats.length);
      beats.forEach(([,hide,peek,show], i) => {
        const face = track.values.subarray(i*width, (i+1)*width);
        face.set(neutral);
        face[keys.Lids] += .96*hide;
        face[keys.Smile] += .34*peek + .63*show;
        face[keys['Look up']] += .27*peek + .1*show;
        face[keys['Brow.L']] += .28*peek + .17*show;
        face[keys['Brow.R']] += .28*peek + .17*show;
      });
    }
  }
  clip.duration = duration;
  const q = new Quaternion();
  function rotate(bone, pose) {
    const key = bone + '.quaternion';
    const rest = new Quaternion().fromArray(clip.tracks.find(track => track.name === key).values);
    const values = beats.flatMap(([,hide,peek,show]) => {
      const weight = hide + peek + show;
      pose(hide, peek, show);
      return q.normalize().slerp(rest,1-weight).toArray();
    });
    clip.tracks = clip.tracks.filter(track => track.name !== key);
    clip.tracks.push(new QuaternionKeyframeTrack(key,times,values));
  }
  rotate('Spine', (h,p,s) => q.setFromEuler(new Euler(.35*h-.14*p, 0, side*(.49*h-.52*p-.25*s))));
  rotate('Chest', (h,p) => q.setFromEuler(new Euler(.1*h-.14*p, 0, side*(.15*h-.1*p))));
  rotate('Neck', () => q.identity());
  rotate('Head', (h,p,s) => q.setFromEuler(new Euler(.31*(h+p)-.37*s, 0, side*.12*s)));
  for (const [suffix, sign] of [['L',1],['R',-1]]) {
    // Зеркально поднести подушечки к глазам. Сначала отвести только ту
    // лапку, которая ближе к свободному краю мебели.
    rotate('UpperArm'+suffix, (h,p,s) => {
      if (s || (p && sign===side)) q.set(.614,sign*.693,sign*.369,.07);
      else q.set(.358,sign*.511,sign*.389,.677);
    });
    rotate('LowerArm'+suffix, () => q.set(-.146,.021*sign,-.146*sign,.978));
    rotate('Wrist'+suffix, () => q.set(.059,.037*sign,-.015*sign,.997));
    for (const bone of ['UpperArm','LowerArm']) {
      const key = bone + suffix + '.scale';
      clip.tracks = clip.tracks.filter(track => track.name !== key);
      clip.tracks.push(new VectorKeyframeTrack(key,times,beats.flatMap(([,h,p])=>[1,1+.165*(h+p),1])));
    }
  }
  cat._clips.set(name,clip);
  cat._actions.set(name,cat.mixer.clipAction(clip));
  cat._expressive.add(name);
}

export function createPeekaboo(cat) {
  let action = '';
  function begin(place) {
    if (action || cat.sleeping || cat.state!=='idle' || cat.habit || cat._reduced.matches ||
        !cat._face || !cat.model?.getObjectByName('WristL') || !cat._clips.has('Sit')) return false;
    action = place.side===1 ? 'PeekRight' : 'PeekLeft';
    if (!cat._clips.has(action)) makeClip(cat,action,place.side);
    cat.faceYaw(place.yaw);
    cat.gesture(action);
    return true;
  }
  function cancel() {
    if (action && cat.habit===action) cat.habit=null;
    action='';
  }
  function update() {
    if (action && (cat.habit!==action || cat._reduced.matches || cat.state!=='idle' || cat.sleeping)) cancel();
  }
  return {begin,update,cancel,get active(){return !!action}};
}
