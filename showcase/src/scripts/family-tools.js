import { medals, planDates } from './family-milestones.js';
import { startExtras } from './family-extras.js';
import { changeDay, planFor } from './family-lessons.js';
// The week is based only on dated learning records that can travel with this profile.
const dayNames = ['вс','пн','вт','ср','чт','пт','сб'];
const children = ['Котёнок','Лисёнок','Зайчонок','Мишка'];
const two = n => String(n).padStart(2, '0');
const dateKey = d => [d.getFullYear(), two(d.getMonth()+1), two(d.getDate())].join('-');
const short = day => day.slice(8) + '.' + day.slice(5,7);
export function week(data, suffix, now = new Date()) {
  const read = key => JSON.parse(data[key + suffix] || 'null');
  const dates = Array.from({length: 7}, (_, index) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index, 12);
    return {key:dateKey(d), name:dayNames[d.getDay()], date:d.getDate()};
  });
  const letters = read('bukwosha_treker') || {};
  const daily = read('bukwosha_daily')?.days || {};
  const trail = read('bukwosha_tropa');
  const garden = read('bukwosha_adventure_v1')?.garden;
  const list = a => Array.isArray(a) ? a : [];
  const trailDays = new Set([...list(trail?.completedDays),trail?.lastDone]);
  const plan = planDates(read('bukwosha_weekplan'), now);
  let latest = '';
  for (const day of dates) {
    const key = day.key;
    const alphabet = Object.keys(letters).filter(l => /^[А-ЯЁ]$/.test(l) && letters[l] === key);
    const events = [
      alphabet.length > 6 ? 'отмечено букв — '+alphabet.length
        : alphabet.length && (alphabet.length === 1 ? 'буква ' : 'буквы ') + alphabet.join(', '),
      Object.hasOwn(daily,key) && 'задание дня',
      trailDays.has(key) && 'Тропа',
      list(garden?.dates).includes(key) && 'Сад слов',
      plan.includes(key) && 'занятие по плану',
    ].filter(Boolean);
    day.done = events.length > 0;
    if (day.done) latest = (day === dates[6] ? 'Сегодня' : short(key))+' — '+events.join(' · ');
  }
  const recent = key => dates.some(d => d.key === key);
  const goal = read('bukwosha_goal');
  return {
    dates, count:dates.filter(d => d.done).length, goal:[2,3,5,7].includes(goal) ? goal : 3,
    letters:Object.entries(letters).filter(([letter, day]) => /^[А-ЯЁ]$/.test(letter) && recent(day)).map(([letter]) => letter),
    words:list(garden?.dates).filter(recent).length, tasks:Object.keys(daily).filter(recent).length,
    stories:list(read('shelf')).length, games:list(read('petFav')).length, resume:read('resume'),
    child:children[Number(suffix.slice(1)) || 0], latest,
  };
}

