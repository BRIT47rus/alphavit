// Floating local calendar times keep the chosen hour when the UTC offset changes.
// The schedule never reads a Yandex session, children's profiles or learning history.
const DAYS = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const LABELS = ['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
const IDEAS = [
  ['Найдите букву А на кухне.', 'Назовите три слова на М.', 'Покажите букву О руками.', 'Сложите букву Л из карандашей.'],
  ['Хлопните в ладоши по слогам слова «машина».', 'Придумайте рифму к слову «дом».', 'Произнесите «ма» тихо, затем громко.', 'Отстучите слоги своего имени.'],
  ['Назовите пять круглых предметов.', 'Найдите две вещи одного цвета.', 'Выложите дорожку из четырёх ложек.', 'Посчитайте шаги до двери.'],
  ['Нарисуйте героя любимой сказки.', 'Придумайте новое имя для котёнка.', 'Расскажите, о чём мечтает облако.', 'Покажите сказку без слов.'],
  ['Нарисуйте букву пальцем в воздухе.', 'Найдите букву Т в названии книги.', 'Выложите букву С из верёвочки.', 'Сравните буквы О и Ю.'],
  ['Сыграйте в «Что пропало?» с игрушками.', 'Придумайте загадку о любимой игрушке.', 'Угадайте животное по трём подсказкам.', 'Назовите по очереди пять фруктов.'],
  ['Прочитайте вместе одну страничку.', 'Поменяйте финал знакомой сказки.', 'Придумайте историю по картинке.', 'Выберите любимое занятие и повторите.'],
];
const KEY = 'bukwosha_schedule_v1';
const DEFAULTS = {days:[1,3,5],time:'18:00',minutes:10,alarm:true};
const CABINET = 'https://bukwosha.ru/roditelyam/#login';
const pad = n => String(n).padStart(2,'0');
const dateKey = d => d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate());
const short = d => pad(d.getDate())+'.'+pad(d.getMonth()+1);
const validClock = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
function valid(plan) {
  return Array.isArray(plan?.days) && plan.days.length > 0 && plan.days.length <= 7
    && plan.days.every(n => Number.isInteger(n) && n >= 1 && n <= 7) && validClock(plan.time)
    && [5,10,15].includes(plan.minutes) && typeof plan.alarm === 'boolean';
}

export function scheduleDates(plan, now = new Date()) {
  if (!valid(plan)) return [];
  const upcoming = plan.time > pad(now.getHours())+':'+pad(now.getMinutes());
  const rows = [];
  for (let offset = 0; offset < 28; offset++) {
    const day = new Date(now.getFullYear(),now.getMonth(),now.getDate() + offset + (upcoming ? 0 : 1),12);
    const weekday = day.getDay() || 7;
    if (!plan.days.includes(weekday)) continue;
    rows.push({day, weekday, time:plan.time, minutes:plan.minutes, idea:IDEAS[weekday-1][Math.floor(offset / 7)]});
  }
  return rows;
}

// RFC 5545 lines are limited to 75 bytes. Never split a Cyrillic code point.
function fold(line) {
  let out = '', size = 0;
  for (const ch of line) {
    const cp = ch.codePointAt(0);
    const bytes = cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
    if (size + bytes > 75) {
      out += '\r\n ';
      size = 1;
    }
    size += bytes;
    out += ch;
  }
  return out;
}

