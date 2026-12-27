import * as T from 'three';

// Models use the same local origin on the floor, facing +Z. Geometry and paint are
// shared between the miniature previews, the room and the garden.
const gold=0xffbc32, honey=0xffe07a, red=0xf45854, pink=0xfa85a3, rose=0xce4056,
  teal=0x1dada3, mint=0x94eee0, blue=0x4997eb, navy=0x2d4376, violet=0x9667de,
  milk=0xfff1cc, white=0xfffaff, wood=0xb46a46, cocoa=0x6a3641, leaf=0x6eb952;
const palette=[red,gold,teal,blue,violet,pink];
const TAU=Math.PI*2,{sin,cos}=Math;
const mats=new Map(),geos=new Map(),round=new T.SphereGeometry(1,18,12);
function shared(id,create){
  if(!geos.has(id))geos.set(id,create());
  return geos.get(id)
}
function paint(c){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.54,metalness:c===gold?.22:.015}));
  return mats.get(c)
}
function add(parent,m,x,y,z){parent.add(m);m.position.set(x,y,z);return m}
const group=(g,x=0,y=0,z=0)=>add(g,new T.Group(),x,y,z);
const mesh=(g,c,geo,x,y,z)=>add(g,new T.Mesh(geo,paint(c)),x,y,z);
function ball(g,c,x,y,z,a,b=a,d=a){
  const m=mesh(g,c,round,x,y,z);m.scale.set(a,b,d);return m
}
function box(g,c,x,y,z,a,b,d){
  const geo=shared([a,b,d].join('/'),()=>{
    const r=Math.min(.09,a*.28,b*.28,d*.28),geo=new T.BoxGeometry(a,b,d,4,4,4);
    const p=geo.attributes.position,n=geo.attributes.normal;
    const hi=new T.Vector3(a/2-r,b/2-r,d/2-r),lo=hi.clone().negate(),q=hi.clone(),v=hi.clone();
    for(let i=0;i<p.count;i++){
      q.fromBufferAttribute(p,i);v.copy(q).clamp(lo,hi);q.sub(v).normalize();
      n.setXYZ(i,q.x,q.y,q.z);v.addScaledVector(q,r);p.setXYZ(i,v.x,v.y,v.z);
    }
    return geo
  });
  return mesh(g,c,geo,x,y,z)
}
function cyl(g,c,x,y,z,r,h,top=r){
  return mesh(g,c,shared('c'+[r,h,top],()=>new T.CylinderGeometry(top,r,h,24)),x,y,z)
}
function ring(g,c,x,y,z,r,w=.045,len=TAU){
  return mesh(g,c,shared('r'+[r,w,len],()=>new T.TorusGeometry(r,w,9,38,len)),x,y,z)
}
function gem(g,c,x,y,z,r){
  const obj=mesh(g,c,shared('gem',()=>new T.OctahedronGeometry(1)),x,y,z);obj.scale.set(r,r*1.6,r);return obj
}
export function star(g,x,y,z,r=.18,c=gold){
  const geo=shared('star',()=>{
    const shape=new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,k=i%2?.54:1;
      shape[i?'lineTo':'moveTo'](k*sin(a),k*cos(a));
    }
    shape.closePath();
    return new T.ExtrudeGeometry(shape,{depth:.23,bevelSegments:2,bevelThickness:.09,bevelSize:.06});
  });
  const s=mesh(g,c,geo,x,y,z);s.scale.setScalar(r);return s
}
function eyes(g,x,y,z,r=.05){
  for(const s of [-1,1]){
    ball(g,navy,s*x,y,z,r,r*1.2,r*.66);
    ball(g,white,s*x+r*.22,y+r*.48,z+r*.56,r*.29);
  }
}
export function paw(g,c,x,y,z,r){
  ball(g,c,x,y,z,r,r*.79,r*.16);
  for(const i of [-1,0,1])ball(g,c,x+i*r*.94,y+(1.45-Math.abs(i)*.27)*r,z,r*.4,r*.5,r*.17)
}
export function letter(g,str,x,y,z,w=.44){
  const m=shared('letter'+str,()=>{
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const ctx=cv.getContext('2d');ctx.font='900 83px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#322446';ctx.fillText(str,64,69,117);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false})
  });
  const obj=add(g,new T.Mesh(shared('tag',()=>new T.PlaneGeometry()),m),x,y,z);
  obj.scale.set(w,w,1);return obj;
}
function present(){
  const g=new T.Group();
  box(g,red,0,.46,0,1.24,.91,1.14);
  box(g,gold,0,.46,0,.22,.93,1.16);
  box(g,gold,0,.46,0,1.26,.93,.22);
  const lid=group(g,0,1,0);
  box(lid,rose,0,0,0,1.35,.24,1.23);
  box(lid,honey,0,0,0,.23,.26,1.25);
  for(const i of [-1,1]){
    const hoop=ring(lid,gold,i*.2,.265,0,.22,.066);
    hoop.scale.y=.56;hoop.rotation.z=i*.55;
  }
  ball(lid,honey,0,.177,0,.119);
  star(g,0,.45,.6,.21,white);
  return {g,lid}
}
export const giftBox=present;
function train(g,run){
  for(const r of [.88,1.09])ring(g,navy,0,.06,0,r,.032).rotation.x=Math.PI/2;
  for(let i=0;i<18;i++){
    const a=TAU*i/18;
    box(g,wood,.99*sin(a),.035,.99*cos(a),.11,.06,.36).rotation.y=a;
  }
  const pivot=group(g);
  for(let i=0;i<3;i++){
    const arm=group(pivot);arm.rotation.y=.78-i*.81;
    const wagon=group(arm,0,.11,.99);
    box(wagon,navy,0,.17,0,.74,.1,.46);
    for(const s of [-1,1])for(const x of [-.22,.22]){
      cyl(wagon,red,x,.114,s*.225,.12,.08).rotation.x=Math.PI/2;
      ball(wagon,gold,x,.114,s*.277,.043);
    }
    if(i===0){
      box(wagon,teal,-.165,.457,0,.34,.47,.42);
      box(wagon,milk,-.165,.51,0,.22,.18,.44);
      box(wagon,red,-.165,.72,0,.47,.09,.55);
      cyl(wagon,blue,.171,.36,0,.166,.34).rotation.z=Math.PI/2;
      cyl(wagon,gold,.363,.36,0,.14,.08).rotation.z=Math.PI/2;
      cyl(wagon,navy,.235,.574,0,.066,.23,.112);
      for(let j=0;j<4;j++){
        const puff=ball(wagon,white,0,0,0,.12);
        run((t,p)=>{const a=(t*1.28+j*.25)%1;puff.visible=p>0;puff.position.set(.23-.35*a,.73+.56*a,0);puff.scale.setScalar(.102*(1-a*a))})
      }
    }else{
      box(wagon,i===1?red:gold,0,.345,0,.64,.27,.39);
      box(wagon,milk,0,.49,0,.54,.42,.42);
      const tags=(i===1?['МА','СА','ТИК','БА']:['МА','ЛИ','КО','РЫ']).map(s=>letter(wagon,s,0,.49,.218,.44));
      run((t,p,turn)=>tags.forEach((tag,j)=>tag.visible=j===turn%tags.length));
    }
  }
  run((t,p)=>pivot.rotation.y=p*TAU*2);
}
function mailbox(g,run,type){
  const post=type==='mail';
  if(post){
    cyl(g,teal,0,.43,0,.104,.82);cyl(g,mint,0,.08,0,.42,.16,.29);
    box(g,red,0,.99,0,1.04,.69,.65);cyl(g,red,0,1.27,0,.515,.65).rotation.x=Math.PI/2;
    box(g,cocoa,0,1.1,.344,.77,.13,.048);
    star(g,0,1.481,.33,.15,honey);
  }else{
    box(g,teal,0,.24,0,1.65,.43,.98);
    box(g,navy,0,.59,-.26,1.52,.43,.45);
    cyl(g,gold,0,.804,-.26,.11,1.86).rotation.z=Math.PI/2;
    for(let i=0;i<12;i++){
      const b=cyl(g,i===5?gold:milk,(i%6-2.5)*.24,.46,.115+.25*Math.floor(i/6),.096,.07);
      run((t,p)=>b.position.y=.46-(p>0?.05*Math.max(0,cos(t*14+i)):0));
    }
  }
  const card=group(g,0,post?.7:1.04,post?.43:-.12);
  box(card,milk,0,0,0,.925,.59,.056);
  for(const i of [-1,1])box(card,gold,i*.203,.139,.04,.5,.035,.02).rotation.z=i*.58;
  for(const i of [-1,1])ball(card,red,i*.057,-.014,.055,.076,.114,.03).rotation.z=-i*.64;
  run((t,p)=>{card.position.y=(post?.74:1.04)+p*(post?.93:.4);card.rotation.z=.1*sin(p*TAU*3)})
}
function blocks(g,run,tower){
  const letters=tower?['МА','МА','Я']:['А','Б','В'];
  letters.forEach((s,i)=>{
    const b=group(g);box(b,palette[i*2],0,0,0,.62,.62,.62);box(b,milk,0,0,.304,.5,.5,.047);
    letter(b,s,0,0,.337,.49);
    run((t,p)=>{
      const k=tower?1-Math.pow(sin(p*Math.PI),2):0;
      b.position.set((i-1)*.7*(1-k),.32+k*i*.615+(p>0?.36*Math.max(0,sin(p*TAU*2-i*.78))*sin(p*Math.PI):0),0);
      b.rotation.y=tower?.31*(i-1):.05*(1-i);
    })
  })
}
function critters(g,run,type){
  if(type==='snake'){
    for(let i=0;i<7;i++){
      const m=group(g);
      ball(m,palette[(i+2)%6],0,0,0,i===0?.296:.205-i*.009);
      for(const s of [-1,1])ball(m,navy,0,-.17,s*.09,.093);
      if(!i){eyes(m,.109,.04,.26);for(const s of [-1,1])ball(m,pink,s*.155,-.04,.22,.046)}
      run((t,p)=>m.position.set(.92-i*.31,.31+.045*cos(p*TAU*3+i),.42*sin(i+p*TAU*3)))
    }
  }else if(type==='mice'){
    for(const s of [-1,1]){
      const m=group(g);
      ball(m,s>0?blue:violet,0,.32,0,.4,.32,.49);
      for(const i of [-1,1]){
        ball(m,pink,i*.26,.58,.12,.191,.2,.1);
        ball(m,milk,i*.26,.58,.17,.121,.135,.065);
      }
      eyes(m,.14,.37,.449,.057);
      ball(m,pink,0,.259,.51,.084);
      ring(m,rose,.29,.17,-.37,.266,.025,Math.PI*1.28);
      run((t,p)=>{m.position.set(s*.65*cos(p*TAU*2),0,s*.65*sin(p*TAU*2));m.rotation.y=p===0?-s*.32:-p*TAU*2+(s>0?0:Math.PI)})
    }
  }else{
    const f=group(g);ball(f,teal,0,0,0,.68,.44,.28);
    for(const s of [-1,1]){
      ball(f,gold,-.7,s*.149,0,.29,.154,.095).rotation.z=-s*.69;
      ball(f,blue,-.05,s*.37,0,.21,.115,.1);
      ball(f,milk,.36,.065,s*.22,.12);ball(f,navy,.39,.073,s*.31,.07);
    }
    for(let i=-1;i<=1;i++)gem(f,[gold,red,pink][i+1],-.116+i*.186,0,.28,.087);
    run((t,p)=>{f.position.y=.76+.19*sin(p*TAU*3);f.rotation.y=.31*sin(p*TAU*7);f.position.x=.25*sin(p*TAU*2)})
  }
}
function home(g,run,type){
  if(type==='birds'||type==='glass'){
    const n=type==='birds'?2:1;
    for(let i=0;i<n;i++){
      const x=n===1?0:i-.5,h=n===1?0:.46-i*.22;
      const house=group(g,x,h,0);
      if(h)cyl(house,wood,0,-h/2,0,.074,h);
      box(house,i?blue:red,0,.46,0,.88,.92,.72);
      for(const s of [-1,1])box(house,i?navy:teal,.253*s,1.03,0,.74,.151,.93).rotation.z=-s*.62;
      if(n===2){
        cyl(house,cocoa,0,.59,.367,.2,.04).rotation.x=Math.PI/2;
        const chick=group(house,0,.565,.35);
        ball(chick,gold,0,0,0,.17);eyes(chick,.071,.032,.136,.028);
        ball(chick,red,0,-.026,.166,.05,.03,.046);
        run((t,p)=>chick.position.z=.37+.16*sin(TAU*3*p+i*Math.PI));
      }else{
        for(let j=0;j<9;j++)box(house,[gold,pink,mint,blue][j%4],(j%3-1)*.263,.22+.258*Math.floor(j/3),.374,.23,.23,.068);
        star(house,0,1.03,.39,.135);
      }
    }
  }else if(type==='stage'){
    box(g,navy,0,.78,-.34,2,1.49,.18);box(g,gold,0,.105,0,2.1,.21,.91);
    const rabbit=group(g,0,.733,-.02);ball(rabbit,milk,0,0,0,.32);
    for(const s of [-1,1])ball(rabbit,milk,s*.124,.31,0,.1,.25,.082).rotation.z=-.16*s;
    eyes(rabbit,.112,.002,.29,.045);ball(rabbit,pink,0,-.07,.31,.05);
    for(const s of [-1,1]){
      const wing=group(g,s*.964,.85,.23);
      for(let i=0;i<5;i++)cyl(wing,i%2?rose:red,-s*(.1+.2*i),0,0,.127,1.31);
      run((t,p)=>wing.scale.x=p===0?.54:1-.73*Math.min(1,p*6,(1-p)*6))
    }
    box(g,red,0,1.54,.12,2.13,.205,.57);star(g,0,1.513,.438,.206);
    run((t,p)=>rabbit.position.y=.733+.16*sin(p*TAU*4))
  }else if(type==='chest'||type==='safe'){
    const safe=type==='safe',col=safe?blue:wood;
    box(g,col,0,.48,-.396,1.49,.91,.16);
    for(const s of [-1,1])box(g,col,s*.679,.47,0,.168,.9,.91);
    box(g,col,0,.106,0,1.48,.21,.97);
    const lid=group(g,safe?-.71:0,.93,safe?.46:-.47);
    if(safe){
      box(g,navy,0,.95,0,1.51,.19,1);
      box(lid,teal,.725,-.42,0,1.456,.824,.13);
      const dial=group(lid,.72,-.38,.1);
      ring(dial,gold,0,0,0,.234,.05);box(dial,milk,0,0,0,.077,.45,.066);
      run((t,p)=>{dial.rotation.z=p*TAU*3;lid.rotation.y=p>0?-1.57*sin(p*Math.PI):-.54});
    }else{
      box(g,col,0,.49,.43,1.46,.83,.145);
      box(lid,rose,0,.07,.45,1.59,.26,1.035);
      for(const s of [-1,1]){
        box(g,gold,s*.503,.497,.5,.124,.83,.066);
        box(lid,gold,s*.503,.076,.459,.137,.286,1.063);
      }
      box(g,gold,0,.783,.542,.299,.3,.085);
      ball(g,cocoa,0,.79,.593,.069);
      run((t,p)=>lid.rotation.x=p>0?-1.51*sin(p*Math.PI):-.39);
    }
    for(let i=-1;i<=1;i++)gem(g,palette[1+i],i*.349,safe?.445:.89,0,.198);
  }else if(type==='throne'){
    box(g,violet,0,1,-.38,1.16,1.71,.19);
    box(g,rose,0,.57,0,1.18,.29,1);box(g,gold,0,.375,0,1.25,.126,1.1);
    for(const s of [-1,1]){
      for(const z of [-.34,.34])cyl(g,gold,s*.49,.18,z,.079,.36);
      box(g,gold,s*.56,.74,0,.17,.46,.94);ball(g,gold,s*.49,1.83,-.4,.136)
    }
    star(g,0,1.495,-.249,.275);
    for(let i=-1;i<=1;i++)gem(g,palette[i+1],i*.32,.598,.545,.083);
    run((t,p)=>g.position.y=.21*sin(Math.PI*p));
  }
}

