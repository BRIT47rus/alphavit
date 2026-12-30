import * as T from 'three';
import {studio} from './atelier.js';
import {ambience} from './magic.js';
import {createJourneys,hangBirthdayStars} from './journeys.js';
import {makePiece,sets,friend,friendPortrait,outfit} from './craft.js';
import {read,write,saveArt,profile} from './book.js';
import {metOnMap} from './map-friends.js';
import {cardFor,playUrl,gameCount} from './post.js';
import {unopened,deliveries} from './mailstore.js';
import {makePreviews,createToy} from './toymaker.js';
import {suits,lands,gardenTrips,friends,playthings,themes,passport,itemInfo,echoes,classify,condition,today} from './passport.js';

const $=id=>document.getElementById(id);
function el(tag,txt='',cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e
}
const btn=(text,action,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=action;return b};
const link=(text,url)=>{const a=el('a',text,'mainAct');a.href=url;return a};
const tabs={map:'Карта',garden:'Прогулки',friends:'Друзья',sets:'Интерьер',wear:'Наряды',toys:'Игрушки',words:'Слова',album:'Мои успехи'};
export function buildAtlas(ctx){
 const {cat,world,zone,tip,mail,audio}=ctx,dialog=$('atlas'),body=$('atlasBody'),nav=$('atlasNav');
 const preview=makePreviews(world.renderer,id=>{
   if(id.startsWith('post/'))return createToy(id.split('/')[1]);
   if(id.startsWith('hat/')){
     const root=outfit(id.split('/')[1]);root.scale.setScalar(2.55);root.position.y=.23;return {root}
   }
   if(id.startsWith('craft/'))return makePiece(id.split('/')[1])
 });
 let activeSet=0,field='wall',tab='map',snooze=0,eventParty=false;
 const editor=studio({...ctx,more:()=>open('sets')});
 const magic=ambience(ctx);
 // Decorations belong to the room, not the party stage. The preview only
 // creates the matching garland on the temporary stage.
 if(read('petBirthday','')===today())hangBirthdayStars(ctx.room.group,3.98,-3.45);
 const trip=createJourneys({...ctx,editing:()=>editor.editing,go,open,diploma,
   isolate(on){
     editor.objects.visible=!on;magic.dream.visible=false;
     if(on){magic.dream.visible=false;ctx.hide();if(tripParty())cat.equipItem('head','royal')}
     else{magic.dream.visible=false;ctx.restore();editor.build();cat.equipItem('head',ctx.dressed().head)}
   }});
 function tripParty(){return eventParty}
 function depart(id,opt){
   if(!ctx.ready()||editor.editing)return;
   dialog.close();eventParty=['birthday','festival'].includes(id);trip.start(id,opt)
 }
 function line(...nodes){const row=el('div','','journeyLine');row.append(...nodes);body.append(row);return row}
 function grid(){const g=el('div','','voyageGrid');body.append(g);return g}
 function card(grid,icon,title,sub,click,locked=false,selected=false){
   const b=btn('',click);
   if(icon.includes('/')){
     const img=new Image();
     img.src=icon.startsWith('friend/')?friendPortrait(icon.slice(7)):preview(icon);
     img.alt='';b.append(img)
   }else if(icon)b.append(el('span',icon));
   b.append(el('b',title),el('small',(locked?'🔒 ':'')+sub));
   if(locked)b.dataset.locked='1';
   if(selected)b.setAttribute('aria-pressed','true');grid.append(b);return b
 }
 function lock(txt,route){
   body.querySelector('.notice')?.remove();
   const note=el('div','','journeyLine notice');
   note.append(el('p',txt),link('К заданию →',route.startsWith('/')?route:playUrl(route)));
   body.prepend(note);body.scrollTop=0
 }
 function go(id){
   const land=lands.find(a=>a[0]===id);
   if(land){
     const need=condition(land,passport());
     if(need)return lock(land[1]+' · '+need,land[5])
   }
   depart(id)
 }
 function map(p){
   line(link('🐰 Приключения Буквоши · Дорога домой','/priklyucheniya/'));
   const box=el('div','','routeMap');body.append(box);
   for(const id of ['woods','snow','orbit','home','garden','lake','island','station','castle']){
     const entry=lands.find(t=>t[0]===id),need=condition(entry,p);
     const b=btn('',()=>go(id));b.append(el('span',entry[2]),el('b',entry[1]));
     if(need){b.dataset.locked='1';b.append(el('small','🔒 '+need))}
     else if(p.visits[id])b.append(el('small','✓ Готово'));
     box.append(b)
   }
   line(btn('🛋 Переставить мебель',()=>open('sets')),btn('🏡 По комнатам',()=>{dialog.close();ctx.rooms()}),btn('📮 Посылки',()=>{dialog.close();mail.open()}));
 }
 function garden(p){
   line(el('p','Бабочки · '+read('wings',[]).length+' из 6　 •　 Морковки · '+read('harvest',0)),btn('🌌 Сияние',()=>{dialog.close();magic.aurora()}));
   const g=grid();
   for(const [id,title,icon] of gardenTrips)card(g,icon,title,p.visits[id]?'✓ Сыграть ещё':'На прогулку',()=>go(id));
   const wings=read('wings',[]);
   if(wings.length){
     body.append(el('h3','Коллекция бабочек'));
     const row=line();for(const n of wings){const b=el('span','🦋');b.style.cssText='font-size:38px;filter:hue-rotate('+n*55+'deg)';row.append(b)}
   }
 }
 function pals(p){
   line(el('p','Выполни просьбу друга, чтобы приглашать его в гости.'));
   const g=grid();
   for(const [id,title,,text,place] of friends){
     const met=p.visits[place]||metOnMap(id);
     card(g,'friend/'+id,title,met?'✓ Позвать в гости':text,()=>met?depart('guest',{id}):go(place),!met)
   }
 }
 function collection(p,kind){
   const wear=kind==='wear',all=wear?suits:playthings;
   line(el('p','Новые вещи за разные игры и прогулки · '+p.count),btn('🌿 На прогулку',()=>open('garden')));
   const g=grid();
   all.forEach(([id,title],i)=>{
     const need=itemInfo(i,p,all),on=wear&&ctx.dressed().head===id;
     card(g,(wear?'hat/':'craft/')+id,title,need||(wear?(on?'Снять':'Надеть'):'Поиграть'),()=>{
       if(need)return lock(need+' · Выбери новую игру или прогулку','/igry/');
       if(wear){dialog.close();ctx.rest();ctx.suit(on?null:id);cat.celebrate(.677);audio.chime(false)}
       else depart('play',{id,title})
     },!!need,on);
   });
   if(!wear)line(btn('＋ Поставить в комнате',()=>open('sets'),'mainAct'))
 }
 function decorate(p){
   const inGarden=zone()==='garden',pending=new Set(unopened()),owned=deliveries().filter(id=>!pending.has(id));
   const start=()=>{dialog.close();editor.begin()};
   const put=(key,name)=>{dialog.close();editor.add(key,name)};
   line(el('p','Предметы · '+editor.pins.length+' из 6'),btn(editor.editing?'К расстановке':'Передвинуть',start,'mainAct'));
   const select=el('select');select.setAttribute('aria-label','Набор мебели');
   for(const [i,t] of themes.entries())select.add(new Option(t[2]+' '+t[1],String(i)));
   select.value=String(activeSet);
   select.onchange=()=>{activeSet=Number(select.value);open('sets')};
   const row=themes[activeSet],need=itemInfo(activeSet,p,themes);
   const actions=line(select);
   if(!inGarden)actions.append(btn('Применить стиль',()=>{
     if(need)return lock(need,'/igry/');
     dialog.close();editor.style(row[0])
   }));
   if(need)body.append(el('p','🔒 '+need));
   const parts=grid();
   sets[activeSet].forEach((id,j)=>card(parts,'craft/'+id,row[j+7],need||'＋ Поставить',()=>need?lock(need,'/igry/'):put(id,row[j+7]),!!need));
   if(!inGarden){
     body.append(el('h3','Цвета комнаты'));
     const pick=el('select');pick.setAttribute('aria-label','Что покрасить');
     for(const [key,name] of Object.entries({wall:'Обои',floor:'Пол',panel:'Панели',curtains:'Шторы',...(zone()==='hall'?{rug:'Ковёр',bed:'Лежанка'}:{})}))pick.add(new Option(name,key));
     pick.value=field;if(!pick.value)pick.value='wall';field=pick.value;pick.onchange=()=>field=pick.value;
     line(pick,btn('Исходные цвета',()=>{dialog.close();editor.style('')}));
     const palette=line();editor.colors.forEach((v,i)=>{
       const b=btn('',()=>{dialog.close();editor.paint(field,i)},'color');
       b.style.background='#'+v.toString(16).padStart(6,'0');b.setAttribute('aria-label',['Ваниль','Коралл','Мята','Небо','Сирень','Мёд'][i]);palette.append(b)
     })
   }
   body.append(el('h3','Игрушки и подарки'));
   const list=grid();
   if(p.letters>=33)card(list,'craft/goldhouse','Золотой домик','＋ Поставить',()=>put('goldhouse','Золотой домик'));
   for(const id of owned){
     const c=cardFor(id);card(list,'post/'+c.model,c.name,'＋ Поставить',()=>put(id,c.name))
   }
   playthings.forEach(([id,title],i)=>{if(!itemInfo(i,p,playthings))card(list,'craft/'+id,title,'＋ Поставить',()=>put(id,title))});
 }
 function words(){
   const list=echoes();
   line(el('p','Собирай слова в играх. Здесь хранятся шесть последних сцен.'),link('К словам →',playUrl('build-word')));
   if(!list.length)line(el('p','Можно начать с примеров ниже. Нажми на кубик, чтобы услышать букву.'));
   const g=grid();
   for(const item of list)card(g,'🎬',item.s,cardFor(item.id).title,()=>depart('show',item));
   body.append(el('h3','Попробуй оживить'));
   const examples=grid();
   for(const [s,icon] of [['МЯЧ','⚽'],['РЫБА','🐠'],['ДОЖДЬ','🌧️'],['РАДУГА','🌈'],['КОТ','🐾'],['РАКЕТА','🚀'],['БАБОЧКА','🦋'],['ЯБЛОКО','🍎'],['СНЕГ','❄️']])
     card(examples,icon,s,'Посмотреть',()=>depart('show',classify('build-word',s)))
 }
 function success(p){
   const g=grid();
   for(const [ico,title,count] of [['🔠','Буквы',p.letters+' из 33'],['🎁','Игры',p.prizes.length+' из '+gameCount],['🐾','Прогулки',p.activities.size],['📖','Сказки',p.stories],['🧩','Слова',p.words],['💌','Друзья',p.met+' из 5']]){
     const m=el('article');m.append(el('span',ico),el('b',title),el('small',String(count)));g.append(m)
   }
   if(p.letters>=33)line(btn('🎉 Праздник Азбуки',()=>depart('festival'),'mainAct'),btn('🏅 Диплом',diploma));
   else line(el('p','До праздника и золотого домика · '+(33-p.letters)+' букв'),link('К буквам',playUrl('study')));
   if(p.birthday)line(btn('🎂 День рождения',()=>depart('birthday'),'mainAct'));
   line(btn('📷 Воспоминания',()=>{dialog.close();ctx.album()}),link('Для родителей','/roditelyam/'));
   line(el('p','⭐ '+p.known.join('  ')))
 }
 function open(next='map'){
   if(!ctx.ready()||trip.active)return;
   if(editor.editing)next='sets';
   tab=Object.hasOwn(tabs,next)?next:'map';
   const p=passport();
   $('atlasTitle').textContent=tab==='map'?'Карта приключений':tabs[tab];
   $('atlasScore').textContent=p.letters+' из 33 букв　·　'+p.prizes.length+' из '+gameCount+' игр';
   nav.replaceChildren();body.replaceChildren();
   nav.parentElement.open=false;
   nav.parentElement.hidden=editor.editing;
   if(!editor.editing)for(const [id,label] of Object.entries(tabs)){
     const b=btn(label,()=>open(id));b.setAttribute('aria-pressed',String(id===tab));nav.append(b)
   }
   if(!dialog.open)dialog.showModal();
   ({map,garden,friends:pals,sets:decorate,wear:collection,toys:collection,words,album:success})[tab](p,tab);
   body.scrollTop=0;dialog.scrollTop=0;
 }
 function diploma(){
   if(passport().letters<33)return;
   const d=$('diploma');d.querySelector('small').textContent='Буквоша　·　'+new Date().toLocaleDateString('ru-RU');d.showModal()
 }
 const d=$('diploma');d.querySelector('input').oninput=e=>$('winner').textContent=e.target.value.trim()||'Друг Буквоши';
 $('closeMedal').onclick=()=>d.close();$('printMedal').onclick=()=>window.print();
 $('atlasClose').onclick=()=>dialog.close();$('toAtlas').onclick=()=>open(zone()==='garden'?'garden':'map');
 window.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
   if(trip.active)trip.stop();else if(editor.editing)editor.close(false)
 });
 window.addEventListener('pet:show',event=>{
   const item=echoes().find(x=>x.id===event.detail);
   if(item)depart('show',item)
 });
 function boot(q){
   if(q.has('birthday-preview')||q.has('birthday')&&read('petBirthday','')===today()){
     depart('birthday',{preview:q.has('birthday-preview')});
     return
   }
   if(q.has('drawing')&&window.opener&&location.hostname==='bukwosha.ru'){
     const origin='https://game.bukwosha.ru';
     const receive=e=>{
       if(e.origin!==origin||e.source!==window.opener||e.data?.type!=='bukwosha-art'||e.data.profile!==profile)return;
       window.removeEventListener('message',receive);
       if(saveArt(e.data.image))location.replace('/kot/?art');else tip('Попробуй сохранить рисунок ещё раз')
     };
     window.addEventListener('message',receive);window.opener.postMessage('bukwosha-art-ready',origin);
   }
   if(q.has('drawing')||q.has('art')){if(read('frame','')==='★')tip('Рисунок уже на стене!');return}
   if(q.has('adventure')){
     const id=q.get('adventure');
     if(Object.hasOwn(tabs,id))open(id);
     else if(lands.some(x=>x[0]===id)||gardenTrips.some(x=>x[0]===id)){
       const l=lands.find(x=>x[0]===id);
       if(l&&condition(l,passport()))open('map');
       go(id)
     }else open('map');
     return
   }
   if(q.has('mail')||q.has('garden')||q.has('gifts')||document.querySelector('dialog[open]'))return;
   const p=passport();
   if(p.letters===33&&!read('festivalSeen',false)){depart('festival');write('festivalSeen',true);return}
   if(p.birthday&&read('cakeDay','')!==new Date().toDateString()){depart('birthday');write('cakeDay',new Date().toDateString());return}
   const stamp=read('dayBird','');
   if(stamp&&stamp===new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)&&read('birdSeen','')!==stamp){
     write('birdSeen',stamp);depart('feed');return
   }
   const latest=echoes()[0];
   if(latest&&read('sceneSeen','')!==latest.id+latest.s){
      write('sceneSeen',latest.id+latest.s);depart('show',latest)
   }
 }
 function touch(kind,ray){
   if(trip.active){trip.touch(ray);return true}
   if(editor.editing)return true;
   if(kind?.startsWith('pin:')){
     const id=kind.slice(4),c=cardFor(id),p=editor.pins.find(x=>x.key===id);
     if(c)mail.playId(c.id);else if(p)depart('play',{id,title:p.title});return true
   }
   if(kind==='invite'){open('friends');return true}
   return magic.touch(kind)
 }
 const guestGroup=groupGuest();
 function groupGuest(){
   const g=new T.Group();world.scene.add(g);g.userData.interactive='invite';g.position.set(-1.61,.045,-1.47);g.rotation.y=1.054;g.scale.setScalar(.81);return g
 }
 let guest,visiting=0;
 function tick(dt,t,calm){
   if(trip.active){trip.tick(dt);return}
   editor.tick();magic.tick(dt,t,calm&&!editor.editing);
   guestGroup.visible=zone()==='hall'&&calm&&!editor.editing;
   if(!guestGroup.visible)return;
   if((snooze-=dt)<=0){
     snooze=48;
     const visits=read('tripsDone'),met=friends.filter(f=>visits?.[f[4]]||metOnMap(f[0]));
     const f=met[parseInt(t/48)%met.length];
     if(f){
       // A passing guest is a lightweight portrait. Inviting them opens
       // their animated scene without loading models in the background.
       guest?.dispose();guest=friend(f[0],{flat:true});guest.play('Hello');
       guestGroup.add(guest.root);visiting=14
     }
   }
   if(guest){
     guest.pose(dt);visiting-=dt;
     guestGroup.position.z=-2.867+Math.min(1,(14-visiting)*.65)*1.473;
     if(visiting<=0){guest.dispose();guest=null}
   }
 }
 return {open,boot,tick,touch,editor,trip,magic,guestGroup,
   get occupied(){return trip.active||editor.editing},
   get targets(){return [editor.objects,magic.sunny,guestGroup]},
   get isolated(){return [editor.objects,magic.dream,magic.foot,guestGroup]}}
}

