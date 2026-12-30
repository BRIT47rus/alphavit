import { localDay, planDates } from './family-milestones.js';

const weekdays = ['пн','вт','ср','чт','пт','сб','вс'];
const list = value => Array.isArray(value) ? value : [];
const full = key => new Date(key+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'short'});
const short = key => key.slice(8)+'.'+key.slice(5,7);
function range(days) {
  const start = days[0].key, end = days.at(-1).key;
  return short(start)+(start.slice(0,4)===end.slice(0,4) ? '' : '.'+start.slice(0,4))+' — '+short(end)+'.'+end.slice(0,4);
}
const plural = (n,one,few,many) => n%10===1 && n!==11 ? one : [2,3,4].includes(n%10) && (n<12 || n>14) ? few : many;
const series = best => best+' '+plural(best,'день','дня','дней');
const title = count => count+' '+plural(count,'звезда','звезды','звёзд')+' за 30 дней';

// Read the same five dated sources as the family week. There are no estimates
// for undated stars, legacy letters, books on the shelf or favourite games.
export function skyMonth(data, suffix, now = new Date()) {
  function read(name) {
    try { return JSON.parse(data['bukwosha_'+name+suffix] || 'null'); }
    catch { return null; }
  }
  const alphabet = Object.entries(read('treker') || {}).filter(([letter])=>/^[А-ЯЁ]$/.test(letter));
  const tasks = read('daily')?.days || {};
  const trail = read('tropa');
  const steps = new Set([...list(trail?.completedDays), trail?.lastDone]);
  const garden = list(read('adventure_v1')?.garden?.dates);
  const plan = new Set(planDates(read('weekplan'), now));
  const stats = {count:0,best:0,letters:0,tasks:0};
  let run = 0;
  const days = Array.from({length:30},(_,i)=>{
    // Local noon keeps the date stable across clock changes.
    const date = new Date(now.getFullYear(),now.getMonth(),now.getDate()-29+i,12);
    const key = localDay(date);
    const letters = alphabet.filter(([,day])=>day===key).map(([letter])=>letter);
    const done = Object.hasOwn(tasks,key);
    const events = [
      letters.length && 'Отметили '+(letters.length===1 ? 'букву ' : 'буквы ')+letters.join(', '),
      done && 'Выполнили задание дня',
      steps.has(key) && 'Сделали шаг на Тропе',
      garden.includes(key) && 'Занимались в Саду слов',
      plan.has(key) && 'Выполнили занятие по плану',
    ].filter(Boolean);
    stats.letters += letters.length;
    if (done) stats.tasks++;
    if (events.length) {
      stats.count++;
      stats.best = Math.max(stats.best,++run);
    } else run = 0;
    return {key, weekday:(date.getDay()+6)%7, date:date.getDate(), events};
  });
  return {days,...stats};
}