function workshop(g,run,type){
  if(type==='easel'){
    for(const s of [-1,1])box(g,wood,s*.49,.835,0,.117,1.8,.128).rotation.z=s*.27;
    box(g,wood,0,.438,.08,1.61,.12,.27);
    box(g,milk,0,1.046,.125,1.36,1.116,.13);
    box(g,leaf,0,.825,.207,.059,.52,.034);
    const bloom=group(g,0,1.15,.237);
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      const petal=ball(bloom,pink,.247*sin(a),.247*cos(a),0,.136,.14,.064);
      run((t,p,turn)=>petal.material=paint(palette[(turn+Math.floor(p*4))%6]))
    }
    ball(bloom,gold,0,0,.076,.183);run((t,p)=>bloom.rotation.z=TAU*p);
  }else if(type==='bell'||type==='cup'){
    const cup=type==='cup';
    if(cup){
      cyl(g,navy,0,.094,0,.5,.18);cyl(g,gold,0,.385,0,.161,.55,.084);
      for(const s of [-1,1])ring(g,gold,s*.432,1.064,0,.254,.067);
      cyl(g,gold,0,.936,0,.206,.71,.536);cyl(g,honey,0,1.302,0,.56,.091);
      paw(g,rose,0,.937,.435,.123);
      run((t,p)=>g.position.y=.48*sin(Math.PI*p));
    }else{
      const swing=group(g,0,1.52,0);
      ring(swing,rose,0,.022,0,.185,.054);
      ball(swing,gold,0,-.55,0,.452,.49,.445);
      cyl(swing,gold,0,-.775,0,.65,.614,.405);cyl(swing,honey,0,-1.088,0,.7,.121);
      ball(swing,rose,0,-1.147,0,.225);star(swing,0,-.589,.488);
      run((t,p)=>swing.rotation.z=.49*sin(p*TAU*5)*sin(p*Math.PI));
    }
  }else if(type==='stamp'){
    cyl(g,wood,0,.125,0,.515,.25);cyl(g,teal,0,.463,0,.32,.567,.188);
    ball(g,red,0,.98,0,.446,.411,.409);paw(g,milk,0,.913,.42,.14);
    run((t,p)=>g.position.y=.47*Math.abs(sin(p*5*Math.PI)));
  }else if(type==='cookies'){
    cyl(g,teal,0,.105,0,.72,.21,.9);cyl(g,milk,0,.21,0,.806,.068);
    for(let i=0;i<3;i++){
      const b=group(g,.46*sin(i*TAU/3),.34,-.45*cos(i*TAU/3));
      cyl(b,gold,0,0,0,.339,.173);letter(b,'КОТ'[i],0,.095,0,.49);
      b.children[1].rotation.x=-Math.PI/2;
      run((t,p)=>{b.position.y=.34+.72*Math.max(0,sin(p*TAU*2-i*2.08))*sin(Math.PI*p);b.rotation.x=.33+.74*sin(Math.PI*p)})
    }
  }else if(type==='piano'){
    box(g,red,0,.377,0,1.935,.4,.983);
    box(g,rose,0,.799,-.29,1.92,.557,.374);
    for(const i of [-1,1])for(const j of [-1,1])ball(g,navy,.737*i,.15,.317*j,.132);
    star(g,0,.851,-.09,.154);
    for(let i=0;i<8;i++){
      const k=box(g,milk,(i-3.5)*.216,.593,.168,.204,.124,.614);
      k.userData.note=[0,2,4,5,7,9,11,12][i];
      const sharp=[0,1,3,4,5].includes(i)?box(g,navy,(i-3)*.216,.689,.048,.118,.121,.315):null;
      if(sharp)sharp.userData.note=k.userData.note+1;
      run((t,p)=>{
        if(t===0){k.userData.until=0;if(sharp)sharp.userData.until=0}
        const on=t<k.userData.until||p>0&&Math.floor(p*24)%8===i;
        k.material=paint(on?palette[i%6]:milk);k.position.y=on?.535:.593;
        if(sharp){
          const down=t<sharp.userData.until;
          sharp.material=paint(down?teal:navy);sharp.position.y=down?.656:.689;
        }
      });
    }
  }else if(type==='pillows'){
    for(const s of [-1,1]){
      const pillow=group(g,.441*s,0,0);
      ball(pillow,s<0?pink:blue,0,.454,0,.55,.426,.44);
      for(const a of [-1,1])for(const h of [-1,1])ball(pillow,s<0?pink:blue,.378*a,.452+.287*h,0,.148,.131,.206);
      eyes(pillow,.148,.48,.42);
      star(pillow,0,.378,.445,.087);
      run((t,p)=>pillow.scale.y=1+.38*sin(p*TAU*(s>0?2:6))*sin(Math.PI*p))
    }
  }
}
function garden(g,run,type){
  if(type==='rainbow'){
    for(let i=0;i<5;i++){
      const band=ring(g,palette[i],0,.14,0,.951-i*.131,.08,Math.PI);
      run((t,p)=>band.material=paint(palette[(i+Math.floor(p*12))%6]))
    }
    for(const i of [-1,1])for(let j=-1;j<2;j++)ball(g,white,i*.69+j*.246,j===0?.296:.18,.053,.262,.197,.26)
  }else if(type==='spinner'){
    box(g,wood,0,.55,0,.088,1.1,.089);
    const top=group(g,0,1.02,.105);
    for(let i=0;i<5;i++){
      const part=group(top);part.rotation.z=TAU*i/5;
      box(part,palette[i],.088,.36,0,.359,.691,.104).rotation.z=-.42;
      ball(part,milk,.154,.544,.066,.059)
    }
    ball(top,gold,0,0,.115,.156);run((t,p)=>top.rotation.z=TAU*8*p)
  }else if(type==='signal'){
    cyl(g,navy,-.551,.759,0,.074,1.51);cyl(g,teal,-.551,.093,0,.319,.18);
    box(g,navy,-.55,1.191,0,.507,1.048,.34);
    const stop=ball(g,red,-.55,1.42,.156,.186);
    const go=ball(g,leaf,-.55,.966,.156,.186);
    const arm=group(g,-.55,.593,.12);box(arm,milk,.77,0,0,1.68,.157,.111);
    for(let i=0;i<5;i++)box(arm,red,.16+i*.288,0,0,.139,.166,.126);
    run((t,p)=>{
      const green=p>.13&&p<.92;
      go.material=paint(green?leaf:cocoa);stop.material=paint(green?cocoa:red);
      arm.rotation.z=1.16*Math.max(0,Math.min(1,(p-.13)*5,(.92-p)*5))
    })
  }else if(type==='rocket'){
    cyl(g,navy,0,.057,0,.728,.106);cyl(g,gold,0,.117,0,.55,.039);
    const ship=group(g);cyl(ship,milk,0,.917,0,.386,1.043,.292);
    cyl(ship,red,0,1.647,0,.341,.461,.016);
    for(const s of [-1,1])ball(ship,red,s*.387,.54,0,.143,.397,.191).rotation.z=-.39*s;
    ball(ship,blue,0,1.073,.324,.184,.186,.073);
    ring(ship,gold,0,1.073,.351,.193,.038);
    cyl(ship,teal,0,.355,0,.327,.16);
    const fire=ball(ship,gold,0,.216,0,.191,.14,.179);
    run((t,p)=>{ship.position.y=1.167*sin(Math.PI*p);fire.scale.y=.131+(.14+.086*sin(t*19))*sin(Math.PI*p)})
  }
}
function lights(g,run,type){
  if(type==='soap'){
    cyl(g,teal,-.206,.462,0,.414,.912,.392);cyl(g,pink,-.206,.955,0,.413,.18);
    ring(g,milk,-.217,.492,.389,.185);ball(g,white,-.066,.665,.371,.073);
    const wand=group(g,.491,.074,.05);
    cyl(wand,gold,0,.561,0,.044,1.114);ring(wand,pink,0,1.309,0,.277,.051);
    run((t,p)=>wand.rotation.z=-.185+.234*sin(p*TAU*3))
  }else if(type==='gems'){
    ball(g,navy,0,.18,0,.881,.18,.624);
    for(let i=-1;i<=1;i++){
      const m=gem(g,[teal,violet,pink][i+1],i*.468,.766,0,.41);m.rotation.z=-i*.41;
      run((t,p)=>{m.scale.y=.775-.228*Math.abs(i)+.221*cos(i+p*TAU*3);m.rotation.y=p*TAU*3})
    }
  }else if(type==='key'||type==='wand'||type==='pencil'){
    const wand=type==='wand',key=type==='key';
    const stick=group(g,0,.829,0);
    cyl(stick,key?gold:wand?violet:gold,0,-.114,0,key?.097:wand?.071:.139,1.311);
    if(wand)star(stick,0,.652,0,.412);
    else if(key){
      ring(stick,gold,0,.717,0,.289,.089);
      for(const y of [-.665,-.383])box(stick,gold,.15,y,0,.369,.143,.154)
    }else{
      cyl(stick,milk,0,.709,0,.145,.339,.013);
      cyl(stick,cocoa,0,.828,0,.065,.139,.01);
      cyl(stick,pink,0,-.733,0,.144,.21);
      cyl(stick,teal,0,-.613,0,.153,.089)
    }
    run((t,p)=>{stick.rotation.z=(wand?-.621:.73)+.485*sin(p*TAU*3);stick.rotation.y=key?TAU*2*p:0;stick.position.y=.93+.14*sin(p*TAU*2)})
  }else if(type==='torch'||type==='scope'){
    const tripod=type==='scope',arm=group(g,0,tripod?1.091:.755,0);
    if(tripod)for(const s of [-1,1])box(g,wood,s*.26,.515,0,.107,1.154,.1).rotation.z=s*.49;
    cyl(arm,tripod?navy:teal,0,-.129,0,.206,1.197,.242);
    cyl(arm,gold,0,.471,0,.237,.477,.376);cyl(arm,mint,0,.732,0,.327,.056);
    for(const y of [-.634,.136])cyl(arm,tripod?gold:red,0,y,0,.251,.079);
    ball(arm,red,0,-.187,.216,.083);
    run((t,p)=>{arm.rotation.z=1.059+.222*sin(p*TAU*2);arm.rotation.y=.27*mathWave(p)})
  }else if(type==='book'){
    for(const s of [-1,1]){
      const side=group(g,0,.213,0);
      box(side,violet,s*.499,0,0,1,.119,1.163);box(side,milk,s*.47,.103,0,.923,.152,1.102);
      for(let j=0;j<4;j++)box(side,wood,s*.49,.188,j*.164-.241,.623,.014,.026);
      side.rotation.z=.284*s;
    }
    const moon=ball(g,honey,0,.958,0,.31,.31,.19);
    run((t,p)=>moon.position.y=.85+.581*sin(Math.PI*p))
  }else{
    const projector=type==='projector';
    cyl(g,navy,0,.144,0,.478,.283);
    if(!projector)ring(g,wood,0,1.392,0,.293);
    ball(g,honey,0,.737,0,.405,.54,.408);
    for(const s of [-1,1])cyl(g,teal,s*.39,.703,0,.05,.956);
    cyl(g,teal,0,1.18,0,.518,.263,.278);
    star(g,0,.733,.421,.219,rose);
    run((t,p)=>g.rotation.y=TAU*2*p)
  }
}
const mathWave=p=>sin(TAU*p);
// A little tabby pops over the rim of its toy box, then hides again.
function peekaboo(g,run){
  const cat=group(g);
  ball(cat,gold,0,0,0,.427,.37,.325);
  for(const s of [-1,1]){
    cyl(cat,gold,s*.272,.315,0,.153,.31,.025).rotation.z=-s*.23;
    cyl(cat,pink,s*.287,.315,.074,.098,.198,.013).rotation.z=-s*.23;
    ball(cat,navy,s*.155,.031,.298,.061,.079,.034);
    ball(cat,white,s*.155-.014,.06,.33,.017);
    ball(cat,milk,s*.07,-.091,.30,.103,.08,.04);
    ball(cat,milk,s*.25,-.24,.381,.12,.099,.108);
  }
  ball(cat,rose,0,-.055,.351,.048,.036,.027);
  for(const s of [-1,1]){
    box(g,teal,0,.37,s*.449,1.15,.74,.086);
    box(g,teal,s*.54,.37,0,.087,.74,.936);
    box(g,mint,0,.705,s*.465,1.19,.084,.093);
    box(g,mint,s*.56,.705,0,.093,.084,.981);
  }
  box(g,mint,0,.06,0,1.185,.12,1.01);
  star(g,0,.35,.502,.221,gold);
  run((t,p)=>{
    const peek=.5+.5*cos(p*TAU*2);
    cat.position.y=.494+.617*peek;
    cat.rotation.z=.19*sin(p*TAU*2);
    cat.rotation.y=.27*sin(p*TAU*3);
  });
}

