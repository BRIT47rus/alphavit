import * as T from 'three';
import {group,box,ball,cyl,ring,star,eyes,letter,gold,red,rose,ink,blue,leaf,jade,mint,ivory,white,wood,plum,makePiece,friend} from './craft.js';
import {makeEffects} from './toymaker.js';
import {read,write} from './book.js';
import {gardenTrips,lands,passport,playthings,suits,friends,condition} from './passport.js';
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI}=Math;
const palette=[gold,rose,jade,blue,plum,red];
const games={
 lake:['Поймай рыбку','СОМ','Бублик'],woods:['Ищи орешек','ЛЕС','Рыжуля'],castle:['Собери сказку','КОЛОБОК','Пуша'],
 sky:['Зажги созвездие','ЛУНА','Умка'],snow:['Слепи снеговика','СНЕГ','Лёдик'],station:['Отправь поезд','ПУТЬ','Пуша'],
 island:['Открой клад','КЛАД','Бублик'],orbit:['Запусти ракету','ЗВЕЗДА','Лёдик'],meadow:['Поймай бабочку','ЛУГ','Рыжуля'],
 orchard:['Собери яблоки','ЯБЛОКО','Умка'],tree:['Открой тайную дверь','ДОМ','Бублик']
};
const actions={
 farm:['Посади семечко','Полей росток','Собери морковку'],camp:['Зажги фонарик','Загадай желание','Спать в палатке'],
 feed:['Насыпь зёрнышки','Позови птиц','Покорми птенца']
};
export function hangBirthdayStars(parent,y,z){
 const festoon=group(parent,0,y,z);
 for(let i=-6;i<=6;i++){
   const x=i*.51,top=.04*(i*i/4)-.35;
   star(festoon,x,top-.125,.035,.15,palette[(i+7)%6]);
   if(i<6)box(festoon,ivory,x+.255,top+.005*(2*i+1),0,.53,.027,.023).rotation.z=Math.atan((2*i+1)/51);
 }
 return festoon
}
export function createJourneys(ctx){
 const {world,cat,audio,stars,remember}=ctx;
 const panel=$('travelHud'),label=$('travelName'),task=$('travelTask'),buttons=$('travelActions');
 const floor=group(world.scene),fx=makeEffects(floor),set=group(floor);
 floor.visible=false;
 const burst=new T.InstancedMesh(new T.OctahedronGeometry(.056),new T.MeshBasicMaterial(),96);
 const q=new T.Object3D();floor.add(burst);burst.frustumCulled=false;
 for(let i=0;i<96;i++)burst.setColorAt(i,new T.Color(palette[i%6]));
 let active=false,run,tiles=[],letterTargets=[],actors=[],subject=null,elapsed=0,step=0,done=false,action,params,nextBurst=-5,firstVisit=false;
 function control(text,fn){
   const el=document.createElement('button');el.type='button';el.textContent=text;el.onclick=fn;buttons.append(el);return el
 }
 function actor(id,x,z,scale=1){
   const flat=run==='birthday'||run==='festival';
   const a=friend(id,{flat});
   // The round islands rise slightly above the stage.
   const island=['lake','island','orbit','sky','camp'].includes(run);
   const y=island?.165*Math.sqrt(Math.max(0,1-(x/2.77)**2-((z-.12)/2.58)**2))-.09:.015;
   set.add(a.root);a.root.position.set(x,y+.005,z);a.root.scale.setScalar(scale);
   a.root.rotation.y=x<0?.35:-.13;
   a.play('Hello');actors.push(a);return a.root
 }
 function react(a,motion){
   // A party has five friends. Give the selected friend the stage and keep
   // the other four as portraits rather than running five skeletons at once.
   for(const other of actors)if(other!==a)other.demote();
   a.play(motion);a.promote();
   audio.pop();cat.celebrate(.74)
 }
 function piece(id,x,z,s=1){
   const a=makePiece(id);set.add(a.root);a.root.position.set(x,.04,z);a.root.scale.setScalar(s);
   return a
 }
 function pine(x,z,s){
   const p=group(set,x,0,z);p.scale.setScalar(s);cyl(p,wood,0,.49,0,.101,.98);
   for(let i=0;i<3;i++)cyl(p,run==='snow'?white:i%2?leaf:jade,0,.77+i*.49,0,.597-i*.081,1.12,.014);
 }
 function landscape(id){
   const night=['orbit','sky','camp','festival','birthday'].includes(id),snow=id==='snow',water=id==='lake'||id==='island';
   document.body.classList.toggle('trip-night',night);
   cyl(set,wood,0,-.309,0,3.54,.48,3.81);cyl(set,night?0x535da0:water?0x59d3df:snow?0xd4eafb:0x9acf67,0,-.048,0,3.812,.126);
   if(water){
     for(let i=0;i<10;i++){
       const a=.62*i;
       const ripple=ring(set,0xacfff2,3.257*cos(a),.024,3.257*sin(a),.177,.018);
       ripple.rotation.x=-PI/2;tiles.push(t=>ripple.scale.set(1+.48*sin(t*2+i),.684,.62))
     }
     for(const side of [-1,1])for(let i=0;i<5;i++){
       const x=side*(2.573+.18*sin(i)),z=-1.24-i*.23;
       cyl(set,leaf,x,.304,z,.032,.607);ball(set,wood,x,.673,z,.079,.208,.079);
       ball(set,jade,x-side*.1,.267,z,.061,.302,.044).rotation.z=side*.505
     }
   }
   if(id==='play'||id==='show'||id==='guest'){
     for(const side of [-1,1]){
       pine(side*2.345,-1.55,.66);pine(side*1.838,-2.16,.495);
       for(let j=0;j<5;j++){
         const x=side*(2.514+.35*cos(j*2.57)),z=.55*j-1.11;
         ball(set,leaf,x,.101,z,.227,.138,.161);
         if(id==='guest'){
           const bloom=group(set,x,.275,z);
           for(let k=0;k<5;k++){
             const a=k*2*PI/5;
             ball(bloom,j%2?rose:ivory,.082*cos(a),.082*sin(a),0,.068,.068,.038)
           }
           ball(bloom,gold,0,0,.034,.057);
           tiles.push(t=>{bloom.rotation.x=-.64;bloom.rotation.z=.21*sin(1.7*t+j)})
         }else ball(set,j%2?rose:ivory,x,.241,z,.103)
       }
     }
   }
   if(water||night)ball(set,water?0xffde9d:0x8881bd,0,-.09,.12,2.77,.165,2.58);
   if(night||id==='snow'){
     for(let i=0;i<21;i++){
       const m=star(set,i%8*.868-3.23,1.5+((i*37)%25)*.111,-2.14-.54*cos(i),.064+.017*(i%4),i%2?ivory:gold);
       tiles.push(t=>m.rotation.z=.27*sin(i+t));
     }
     ball(set,ivory,-2.18,3.04,-1.91,.411);
   }
   if(['woods','camp','orchard','farm','tree','feed','snow','meadow'].includes(id)){
     for(const [x,z,s] of [[-2.89,-.75,.95],[-1.88,-1.76,1.25],[2.65,-1.34,.957],[1.84,-2.38,1.22]])pine(x,z,s);
     for(let i=0;i<10;i++){
       const a=.74+i*.587,x=3.12*sin(a),z=3.12*cos(a);
       if(z>1)continue;
       ball(set,snow?white:leaf,x,.188,z,.427,.261,.304);
       ball(set,snow?mint:palette[i%6],x,.426,z,.098)
     }
   }
   if(id==='woods'||id==='tree'||id==='feed'){
     const hut=group(set,.045,0,-1.78);cyl(hut,wood,0,.955,0,.281,1.91);
     ball(hut,leaf,0,2.31,-.42,1.44,.946,.956);
     box(hut,wood,0,1.36,0,2.34,.164,1.314);box(hut,ivory,0,1.994,0,1.571,1.12,1.081);
     for(const s of [-1,1])box(hut,red,s*.485,2.676,0,1.25,.148,1.523).rotation.z=-s*.51;
     const door=group(hut,-.196,1.846,.559);box(door,jade,.194,0,0,.424,.835,.084);ball(door,gold,.34,0,.052,.04);
     tiles.push(()=>door.rotation.y=done?-1.42:0);
     for(const s of [-1,1])box(hut,wood,s*.239,.69,.698,.081,1.51,.074);
     for(let i=0;i<5;i++)box(hut,gold,0,.202+.253*i,.698,.493,.086,.084);
     if(id==='woods'){
       const acorn=group(set,.024,.188,-.52);ball(acorn,wood,0,0,0,.225,.261,.22);ball(acorn,ink,0,.189,0,.243,.11,.24);
       tiles.push(t=>{acorn.position.y=done?1+.27*sin(t*4):.196;acorn.position.x=done?.24:.57*sin(t)})
     }
   }
   if(id==='lake'||id==='island'){
     for(let i=-1;i<=1;i++)box(set,wood,i*.466,.046,-1.89,.421,.08,2.829);
     for(const s of [-1,1])cyl(set,wood,s*.644,.277,-2.707,.101,.536);
     if(id==='island')subject=piece('chest',0,-1.35,.86);
     else{
       const rod=group(set,-.871,.165,.923);rod.rotation.z=-.49;
       cyl(rod,wood,0,.907,0,.036,1.809);ball(rod,red,0,1.832,0,.113);
       const line=group(set),hook=group(line);cyl(hook,ivory,0,-.644,0,.009,1.288);ball(hook,red,0,-1.315,0,.056,.104,.056);
       tiles.push(t=>{
         const a=.493+.115*sin(t*2);rod.rotation.z=-a;
         line.position.set(rod.position.x+sin(a)*1.83,.165+cos(a)*1.83,.923);
         hook.rotation.z=.123*sin(t*2)
       })
     }
   }
   if(id==='castle'){
     for(const j of [-1,0,1]){
       const h=j?1.98:2.73,x=j*1.034;
       cyl(set,ivory,x,h/2,-1.881,.557,h);cyl(set,j?red:plum,x,h+.404,-1.881,.725,.91,.048);
       ball(set,blue,x,h-.512,-1.346,.183,.29,.074);star(set,x,h+.93,-1.882,.134,gold)
     }
     subject=piece('book',.19,-.514,.66);
   }
   if(id==='station')subject=piece('train',.12,-1.177,1.111);
   if(id==='orbit')subject=piece('rocket',.21,-.944,.981);
   if(id==='sky')subject=piece('projector',.04,-1.093,.713);
   if(id==='snow'){
     const man=group(set,.046,0,-1.19);
     for(let j=0;j<3;j++){const m=ball(man,white,0,.601+j*.723,0,.667-.106*j);tiles.push(()=>m.visible=step>j)}
     const face=group(man,0,2.077,.402);eyes(face,.154,0,0,.052);ball(face,0xff863b,0,-.068,.068,.052,.062,.197);
     cyl(face,ink,0,.423,-.4,.51,.077);cyl(face,red,0,.648,-.4,.311,.416);
     tiles.push(()=>face.visible=done);
   }
   if(id==='camp'){
     const tent=group(set,0,0,-1.655);
     for(const s of [-1,1])box(tent,s===1?red:gold,s*.573,.857,0,.103,2.108,1.72).rotation.z=s*.58;
     box(tent,ivory,0,.089,0,2.262,.144,1.72);const lamp=star(tent,0,1.497,.92,.21,gold);
     tiles.push(()=>lamp.visible=step>0);
   }
   if(id==='farm'||id==='orchard'){
     box(set,wood,0,.161,-1.157,2.3,.292,1.29);
     for(let i=-1;i<=1;i++){
       const plant=group(set,i*.693,.261,-1.157);
       if(id==='farm'){
         cyl(plant,0xf48b33,0,.24,0,.039,.574,.218);
         for(const s of [-1,1])ball(plant,leaf,.121*s,.656,0,.081,.224,.098).rotation.z=-s*.53;
         tiles.push(t=>{plant.scale.setScalar([.083,.34,.775,1][step]);plant.position.y=done?.69+.199*sin(t*4+i):.222})
       }else{
         cyl(plant,wood,0,.677,0,.124,1.351);ball(plant,leaf,0,1.572,0,.649,.79,.636);
         for(let j=-1;j<2;j++){const fruit=ball(plant,red,j*.286,1.678+sin(i+j)*.31,.569,.127);tiles.push(()=>fruit.visible=(i+1)*3+j+1>=step)}
       }
     }
   }
   if(id==='feed'){
     const a=group(set,0,1.42,-.697);
     ball(a,blue,0,.236,0,.265);eyes(a,.103,.288,.214,.042);ball(a,gold,0,.167,.279,.087,.042,.078);
     for(let i=0;i<8;i++){const m=ball(set,gold,.38*sin(i*3),.092,-.44+.22*cos(i),.057);tiles.push(()=>m.visible=step>0&&step<3)}
     tiles.push(t=>{a.position.y=step>=2?.079+.117*Math.abs(sin(t*4)):1.46;a.rotation.x=step===3?.589*sin(t*6):0})
   }
 }
 function target(k,i,id){
    const g=group(set,(i-1)*1.726,.552,2.328);
    g.userData.answer=k;letterTargets.push(g);
    if(id==='lake'){
      ball(g,palette[(step+i)%6],0,0,0,.569,.392,.264);cyl(g,gold,-.542,0,0,.311,.357,.027).rotation.z=-PI/2;
      ball(g,ink,.367,.115,.189,.049);
    }else if(id==='meadow'){
      for(const s of [-1,1]){
        const wing=group(g);
        ball(wing,palette[(step+i)%6],s*.366,.148,0,.254,.32,.115);ball(wing,gold,s*.323,-.201,.012,.236,.207,.097);
        tiles.push(t=>wing.rotation.y=s*.412*sin(t*7))
      }
    }else if(id==='sky'||id==='orbit')star(g,0,0,0,.603,gold);
    else box(g,palette[(step+i)%6],0,0,0,.946,.941,.389);
    ball(g,white,0,0,.232,.344,.344,.086);
    letter(g,k,0,0,.328,.64);return g
 }
 function prompt(){
   buttons.replaceChildren();letterTargets.forEach(x=>set.remove(x));letterTargets=[];
   if(done){
     const bonus=passport(),name=firstVisit&&friends.find(f=>f[4]===run)?.[1];
     const prize=firstVisit&&suits[bonus.count];
     const toy=firstVisit&&playthings[bonus.count];
     task.textContent=(name?name+' теперь в гостях!':'Готово!')+' · Прогулок '+bonus.activities.size;
     if(prize)control('👕 '+prize[1],()=>{stop();ctx.open('wear')});
     if(toy)control('🧸 '+toy[1],()=>{stop();ctx.open('toys')});
     if(!prize)control('🎁 Коллекции',()=>{stop();ctx.open('sets')});
     control('↻ Ещё раз',()=>start(run,params));return
   }
   if(actions[run]){
     task.textContent=(step+1)+' из 3 · '+actions[run][step];
     control(actions[run][step],advance);return;
   }
   const [hint,word]=games[run],k=word[step];
   const options=[k,...Array.from('АУОМИКСЕТЛ').filter(s=>!word.includes(s)).slice(0,2)];
   const n=(step*2+word.length)%3;options.push(...options.splice(0,n));
   task.textContent=hint+' · '+word.slice(0,step)+'['+k+']'+word.slice(step+1);
   options.forEach((s,i)=>{target(s,i,run);control(s,()=>answer(s))});
   control('🔊 '+k,()=>ctx.say(k))
 }
 function answer(s){
   if(done||!games[run])return;
   if(games[run][1][step]!==s){actors[0].play('Curious');ctx.say(games[run][1][step]);return}
   advance()
 }
 function advance(){
   if(done)return;
   step++;audio.pop(441+step*47);cat.celebrate(.48);
   if(!reduced.matches)stars(new T.Vector3(0,1.66,1),5);
   if(step===(actions[run]?.length||games[run][1].length)){
     done=true;nextBurst=elapsed;firstVisit=!passport().visits[run];
     const last=passport(),visits={...last.visits,[run]:true};
     write('tripsDone',visits);
     const counts=read('walkCounts');
     write('walkCounts',{...counts,[run]:Math.min(9999,1+(Number(counts[run])||0))});
     if(run==='meadow'){const patterns=read('wings',[]);write('wings',[...new Set([...patterns,patterns.length%6])])}
     if(run==='farm')write('harvest',(Number(read('harvest',0))||0)+3);
     if(run==='camp')cat.sleeping=true;
     if(!last.visits[run])remember('Прогулка · '+label.textContent);
     audio.chime(true);
   }
   actors[0].play(done?'Jump':step%2?'Joy':'Proud');
   prompt();
 }
 function party(birthday){
   const goal=birthday?'С днём рождения!':'Я знаю всю азбуку!';
   label.textContent=goal;task.textContent=birthday?'Загадай желание':'33 буквы · Золотой домик открыт';
   // Put Ryzhulya on the outside so her tail can fan out freely.
   const lineup=['hare','pup','owl','penguin','squirrel'];
   cat.group.position.x=-.57;
   for(let i=0;i<lineup.length;i++){
     const x=(i-2)*1.138,z=-2.039+.136*x*x,h=.78-.04*x*x;
     const a=actor(lineup[i],x,z,.80);
     a.position.y=h; a.rotation.y=-x*.17;
     cyl(set,i%2?plum:jade,x,h/2,z,.534,h-.03);cyl(set,ivory,x,h-.035,z,.549,.063)
   }
   subject=piece(birthday?'cake':'goldhouse',.91,1.078,.911);
   for(let i=0;i<10;i++){
      const dir=i<5?-1:1,x=dir*(3.17+.265*cos(i*4)),z=-2.18+(i%5)*.361;
      const b=group(set,x,1.026,z);ball(b,palette[i%6],0,1.015,0,.28,.35,.28);
      box(b,ivory,0,.419,0,.013,1.172,.013);tiles.push(t=>b.position.y=1.36+.44*cos(t*2+i));
   }
   nextBurst=0;
   if(!birthday){audio.chime(true);ctx.clap()}
   control('🎆 Салют',()=>{nextBurst=elapsed;cat.celebrate(1.05);ctx.clap();actors.forEach(a=>a.play('Joy'))});
   if(!birthday)control('🏅 Диплом',ctx.diploma);
   else{
     hangBirthdayStars(set,3.45,-2.14);
     if(params.preview)label.textContent='Праздник · просмотр';
     const gift=group(set,-.36,.055,1.63);
     box(gift,jade,0,.285,0,.75,.54,.69);
     box(gift,mint,0,.585,0,.81,.145,.75);
     box(gift,gold,0,.333,0,.14,.67,.769);
     for(const side of [-1,1])ring(gift,gold,side*.116,.76,0,.102,.033);
     gift.visible=false;
     const surprise=control('🎂 Задуть свечи',()=>{
       if(gift.visible)return;
       subject.root.children[0].children.filter(n=>n.position.y>1.4).forEach(n=>n.visible=false);
       gift.visible=true;nextBurst=elapsed;audio.purr();cat.celebrate(.84);actors.forEach(a=>a.play('Surprise'));
       task.textContent='Тебе подарок!';
       surprise.textContent='🎁 Открыть подарок';
       surprise.onclick=async()=>{
         if(surprise.disabled)return;
         surprise.disabled=true;
         try{
           const {openBirthdayCard}=await import('./birthday-card.js');
           if(active&&surprise.isConnected)openBirthdayCard();
         }catch{if(active&&surprise.isConnected)task.textContent='Попробуй открыть ещё раз.'}
         finally{surprise.disabled=false}
       };
     });
     action=ray=>{
       if(ray.intersectObject(gift.visible?gift:subject.root,true).length)surprise.click();
       else if(ray.intersectObject(cat.group,true).length){audio.purr();cat.celebrate(.49)}
     };
   }
 }
 function present(data){
    const {s,id}=data;
    const type=id==='build-sentence'&&/СПИТ|ЗАСНУЛ/.test(s)?'sleep':data.type;
    label.textContent=s;
    task.textContent=id==='build-sentence'?'Сценка по предложению':id==='mosaic'?'Картина из мозаики':'Ожившее слово';
    const target=({rain:'rainbow',snow:'pine',picture:'puzzle',letters:'book',cat:'ball',sleep:'cookiebed'})[type]||type;
    if(target==='pine')pine(1.11,.22,.93);
    else subject=piece(target,1.111,.222,.967);
    if(type==='picture'){
      for(let j=0;j<25;j++){
        const x=(j%5-2)*.267,z=(Math.floor(j/5)-2)*.267,m=box(set,palette[(j*j+j%5)%6],1.111+x,.102,.222+z,.258,.176,.258);
        tiles.push(t=>m.position.y=.103+.523*Math.max(0,1.8-t*2+j*.031))
      }
    }
    if(type==='sleep')cat.sleeping=true;
    if(type==='rain'||type==='snow'){
      for(let i=0;i<42;i++){
        const d=ball(set,type==='rain'?blue:white,3.18*sin(i*8),0,1.884*cos(i),.039,type==='rain'?.152:.049,.039);
        tiles.push(t=>d.position.y=4-(t*2.35+i*.51)%4)
      }
    }
    if(id==='build-sentence'){
      const id=/ЗАЙ|ЗАЯЦ|ПУША/.test(s)?'hare':/СОБАК|ПЁС|ЩЕНОК|БУБЛИК/.test(s)?'pup':
        /БЕЛК|РЫЖУЛ/.test(s)?'squirrel':/ПИНГВИН|ЛЁДИК/.test(s)?'penguin':'owl';
      actor(id,-2.32,-.621,.86);
      actors[0].play(/БЕЖ/.test(s)?'Run':/ИДЁТ/.test(s)?'Walk':/СКАЧ|ПРЫГ/.test(s)?'Jump':type==='sleep'?'Sit':'Hello');
    }
    if(/^[А-ЯЁ]{1,14}$/.test(s)){
      for(const [i,l] of [...s].entries()){
        const gap=Math.min(.656,5.25/s.length),g=group(set,(i-(s.length-1)/2)*gap,.412,2.054);
        g.scale.setScalar(gap);box(g,palette[i%6],0,0,0,.908,.913,.353);ball(g,ivory,0,0,.186,.388,.387,.057);
        letter(g,l,0,0,.249,.711);g.userData.letter=l;letterTargets.push(g);
        tiles.push(t=>g.position.y=.428+.124*Math.max(0,sin(t*3-i*.703)));
      }
    }
    if(type==='rain'||type==='snow'||type==='sun')control('🌳 В сад',()=>{stop();ctx.weather(type==='sun'?'clear':type);ctx.travel('garden')});
    control('↻ Ещё',()=>start(run,params));
    control('🔊 Слушать',()=>ctx.say(s))
 }
 function start(id,option={}){
   if(active)stop();
   if(!ctx.ready()||ctx.editing())return;
   const preview=id==='birthday'&&option.preview===true;
   const land=lands.find(a=>a[0]===id),p=preview?null:passport();
   if(land&&!preview&&condition(land,p))return ctx.open('map');
   if(id==='festival'&&p.letters<33||id==='birthday'&&!preview&&!p.birthday)return ctx.open('album');
   if(id==='garden'||id==='home'){ctx.travel(id==='home'?'hall':id);return}
   if(!games[id]&&!actions[id]&&!['festival','birthday','show','play','guest'].includes(id))return;
   run=id;params=option;nextBurst=-5;step=0;done=false;elapsed=0;active=true;floor.visible=true;
   ctx.rest();ctx.isolate(true);panel.hidden=false;document.body.classList.add('travelling');
   $('travelBack').textContent=({show:'‹ К словам',play:'‹ К игрушкам',guest:'‹ К друзьям',festival:'‹ Мои успехи',birthday:'‹ Успехи'})[id]||(gardenTrips.some(a=>a[0]===id)?'‹ Прогулки':'‹ К карте');
   ctx.layout();world.focusTrip();cat.group.position.set(-.98,.088,.352);
   cat.faceYaw(.37);cat.outdoors=true;cat.cancelWalk();cat.wake();cat.idleTime=0;
   buttons.replaceChildren();label.textContent=[...lands,...gardenTrips].find(a=>a[0]===id)?.[1]||'В гостях';
   landscape(id);
   if(id==='festival'||id==='birthday')party(id==='birthday');
   else if(id==='show')present(option);
   else if(id==='guest'){
     const f=friends.find(a=>a[0]===option.id);
     // Keep faces and gestures large enough on phones. Leave space above
     // the rabbit's ears and below the toes for both rows of controls.
     if(world.camera){world.camera.zoom=2.52;world.camera.updateProjectionMatrix()}
     actor(f[0],f[0]==='squirrel'?.84:1.09,.39,1.18);
     label.textContent=f[1];task.textContent='Коснись друга или выбери игру';
     const pal=actors[0];
     control('👋 Дай пять',()=>react(pal,'Hello'));
     control('🤗 Обнять',()=>react(pal,'Hug'));
     let toss=-4;
     const ball=control('⚽ Мяч',()=>{toss=elapsed;react(pal,'Catch')});
     ball.hidden=true;
     tiles.push(t=>{
       if(ball.hidden===pal.live)ball.hidden=!pal.live;
       // Turn in profile before releasing the ball, away from the face.
       const turn=reduced.matches?0:T.MathUtils.smoothstep(Math.min(t-toss,toss+2.9-t),0,.7);
       pal.root.rotation.y=T.MathUtils.lerp(-.13-.24*Math.max(0,sin(.93*t-2))**3,-.67,turn);
     });
     control('Вместе играть',()=>{stop();ctx.go(f[4])})
   }else if(id==='play'){
     subject=piece(option.id,.987,.151,1.099);label.textContent=option.title;task.textContent='Коснись игрушки';
     action=()=>{audio.pop();cat.celebrate(.58);elapsed=0;nextBurst=0};
     control('🐾 Играть',action)
   }else{
     const host=friends.find(f=>f[4]===id)||friends.find(f=>f[1]===games[id]?.[2])||friends[0];
     actor(host[0],1.36,.281,.91);prompt()
   }
 }
 function stop(){
   if(!active)return;
   active=false;floor.visible=false;panel.hidden=true;
   document.body.classList.remove('travelling','trip-night');
   actors.forEach(a=>a.dispose());
   set.clear();tiles=[];actors=[];letterTargets=[];subject=null;action=null;fx('',0,0);
   cat.playTime=null;cat.gaze=null;cat.wake();ctx.isolate(false);
   ctx.layout();world.resetCamera(false)
 }
 function touch(ray){
   const hits=ray.intersectObjects(letterTargets,true);
   if(hits.length){
     let g=hits[0].object;while(g.parent!==set&&g.parent)g=g.parent;
     if(g.userData.letter)ctx.say(g.userData.letter);
     if(g.userData.answer)answer(g.userData.answer);
     return
   }
   const pal=actors.find(a=>ray.intersectObject(a.hit,false).length);
   if(pal)react(pal,run==='guest'?'Laugh':'Joy');
   else if(action)action(ray);
   else if(ray.intersectObject(cat.group,true).length){audio.purr();cat.celebrate(.49)}
 }
 function tick(dt){
   elapsed+=dt;cat.idleTime=0;
   const t=reduced.matches?0:elapsed;
   for(const fn of tiles)fn(t);
   for(const a of actors)a.pose(dt);
   if(subject){
     const p=reduced.matches?0:t%6/6;
     subject.pose(t,p,Math.floor(t/6));cat.playTime=p*5.61;
     if(run==='play'&&params.id==='foam')fx('soap',p,t);
     if(run==='show'&&['rainbow','letters','picture'].includes(params.type))fx('glass',p,t);
     if(run==='play'&&params.id==='sunbox')fx('projector',p,t);
     if(run==='show'&&params.id==='build-sentence'&&!cat.sleeping&&/БЕЖ|ИДЁТ|СКАЧ/.test(params.s))cat.group.position.x=-1+.477*sin(t*2);
     if(run==='play'&&!cat.sleeping){
       cat.gaze={x:-.81+.162*sin(t*3),y:params.id==='heli'||params.id==='kite'?.69:-.281};
       if(['laser','mouse','car'].includes(params.id)){
         cat.group.position.x=-.886+.435*sin(t*2);
         cat.group.position.y=.088+.131*Math.max(0,sin(t*4))
       }
     }
   }
   const a=t-nextBurst;
   burst.visible=!reduced.matches&&a>=0&&a<2.64;
   if(burst.visible){
     for(let i=0;i<96;i++){
       const j=i%3,k=Math.max(0,a-j*.401),w=6.283*i/32;
       const r=1.277*(1-Math.exp(-3.2*k)),size=Math.max(0,1-k*.569);
       q.position.set((j-1)*1.83+cos(w)*r,2.581+k*.693-.847*k*k+sin(w)*r,-1.46+.318*sin(4*w));
       q.scale.setScalar(size);q.rotation.z=w+k*5;q.updateMatrix();burst.setMatrixAt(i,q.matrix)
     }
     burst.instanceMatrix.needsUpdate=true
   }
 }
 $('travelBack').onclick=()=>{const tab=run==='birthday'||run==='festival'?'album':run==='play'?'toys':run==='show'?'words':run==='guest'?'friends':gardenTrips.some(a=>a[0]===run)?'garden':'map';stop();ctx.open(tab)};
 $('travelEnd').onclick=stop;
 return {start,stop,tick,touch,get active(){return active}}
}