export function startSky(root, suffix) {
  const doc = root.ownerDocument, win = doc.defaultView;
  root.innerHTML = `
    <section class="sky-album" aria-label="Звёздный альбом за 30 дней">
      <div class="sky-lead">
        <div>
          <p class="sky-range"></p>
          <h4 data-sky-count></h4>
        </div>
        <img src="/img/mascot/cat-peek-top-star-d1.webp" alt="" width="111" height="180">
      </div>
      <div class="sky-page">
        <p class="sky-guide"></p>
        <div class="sky-weekdays" aria-hidden="true"></div>
        <div class="sky-month" role="group" aria-label="День занятия"></div>
        <div data-sky-detail role="status" aria-atomic="true"></div>
        <dl class="sky-totals">
          <div><dt>Лучшая серия</dt><dd></dd></div>
          <div><dt>Отмечено букв</dt><dd></dd></div>
          <div><dt>Заданий дня</dt><dd></dd></div>
        </dl>
        <div class="sky-download">
          <button type="button" class="btn" data-sky-save>Скачать звёздный плакат</button>
          <a class="btn" data-sky-first href="/plan-na-nedelyu/#family-plan">Выбрать первое занятие</a>
          <span role="status" data-sky-status></span>
        </div>
      </div>
    </section>`;
  const $ = query => root.querySelector(query);
  const make = (name,text) => {
    const element = doc.createElement(name);
    element.textContent = text;
    return element;
  };
  const month = $('.sky-month'), detail = $('[data-sky-detail]');
  const save = $('[data-sky-save]'), note = $('[data-sky-status]');
  const hint = 'PNG · 1080 × 1350 · без имён';
  $('.sky-weekdays').append(...weekdays.map(name=>make('span',name)));
  let model, selected, signature;
  function select(i, focus=false) {
    const day = model.days[i];
    if (!day) return;
    selected = day.key;
    [...month.children].forEach((button,index)=>{
      button.setAttribute('aria-pressed',String(index===i));
      button.tabIndex = index===i ? 0 : -1;
    });
    detail.replaceChildren(make('strong', (i===29 ? 'Сегодня · ' : '')+full(day.key)));
    if (day.events.length) {
      const ul = doc.createElement('ul');
      ul.append(...day.events.map(event=>make('li',event)));
      detail.append(ul);
    } else detail.append(make('span','За этот день нет отметок.'));
    if (focus) month.children[i].focus();
  }
  month.onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const i = model.days.findIndex(d=>d.key===selected);
    const cols = win.getComputedStyle(month).gridTemplateColumns.split(' ').length;
    const n = {ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-cols,ArrowDown:i+cols,Home:0,End:29}[e.key];
    if (!Number.isInteger(n)) return;
    e.preventDefault();
    select(n,true);
  };
  save.onclick = async () => {
    if (!model?.count || save.disabled) return;
    save.disabled = true;
    note.textContent = 'Рисуем созвездие…';
    const source = model;
    try {
      const blob = await skyPoster(doc,source,$('.sky-lead img'));
      if (!save.isConnected || save.closest('[hidden]')) {
        note.textContent = model.count ? hint : '';
        return;
      }
      if (source!==model || Number(win.localStorage.getItem('bukwosha_family') || 0)!==Number(suffix.slice(1))) {
        note.textContent = 'Данные обновились. Откройте альбом заново.';
        return;
      }
      const link = doc.createElement('a');
      link.href = win.URL.createObjectURL(blob);
      link.download = 'bukwosha-sky-'+source.days.at(-1).key+'.png';
      win.setTimeout(()=>win.URL.revokeObjectURL(link.href),60000);
      link.click();
      note.textContent = 'Плакат готов. На нём нет имён и данных аккаунта.';
    } catch { note.textContent = 'Не удалось сохранить плакат. Попробуйте ещё раз.'; }
    finally { save.disabled = false; }
  };

  return data => {
    const next = skyMonth(data,suffix);
    const stamp = JSON.stringify(next);
    if (signature===stamp) return;
    const hadFocus = month.contains(doc.activeElement);
    const keep = model?.count && next.count && next.days.some(day=>day.key===selected);
    model = next;
    signature = stamp;
    const {days,count,best,letters,tasks} = model;
    $('.sky-range').textContent = range(days);
    $('[data-sky-count]').textContent = count ? title(count) : 'Зажжём первую звезду?';
    $('.sky-guide').textContent = 'Один день с занятиями — одна звезда. '+(count
      ? 'Выберите дату, чтобы увидеть отметки.'
      : 'Выберите занятие в плане, а после игры отметьте его. Здесь появится ваш календарь.');
    $('.sky-weekdays').hidden = month.hidden = detail.hidden = $('.sky-totals').hidden = save.hidden = !count;
    const first = $('[data-sky-first]');
    first.hidden = !!count;
    note.textContent = count ? hint : '';
    if (!count) {
      month.replaceChildren();
      detail.replaceChildren();
      if (hadFocus) first.focus();
      return;
    }
    month.style.setProperty('--sky-first',days[0].weekday+1);
    month.replaceChildren(...days.map((day,i)=>{
      const button = doc.createElement('button');
      button.type = 'button';
      button.dataset.skyDay = day.key;
      if (i===29) button.setAttribute('aria-current','date');
      const active = day.events.length>0;
      if (active) button.className = 'sky-lit';
      button.setAttribute('aria-label',full(day.key)+(active ? ' · занимались' : ' · нет отметок'));
      button.style.setProperty('--sky-delay',i*16+'ms');
      button.append(make('b',day.date),make('small',weekdays[day.weekday]));
      button.onclick = () => {
        select(i);
        if (detail.getBoundingClientRect().top > win.innerHeight-60) detail.scrollIntoView?.({block:'nearest'});
      };
      return button;
    }));
    const latest = days.filter(d=>d.events.length).at(-1);
    select(days.findIndex(d=>d.key===(keep ? selected : latest?.key || days.at(-1).key)),hadFocus);
    root.querySelectorAll('.sky-totals dd').forEach((value,i)=>{value.textContent = [series(best),letters,tasks][i];});
  };
}
// Only dates, counts and built-in artwork go into the locally drawn poster.
async function skyPoster(doc,model,mascot) {
  const page = doc.createElement('canvas');
  page.width = 1080; page.height = 1350;
  const ctx = page.getContext('2d');
  const win = doc.defaultView;
  const palette = win.getComputedStyle(doc.documentElement);
  const color = token => palette.getPropertyValue('--paper-'+token).trim();
  const face = win.getComputedStyle(doc.body).fontFamily;
  const sky = color('sky'), gold = color('yellow'), ink = color('ink'), white = color('bg');
  const {days,count,best,letters,tasks} = model;
  await Promise.all([doc.fonts?.ready,mascot.decode().catch(()=>{})]);
  function label(value,x,y,size,fill=white,align='center',limit=920) {
    ctx.font = '900 '+size+'px '+face;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.fillText(value,x,y,limit);
  }
  function star(x,y,r) {
    ctx.beginPath();
    for (let i=0;i<10;i++) {
      const a = i*Math.PI/5, length = i%2 ? r*.58 : r;
      ctx.lineTo(x+Math.sin(a)*length,y-Math.cos(a)*length);
    }
    ctx.closePath();
    ctx.fillStyle = gold;
    ctx.shadowColor = gold; ctx.shadowBlur = 20;
    ctx.fill(); ctx.shadowBlur = 0;
  }
  const night = ctx.createLinearGradient(0,0,240,1350);
  night.addColorStop(0,'rgb(32,29,80)');
  night.addColorStop(.56,ink);
  night.addColorStop(1,color('teal'));
  ctx.fillStyle = night;
  ctx.fillRect(0,0,1080,1350);
  for (let i=1;i<=155;i++) {
    ctx.fillStyle = i%3===0 ? 'rgba(255,255,255,.48)' : 'rgba(255,255,255,.23)';
    ctx.beginPath();
    ctx.arc((i*151)%1080,(i*i*23)%1350,i%3+1,0,2*Math.PI);
    ctx.fill();
  }
  label('БУКВОША     ·     '+range(days),78,91,32,sky,'left',700);
  label('Моё созвездие',74,191,85,white,'left',690);
  label(title(count),78,264,42,gold,'left',660);
  if (mascot.naturalWidth) {
    const width = 282*mascot.naturalWidth/mascot.naturalHeight;
    ctx.drawImage(mascot,876-width/2,44,width,282);
  } else star(877,173,93);
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  ctx.beginPath(); ctx.roundRect(48,326,984,730,55); ctx.fill();
  const xAt = i => 144+132*i;
  weekdays.forEach((day,i)=>label(day.toUpperCase(),xAt(i),395,30,sky));
  const rows = Math.ceil((days[0].weekday+days.length)/7);
  const points = days.map((day,i)=>{
    const index = days[0].weekday+i;
    return {day,x:xAt(index%7),y:419+Math.floor((Math.floor(index/7)+.5)*609/rows)};
  });
  ctx.beginPath();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,218,103,.45)';
  for (const {day,x,y} of points) if (day.events.length) ctx.lineTo(x,y);
  ctx.stroke();
  for (const {day,x,y} of points) {
    const active = day.events.length>0;
    if (active) star(x,y,52);
    else {
      ctx.beginPath(); ctx.arc(x,y,31,0,2*Math.PI);
      ctx.fillStyle = ink; ctx.fill();
    }
    label(day.date,x,y+12,32,active ? ink : sky);
  }
  const items = [['Лучшая серия',series(best)],['Отмечено букв',letters],['Заданий дня',tasks]];
  items.forEach(([title,value],i)=>{
    const x = 208+i*332;
    label(value,x,1166,75,gold,'center',310);
    label(title,x,1217,32,white,'center',310);
  });
  label('Одна звезда за день с занятиями     ·     bukwosha.ru',540,1301,30,sky);
  return new Promise((resolve,reject)=>page.toBlob(blob=>blob ? resolve(blob) : reject(Error('PNG')),'image/png'));
}