export function createToy(type){
  const root=new T.Group(),body=group(root),moves=[];
  const run=fn=>moves.push(fn);
  if(type==='peekaboo')peekaboo(body,run);
  else if(type==='train')train(body,run);
  else if(['blocks','tower'].includes(type))blocks(body,run,type==='tower');
  else if(['mail','type'].includes(type))mailbox(body,run,type);
  else if(['snake','mice','fish'].includes(type))critters(body,run,type);
  else if(['stage','birds','glass','chest','safe','throne'].includes(type))home(body,run,type);
  else if(['easel','bell','cup','stamp','cookies','piano','pillows'].includes(type))workshop(body,run,type);
  else if(['rainbow','spinner','signal','rocket'].includes(type))garden(body,run,type);
  else lights(body,run,type);
  if(!body.children.length)throw Error('Missing model '+type);
  function pose(t=0,p=0,turn=0){for(const fn of moves)fn(t,p,turn)}
  pose();
  return {root,pose}
}


// One shared pool of stage effects. Never allocate or dispose GPU resources per frame.
export function makeEffects(parent){
  const hub=group(parent),fx=[];
  const light=add(hub,new T.PointLight(0xffcb70,0,4.6),0,.87,.27);
  const bubble=new T.MeshPhysicalMaterial({color:0x9cebff,transparent:true,opacity:.49,roughness:.08,depthWrite:false});
  for(let i=0;i<20;i++){
    const dot=star(hub,0,0,0,.1,palette[i%6]);fx.push(dot)
  }
  const footprints=[],bubbles=[];
  for(let i=0;i<7;i++){
    const mark=group(hub);paw(mark,i%2?pink:gold,0,0,0,.107);mark.rotation.x=-Math.PI/2;footprints.push(mark);
    const b=group(hub);
    add(b,new T.Mesh(round,bubble),0,0,0);ball(b,white,-.254,.41,.83,.174);
    ring(b,mint,0,0,0,.983,.055);bubbles.push(b);
  }
  hub.visible=false;
  return function effects(type,p,t){
    hub.visible=p>0;
    if(!p)return;
    const paws=type==='torch'||type==='stamp',foam=type==='soap'||type==='fish';
    const power=Math.min(1,p*6,(1-p)*6);
    light.color.setHex(['firefly','book','projector','gems','glass','wand'].includes(type)?palette[Math.floor(t*1.52)%6]:gold);
    light.intensity=2.1*power;
    footprints.forEach((m,i)=>{
      m.visible=paws&&i/10<p;
      if(m.visible)m.position.set(i*.42-2.27,.064,1.05+(i%2)*.24)
    });
    bubbles.forEach((b,i)=>{
      b.visible=foam;
      if(!foam)return;
      const a=(p*2.35+i/7)%1;
      b.position.set(.39-2*a+.25*sin(i+t*2),.75+a*(1.16+.31*sin(i)),.19+.44*sin(1.7*i));
      b.scale.setScalar(Math.min(1,5*(1-a),a*6)*(.099+.03*(i%4))*power)
    });
    fx.forEach((m,i)=>{
      const a=i/20*TAU+TAU*p;
      m.visible=!foam&&!paws;
      if(!m.visible)return;
      let s=.074+.03*cos(7*i+t*4);
      m.material=paint([gold,honey,white][i%3]);m.rotation.z=t+i;
      if(type==='glass'||type==='rainbow'){
        m.rotation.x=-Math.PI/2;m.position.set(1.51*cos(a)-.45,.052,1.57*sin(a));m.material=paint(palette[i%6]);s=.154
      }else if(type==='pencil'){
        const side=Math.floor(i/4),u=i%4/4;
        const x=side*TAU*.4,y=x+TAU*.4;
        m.position.set(-.03+sin(x)*(1-u)+sin(y)*u,1.27+cos(x)*(1-u)+cos(y)*u,-.23);
        m.visible=i/20<2*p;
      }else if(type==='firefly'){
        m.position.set(1.285*sin(a)-.81,1.46+.47*cos(2*a),.57*cos(a));s=.145*(1-i/20);
      }else if(['book','projector','scope','wand','rocket'].includes(type)){
        m.position.set(2.4*sin(a)-.9,1.5+.79*cos(3*a),1.378*cos(a));s*=1.56;
      }else{
        m.visible=i<9;
        m.position.set(.98*sin(i*7+p*5),.67+1.47*((i*.07+p*2)%1),.7*cos(i*7+p*5));
      }
      m.scale.setScalar(s*power)
    })
  }
}