export function start(root, suffix) {
  const doc = root.ownerDocument, win = doc.defaultView;
  const $ = q => root.querySelector(q);
  const score = $('[data-week-score]'), card = $('[data-week-card]'), note = $('[data-card-note]');
  const choices = [...root.querySelectorAll('[data-days]')];
  const planKey = 'bukwosha_weekplan'+suffix, goalKey = 'bukwosha_goal'+suffix;
  const action = $('[data-next-day]'), finish = $('[data-finish-day]'), notice = $('[data-today-notice]');
  const active = () => (Number(win.localStorage.getItem('bukwosha_family')) || 0) === (Number(suffix.slice(1)) || 0);
  let model, rendered, plan, source;
  const extras = startExtras(root.querySelector('[data-extra-tools]'),suffix);

  // Studio names and drawings stay outside the family sync snapshot.
  const directorScore = $('[data-director-score]');
  if (directorScore) {
    const key = 'bukwosha_director_v1'+suffix;
    function showAwards() {
      let level = 0;
      try {
        const d = JSON.parse(win.localStorage.getItem(key));
        if (d?.v === 1 && Number.isInteger(d.level) && d.level >= 0 && d.level <= 6) level = d.level;
      } catch { /* Missing or damaged local progress must not hide the dashboard. */ }
      directorScore.textContent = 'На этом устройстве · '+level+' из 6';
    }
    showAwards();
    win.addEventListener('storage', e => { if (e.key === key || e.key === null) showAwards(); });
    win.addEventListener('pageshow', e => { if (e.persisted) showAwards(); });
  }

  function today() {
    const day = plan.days.find(d => d.date === plan.today);
    const future = !day;
    const done = !!day?.done;
    const task = day?.task;
    const optional = !day?.planned || model.dates[6].done;
    const upcoming = plan.days.find(d => d.planned && d.date > plan.today);
    $('[data-today-label]').textContent = future ? 'План с '+short(plan.state.start)
      : done ? 'В плане отмечено дней · '+plan.count
      : 'Сегодня · '+task.minutes+' мин'+(optional ? ' по желанию' : ' по плану');
    $('#family-today-title').textContent = future ? 'Неделя ещё не началась'
      : done ? 'На сегодня всё!' : task.title;
    $('[data-today-hint]').textContent = future ? 'На этом устройстве ещё '+short(plan.today)+'. Задания уже можно открыть.'
      : !done ? task.hint
      : upcoming ? 'Дальше по плану · '+short(upcoming.date)+' · '+upcoming.task.title
      : 'Можно отдохнуть или выбрать другое занятие в календаре.';
    action.href = future || done ? '/plan-na-nedelyu/#family-plan' : task.url;
    action.textContent = future || done ? 'Посмотреть неделю' : task.action;
    finish.hidden = future;
    finish.textContent = done ? 'Снять отметку' : '✓ Выполнили';
    $('.family-today').classList.toggle('is-done',done);
    notice.textContent = '';
  }

  function sticker(items) {
    const earned = items.filter(item => item.earned).length;
    const next = items.filter(item => !item.earned)
      .sort((a,b) => (a.goal-a.current)-(b.goal-b.current) || b.current-a.current)[0];
    const count = next ? next.current : earned, target = next ? next.goal : items.length;
    $('[data-earned-total]').textContent = 'Наклейки · '+earned+' из '+items.length;
    $('[data-sticker-art]').src = (next || items.at(-1)).src;
    $('[data-sticker-caption]').textContent = next ? 'Следующая наклейка' : 'Коллекция собрана';
    $('#family-sticker-title').textContent = next ? next.label : 'Все наклейки ваши!';
    const bar = $('[data-sticker-progress]');
    bar.max = target;
    bar.value = count;
    $('[data-sticker-count]').textContent = count+' из '+target;
    const link = $('[data-sticker-link]');
    link.href = next ? next.href : '/otchet/#family-awards';
    link.textContent = next ? next.hint : 'Открыть лист для печати';
  }

  const paint = data => {
    source = data;
    extras(data);
    const now = new Date();
    const w = week(data, suffix, now);
    const items = medals(data, suffix, now);
    plan = planFor(data,suffix,now);
    const signature = JSON.stringify([w,items,plan]);
    if (rendered === signature) return;
    rendered = signature;
    model = w;
    today();
    sticker(items);
    $('[data-active-child]').textContent = 'Профиль «' + w.child + '»';
    const book = $('[data-continue-book]');
    if (w.resume && /^\/skazki\/(?:[a-z0-9-]+\/){1,5}$/.test(w.resume.path)) {
      const title = JSON.parse(win.localStorage.getItem('resume'+suffix) || 'null')?.title;
      book.href = w.resume.path + '#read';
      book.querySelector('b').textContent = 'К закладке';
      book.querySelector('small').textContent = title || 'Продолжить сказку';
    } else {
      book.href = '/skazki/';
      book.querySelector('b').textContent = 'Сказка на вечер';
      book.querySelector('small').textContent = 'Выбрать сказку';
    }
    const games = $('[data-my-games]'), shelf = $('[data-my-books]');
    games.href = w.games ? '/igry/#favorites' : '/igry/';
    games.querySelector('small').textContent = w.games ? 'В избранном · ' + w.games : 'Нажмите ♡ у игры';
    shelf.href = w.stories ? '/skazki/#my-shelf' : '/skazki/';
    shelf.querySelector('small').textContent = w.stories ? 'Прочитано · ' + w.stories : 'Добавить сказку';
    for (const button of choices) button.setAttribute('aria-pressed', String(+button.dataset.days === w.goal));
    $('[data-week-days]').replaceChildren(...w.dates.map(day => {
      const item = doc.createElement('li'), mark = doc.createElement('b');
      mark.textContent = day.done ? '★' : day.date;
      if (day.done) item.className = 'is-done';
      item.setAttribute('aria-label', short(day.key) + (day.done ? ' — занимались' : ' — без отметки'));
      item.append(mark, day.name);
      return item;
    }));
    const reached = w.count >= w.goal;
    score.textContent = (reached ? 'Цель достигнута! ' : '')+'Дней с занятиями за неделю — '+w.count+(reached ? '.' : ' из '+w.goal+'.');
    $('[data-week-last]').textContent = w.latest || 'После первого занятия можно скачать открытку.';
    card.hidden = !w.count;
  };

  function save(key, value) {
    if (win.localStorage.getItem(key) === value) return;
    win.localStorage.setItem(key,value);
    paint({...source,[key]:value});
    doc.dispatchEvent(new win.Event('family:progress'));
  }

  function changeToday(mode) {
    try {
      if (!active()) {
        notice.textContent = 'Профиль изменился. Обновите страницу.';
        return false;
      }
      const live = {...source,[planKey]:win.localStorage.getItem(planKey)};
      const current = planFor(live,suffix);
      if (current.today !== plan.today || JSON.stringify(current.state) !== JSON.stringify(plan.state)) {
        paint(live);
        notice.textContent = 'План изменился. Проверьте задание и нажмите ещё раз.';
        return false;
      }
      const index = current.days.findIndex(day => day.date === current.today);
      if (index < 0 || (mode === 'start' && current.days[index].done)) return true;
      save(planKey,JSON.stringify(changeDay(current.state,index,mode,current.today)));
      if (mode === 'done') notice.textContent = current.days[index].done ? 'Отметка снята.' : 'День отмечен в плане.';
      return true;
    } catch {
      notice.textContent = 'Не удалось сохранить день. Проверьте хранилище браузера.';
      return mode === 'start';
    }
  }
  action.onclick = e => { if (!changeToday('start')) e.preventDefault(); };
  finish.onclick = () => changeToday('done');
  choices.forEach(button => button.onclick = () => {
    try {
      if (!active()) {
        score.textContent = 'Профиль изменился. Обновите страницу.';
        return;
      }
      save(goalKey,button.dataset.days);
    } catch { score.textContent = 'Не удалось сохранить цель. Проверьте доступ к хранилищу браузера.'; }
  });
  card.onclick = async () => {
    card.disabled = true;
    note.hidden = true;
    try {
      const url = await postcard(model, document.querySelector('.family-intro img'));
      const link = document.createElement('a');
      link.download = 'bukwosha-' + model.dates[6].key + '.png';
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      note.hidden = false;
      note.textContent = 'Не удалось собрать открытку. Попробуйте ещё раз.';
    } finally { card.disabled = false; }
  };
  root.hidden = false;
  return paint;
}

