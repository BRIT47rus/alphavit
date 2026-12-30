import {Euler, MathUtils, Quaternion, QuaternionKeyframeTrack} from 'three';

const ease = MathUtils.smoothstep;
const pulse = (t, a, peak, end) => ease(t, a, peak) * (1 - ease(t, peak, end));

// Две проводки от подбородка к ушку. Время в секундах клипа V5.
export const sweep = t => pulse(t, .46, .74, 1.08) + pulse(t, 1.08, 1.47, 1.85);

// Старые клипы не содержат кистей и пальцев V5. Дополняем их при загрузке,
// до создания AnimationAction. Смешивание и отмену позы выполняет сам микшер.
export function refineGrooming(model, clip) {
  const wash = clip.name === 'Wash';
  if ((!wash && clip.name !== 'Stretch') || !model.getObjectByName('BukwoshaBall')) return;
  const find = name => clip.tracks.find(track => track.name === name + '.quaternion');
  const times = find('Head')?.times;
  if (!times || !model.getObjectByName('WristL')) return;
  const angles = new Euler(), offset = new Quaternion(), pose = new Quaternion();
  function rotate(name, motion, parentSpace = false) {
    let track = find(name);
    if (track) {
      // Несколько клипов GLB могут ссылаться на один массив ключей.
      track.values = track.values.slice();
    } else {
      const joint = model.getObjectByName(name);
      if (!joint) return;
      const values = new Float32Array(times.length * 4);
      times.forEach((_, i) => joint.quaternion.toArray(values, i * 4));
      track = new QuaternionKeyframeTrack(name + '.quaternion', times, values);
      clip.tracks.push(track);
    }
    track.times.forEach((t, i) => {
      pose.fromArray(track.values, i * 4);
      offset.setFromEuler(angles.set(...motion(t)));
      if (parentSpace) pose.premultiply(offset);
      else pose.multiply(offset);
      pose.normalize().toArray(track.values, i * 4);
    });
  }
  if (wash) {
    const lift = t => ease(t,.24,.63) * (1-ease(t,1.82,2.21));
    // В пространстве груди отводим локоть наружу. При повороте головы
    // подушечки скользят по щеке, а кончики пальцев достают до виска.
    rotate('UpperArmL', t => [-.026*sweep(t), .394*sweep(t)-.074*lift(t), 0], true);
    rotate('Head', t => [.13*sweep(t), .046*(lift(t)-sweep(t)), -.123*sweep(t)]);
    rotate('WristL', t => [.12*lift(t), .07*sweep(t), -.038*sweep(t)]);
    rotate('EarL', t => [-.13*sweep(t-.06), 0, -.09*sweep(t-.06)]);
    for (let i=1;i<=3;i++) rotate('Toe'+i+'L', t => [.14*lift(t)-.12*sweep(t), 0, (i-2)*.08*sweep(t)]);
    return;
  }

  // В исходном Stretch Root поднимает и стопы. Переносим этот подъём на
  // позвоночник, сохраняя исходную высоту груди и контакт стоп с опорой.
  const root = clip.tracks.find(track => track.name==='Root.position');
  const spine = clip.tracks.find(track => track.name==='Spine.position');
  if (root && spine) {
    const rest = spine.values.subarray(0,3);
    spine.times = root.times;
    spine.values = new Float32Array(root.values.length);
    root.values = root.values.slice();
    for (let i=0;i<root.values.length;i+=3) {
      spine.values.set(rest,i);
      spine.values[i+1] += root.values[i+1] - root.values[1];
      root.values[i+1] = root.values[1];
    }
  }
  // Тянется сначала одной лапкой, затем другой.
  const lean = t => pulse(t,.32,.79,1.16) - pulse(t,1.16,1.53,2.12);
  rotate('Chest', t => [0, .068*lean(t), .106*lean(t)]);
  rotate('Head', t => [.08*pulse(t,1.81,2.13,2.49), -.14*lean(t), -.19*lean(t)]);
  for (const [side,sign] of [['L',1],['R',-1]]) {
    const reach = t => pulse(t,.36,sign>0?.81:1.55,2.16);
    rotate('Wrist'+side, t => [-.28*reach(t), sign*.25*reach(t), sign*.16*lean(t)]);
    rotate('Ear'+side, t => [.13*reach(t), 0, -sign*.14*reach(t)]);
    for (let i=1;i<=3;i++) rotate('Toe'+i+side, t => [-.16*reach(t), 0, sign*(i-2)*.25*reach(t)]);
  }
}
