import {cardFor,gameCount} from '/kot/src/post.js';
import {unopened} from '/kot/src/site-post.js';
import {gardenKeepsakes} from '/kot/src/garden-keepsakes.js';
import {adventureKey} from '/kot/src/map-friends.js';
import {restoreMagic} from './adventure-plan.js';
import {planDates} from './family-milestones.js';
import {read,write,progress,award,profile,currentProfile} from '/kot/src/book.js';
const $=s=>document.querySelector(s), path=location.pathname;
const page=$('main .page')||$('main');
const hero=$('main .page-panel')||$('main h1');
const today=(d=new Date())=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
function node(tag,cls='',text=''){
  const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;
}
function link(text,url){
  const a=node('a','mw-btn',text);a.href=url;return a;
}
function button(text,action){
  const b=node('button','mw-btn',text);b.type='button';b.onclick=action;return b;
}
function panel(title){
  const box=node('section','mw mw-panel');if(title)box.append(node('h2','',title));return box;
}
function note(text){return node('p','mw-note',text)}
function pop(title){
  const d=node('dialog','mw mw-panel mw-dialog');
  const top=node('div','mw-line');
  top.append(node('h2','',title),button('Закрыть',()=>d.close()));d.append(top);
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d;
}
function save(k,v){
  write(k,v);
  if(JSON.stringify(read(k,null))===JSON.stringify(v)){
    if(k==='shelf'||k==='resume')document.dispatchEvent(new window.Event('family:progress'));
    return true;
  }
  pop('Не удалось сохранить').append(note('Проверьте доступ к хранилищу браузера и свободное место.'));return false;
}
function celebrate(at){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(let i=0;i<10;i++){
    const r=at.getBoundingClientRect(),s=node('span','mw-spark','✦');
    s.style.left=r.left+r.width/2+'px';s.style.top=r.top+'px';
    s.style.setProperty('--dx',(i-5)*22+'px');s.style.animationDelay=i%3*.08+'s';
    document.body.append(s);setTimeout(()=>s.remove(),1500);
  }
}
function mapView(){
  const d=pop('Мир Буквоши');
  const groups=[
    ['Занятия',[['💌 Задание дня','/zadanie-na-segodnya/'],['🌱 Сад слов','/priklyucheniya/#sad'],['🐰 Приключения','/priklyucheniya/'],['📚 Библиотека','/skazki/'],['🎨 Мастерская','/raskraski/'],['🖨 Тетрадь','/pechat/katalog/']]],
    ['У котёнка',[['🏠 Комната','/kot/'],['🌷 Двор котёнка','/kot/?garden'],['📬 Посылки','/kot/?mail'],['🐠 Пруд','/kot/?garden&pond'],['✨ Прогулки','/kot/?adventure=map'],['🛋 Интерьер','/kot/?adventure=sets']]],
    ['Мои успехи',[['🐾 Моя тропа','/tropa/'],['🌳 Дерево букв','/treker-bukv/'],['🎬 Ожившие слова','/kot/?adventure=words'],['🏆 Диплом и фото','/kot/?adventure=album'],['📖 Книга на память','/kniga-na-pamyat/']]]
  ];
  for(const [title,entries] of groups){
    const field=node('div','mw-map');
    for(const [name,url] of entries){
      const a=link(name.slice(name.indexOf(' ')+1),url);
      a.prepend(node('span','',name.split(' ')[0]));field.append(a);
    }
    d.append(node('h3','',title),field);
  }
  d.append(note('Открыто букв — '+progress().letters+' из 33. Книг на полке — '+Object.keys(read('shelf')).length+'.'),link('Родителям','/roditelyam/'));
}
async function report(box){
  const {passport,suits,playthings,themes,gardenTrips,today:monthDay}=await import('/kot/src/passport.js');
  const p=passport(),row=node('div','mw-figures'),visited=read('walkCounts');
  for(const [caption,url,total] of [
    ['Игры с подарком','/kot/?mail',p.prizes.length+' / '+gameCount],
    ['Собрано слов','/kot/?adventure=words',p.words],
    ['Разные прогулки','/kot/?adventure=map',p.activities.size],
    ['Новые друзья','/kot/?adventure=friends',p.met+' / 5']
  ]){
    const a=link(caption,url);a.prepend(node('strong','',String(total)));row.append(a)
  }
  const favorite=gardenTrips.filter(([id])=>visited[id]>0).sort((a,b)=>visited[b[0]]-visited[a[0]])[0];
  const liked=read('petFav',[]),favs=Array.isArray(liked)?liked.map(x=>cardFor(x)?.title).filter(Boolean).slice(0,3):[];
  box.append(node('h3','','Игры и прогулки'),row);
  if(favorite)box.append(note('Любимая прогулка в саду — «'+favorite[1]+'». Завершено раз — '+visited[favorite[0]]+'.'));
  if(favs.length)box.append(note('В любимых играх — '+favs.join(', ')+'.'));
  const next=[suits[p.count+1],playthings[p.count+1],themes[p.count+1]].filter(Boolean).map(x=>'«'+x[1]+'»');
  if(next.length)box.append(note('За следующую новую игру или прогулку откроются '+next.join(', ')+'.'));
  else box.append(note('Все наборы для комнаты открыты. Можно вместе выбрать новую обстановку.'));
  const extra=node('details','mw-bday'),controls=node('div','mw-line');
  extra.id='birthday';
  const party=link('Посмотреть праздник','/kot/?birthday-preview');
  const postcard=button('Открытка с именем',async()=>{
    if(currentProfile()!==profile){location.reload();return}
    postcard.disabled=true;
    try{
      const {openBirthdayCard}=await import('/kot/src/birthday-card.js');
      openBirthdayCard();
    }catch{status.textContent='Не удалось открыть открытку. Попробуйте ещё раз.'}
    finally{postcard.disabled=false}
  });
  const month=node('select','mw-btn'),day=node('select','mw-btn'),status=note('');
  status.setAttribute('role','status');
  month.setAttribute('aria-label','Месяц');day.setAttribute('aria-label','День');
  const names='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
  const fmt=i=>String(i).padStart(2,'0');
  names.forEach((s,i)=>month.add(new Option(s,fmt(i+1))));
  function adjust(chosen){
    const max=new Date(2000,Number(month.value),0).getDate();
    day.replaceChildren();
    for(let i=1;i<=max;i++)day.add(new Option(i,fmt(i)));
    day.value=fmt(Math.min(max,Number(chosen)||1))
  }
  function show(){
    const raw=read('petBirthday','');
    const saved=typeof raw==='string'&&/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(raw)?raw:'';
    if(saved){
      month.value=saved.slice(0,2);adjust(saved.slice(-2));
      status.textContent='Котёнок поздравит с днём рождения '+Number(day.value)+' '+names[Number(month.value)-1]+'.'
    }else{
      month.value='01';adjust(1);status.textContent='Дата не задана'
    }
    clear.hidden=!saved;
    const ready=saved===monthDay();
    party.href=ready?'/kot/?birthday':'/kot/?birthday-preview';
    party.textContent=ready?'Праздник в комнате':'Посмотреть праздник';
  }
  month.onchange=()=>adjust(day.value);
  const set=button('Сохранить',()=>{
    if(currentProfile()!==profile){location.reload();return}
    if(save('petBirthday',month.value+'-'+day.value)){show();celebrate(set)}
  });
  const clear=button('Убрать дату',()=>{
    if(currentProfile()!==profile){location.reload();return}
    if(save('petBirthday',null))show();
  });
  show();controls.append(day,month,set,clear);
  const preview=node('div','mw-line');preview.append(postcard,party);
  extra.append(node('summary','','🎂 Поздравление в день рождения'),note('По желанию укажите день и месяц. Дата хранится в этом браузере для выбранного профиля. В день рождения котёнок украсит комнату и приготовит торт с подарком.'),controls,status,preview,
    note('Можно посмотреть праздник и скачать открытку без сохранения даты.'));
  box.append(extra);
  if(location.hash==='#birthday'){extra.open=true;extra.scrollIntoView({block:'center'})}
}
function updateHome(){
  const day=$('[data-day-note]'),room=$('[data-room-note]'),game=$('[data-garden-note]');
  if(!day||!room||!game)return;
  const items=unopened(),{count,found,book}=gardenKeepsakes();
  day.textContent=read('bukwosha_daily').days?.[today()]?'Готово ✓':'Письмо котёнка';
  room.textContent=items.length?'Посылки · '+items.length:'Комната и двор';
  game.textContent=count===6?(found<5?'Поручения · '+found+'/5':book?'Всё собрано ✓':'Читать сказку'):
    count?'Слова · '+count+'/6':read('petLast','')==='garden'?'Продолжить':'Играть с Пушей';
}
function navigation(){
  const row=node('nav','mw mw-line mw-route');row.setAttribute('aria-label','Мир котёнка');
  row.append(button('🗺 Мир Буквоши',mapView));
  if(path==='/'){
    row.append(link('🐾 Моя тропа','/tropa/'));
    updateHome();
    for(const ev of ['focus','pageshow','pet:update','storage'])window.addEventListener(ev,updateHome);
  }else row.append(link('🐾 К коту','/kot/'));
  if(profile)row.append(link(['','Лисёнок','Зайчонок','Мишка'][profile],'/roditelyam/'));
  const anchor=$('.pet-hero')||hero;
  if(path==='/')($('.pet-links')||anchor)?.after(row);else if($('.crumbs'))$('.crumbs').after(row);else anchor?.before(row);
  const season=new Date().getMonth();
  if(['/','/skazki/','/roditelyam/','/pechat/','/poleznoe/'].includes(path)){
    const bg=node('div','mw-weather');bg.setAttribute('aria-hidden','true');
    for(let i=0;i<9;i++){
      const s=node('span','',season===11||season<2?'❄':season<5?'✿':season<8?'☁':'🍂');
      s.style.cssText='left:'+(i*12+1)+'%;animation-delay:-'+i*3.1+'s';bg.append(s);
    }
    document.body.prepend(bg);
  }
  if(location.hash==='#world')mapView();
  document.addEventListener('click',e=>{
    if(!e.target.closest('a[href^="/kot/"]')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const paws=node('div','mw-trail','🐾   🐾   🐾');document.body.append(paws);setTimeout(()=>paws.remove(),750);
  });
}
function studio(){
  const grid=$('.raskraski-grid'), stamps=$('.pechat-stamps');
  if(grid&&stamps){
    const online=grid.closest('section')||grid;
    const tabs=node('div','mw mw-line');
    function show(print){
      online.hidden=print;stamps.hidden=!print;
      for(const b of tabs.children)b.setAttribute('aria-pressed',String((b===tabs.lastChild)===print));
    }
    tabs.append(button('Раскрасить онлайн',()=>show(false)),button('Распечатать',()=>show(true)));
    hero.after(tabs);tabs.after(online,stamps);show(false);
  }
  const root=$('[data-raskraska]');
  if(!root)return;
  const actions=node('div','mw mw-line'), msg=node('div','mw-note','Нарисуй что-нибудь, затем подари рисунок котёнку.');
  const send=button('✨ Оживить!',()=>{
    const sheet=root.paintedSheet?.(320);
    if(!sheet){msg.textContent='Дождись загрузки картинки.';return}
    const ink=$('[data-ink]'),pix=ink.getContext('2d').getImageData(0,0,ink.width,ink.height).data;
    const counts=new Map();
    for(let j=0;j<pix.length;j+=16){
      if(pix[j+3]<160)continue;
      const rgb=pix[j]*65536+pix[j+1]*256+pix[j+2];
      counts.set(rgb,(counts.get(rgb)||0)+1);
    }
    const colors=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a)).slice(0,2);
    if(!colors.length){msg.textContent='Выбери цвет и добавь несколько штрихов.';return}
    const letter=root.dataset.letter||'★', art=read('artwork');
    const scene='БРГВЯДУ'.includes(letter);
    const fresh=!art[letter];
    art[letter]={colors,image:sheet.toDataURL('image/webp',.81)};
    if(!save('artwork',art))return;
    write('frame',letter);if(fresh)award('task');
    celebrate(send);
    if(letter==='Б'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const sprite=node('div','mw-butterfly');
      sprite.setAttribute('aria-hidden','true');
      for(const color of [colors[0],colors[1]??colors[0]]){
        const wing=node('i');wing.style.backgroundColor='#'+color.toString(16).padStart(6,'0');sprite.append(wing);
      }
      document.body.append(sprite);setTimeout(()=>sprite.remove(),2100);
    }
    const preview=node('img','mw-fly');preview.src=art[letter].image;preview.alt='Рисунок для котёнка';
    msg.replaceChildren(preview,note(scene?'Твои цвета появились в саду!':'Рисунок уже на стене комнаты!'),link('Посмотреть в комнате','/kot/'));
    msg.append(link('Открыть в книге','/kniga-na-pamyat/#risunok'));
    if(scene)msg.append(link('Во двор котёнка','/kot/?garden'));
  });
  actions.append(send,msg);root.before(actions);
  const tools=$('[data-download]');tools?.before(button('🐾 Подарить коту',()=>{send.click();actions.scrollIntoView({block:'center'})}));
}
function tree(){
  const box=panel('Дерево азбуки'), row=node('div','mw-line');
  function draw(){
    const stats=progress();
    row.replaceChildren(note('Познакомились с буквами · '+stats.letters+' из 33'),link('🌳 К дереву во дворе','/kot/?garden&tree'));
    const marks=read('bukwosha_treker'),keys=Array.isArray(marks)?marks:Object.keys(marks);
    const next=[1,5,10,15,20,25,33].find(v=>v>stats.letters);
    row.append(note('Уверенно узнаём по отметкам взрослого · '+keys.length+'. '+(next?'Следующий этап роста — '+next+' букв.':'На дереве сияет звезда!')));
  }
  box.append(row);hero.after(box);draw();
  $('[data-treker-grid]')?.addEventListener('change',draw);
  window.addEventListener('pageshow',draw);
  window.addEventListener('storage',draw);
  document.addEventListener('click',e=>{if(e.target.closest('[data-treker-reset]'))draw()});
}
function mail(){
  const task=$('[data-daily]');if(!task)return;
  const box=panel('Письмо котёнка'),letter=node('div','mw-letter'),linkBox=node('div','mw-line');
  const open=button('💌 Открыть письмо',()=>{
    letter.hidden=false;open.hidden=true;celebrate(letter);
  });
  function update(){
    if(!read('bukwosha_daily').days?.[today()]){linkBox.replaceChildren();return}
    open.hidden=true;letter.hidden=false;write('dayBird',today());
    const seeds=read('seeds',[]);
    const plant=button('🌱 Посадить семечко',()=>{
      if(!seeds.includes(today())&&save('seeds',[...seeds,today()])){celebrate(plant);update()}
    });
    linkBox.replaceChildren(seeds.includes(today())?note('Росток уже во дворе. Завтра он зацветёт!'):plant,link('Во двор котёнка','/kot/?garden'),link('🐦 Гость в скворечнике','/kot/?adventure=feed'));
  }
  letter.append(note('Привет! Я нашёл семечко. Давай выполним задание и посадим его у моего домика?'),task,linkBox);
  letter.hidden=true;box.append(open,letter);hero.after(box);update();
  document.addEventListener('daily:saved',update);
}
function parents(){
  const stats=progress(),marks=read('bukwosha_treker'),known=Array.isArray(marks)?marks:Object.keys(marks);
  const box=panel('Профили и календарь'), profiles=node('div','mw-line');
  box.id='profiles';
  ['Котёнок','Лисёнок','Зайчонок','Мишка'].forEach((label,i)=>{
    const b=button(label,()=>{
      try{
        localStorage.setItem('bukwosha_family',String(i));
        if(location.hostname.endsWith('bukwosha.ru'))document.cookie='bukwosha_family='+i+'; Domain=bukwosha.ru; Path=/; Max-Age=31536000; Secure; SameSite=Lax';
        if(location.hash==='#profiles' && document.documentElement.classList.contains('family-signed')) {
          history.replaceState(null,'','#login');
        }
        location.reload();
      }catch{pop('Профиль недоступен').append(note('Разрешите хранение данных в браузере.'))}
    });
    b.setAttribute('aria-pressed',String(profile===i));profiles.append(b);
  });
  const weekTitle=node('h3'), calendar=node('div','mw-calendar'), chart=node('div','mw-chart');
  // Only refresh the calendar. Rebuilding the whole report would discard the
  // open birthday form, profile buttons and keyboard focus after a plan edit.
  function drawCalendar(snapshot){
    const {garden,magic}=read(adventureKey);
    const dates=new Set([...snapshot.dates,...Object.values(read('bukwosha_treker')),
      read('bukwosha_tropa').lastDone,...planDates(read('bukwosha_weekplan'))]);
    for(const entry of Object.values(restoreMagic(magic)))if(entry.date)dates.add(entry.date);
    if(Array.isArray(garden?.dates)){
      const {count}=gardenKeepsakes(garden);
      for(const date of garden.dates.slice(0,count))dates.add(date);
    }
    let weekDays=0;
    const days=[];
    for(let i=27;i>=0;i--){
      const d=new Date();d.setDate(d.getDate()-i);
      const done=dates.has(today(d));
      const day=node('span',done?'mw-on':'',String(d.getDate()));
      day.title=d.toLocaleDateString('ru-RU')+(done?' · занимались':'');
      days.push(day);
      if(i<7 && done)weekDays++;
    }
    weekTitle.textContent='Дней с занятиями за неделю — '+weekDays;
    calendar.replaceChildren(...days);
  }
  drawCalendar(stats);
  const refreshCalendar=()=>{if(currentProfile()===profile)drawCalendar(progress())};
  document.addEventListener('family:progress',refreshCalendar);
  window.addEventListener('pageshow',e=>{if(e.persisted)refreshCalendar()});
  const calendarKeys=['bukwosha_treker','bukwosha_tropa','bukwosha_weekplan','bukwosha_daily','bukwosha_pet_v1',adventureKey]
    .map(key=>key+(profile?'_'+profile:''));
  window.addEventListener('storage',e=>{if(!e.key||calendarKeys.includes(e.key))refreshCalendar()});
  const alphabet='АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
  const slugs='a b v g d e yo zh z i j k l m n o p r s t u f kh ts ch sh shch tvyordyj-znak y myagkij-znak eh yu ya'.split(' ');
  const practice=l=>'/bukva/'+slugs[alphabet.indexOf(l)]+'/';
  for(const l of alphabet){
    const a=link(l,practice(l));
    const marked=known.includes(l),met=stats.known.includes(l);
    if(marked)a.classList.add('mw-on');else if(met)a.classList.add('mw-met');
    a.setAttribute('aria-label','Буква «'+l+'»'+(marked?' — отмечена взрослым':met?' — уже знакомились':'')+'. Открыть занятия');
    chart.append(a);
  }
  const hard=Object.keys(stats.miss).filter(l=>/^[А-ЯЁ]$/.test(l)&&Number.isInteger(stats.miss[l])&&stats.miss[l]>0).sort((a,b)=>stats.miss[b]-stats.miss[a]).slice(0,3);
  const repeat=hard[0]||stats.known.find(l=>!known.includes(l))||'А';
  box.append(profiles,note('На другом устройстве выберите того же зверька. У каждого своя полка и свои занятия. Аккаунт и рекорды игр общие.'),
    weekTitle,calendar,note('Последние 28 дней · зелёным отмечены дни занятий.'),
    node('h3','','Выберите букву для занятия'),chart,note('Жёлтые — познакомились, зелёные — уверенно узнаём по отметкам взрослого. Всего знакомых букв '+stats.letters+', отмечено '+known.length+'.'),
    note('Сказок на полке — '+Object.keys(read('shelf')).length+'. Бумажных заданий — '+Object.keys(read('works')).length+'. Рисунков — '+Object.keys(read('artwork')).length+'.'),
    note(hard.length?'Стоит повторить по ошибкам в «Найди букву» — '+hard.join(', '):'Сегодня попробуйте найти букву «'+repeat+'» в любимой сказке.'));
  const links=node('div','mw-line');links.append(link('Повторить «'+repeat+'»',practice(repeat)),link('Отметить знакомые буквы','/treker-bukv/'),link('План на неделю','/plan-na-nedelyu/'),link('Подбор занятия','/podbor/'),link('Подробный отчёт','/otchet/'),button('Печать сводки',()=>{
    document.body.classList.add('mw-print');window.print();document.body.classList.remove('mw-print');
  }));
  box.classList.add('mw-report');box.append(links);report(box);($('#login')||hero).after(box);
}
if(page && !$('[data-reader],[data-adventure]')){
  if(path==='/roditelyam/'||path==='/otchet/'){
    const checkFamily=()=>{if(currentProfile()!==profile)location.reload()};
    window.addEventListener('storage',checkFamily);
    window.addEventListener('pageshow',checkFamily);
  }
  navigation();
  if(path.startsWith('/raskraski/'))studio();
  if(path==='/roditelyam/')parents();
  if(path==='/treker-bukv/')tree();
  if(path==='/zadanie-na-segodnya/')mail();
  if(['/roditelyam/','/zadanie-na-segodnya/','/otchet/','/plan-na-nedelyu/','/tropa/','/trenazher-sliyaniya/'].includes(path)){
    import('./reading-diary.js').then(m=>m.mount({$,path,hero,node,link,note,panel}));
  }
  if(path.startsWith('/skazki/'))import('./library.js').then(m=>m.start({$,path,node,button,link,panel,hero,note,save}));
  if(path.startsWith('/pechat/'))import('./workshop.js').then(m=>m.start({$,path,node,button,link,panel,hero,note,save,celebrate,pop,today}));
}