// Reuse the live renderer and an isolated scene, restoring its viewport synchronously.
export {group,box,ball,cyl,ring,eyes};
export function makePreviews(renderer,custom){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.59,1.59,1.59,-1.59,.05,30);
  const key=new T.DirectionalLight(0xfff6e1,2.1);key.position.set(-2,6,5);
  scene.add(key,new T.HemisphereLight(0xffffff,0xffdbcd,2.04));
  camera.position.set(2.31,3.54,6.51);camera.lookAt(0,.728,0);
  const cache=new Map();
  return function preview(type){
    if(cache.has(type))return cache.get(type);
    const toy=custom?.(type)??createToy(type),cv=document.createElement('canvas'),source=renderer.domElement;
    const prev=renderer.getViewport(new T.Vector4());
    const pixels=Math.min(200,source.width,source.height),size=pixels/renderer.getPixelRatio();
    cv.width=cv.height=pixels;
    scene.add(toy.root);
    try{
      renderer.setViewport(0,0,size,size);
      renderer.render(scene,camera);
      cv.getContext('2d').drawImage(source,0,source.height-pixels,pixels,pixels,0,0,pixels,pixels);
      const data=cv.toDataURL('image/webp',.94);cache.set(type,data);return data
    }finally{
      renderer.setViewport(prev);scene.remove(toy.root);
    }
  }
}
