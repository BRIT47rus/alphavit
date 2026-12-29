import * as T from 'three';
import {group,box,ball,cyl,ring,star,eyes,paw,letter,createToy} from './toymaker.js';
export const gold=0xffbb39,red=0xe95054,rose=0xff96a9,ink=0x343055,blue=0x5184da,leaf=0x6ab751,
  jade=0x26b49f,mint=0x87e0cf,ivory=0xffedc4,white=0xfffbef,wood=0xb96b43,plum=0x9367be;
const sides=[-1,1],{sin,cos,PI}=Math;
export {group,box,ball,cyl,ring,star,eyes,paw,letter};
export function friend(kind){
  const root=new T.Group(),hips=group(root),body=group(hips),head=group(body,0,.91,0),arms=[],ears=[],feet=[];
  const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const bunny=kind==='hare',owl=kind==='owl',pup=kind==='pup',ice=kind==='penguin',nut=kind==='squirrel';
  const base={hare:white,owl:plum,pup:0xe9a052,penguin:ink,squirrel:0xee7334}[kind];
  const trim={hare:rose,owl:0x735394,pup:0x975037,penguin:blue,squirrel:wood}[kind];
  ball(body,base,0,.48,0,.386,.455,.338);ball(body,ivory,0,.449,.156,.316,.376,.235);
  ball(head,base,0,.085,0,.492,.452,.404);
  for(const s of sides){
    const shoulder=group(body,s*.334,.688,0);
    const elbow=group(shoulder,0,-.156,0),wrist=group(elbow,0,-.124,0);
    arms.push({shoulder,elbow,wrist});
    ball(shoulder,base,0,-.071,0,.105,.15,.105);
    ball(elbow,base,0,-.054,0,.097,.132,.093);
    ball(wrist,base,0,0,0,.112,.11,.105);
    if(bunny||pup||nut)ball(wrist,rose,0,-.018,.09,.056,.046,.023);
    const foot=group(hips,s*.208,.122,.112);
    feet.push(foot);
    ball(foot,ice||owl?gold:base,0,0,0,.166,.119,.212);
    if(bunny||pup||nut||owl){
      const ear=group(head,s*(pup?.417:.237),.394,0);ears.push(ear);
      if(owl||nut)cyl(ear,trim,0,.078,0,.155,.295,.018);
      else{
        const h=bunny?.394:.27;
        ball(ear,trim,0,h*.68,0,.132,h,.104);
        if(bunny){ball(ear,white,0,h*.68,0,.147,h,.099);ball(ear,rose,0,.277,.051,.092,.298,.06)}
      }
    }
    if(owl||ice)ball(head,white,s*.187,.077,.281,.23,.242,.11);
    if(pup&&s<0)ball(head,trim,-.2,.106,.315,.142,.186,.08);
    ball(head,rose,s*.295,-.055,.316,.074,.042,.032);
    if(owl)ring(head,gold,s*.192,.098,.403,.166,.021);
  }
  if(owl)box(head,gold,0,.121,.4,.077,.03,.03);
  const gaze=group(head,0,.103,.394);
  eyes(gaze,.186,0,0,.071);
  const tail=group(body,0,.438,-.346);
  if(pup)ball(tail,trim,.34,.06,0,.31,.088,.09).rotation.z=.22;
  if(!owl&&!ice)ball(head,ivory,0,-.067,.364,.194,.127,.099);
  ball(head,owl||ice?gold:bunny?rose:ink,0,-.016,.466,.079,.053,.044);
  if(nut)for(let i=0;i<8;i++){
    const a=i*.305;
    ball(tail,i<6?base:ivory,.18+.455*sin(a),i*.123,-.24*sin(a),.152+i*.017);
  }
  if(ice){cyl(head,red,0,.502,0,.336,.289,.115);ball(head,white,0,.685,0,.103);cyl(head,white,0,.389,0,.392,.094)}
  ring(body,ice?red:bunny?jade:gold,0,.627,0,.35,.048).rotation.x=PI/2;
  star(body,0,.553,.407,.106,gold);
  const pace={hare:1,pup:1.19,owl:.63,penguin:.78,squirrel:1.28}[kind]??1;
  return {root,pose(t,wave=0){
    if(reduce?.matches){t=0;wave=0}
    t*=pace;
    const blink=Math.max(0,1-Math.abs(t%3.73-2.69)/.122);
    gaze.scale.y=1-.94*blink;
    gaze.position.x=.009*sin(t*1.48+.38);
    tail.rotation.z=(nut ? .113 : .52)*sin(t*(nut ? 3.14 : 9.33)-.41);
    const lift=(owl ? .26 : ice ? .43 : 1)*wave*sin(t*5.4)**2;
    const bend=wave*cos(t*5.4)**8;
    hips.position.y=.165*lift;
    body.scale.y=1+.016*sin(t*3)-.066*bend+.029*lift;
    body.rotation.z=.043*sin(t*2.12)-.07*wave+(ice ? .134*sin(4*t) : 0);
    body.rotation.y=.082*sin(t*1.48-.35);
    head.rotation.z=(owl ? .23 : .10)*sin(t*1.98-.26)+.06*wave;
    head.rotation.y=.15*cos(t*1.48);
    head.rotation.x=.075*wave*sin(t*5.4-.5);
    arms.forEach(({shoulder,elbow,wrist},i)=>{
      const side=sides[i],hello=i?wave:0;
      shoulder.rotation.x=-.24-.08*cos(i+t*2);
      shoulder.rotation.z=side*(.32+hello*(1.31+.14*sin(t*9))+.21*lift);
      elbow.rotation.x=-.38-.09*cos(i+t*2-.45);
      elbow.rotation.z=side*(.08+hello*(.69+.38*sin(t*9-.52)));
      wrist.rotation.z=side*hello*.35*sin(t*9-1);
      wrist.rotation.x=.18+hello*.39;
      feet[i].rotation.x=lift*(.24+side*.12);
      feet[i].rotation.z=side*.19*lift;
    });
    ears.forEach((a,i)=>a.rotation.z=sides[i]*(pup?2.994+.154*cos(t*2+i):.215+.086*sin(t*2.7+i)+.105*wave*sin(t*5.4-.81-i*.22)))
  }}
}
export function outfit(kind){
  const g=new T.Group();
  const c={pirate:ink,cook:white,doctor:mint,hero:blue,dino:leaf,dream:plum,dragon:red,sorcerer:plum,pilot:white}[kind];
  if(!c)return;
  ball(g,c,0,.058,0,.36,.175,.332);
  cyl(g,c,0,.068,0,.347,.095);
  if(kind==='cook'){
    cyl(g,white,0,.171,0,.279,.256,.33);
    for(let i=0;i<6;i++)ball(g,white,.196*sin(i*1.047),.338,.18*cos(i*1.047),.171);
    ball(g,white,0,.411,0,.189);cyl(g,red,0,.074,0,.35,.049);
  }else if(kind==='pirate'){
    box(g,ink,0,.151,.208,.719,.265,.182);
    ball(g,ink,0,.254,.156,.25,.193,.151);paw(g,ivory,0,.155,.316,.107);
    cyl(g,red,0,.033,0,.362,.063);ball(g,red,-.34,.039,0,.087);
  }else if(kind==='doctor'){
    ball(g,white,0,.141,.309,.155,.151,.061);
    for(const a of [0,PI/2])box(g,red,0,.14,.37,.186,.063,.029).rotation.z=a;
  }else if(kind==='hero'){
    for(const s of sides)for(let j=0;j<3;j++)ball(g,gold,.321*s,.11+j*.061,0,.121+j*.041,.052,.061).rotation.z=s*.51;
    star(g,0,.135,.329,.122,gold)
  }else if(kind==='dino'||kind==='dragon'){
    for(let i=0;i<4;i++)cyl(g,gold,0,.274,.197-i*.133,.096,.237,.008);
    for(const s of sides){
      ball(g,white,s*.139,.159,.235,.092);
      ball(g,ink,s*.139,.173,.317,.045);
      if(kind==='dragon')cyl(g,ivory,s*.264,.234,0,.098,.326,.015).rotation.z=-.42*s
    }
    ball(g,c,0,.055,.34,.241,.077,.123)
  }else if(kind==='sorcerer'){
    cyl(g,c,0,.044,0,.48,.054);cyl(g,c,0,.364,0,.325,.639,.018);
    cyl(g,blue,0,.116,0,.32,.115,.267);star(g,0,.211,.285,.122,gold);star(g,0,.683,0,.096,gold);
  }else if(kind==='pilot'){
    for(const s of sides)ball(g,jade,.362*s,.013,0,.09,.135,.119);
    box(g,blue,0,.086,.293,.48,.156,.091);box(g,mint,-.088,.116,.341,.179,.023,.013)
  }else{
    for(const s of sides){
      ball(g,c,s*.253,.251,0,.125,.213,.093).rotation.z=-s*.291;
      ball(g,rose,s*.253,.247,.067,.067,.143,.044).rotation.z=-s*.291;
    }
    for(let j=-1;j<2;j++)star(g,j*.152,.087,.344-.047*Math.abs(j),.068,ivory)
  }
  return g
}
export function bib(kind){
  const g=new T.Group(),color={pirate:red,cook:white,doctor:mint,hero:red,dino:leaf,dream:plum,dragon:red,sorcerer:plum,pilot:blue}[kind];
  ring(g,color,0,0,-.264,.307,.055).rotation.x=PI/2;
  if(['hero','dragon','sorcerer'].includes(kind))box(g,color,0,-.225,-.615,.68,.622,.074).rotation.x=.26;
  if(kind==='dream'||kind==='doctor'||kind==='pilot'||kind==='cook'){
    ball(g,color,0,-.192,.001,.205,.226,.069);
    for(let i=0;i<3;i++)ball(g,gold,0,-.056-.11*i,.071,.028);
  }else star(g,0,-.049,.077,.081,gold);
  return g
}
export function makePiece(id){
  const alias={rocket:'rocket',glow:'firefly',throne:'throne',chest:'chest',rainbow:'rainbow',train:'train',book:'book',puzzle:'gems'};
  if(alias[id])return createToy(alias[id]);
  const root=new T.Group(),g=group(root),steps=[];
  const toy=(fn)=>steps.push(fn);
  if(id==='planets'){
    cyl(g,ink,0,.086,0,.51,.159);cyl(g,gold,0,.541,0,.041,.957);
    ball(g,gold,0,1.022,0,.278);eyes(g,.09,1,.244,.034);
    for(let i=0;i<3;i++){
      const pivot=group(g,0,.956,0),orbit=group(pivot);
      pivot.rotation.z=.349+i*.64;
      const r=.501+.216*i;
      ring(orbit,ivory,0,0,0,r,.014).rotation.x=PI/2;
      const planet=ball(orbit,[blue,rose,jade][i],r,0,0,.132);
      if(i===2)ring(planet,gold,0,0,0,1.52,.146).rotation.x=1.28;
      toy(t=>orbit.rotation.y=1.89*i+t*(1.9-.413*i))
    }
  }else if(id==='castle'){
    for(let i=-1;i<=1;i++){
      const h=i?.711:1.074,c=i?rose:ivory;
      const tower=group(g,.553*i,0,0);
      cyl(tower,c,0,h/2,0,.324,h);
      cyl(tower,plum,0,h+.25,0,.395,.534,.03);
      if(i)ball(tower,blue,0,.436,.315,.111,.14,.026);
      else{
        box(tower,jade,0,.265,.321,.322,.52,.057);
        star(tower,0,.799,.342,.141,gold);
        const flag=group(tower,0,h+.623,0);cyl(flag,gold,0,0,0,.02,.376);
        box(flag,red,.174,.075,0,.336,.167,.052);toy(t=>flag.rotation.y=.665*sin(t*4))
      }
    }
  }else if(id==='foam'){
    box(g,rose,-.166,.344,0,.289,.571,.26).rotation.z=-.143;
    ball(g,jade,.025,.707,0,.558,.335,.288);
    cyl(g,gold,.497,.718,0,.19,.332).rotation.z=PI/2;
    ring(g,ivory,.658,.71,0,.179,.046).rotation.y=PI/2;
    star(g,0,.689,.292,.144,gold);
    for(let i=0;i<3;i++){
      const bubble=group(g);
      ball(bubble,i%2?mint:blue,0,0,0,.121);ball(bubble,white,-.044,.056,.091,.032);
      toy(t=>{const p=(t*.46+i/3)%1;bubble.position.set(.691+.375*sin(3*p),.759+p*.93,.04);bubble.scale.setScalar(.3+.81*sin(PI*p))})
    }
  }else if(id==='sunbox'){
    box(g,wood,0,.357,0,1.124,.694,.842);
    for(const s of sides)box(g,gold,s*.433,.36,.01,.141,.71,.852);
    star(g,0,.362,.443,.169,gold);
    const lid=group(g,0,.69,-.411);
    box(lid,red,0,.081,.411,1.187,.167,.904);
    const sun=group(g,0,1.312,0);
    ball(sun,gold,0,0,0,.283);eyes(sun,.087,.033,.266,.034);
    for(let j=0;j<9;j++)ball(sun,gold,.411*sin(j*.698),.411*cos(j*.698),0,.042,.084,.046).rotation.z=-j*.698;
    toy(t=>{const p=Math.min(1,Math.max(0,1.03+.948*sin(t*2)));lid.rotation.x=p*1.72;sun.scale.setScalar(p);sun.position.y=.36+p*.951})
  }else if(id==='orchard'){
    ball(g,red,-.14,.582,0,.441,.564,.488);ball(g,red,.14,.582,0,.441,.564,.488);
    cyl(g,wood,0,1.164,0,.042,.413).rotation.z=-.22;
    ball(g,leaf,.216,1.277,0,.224,.103,.08).rotation.z=.39;
    eyes(g,.19,.632,.476,.046);toy(t=>g.rotation.z=.136*sin(t*2))
  }else if(id==='meadow'){
    for(const s of sides){
      const wing=group(g);
      ball(wing,plum,s*.41,.685,0,.436,.418,.072);
      ball(wing,rose,s*.322,.263,0,.287,.272,.058);
      ball(wing,gold,s*.517,.765,.068,.142);
      toy(t=>wing.rotation.y=s*.89*sin(9*t))
    }
    ball(g,ink,0,.474,0,.085,.379,.114);ball(g,gold,0,.869,.06,.148);
    toy(t=>{g.position.y=.55+.427*sin(t*2);g.position.x=.51*cos(t*1.71)})
  }else if(id==='robot'){
    box(g,blue,0,.59,0,.69,.65,.468);box(g,mint,0,1.165,0,.97,.664,.61);
    box(g,ink,0,1.17,.304,.821,.456,.082);
    for(const s of sides){
      ball(g,mint,s*.193,1.201,.35,.064,.098,.039);box(g,ink,s*.211,.173,0,.256,.293,.348);
      const hand=group(g,s*.417,.821,0);
      ball(hand,gold,0,-.202,0,.109,.232,.111);ball(hand,red,0,-.409,0,.114);
      toy(t=>hand.rotation.z=s*(1.28+sin(t*5+s)))
    }
    cyl(g,blue,0,1.631,0,.038,.257);ball(g,red,0,1.791,0,.104);star(g,0,.61,.254,.155,gold);
    toy(t=>g.rotation.y=.36*sin(t*4))
  }else if(id==='mouse'){
    ball(g,plum,0,.36,0,.445,.373,.56);
    for(const s of sides){ball(g,rose,s*.34,.634,.046,.262);ball(g,ivory,s*.34,.634,.143,.186);ball(g,ink,s*.319,.123,0,.149)}
    eyes(g,.174,.391,.49,.069);ball(g,rose,0,.307,.549,.081);
    const key=group(g,0,.811,-.22);cyl(key,gold,0,0,0,.043,.382);
    for(const s of sides)ring(key,gold,s*.099,.249,0,.092,.033);
    toy(t=>{key.rotation.y=t*4;g.position.x=.473*sin(t*3);g.rotation.y=cos(t*3)*1.12})
  }else if(id==='car'||id==='heli'){
    box(g,red,0,.44,0,1.49,.427,.856);box(g,blue,-.072,.79,0,.871,.426,.706);
    box(g,mint,-.072,.783,0,.698,.29,.734);box(g,gold,0,.793,0,.068,.313,.751);
    if(id==='car'){
      for(const s of sides)for(const d of sides){
        const w=group(g,s*.454,.236,d*.425);
        ball(w,ink,0,0,0,.236,.236,.115);ball(w,gold,0,0,d*.082,.138,.138,.047);
        box(w,red,0,0,d*.122,.195,.04,.021);toy(t=>w.rotation.z=-t*6)
      }
      toy(t=>{g.position.x=.64*sin(t*2);g.rotation.z=.058*sin(t*11)})
    }else{
      const rotor=group(g,0,1.165,0);cyl(rotor,gold,0,-.062,0,.065,.285);
      for(const s of sides){box(rotor,ink,s*.62,0,0,1.196,.065,.136);box(g,ink,0,.145,s*.333,1.68,.084,.093)}
      box(g,gold,-.83,.527,0,.849,.182,.193);box(g,red,-1.216,.703,0,.153,.466,.09);
      toy(t=>{rotor.rotation.y=t*16;g.position.y=.57+.355*sin(t*2);g.rotation.z=.12*cos(t*3)})
    }
  }else if(id==='reef'){
    cyl(g,wood,0,.129,0,.586,.254);
    ring(g,blue,0,.282,0,.714,.088).rotation.x=PI/2;
    for(const s of sides){
      const rock=group(g,s*.373,.316,-.052);
      for(let j=0;j<3;j++){
        const coral=group(rock,s*.071*j,.032,0);
        coral.rotation.z=s*(-.525+.39*j);
        ball(coral,j%2?rose:jade,0,.267,0,.092,.331,.089)
      }
    }
    const fish=group(g,0,.858,.125);ball(fish,gold,0,0,0,.298,.186,.141);
    cyl(fish,red,-.315,0,0,.139,.202,.032).rotation.z=-PI/2;ball(fish,ink,.141,.029,.109,.032);
    for(let i=0;i<4;i++){const bubble=ball(g,blue,.403,.83,.073,.047);toy(t=>bubble.position.y=.95+(i*.181+t*.414)%.68)}
    toy(t=>{fish.position.y=.876+.168*sin(t*2.3);fish.rotation.z=.123*sin(t*2.3)})
  }else if(id==='tank'){
    for(const y of [.105,1.267])box(g,jade,0,y,0,1.83,.186,.891);
    box(g,blue,0,.68,-.376,1.721,1.1,.092);
    for(const s of sides)box(g,mint,s*.815,.686,0,.108,1.16,.83);
    for(let i=0;i<9;i++)ball(g,ivory,i*.17-.683,.217,.108,.122,.084,.116);
    for(let i=0;i<3;i++){
      const fish=group(g,0,.461+.242*i,.05);ball(fish,i===1?rose:gold,0,0,0,.205,.119,.093);
      cyl(fish,red,-.221,0,0,.111,.139,.029).rotation.z=-PI/2;ball(fish,ink,.096,.028,.074,.029);
      toy(t=>{fish.position.x=sin(t*1.91+i*3)*.417;fish.rotation.y=cos(t*1.91+i*3)<0?PI:0})
    }
  }else if(id==='ball'||id==='laser'||id==='sun'){
    const sun=id==='sun',r=id==='laser'?.102:.474;
    ball(g,sun?gold:red,0,r,0,r);
    if(sun){
      for(let j=0;j<10;j++)ball(g,gold,.616*sin(j*.628),r+.616*cos(j*.628),0,.072,.118,.043).rotation.z=-j*.628;
      eyes(g,.147,r,.452,.051)
    }else if(id==='ball')for(const a of [0,1.574])ring(g,ivory,0,r,0,.467,.041).rotation.y=a;
    toy(t=>{g.position.y=(sun?.51:.65)*Math.abs(sin(t*2.66));g.position.x=sin(t*2)*(id==='laser'?1.1:.52)})
  }else if(id==='kite'){
    box(g,jade,0,1.21,0,.855,.855,.073).rotation.z=PI/4;
    for(const s of sides)box(g,ivory,0,1.21,.059,1.191,.046,.052).rotation.z=s>0?0:PI/2;
    star(g,0,1.203,.107,.166,gold);
    for(let i=0;i<8;i++){
      const k=ball(g,i%2?red:gold,0,.668-.083*i,0,.086,.049,.043);
      toy(t=>k.position.x=.03*i*sin(t*5-i*.45))
    }
    toy(t=>{g.rotation.z=.237*sin(2*t);g.position.y=.26+.19*cos(t*3)})
  }else if(id==='mirror'||id==='wheel'||id==='candy'||id==='donut'){
    const mirror=id==='mirror',wheel=id==='wheel',candy=id==='candy';
    if(id!=='donut'){cyl(g,wood,0,.53,0,.067,1.07);cyl(g,gold,0,.066,0,.42,.131)}
    const face=group(g,0,id==='donut'?.71:1.074,0);
    ring(face,wheel?wood:mirror?gold:rose,0,0,0,.502,id==='donut'?.19:.076);
    if(mirror||candy)ball(face,mirror?mint:ivory,0,0,0,.485,.485,.062);
    if(mirror)box(face,white,0,.083,.061,.551,.05,.024).rotation.z=.76;
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      if(wheel||candy)box(face,wheel?wood:red,0,0,.046,wheel?1.34:.92,.057,.046).rotation.z=a;
      else ball(face,[red,blue,ivory,gold][j%4],.493*sin(a),.493*cos(a),mirror?.064:.182,.055);
    }
    toy(t=>face.rotation.z=t)
  }else if(id==='ship'){
    cyl(g,wood,0,.298,0,.424,.419,.757).scale.z=.54;
    cyl(g,wood,0,.948,0,.037,1.51);
    for(const s of sides)box(g,s===1?ivory:red,s*.249,1,.024,.448,.76,.072);
    box(g,red,.142,1.731,0,.331,.181,.05);ring(g,gold,0,.377,.332,.095,.03);toy(t=>g.rotation.z=.132*sin(t*3))
  }else if(id==='shell'||id==='coral'||id==='bloom'){
    const flower=id==='bloom';
    if(flower)cyl(g,leaf,0,.502,0,.052,1.01);
    for(let j=-4;j<=4;j++){
      const a=j*(flower?.697:.282),o=group(g,0,flower?.916:.124,0);o.rotation.z=a;
      ball(o,flower?rose:id==='shell'?ivory:red,0,.464,.014*j,.123,.453,.115);
      if(id==='coral')ball(o,rose,.122,.524,0,.086,.181,.077).rotation.z=-.61
    }
    ball(g,flower?gold:mint,0,flower?.93:.272,.171,.23);toy(t=>g.rotation.z=.1*sin(t*3))
  }else if(id==='stump'||id==='mushroom'||id==='home'||id==='goldhouse'){
    if(id==='stump'){cyl(g,wood,0,.339,0,.556,.641,.451);cyl(g,ivory,0,.673,0,.48,.095)}
    else{
      cyl(g,ivory,0,.516,0,.521,.981,.478);
      ball(g,jade,0,.354,.432,.269,.363,.089);ball(g,gold,.136,.328,.522,.047);
      ball(g,id==='goldhouse'?gold:red,0,1.057,0,.771,.484,.768);
      for(let i=0;i<7;i++)ball(g,ivory,.581*sin(i*2),1.285,.582*cos(i*2),.091);
      if(id==='goldhouse')star(g,0,1.65,0,.256,gold)
    }
  }else if(id==='cake'){
    for(let i=0;i<2;i++){
      const r=.694-.209*i;
      cyl(g,rose,0,.269+.491*i,0,r,.504);cyl(g,ivory,0,.491+.491*i,0,r+.018,.109);
      for(let j=0;j<12;j++)ball(g,red,r*.91*sin(j*.524),.574+.482*i,r*.91*cos(j*.524),.081);
    }
    for(let i=-1;i<=1;i++){cyl(g,blue,i*.224,1.241,0,.041,.333);ball(g,gold,i*.224,1.462,0,.049,.088,.054)}
  }else if(id==='cookiebed'||id==='spacebed'){
    box(g,id==='spacebed'?blue:wood,0,.227,0,1.764,.431,1.044);
    box(g,ivory,0,.458,0,1.689,.171,.986);
    box(g,rose,-.551,.592,0,.436,.158,.791);
    for(let j=0;j<4;j++)ball(g,id==='spacebed'?gold:ink,-.564+.346*j,.233,.51,.077);
    if(id==='spacebed')cyl(g,red,.995,.284,0,.407,.481,.019).rotation.z=-PI/2;
  }else if(id==='projector'){
    cyl(g,ink,0,.256,0,.54,.508,.42);ball(g,blue,0,.511,0,.404);
    for(let j=0;j<8;j++)star(g,.415*sin(j),.814+.521*Math.abs(sin(j*2)),.397*cos(j),.092,gold);
    toy(t=>g.rotation.y=t)
  }else throw Error('Unknown piece '+id);
  function pose(t=0,p=0){for(const fn of steps)fn(t,p)}
  pose();return {root,pose}
}
export const sets=[['spacebed','planets','projector'],['chest','wheel','ship'],['mushroom','stump','glow'],['castle','throne','mirror'],['reef','coral','shell'],['cookiebed','candy','donut']];

