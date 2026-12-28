import {passport,suits,playthings,themes,gardenTrips} from '/kot/src/passport.js';
import {cardFor} from '/kot/src/post.js';
import {unopened} from '/kot/src/mailstore.js';
import {read,write,progress,award,profile} from '/kot/src/book.js';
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
  if(JSON.stringify(read(k,null))===JSON.stringify(v))return true;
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
  const d=pop('Мир Буквоши'), field=node('div','mw-map');
  for(const [name,url] of [['🌳 Дерево','/treker-bukv/'],['📚 Библиотека','/skazki/'],['🎨 Мастерская','/raskraski/'],['🏠 Дом','/kot/'],['🌷 Сад','/kot/?garden'],['🐠 Пруд','/kot/?garden&pond'],['✉ Почта','/zadanie-na-segodnya/'],['🏆 Награды','/tropa/'],['🖨 Тетрадь','/pechat/katalog/']]){
    const a=link(name.slice(name.indexOf(' ')+1),url);
    a.prepend(node('span','',name.split(' ')[0]));field.append(a);
  }
  const routes=node('div','mw-line');
  routes.append(link('🐰 Приключения','/priklyucheniya/'),link('✨ Карта прогулок','/kot/?adventure=map'),link('🎬 Ожившие слова','/kot/?adventure=words'),link('🛋 Обустроить дом','/kot/?adventure=sets'));
  d.append(routes,field,note('Открыто букв — '+progress().letters+' из 33. Книг на полке — '+Object.keys(read('shelf')).length+'.'),link('Родителям','/roditelyam/'));
}
function report(box){
  const p=passport(),row=node('div','mw-figures'),visited=read('walkCounts');
  for(const [caption,url,total] of [
    ['Игры с подарком','/kot/?mail',p.prizes.length+' / 32'],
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
    const saved=read('petBirthday','');
    if(saved){
      month.value=saved.slice(0,2);adjust(saved.slice(-2));
      status.textContent='Котёнок поздравит с днём рождения '+Number(day.value)+' '+names[Number(month.value)-1]+'.'
    }else{
      month.value='01';adjust(1);status.textContent='Дата не задана'
    }
    clear.hidden=!saved
  }
  month.onchange=()=>adjust(day.value);
  const set=button('Сохранить',()=>{if(save('petBirthday',month.value+'-'+day.value)){show();celebrate(set)}});
  const clear=button('Убрать дату',()=>{if(save('petBirthday',null))show()});
  show();controls.append(day,month,set,clear);
  extra.append(node('summary','','🎂 Поздравление в день рождения'),note('По желанию укажите день и месяц. Дата хранится в этом браузере для выбранного профиля. В день праздника в комнате появится торт со свечками.'),controls,status);
  box.append(extra)
}
function updateCompanion(anchor){
  const room=read('bukwosha_cat_room_v1'),letters=progress().letters,newItems=unopened();
  const msg=newItems.length?'Посылки · '+newItems.length:room.mood>=90?'Мур-р, как здорово!':room.mood<40?'Погладь меня':letters===33?'Праздник азбуки':letters?'Уже знаем букв · '+letters:'Пойдём на рыбалку?';
  anchor.textContent='🐾 '+msg;
  anchor.href=newItems.length?'/kot/?mail='+newItems.at(-1):!letters&&room.mood===undefined?'/kot/?adventure=lake':'/kot/'
}
function navigation(){
  const row=node('nav','mw mw-line mw-route');row.setAttribute('aria-label','Мир котёнка');
  row.append(button('🗺 Мир Буквоши',mapView),link('🐾 К коту','/kot/'));
  if(path==='/'){
    const friend=link('','/kot/');
    friend.classList.add('mw-invite');
    row.insertBefore(link('✨ Приключения','/priklyucheniya/'),row.lastChild);
    row.insertBefore(friend,row.lastChild);updateCompanion(friend);
    for(const ev of ['focus','pageshow','pet:update','storage'])window.addEventListener(ev,()=>updateCompanion(friend));
  }
  if(profile)row.append(link(['','Лисёнок','Зайчонок','Мишка'][profile],'/roditelyam/'));
  const anchor=$('.pet-hero')||hero;
  if(path==='/')anchor?.after(row);else if($('.crumbs'))$('.crumbs').after(row);else anchor?.before(row);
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
    if(scene)msg.append(link('В сад','/kot/?garden'));
  });
  actions.append(send,msg);root.before(actions);
  const tools=$('[data-download]');tools?.before(button('🐾 Подарить коту',()=>{send.click();actions.scrollIntoView({block:'center'})}));
}
function tree(){
  const box=panel('Дерево азбуки'), row=node('div','mw-line');
  function draw(){
    const stats=progress();
    row.replaceChildren(note('Познакомились с буквами · '+stats.letters+' из 33'),link('🌳 К дереву в сад','/kot/?garden&tree'));
    const marks=read('bukwosha_treker'),keys=Array.isArray(marks)?marks:Object.keys(marks);
    const next=[1,5,10,15,20,25,33].find(v=>v>stats.letters);
    row.append(note('Уверенно узнаём по отметкам взрослого · '+keys.length+'. '+(next?'Следующий этап роста — '+next+' букв.':'На дереве сияет звезда!')));
  }
  box.append(row);hero.after(box);draw();
  $('[data-treker-grid]')?.addEventListener('change',()=>{draw();celebrate(row)});
  document.addEventListener('click',e=>{if(e.target.closest('[data-treker-reset]'))draw()});
}
function mail(){
  const task=$('[data-daily]');if(!task)return;
  const box=panel('Почта котёнка'),letter=node('div','mw-letter'),linkBox=node('div','mw-line');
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
    linkBox.replaceChildren(seeds.includes(today())?note('Росток уже в саду. Завтра он зацветёт!'):plant,link('Посмотреть сад','/kot/?garden'),link('🐦 Гость в скворечнике','/kot/?adventure=feed'));
  }
  letter.append(note('Привет! Я нашёл семечко. Давай выполним задание и посадим его у моего домика?'),task,linkBox);
  letter.hidden=true;box.append(open,letter);hero.after(box);update();
  document.addEventListener('daily:saved',update);
}
function parents(){
  const stats=progress(),marks=read('bukwosha_treker'),known=Array.isArray(marks)?marks:Object.keys(marks);
  const box=panel('Семейный кабинет'), profiles=node('div','mw-line');
  ['Котёнок','Лисёнок','Зайчонок','Мишка'].forEach((label,i)=>{
    const b=button(label,()=>{
      try{
        localStorage.setItem('bukwosha_family',String(i));
        if(location.hostname.endsWith('bukwosha.ru'))document.cookie='bukwosha_family='+i+'; Domain=bukwosha.ru; Path=/; Max-Age=31536000; Secure; SameSite=Lax';
        location.reload();
      }catch{pop('Профиль недоступен').append(note('Разрешите хранение данных в браузере.'))}
    });
    b.setAttribute('aria-pressed',String(profile===i));profiles.append(b);
  });
  const calendar=node('div','mw-calendar'), chart=node('div','mw-chart');
  const days=[];
  for(let i=27;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);const key=today(d);
    const day=node('span',stats.dates.includes(key)?'mw-on':'',String(d.getDate()));
    day.title=d.toLocaleDateString('ru-RU')+(stats.dates.includes(key)?' · занимались':'');calendar.append(day);
    if(i<7)days.push(key);
  }
  for(const l of 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'){
    const a=link(l,'/treker-bukv/');if(known.includes(l))a.classList.add('mw-on');else if(stats.known.includes(l))a.classList.add('mw-met');chart.append(a);
  }
  const hard=Object.keys(stats.miss).filter(l=>/^[А-ЯЁ]$/.test(l)).sort((a,b)=>stats.miss[b]-stats.miss[a]).slice(0,3);
  const repeat=hard[0]||stats.known.find(l=>!known.includes(l))||'А';
  box.append(profiles,note('Четыре профиля на этом устройстве. После смены профиля обновите другие открытые вкладки. Аккаунт и рекорды игр остаются общими.'),
    node('h3','','Занимались '+days.filter(x=>stats.dates.includes(x)).length+' дней за неделю'),calendar,note('Последние 28 дней · зелёным отмечены дни занятий.'),
    chart,note('Жёлтые — познакомились, зелёные — уверенно узнаём по отметкам взрослого. Всего знакомых букв '+stats.letters+', отмечено '+known.length+'.'),
    note('Сказок на полке — '+Object.keys(read('shelf')).length+'. Бумажных заданий — '+Object.keys(read('works')).length+'. Рисунков — '+Object.keys(read('artwork')).length+'.'),
    note(hard.length?'Стоит повторить по ошибкам в «Найди букву» — '+hard.join(', '):'Сегодня попробуйте найти букву «'+repeat+'» в любимой сказке.'));
  const links=node('div','mw-line');links.append(link('Повторить «'+repeat+'»','/treker-bukv/'),link('План на неделю','/plan-na-nedelyu/'),link('Подбор занятия','/podbor/'),link('Подробный отчёт','/otchet/'),button('Печать сводки',()=>{
    document.body.classList.add('mw-print');window.print();document.body.classList.remove('mw-print');
  }));
  box.classList.add('mw-report');box.append(links);report(box);hero.after(box);
}
if(page && !$('[data-reader],[data-adventure]')){
  navigation();
  if(path.startsWith('/raskraski/'))studio();
  if(path==='/roditelyam/')parents();
  if(path==='/treker-bukv/')tree();
  if(path==='/zadanie-na-segodnya/')mail();
  if(['/roditelyam/','/zadanie-na-segodnya/','/otchet/','/plan-na-nedelyu/','/tropa/','/trenazher-sliyaniya/'].includes(path)){
    import('./reading-diary.js').then(m=>m.mount({$,path,hero,node,link,note,panel}));
  }
  if(path.startsWith('/skazki/'))import('./library.js').then(m=>m.start({$,path,node,button,link,panel,hero,note,save,celebrate}));
  if(path.startsWith('/pechat/'))import('./workshop.js').then(m=>m.start({$,path,node,button,link,panel,hero,note,save,celebrate,pop,today}));
}