// A print-friendly PNG. No uploads, child names, user-entered text or remote images.
async function postcard(w, mascot) {
  const page = document.createElement('canvas');
  page.width = 1200; page.height = 840;
  const ctx = page.getContext('2d');
  const style = getComputedStyle(document.documentElement);
  const color = key => style.getPropertyValue('--' + key).trim();
  const face = getComputedStyle(document.body).fontFamily;
  const ink = 'rgb(61,43,31)', blue = 'rgb(35,91,144)', gold = 'rgb(255,215,95)';
  function rect(x,y,width,height,r,fill) {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x,y,width,height,r); ctx.fill();
  }
  function text(value,x,y,size,weight=800,fill=ink,align='left',max=1030) {
    ctx.font = weight+' '+size+'px '+face;
    ctx.fillStyle = fill; ctx.textAlign = align; ctx.fillText(value,x,y,max);
  }
  function star(x,y,r,fill) {
    ctx.fillStyle=fill; ctx.beginPath();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, d=i%2 ? r*.5 : r;
      ctx.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d);
    }
    ctx.closePath();ctx.fill();
  }
  const sky = ctx.createLinearGradient(0,0,1200,840);
  sky.addColorStop(0,'rgb(193,230,255)');sky.addColorStop(1,'rgb(202,249,217)');
  ctx.fillStyle=sky;ctx.fillRect(0,0,1200,840);
  rect(38,38,1124,764,60,'rgb(255,254,248)');
  await Promise.all([document.fonts.ready,mascot.decode().catch(()=>{})]);
  text('БУКВОША   /   '+w.child.toUpperCase(),94,122,28,900,blue);
  text('Наши открытия',90,215,74,900);
  text(short(w.dates[0].key)+' – '+short(w.dates[6].key)+'   ·   Дней с занятиями — '+w.count,94,274,34,700);
  if(mascot.naturalWidth) {
    const zoom = Math.min(256 / mascot.naturalWidth,256 / mascot.naturalHeight);
    const width = mascot.naturalWidth * zoom, height = mascot.naturalHeight * zoom;
    ctx.drawImage(mascot,954-width/2,318-height,width,height);
  }
  else star(950,175,106,gold);
  star(825,123,24,color('accent-orange'));star(1092,225,18,color('accent-blue'));
  for(const [i,d] of w.dates.entries()){
    const x=156+i*148;
    rect(x-63,318,126,150,30,d.done?gold:'rgb(229,244,251)');
    if(d.done)star(x,369,32,ink);
    else text(d.date,x,386,40,800,blue,'center');
    text(d.name.toUpperCase(),x,444,27,800,ink,'center');
  }
  const items = [['Новые буквы',w.letters.length],['Задания дня',w.tasks],['Слова в саду',w.words]];
  for(const [i,[name,count]] of items.entries()){
    const x=255+345*i;
    rect(x-162,498,324,121,30,'rgb(226,247,233)');
    text(name,x,541,27,700,ink,'center');text(count,x,596,45,900,ink,'center');
  }
  text(w.count>=w.goal?'Ура, мы достигли цели!':'Как здорово учиться вместе!',94,696,44,900);
  const label = w.letters.length === 1 ? 'Буква недели — ' : 'Буквы недели — ';
  text(w.letters.length ? label + w.letters.slice(0,12).join('  ') + (w.letters.length>12?'…':'') : 'Маленькие шаги каждый день',94,758,30,700,blue,'left',740);
  text('bukwosha.ru',1100,758,30,900,blue,'right');
  return new Promise((resolve,reject) => page.toBlob(blob => blob ? resolve(URL.createObjectURL(blob)) : reject(Error('PNG')), 'image/png'));
}
