import { gardenWords, restoreGarden } from './adventure-plan.js';
import { groups, worksheet } from './reading-plan.js';

const key = 'bukwosha_weekplan';
const children = ['Котёнок', 'Лисёнок', 'Зайчонок', 'Мишка'];
const weekdays = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const slots = { 2:[0,4], 3:[0,3,6], 5:[0,1,3,4,6], 7:[0,1,2,3,4,5,6] };
const pad = n => String(n).padStart(2, '0');
const localDay = date => [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-');
const short = day => day.slice(8) + '.' + day.slice(5,7);
const validDay = day => typeof day === 'string' && /^20\d{2}-\d\d-\d\d$/.test(day)
  && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day;

// Dates are local calendar days. Arithmetic on the date alone avoids DST jumps.
function dateAt(start, i) {
  const d = new Date(start);
  d.setUTCDate(d.getUTCDate()+i);
  return d.toISOString().slice(0,10);
}
function decode(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

export function weekState(raw, today) {
  const valid = validDay(raw?.start) && Array.isArray(raw.days) && raw.days.length === 7 &&
    raw.days.every(n => Number.isInteger(n) && n >= 0 && n <= 3);
  const old = Array.isArray(raw?.history) ? raw.history.filter(validDay) : [];
  // A second device can still be on yesterday's date. Keep the saved week intact.
  const active = valid && today <= dateAt(raw.start,6);
  if (valid && !active) raw.days.forEach((value,i) => {
    if (value >= 2) old.push(dateAt(raw.start,i));
  });
  const start = active ? raw.start : today;
  return { start, days:active ? [...raw.days] : Array(7).fill(0),
    history:[...new Set(old.filter(day => day < start))].sort().slice(-60) };
}

// Bit 0 keeps the shorter task. Bit 1 is the parent's explicit check mark.
export function changeDay(state, index, mode, today) {
  if (!Number.isInteger(index) || index < 0 || index > 6) return state;
  if (mode === 'done' && dateAt(state.start,index) > today) return state;
  if (mode === 'easy' && state.days[index] >= 2) return state;
  if (mode !== 'done' && mode !== 'easy') return state;
  const days = [...state.days];
  days[index] ^= mode === 'easy' ? 1 : 2;
  return {...state,days};
}

const task = (title, hint, url, action, minutes = 5) => ({title,hint,url,action,minutes});
const letterUrl = letter => worksheet(letter).url.replace('/pechat/propisi/bukva-', '/bukva/');
const letters = groups.letters;

function tasksFor(read, start) {
  const marks = read('bukwosha_treker') || {};
  const known = Array.isArray(marks) ? marks : Object.keys(marks);
  // Keep the plan stable as the family adds marks on later days of this week.
  const before = letters.filter(ch => known.includes(ch) && (!validDay(marks[ch]) || marks[ch] <= start));
  const focus = letters.find(ch => !before.includes(ch)) || before[0];
  const familiar = before.at(-1) || focus;
  const garden = restoreGarden(read('bukwosha_adventure_v1')?.garden);
  const unfinished = garden.part > 0 || garden.helped;
  const withHelp = garden.results.lastIndexOf('helped');
  const wordIndex = unfinished ? garden.results.length : withHelp >= 0 ? withHelp
    : garden.results.length < gardenWords.length ? garden.results.length : 0;
  const word = gardenWords[wordIndex];
  const full = word.parts.join('');
  const replay = wordIndex < garden.results.length;
  const plant = task((unfinished ? 'Дособерём' : replay ? 'Повторим' : 'Вырастим') + ' слово «' + full + '»',
    'Скажите слово по частям «' + word.parts.join(' — ') + '». Предложите ребёнку собрать его в Саду слов.',
    '/priklyucheniya/#slovo-' + word.id, 'В Сад слов');
  const pair = task('Соединим М и А', 'Потяните звук «м-м-м», пока котёнок идёт по дорожке. У буквы А произнесите вместе «ма».',
    '/trenazher-sliyaniya/#trainer','Пройти дорожку');
  const easyLetter = ch => task('Ищем букву ' + ch, 'Покажите букву и обведите её в воздухе. Пусть ребёнок повторит движение за вами.',
    letterUrl(ch), 'Показать букву ' + ch, 2);
  const meet = task('Знакомимся с буквой ' + focus, 'Рассмотрите букву и картинки. Найдите такую же букву в книге или на упаковке.',
    letterUrl(focus), 'К букве ' + focus);
  const level = garden.results.length >= 3 || before.length === letters.length ? 'reading'
    : before.includes('М') && before.includes('А') ? 'syllables' : 'letters';
  const cards = task({letters:'Узнаём буквы',syllables:'Читаем слоги',reading:'От слова к картинке'}[level],
    'Откройте три карточки. Первую разберите вместе, а на следующей поменяйтесь ролями.',
    '/skazki/moya-kniga/?level='+level,'Открыть карточки');
  const first = unfinished || withHelp >= 0 ? plant : level === 'reading' ? cards : level === 'syllables' ? pair : meet;
  const resume = read('resume')?.path;
  const bookmarked = typeof resume === 'string' && /^\/skazki\/(?:[a-z0-9-]+\/){1,5}$/.test(resume);
  const story = task(bookmarked ? 'Продолжим с закладки' : 'Кто вытянул репку?',
    bookmarked ? 'Вспомните, на чём остановились. Прочитайте ещё один отрывок и придумайте, что будет дальше.'
      : 'Прочитайте «Репку». Попросите ребёнка вспомнить, кто за кем пришёл на помощь дедушке.',
    bookmarked ? resume+'#read' : '/skazki/po-slogam/repka/#read', 'К сказке', 7);
  const easyStory = task('Один герой', 'Прочитайте пару строчек вслух. Кого из героев хочется изобразить?',story.url,'К сказке',2);
  const favorites = read('petFav');
  const liked = Array.isArray(favorites) && favorites.length > 0;
  const game = task(liked ? 'Любимая игра' : 'Ловим буквы',
    liked ? 'Откройте игру с сердечком. Пусть ребёнок покажет вам первый ход, а вы попробуйте повторить.'
      : 'Лопните вместе несколько шариков. Когда встретится знакомая буква, назовите её по очереди.',
    liked ? '/igry/#favorites' : '/igry/shariki/', liked ? 'К любимым играм' : 'К шарикам');
  return [
    [first, easyLetter(first === plant ? full[0] : first === pair ? 'М' : first === meet ? focus : familiar)],
    [task('Рисуем букву ' + familiar, 'Сначала проведите пальцем по образцу, потом попробуйте нарисовать букву на бумаге.',
      worksheet(familiar).url,'Открыть пропись'), easyLetter(familiar)],
    [first === cards ? pair : cards, easyLetter(familiar)],
    [first === plant ? cards : plant, easyLetter(first === plant ? familiar : full[0])],
    [story, easyStory],
    [game, easyLetter(focus)],
    [task('Что запомнилось за неделю?', 'Выберите две буквы из занятий. Отметьте в трекере те, которые ребёнок узнал самостоятельно.',
      '/treker-bukv/', 'Проверить буквы'), easyLetter(familiar)],
  ];
}

export function planFor(data, suffix, now = new Date()) {
  const read = name => decode(data[name+suffix]);
  const today = localDay(now);
  const state = weekState(read(key),today);
  const goal = read('bukwosha_goal');
  const schedule = [2,3,5,7].includes(goal) ? slots[goal] : slots[3];
  const tasks = tasksFor(read,state.start);
  const days = state.days.map((n,i) => {
    const date = dateAt(state.start,i);
    return { date, label:weekdays[new Date(date).getUTCDay()], planned:schedule.includes(i),
      done:n >= 2 && date <= today, easy:!!(n & 1), task:tasks[i][n & 1] };
  });
  return {today, state, days, goal:schedule.length, count:days.filter(d => d.done).length};
}

export function startPlan(root, suffix) {
  const doc = root.ownerDocument, win = doc.defaultView;
  const profile = Number(suffix.slice(1)) || 0;
  const storageKey = key + suffix;
  let model, selected, source;
  root.classList.add('family-lessons');
  root.setAttribute('aria-labelledby','fl-title');
  root.innerHTML = '<div class="fl-heading"><div><p class="fl-child"></p><h2 id="fl-title">Моя неделя</h2></div>' +
    '<img src="/img/mascot/cat-peek-top-book-glasses-8.webp" width="72" height="72" alt=""></div>' +
    '<div class="fl-total"><b role="status"></b><a href="/roditelyam/#login">Изменить цель</a></div>' +
    '<div class="fl-week" role="group" aria-label="Выберите день"></div>' +
    '<div class="fl-card"><p class="fl-date"></p><h3></h3><p class="fl-hint"></p>' +
    '<div class="fl-actions"><a class="btn fl-open"></a><button type="button" class="btn btn--outline fl-easy"></button>' +
    '<button type="button" class="btn btn--outline fl-done"></button></div>' +
    '<p class="fl-feedback" role="status"></p></div>' +
    '<div class="fl-links"><a class="fl-advice">Совет родителей</a><a href="/otchet/#family-awards">Наши награды</a></div>';
  const find = cls => root.querySelector(cls);
  const open = find('.fl-open'), easy = find('.fl-easy'), done = find('.fl-done'), feedback = find('.fl-feedback');
  const buttons = Array.from({length:7},(_,i) => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.innerHTML = '<span></span><b></b><small aria-hidden="true"></small>';
    button.onclick = () => { selected=i; render(); };
    find('.fl-week').append(button);
    return button;
  });
  function render() {
    const {today,days,goal,count,state} = model;
    const day = days[selected], task = day.task;
    find('.fl-child').textContent = children[profile]+' · '+short(days[0].date)+' – '+short(days[6].date);
    find('.fl-total b').textContent = today < state.start
      ? 'На этом устройстве сегодня '+short(today)+'. План начнётся '+short(state.start)+'.'
      : count >= goal ? 'Цель достигнута! Занятий — '+count : 'По плану выполнено '+count+' из '+goal;
    days.forEach((d,i) => {
      const button = buttons[i];
      button.setAttribute('aria-pressed',String(i===selected));
      button.setAttribute('aria-label',(d.date===today ? 'Сегодня, ' : '') + short(d.date) +
        (d.done ? ' · день отмечен · ещё одно задание' : d.planned ? ' · по плану' : ' · по желанию')+' · '+d.task.title);
      if (d.date===today) button.setAttribute('aria-current','date'); else button.removeAttribute('aria-current');
      button.querySelector('span').textContent = d.label;
      button.querySelector('b').textContent = +d.date.slice(8);
      button.querySelector('small').textContent = d.done ? '✓' : d.planned ? '★' : '·';
    });
    find('.fl-date').textContent = (day.date===today ? 'Сегодня' : short(day.date))+
      (day.done ? ' · День отмечен' : day.planned ? ' · По плану' : ' · По желанию')+' · '+task.minutes+' мин';
    find('h3').textContent = task.title;
    find('.fl-hint').textContent = task.hint;
    open.href = task.url;
    // The record is a day, not a copy of the task. Suggestions follow current progress.
    open.textContent = day.done ? 'Ещё позаниматься' : task.action;
    easy.hidden = state.days[selected] >= 2;
    easy.textContent = day.easy ? 'Обычное задание' : 'Попроще';
    done.hidden = day.date > today;
    done.textContent = day.done ? 'Снять отметку' : '✓ Выполнили';
    feedback.textContent = day.date > today ? 'Задание можно открыть заранее. Отметки будут доступны '+short(day.date)+'.' :
      day.done ? 'День уже засчитан. Задание может измениться по мере ваших успехов.' : '★ — дни по плану. Можно заниматься и в другие дни.';
    find('.fl-advice').href = '/sovet-roditeley/' + (task.url.startsWith('/bukva/') ? '#letters' : '#reading');
  }
  function paint(data) {
    source = data;
    const next = planFor(data, suffix);
    if (JSON.stringify(model) === JSON.stringify(next)) return;
    if (!model || next.today !== model.today || next.state.start !== model.state.start) {
      selected = Math.max(0,next.days.findIndex(day => day.date === next.today));
    }
    model = next;
    render();
    root.hidden = false;
  }
  function save(mode) {
    try {
      const live = win.localStorage;
      if ((Number(live.getItem('bukwosha_family')) || 0) !== profile) {
        feedback.textContent = 'Профиль изменился. Обновите страницу.';
        return false;
      }
      const raw = live.getItem(storageKey);
      const current = planFor({...source,[storageKey]:raw},suffix);
      if (model.today !== current.today || JSON.stringify(current.state) !== JSON.stringify(model.state)) {
        paint({...source,[storageKey]:raw});
        feedback.textContent = 'План обновился. Проверьте день и нажмите ещё раз.';
        return false;
      }
      const next = changeDay(current.state,selected,mode,current.today);
      const text = JSON.stringify(next);
      if (text !== raw) {
        live.setItem(storageKey,text);
        paint({...source,[storageKey]:text});
        doc.dispatchEvent(new win.Event('family:progress'));
      }
      return true;
    } catch {
      feedback.textContent = 'Не удалось сохранить план. Проверьте хранилище браузера.';
      return mode === 'start';
    }
  }
  easy.onclick = () => save('easy');
  done.onclick = () => save('done');
  open.onclick = event => { if (!save('start')) event.preventDefault(); };
  return paint;
}
