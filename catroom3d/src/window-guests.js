import * as T from 'three';

// Keep each set of rigid details in one draw call, including petals and pupils.
const sphere=new T.SphereGeometry(1,14,10);
const paint=new T.MeshLambertMaterial();
const sill=1.605;

function details(parent,parts){
  const mesh=new T.InstancedMesh(sphere,paint,parts.length);
  const part=new T.Object3D();
  parts.forEach(([color,x,y,z,w,h,d,turn=0,tilt=0],i)=>{
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.rotation.set(tilt,0,turn);
    part.updateMatrix();
    mesh.setMatrixAt(i,part.matrix);
    mesh.setColorAt(i,new T.Color(color));
  });
  parent.add(mesh);
  return mesh;
}

function sprout(root){
  const pot=new T.Mesh(new T.CylinderGeometry(.164,.114,.213,18),new T.MeshLambertMaterial({color:'coral'}));
  pot.position.y=.107;
  root.add(pot);
  details(root,[
    ['tomato',0,.211,0,.19,.048,.19],
    ['sienna',0,.231,0,.146,.03,.146],
    ['gold',0,.099,.141,.04,.04,.012],
    ['seagreen',0,.429,0,.021,.196,.021],
    ['limegreen',-.084,.38,0,.06,.133,.035,.94],
    ['yellowgreen',.09,.45,0,.057,.121,.04,-1.03]
  ]);
  const head=new T.Group();
  head.position.y=.63;
  head.rotation.x=-.48;
  root.add(head);
  const petals=(count,color,r,w,h,z)=>Array.from({length:count},(_,i)=>{
    const a=2*Math.PI*i/count;
    return [color,r*Math.cos(a),r*Math.sin(a),z,w,h,.066,a];
  });
  const poppy=details(head,[
    ...petals(5,'orangered',.106,.12,.119,0),
    ['gold',0,0,.058,.099,.099,.048],
    ['midnightblue',0,0,.093,.062,.062,.043]
  ]);
  const rose=details(head,[
    ...petals(6,'deeppink',.105,.107,.099,0),
    ...petals(4,'hotpink',.056,.08,.105,.069),
    ['palevioletred',0,0,.111,.074,.071,.044],
    ['pink',.01,.021,.142,.043,.036,.023]
  ]);
  return flower=>{
    poppy.visible=flower==='mak';
    rose.visible=flower==='roza';
  };
}

function owlet(root){
  const head=new T.Group();
  head.position.set(0,.388,0);
  head.rotation.x=-.44;
  root.add(head);
  const face=[['saddlebrown',0,.019,0,.246,.21,.182]];
  const eyes=[];
  const body=[
    ['sienna',0,.215,0,.208,.2,.17],
    ['burlywood',0,.19,.077,.166,.163,.117]
  ];
  const wings=[];
  for(const s of [-1,1]){
    body.push(['orange',s*.088,.032,.08,.067,.034,.079]);
    face.push(
      ['saddlebrown',s*.16,.158,0,.061,.12,.076,-s*.55],
      ['cornsilk',s*.102,0,.132,.122,.125,.061]
    );
    eyes.push(
      ['midnightblue',s*.098,0,.178,.068,.078,.032],
      ['white',s*.098-.018,.03,.208,.019,.019,.011]
    );
    const wing=details(root,[['peru',0,-.106,0,.077,.168,.104]]);
    wing.position.set(s*.175,.326,0);
    wings.push(wing);
  }
  face.push(['orange',0,-.074,.193,.041,.062,.051]);
  details(head,face);
  details(root,body);
  const gaze=details(head,eyes);
  return (flight,t)=>{
    // Settle into a tilted, camera-facing pose while folding the wings.
    const sweep=.18+flight*(1.13+.74*Math.sin(16*t));
    wings[0].rotation.z=-sweep;
    wings[1].rotation.z=sweep;
    head.rotation.z=.095*Math.sin(1.47*t);
    gaze.scale.y=Math.min(1,.055+Math.abs((t+1.3)%4.4-2.2)*8.5);
  };
}

export function windowGuests(room,inside){
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function target(name,x){
    const g=new T.Group();
    g.userData.interactive=name;
    g.visible=false;
    g.position.set(x,sill,-3.64);
    g.rotation.y=.63;
    room.group.add(g);
    inside.push(g);
    return g;
  }
  const plant=target('wordFlower',-.14),bird=target('wordOwl',.87);
  let bloom,pose,age=0,flight=0;
  function plantPose(){
    const progress=1-flight;
    const arc=Math.sin(Math.PI*progress);
    plant.position.set(-.14-1.42*flight,sill+.67*arc+.23*flight,-3.64+1.36*flight);
    plant.rotation.z=arc*(.54-progress*.83);
    plant.scale.setScalar(1-.32*flight+.13*arc);
  }
  function position(){
    const left=Math.max(0,1-age/1.65);
    bird.position.set(.87-2.17*left*left,sill+1.48*left+.092*Math.sin(3*Math.PI*left),-3.64+.92*left);
    pose(Math.min(1,left*3),reduced.matches?0:age);
  }
  return {
    landFlower(){
      if(!plant.visible||reduced.matches||flight)return;
      flight=1;plantPose();
    },
    atWindow(){
      const guest=bird.visible?bird:plant;
      if(!guest.visible)return;
      const p=guest.getWorldPosition(new T.Vector3());
      p.y+=guest===bird?.4:.63;
      return p;
    },
    sync({flower,owl}){
      plant.visible=flower==='mak'||flower==='roza';
      if(plant.visible){
        bloom??=sprout(plant);
        bloom(flower);
      }
      if(owl){
        pose??=owlet(bird);
        if(!bird.visible)age=reduced.matches?1.65:0;
        position();
      }
      bird.visible=!!owl;
    },
    update(dt){
      if(flight>0){
        flight=reduced.matches?0:Math.max(0,flight-dt/1.26);
        plantPose();
      }
      if(!bird.visible)return;
      age=reduced.matches?1.65:age+dt;
      position();
    }
  };
}
