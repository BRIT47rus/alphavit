import { medals, planDates } from './family-milestones.js';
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
  const activity = new Set([...Object.values(letters), ...Object.keys(daily),
    ...list(trail?.completedDays), trail?.lastDone, ...list(garden?.dates), ...planDates(read('bukwosha_weekplan'), now)]);
  for (const day of dates) day.done = activity.has(day.key);
  const recent = key => dates.some(d => d.key === key);
  const goal = read('bukwosha_goal');
  return {
    dates, count:dates.filter(d => d.done).length, goal:[2,3,5,7].includes(goal) ? goal : 3,
    letters:Object.entries(letters).filter(([letter, day]) => /^[А-ЯЁ]$/.test(letter) && recent(day)).map(([letter]) => letter),
    words:list(garden?.dates).filter(recent).length, tasks:Object.keys(daily).filter(recent).length,
    stories:list(read('shelf')).length, games:list(read('petFav')).length, resume:read('resume'),
    child:children[Number(suffix.slice(1)) || 0],
  };
}

export function start(root, suffix) {
  const $ = q => root.querySelector(q);
  const score = $('[data-week-score]'), card = $('[data-week-card]'), note = $('[data-card-note]');
  const choices = [...root.querySelectorAll('[data-days]')];
  let model, rendered;
  const paint = data => {
    const w = week(data, suffix);
    const items = medals(data, suffix);
    const earned = items.filter(item => item.earned).length;
    const signature = JSON.stringify([w,earned]);
    if (rendered === signature) return;
    rendered = signature;
    model = w;
    $('[data-earned-total]').textContent = earned ? 'Наклейки · '+earned+' из '+items.length : 'Как получить наклейку';
    $('[data-active-child]').textContent = 'Профиль «' + w.child + '»';
    const book = $('[data-continue-book]');
    if (w.resume && /^\/skazki\/(?:[a-z0-9-]+\/){1,5}$/.test(w.resume.path)) {
      const title = JSON.parse(localStorage.getItem('resume'+suffix) || 'null')?.title;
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
      const item = document.createElement('li'), mark = document.createElement('b');
      mark.textContent = day.done ? '★' : day.date;
      if (day.done) item.className = 'is-done';
      item.setAttribute('aria-label', short(day.key) + (day.done ? ' — занимались' : ' — без отметки'));
      item.append(mark, day.name);
      return item;
    }));
    const reached = w.count >= w.goal;
    score.textContent = (reached ? 'Цель достигнута! Занимались ' + w.count + (w.count < 5 ? ' дня. ' : ' дней. ') : 'Дней с занятиями — ' + w.count + ' из ' + w.goal + '. ')
      + (w.count ? 'Открытка готова!' : 'После первого занятия здесь появится открытка.');
    card.hidden = !w.count;
    const action = $('[data-next-day]');
    const done = w.dates[6].done;
    action.href = done ? (w.resume ? book.href : '/priklyucheniya/#sad') : '/zadanie-na-segodnya/';
    action.textContent = done ? (w.resume ? 'Продолжить чтение' : 'В Сад слов') : 'Задание дня';
  };
  choices.forEach(button => button.onclick = () => {
    try {
      localStorage.setItem('bukwosha_goal' + suffix, button.dataset.days);
      document.dispatchEvent(new window.Event('family:progress'));
      choices.forEach(b => b.setAttribute('aria-pressed', String(button === b)));
      score.textContent = 'Сохраняем цель…';
      rendered = null;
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