export function scheduleCalendar(plan, now = new Date()) {
  const rows = scheduleDates(plan,now);
  if (!rows.length) return '';
  const stamp = now.toISOString().slice(0,19).replace(/[-:]/g,'')+'Z';
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bukwosha//Family Schedule//RU','CALSCALE:GREGORIAN'];
  for (const row of rows) {
    const start = dateKey(row.day)+'T'+row.time.replace(':','')+'00';
    const idea = row.idea.replace(/[\\,;]/g,'\\$&');
    lines.push('BEGIN:VEVENT','UID:schedule-'+start+'@bukwosha.ru','DTSTAMP:'+stamp,'DTSTART:'+start,
      'DURATION:PT'+row.minutes+'M','SUMMARY:Занятие с Буквошей',
      'DESCRIPTION:'+idea+'\\nСемейный кабинет — '+CABINET,'URL:'+CABINET);
    if (plan.alarm) lines.push('BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT10M','DESCRIPTION:Скоро занятие с Буквошей','END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n')+'\r\n';
}

function printer(doc,rows) {
  const sheet = doc.createElement('section');
  sheet.className = 'schedule-print-sheet ym-hide-content';
  const first = rows[0], last = rows.at(-1);
  sheet.innerHTML = '<header><div><b>Буквоша · 4 недели</b><h1>Наши занятия</h1></div><div><strong>'+
    first.time+' · '+first.minutes+' мин</strong><br>'+short(first.day)+'.'+first.day.getFullYear()+' — '+
    short(last.day)+'.'+last.day.getFullYear()+'</div></header>'+
    '<p>Выберите момент для занятия. В конце поставьте галочку или нарисуйте звезду.</p>'+
    '<table><thead><tr><th>Когда</th><th>Что попробуем</th><th>Готово</th></tr></thead><tbody>'+
    rows.map(r=>'<tr><td>'+DAYS[r.weekday-1]+' · '+short(r.day)+'</td><td>'+r.idea+'</td><td><i></i></td></tr>').join('')+
    '</tbody></table><footer>Буквоша · bukwosha.ru/raspisanie-zanyatiy/</footer>';
  return sheet;
}

const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
const downloadIcon = icon('M12 3v11m-5-5 5 5 5-5M4 14v6h16v-6');
const printIcon = icon('M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM17 10.5h1');
const clockIcon = icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2');
const check = icon('m4 12 5 5L20 6');

export function startSchedule(root) {
  if (root.querySelector('[data-schedule-time]')) return;
  const doc = root.ownerDocument, win = doc.defaultView;
  const one = s => root.querySelector(s);
  const all = s => [...root.querySelectorAll(s)];
  root.innerHTML = `
    <div class="schedule-grid ym-hide-content">
      <div class="schedule-settings">
        <fieldset><legend>В какие дни?</legend>
          <div class="schedule-days">${DAYS.map((label,i)=>
            '<button type="button" data-schedule-day="'+(i+1)+'" aria-label="'+LABELS[i]+'">'+label+check+'</button>').join('')}</div>
        </fieldset>
        <div class="schedule-when">
          <label>Время<input type="time" required data-schedule-time class="ym-disable-keys"></label>
          <fieldset><legend>Сколько минут?</legend>
            <div class="schedule-minutes">${[5,10,15].map(n=>
              '<button type="button" data-minutes="'+n+'" aria-label="'+n+' минут">'+n+'</button>').join('')}</div>
          </fieldset>
        </div>
        <label class="schedule-option"><input type="checkbox" data-schedule-alarm>Напомнить за 10 минут</label>
        <label class="schedule-option"><input type="checkbox" data-schedule-remember>Запомнить на этом устройстве</label>
      </div>
      <div class="schedule-preview">
        <div class="schedule-total">${clockIcon}<span aria-live="polite" data-schedule-total></span></div>
        <p data-schedule-tip></p>
        <ol data-schedule-nearest></ol>
        <details><summary>Все даты</summary><ol data-schedule-rest></ol></details>
      </div>
    </div>
    <div class="schedule-actions">
      <button type="button" data-schedule-download>${downloadIcon}Скачать календарь (.ics)</button>
      <button type="button" data-schedule-print>${printIcon}Распечатать план</button>
    </div>
    <p class="schedule-note">Откройте файл в календаре и подтвердите импорт. Время местное. Повторный импорт может создать дубли.</p>
    <p data-schedule-status role="status"></p>`;
  const days = all('[data-schedule-day]');
  const durations = all('[data-minutes]');
  const time = one('[data-schedule-time]');
  const alarm = one('[data-schedule-alarm]');
  const remember = one('[data-schedule-remember]');
  const download = one('[data-schedule-download]');
  const print = one('[data-schedule-print]');
  const status = one('[data-schedule-status]');
  const details = one('details');
  const pressed = (item,state) => item.setAttribute('aria-pressed',String(state));
  const selected = item => item.getAttribute('aria-pressed') === 'true';
  let saved;
  try { saved = JSON.parse(win.localStorage.getItem(KEY)); } catch {}
  remember.checked = valid(saved);
  const plan = remember.checked ? saved : DEFAULTS;
  time.value = plan.time;
  alarm.checked = plan.alarm;
  const value = () => ({
    days:days.filter(selected).map(button=>+button.dataset.scheduleDay),
    time:time.value, minutes:+durations.find(selected).dataset.minutes, alarm:alarm.checked,
  });
  const persist = () => {
    try {
      if (remember.checked && valid(value())) win.localStorage.setItem(KEY,JSON.stringify(value()));
      else win.localStorage.removeItem(KEY);
    } catch {
      status.textContent = 'Браузер не дал изменить сохранённые настройки. Расписание можно скачать или распечатать.';
      remember.checked = false;
    }
  };
  function render() {
    const plan = value(), rows = scheduleDates(plan);
    const nearest = one('[data-schedule-nearest]'), rest = one('[data-schedule-rest]');
    const total = one('[data-schedule-total]'), tip = one('[data-schedule-tip]');
    nearest.replaceChildren();
    rest.replaceChildren();
    download.disabled = print.disabled = details.hidden = !rows.length;
    if (!rows.length) {
      total.textContent = plan.days.length ? 'Укажите время занятия' : 'Выберите хотя бы один день';
      tip.textContent = 'Здесь появятся ближайшие даты.';
      return;
    }
    total.textContent = 'За 4 недели · '+rows.length+(rows.length === 4 || rows.length === 24 ? ' занятия' : ' занятий');
    tip.textContent = 'Ближайшие встречи в '+plan.time+' · '+plan.minutes+' мин';
    details.querySelector('summary').textContent = 'Остальные даты · '+(rows.length-3);
    rows.forEach((row,i) => {
      const li = doc.createElement('li'), date = doc.createElement('b');
      date.textContent = DAYS[row.weekday-1]+' '+short(row.day);
      li.append(date,row.idea);
      (i < 3 ? nearest : rest).append(li);
    });
  }
  function update() {
    status.textContent = '';
    if (remember.checked) persist();
    render();
  }
  for (const button of days) {
    pressed(button,plan.days.includes(+button.dataset.scheduleDay));
    button.onclick = () => { pressed(button,!selected(button)); update(); };
  }
  for (const button of durations) {
    pressed(button,plan.minutes === +button.dataset.minutes);
    button.onclick = () => { durations.forEach(b=>pressed(b,b===button)); update(); };
  }
  time.oninput = time.onchange = alarm.onchange = update;
  remember.onchange = () => { status.textContent = ''; persist(); };
  download.onclick = () => {
    const data = scheduleCalendar(value());
    if (!data) return;
    let link, url;
    try {
      const blob = new win.Blob([data],{type:'text/calendar;charset=utf-8'});
      url = win.URL.createObjectURL(blob);
      link = doc.createElement('a');
      link.href = url;
      link.download = 'bukwosha-4-weeks.ics';
      doc.body.append(link);
      link.click();
      status.textContent = 'Файл готов. Откройте его в календаре и проверьте даты перед добавлением.';
    } catch {
      status.textContent = 'Не получилось скачать календарь. Попробуйте другой браузер или печатный план.';
    } finally {
      link?.remove();
      if (url) win.setTimeout(()=>win.URL.revokeObjectURL(url),60000);
    }
  };
  print.onclick = () => {
    const rows = scheduleDates(value());
    if (!rows.length) return;
    const sheet = printer(doc,rows);
    const clear = () => {
      sheet.remove();
      doc.body.classList.remove('schedule-printing');
      win.removeEventListener('afterprint',clear);
    };
    doc.querySelector('.schedule-print-sheet')?.remove();
    doc.body.append(sheet);
    doc.body.classList.add('schedule-printing');
    win.addEventListener('afterprint',clear);
    try { win.print(); } catch {
      clear();
      status.textContent = 'Печать недоступна. Попробуйте открыть страницу в другом браузере.';
    }
  };
  render();
}
