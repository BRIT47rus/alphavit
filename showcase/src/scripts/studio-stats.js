(() => {
  const count = n => n.toLocaleString('ru-RU');
  const share = (n,total) => (total && n/total*100 || 0).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%';
  const shortDate = iso => iso.slice(8) + '.' + iso.slice(5,7);
  const dateFormat = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const fullDate = iso => dateFormat.format(new Date(iso+'T00:00:00Z'));
  const positive = n => Number.isSafeInteger(n) && n >= 0;
  const validDay = d => /^\d{4}-\d\d-\d\d$/.test(d.date) && [d.guests,d.members,d.opens].every(positive);
  const metrics = {visits:'Визиты',guests:'Без входа',members:'С входом',opens:'Переходы в игры'};
  const value = (day, metric) => metric === 'visits' ? day.guests + day.members : day[metric];
  const make = (tag, text) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    return element;
  };
  (window.BukwoshaStudioPanels ||= {}).stats = (root, request) => {
    let period = 7, metric = 'visits', days = [], games = [], index = 0, generation = 0;
    const find = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    function setup() {
      root.innerHTML = `
        <div class="st-title">
          <h2 id="stats-title">Посещаемость</h2>
          <div class="st-row" role="group" aria-label="Период">
            <button type="button" data-days="7">7 дней</button>
            <button type="button" data-days="30">30 дней</button>
            <button type="button" data-stats-reload aria-label="Обновить график" title="Обновить график">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4v6h-6M4 20v-6h6M20 10a8 8 0 0 0-14-3M4 14a8 8 0 0 0 14 3"/></svg>
            </button>
          </div>
        </div>
        <p role="status" class="st-panel" data-stats-status></p>
        <div data-stats-body hidden>
          <div class="st-numbers" role="group" aria-label="Показатель на графике" data-stats-metrics></div>
          <div class="st-graphs">
            <div class="st-panel">
              <div class="st-row">
                <h3 data-stats-heading></h3>
                <button type="button" data-stats-peak></button>
              </div>
              <p data-stats-period></p>
              <div data-stats-chart role="group"></div>
              <div class="st-steppers">
                <button type="button" data-step="-1" aria-label="Предыдущий день">←</button>
                <div data-stats-detail aria-live="polite" aria-atomic="true"></div>
                <button type="button" data-step="1" aria-label="Следующий день">→</button>
              </div>
            </div>
            <div class="st-panel">
              <h3>Популярные игры</h3>
              <p data-stats-caption></p>
              <ol data-stats-games></ol>
              <button type="button" data-stats-more hidden>Все игры</button>
            </div>
          </div>
          <div class="st-insights" data-stats-insights hidden>
            <section class="st-panel">
              <h3>Где прерывают занятие</h3>
              <p class="st-total" data-stats-solves></p>
              <ul data-stats-steps></ul>
              <p>Первые в списке — шаги с наибольшим числом выходов без решения. Выходом считаем уход со страницы, в том числе пропуск или перезагрузку. Позже семья может вернуться и решить задачу.</p>
            </section>
            <section class="st-panel">
              <h3>Чего не хватает в поиске</h3>
              <p class="st-total" data-stats-requests></p>
              <p data-stats-misses hidden>У всех запросов есть совпадения.</p>
              <ul data-stats-topics></ul>
              <details hidden><summary></summary><ul></ul></details>
              <p>«Пусто» означает, что результатов нет. «Частично» — совпала только часть слов. Показываем темы из словаря без текста запросов. Учитываем отправку формы и открытие страницы с готовым запросом.</p>
            </section>
          </div>
          <details class="st-panel">
            <summary>Как считаем визиты и переходы</summary>
            <p>Визит начинается при первом сигнале из браузера. Вкладки и обновления страниц объединяются. После 15 минут без активности или с началом нового дня по Москве отсчёт идёт заново.</p>
            <p>Статус входа берём в начале визита. Одна семья может открыть сайт на нескольких устройствах. Учитываются только страницы с включённой передачей активности, поэтому цифры приблизительные. Ноль означает, что сигналов за этот день нет.</p>
            <p>Переходом считаем нажатие на ссылку конкретной игры на сайте. Повторы в ту же игру из одного браузера в течение минуты пропускаем. Загрузку игры и прохождение раунда этот график не показывает.</p>
            <p>Храним общие итоги за последние 30 дней. На графике нет имён и истории отдельных семей.</p>
          </details>
        </div>`;
      for (const [key,label] of Object.entries(metrics)) {
        const button = make('button');
        button.type = 'button';
        button.dataset.metric = key;
        button.append(make('span',label),make('b'));
        find('[data-stats-metrics]').append(button);
        button.onclick = () => { metric = key; draw(); };
      }
      for (const button of all('[data-days]')) {
        button.onclick = () => {
          if (period === +button.dataset.days && days.length) return;
          period = +button.dataset.days;
          load();
        };
      }
      for (const button of all('[data-step]')) {
        button.onclick = () => select(index + +button.dataset.step);
      }
      find('[data-stats-reload]').onclick = load;
      find('[data-stats-more]').onclick = e => rank(e.currentTarget.getAttribute('aria-expanded') !== 'true');
    }
    function select(next, focus = false) {
      index = Math.max(0, Math.min(next, days.length-1));
      const bars = all('[data-date]');
      bars.forEach((button,i) => {
        button.setAttribute('aria-pressed',String(i === index));
        button.tabIndex = i === index ? 0 : -1;
      });
      if (focus) bars[index].focus();
      const day = days[index];
      find('[data-step="-1"]').disabled = index === 0;
      find('[data-step="1"]').disabled = index === days.length-1;
      find('[data-stats-detail]').replaceChildren(
        make('b',fullDate(day.date) + ' · ' + metrics[metric] + ' ' + count(value(day,metric))),
        make('span','Без входа ' + count(day.guests) + ' · С входом ' + count(day.members) + ' · В игры ' + count(day.opens))
      );
    }
    function draw() {
      for (const button of all('[data-metric]')) {
        const key = button.dataset.metric;
        button.setAttribute('aria-pressed',String(metric === key));
        button.querySelector('b').textContent = count(days.reduce((n,d) => n + value(d,key),0));
      }
      const chart = find('[data-stats-chart]');
      find('[data-stats-heading]').textContent = metrics[metric] + ' по дням';
      find('[data-stats-period]').textContent = shortDate(days[0].date) + ' — ' + shortDate(days.at(-1).date)
        + ' · МСК · Сегодняшний день ещё идёт';
      chart.setAttribute('aria-label', metrics[metric] + ' по дням. Выберите дату стрелками.');
      chart.dataset.statsChart = period;
      const values = days.map(d => value(d,metric));
      const highest = Math.max(...values);
      const peakIndex = values.lastIndexOf(highest);
      const peak = find('[data-stats-peak]');
      peak.hidden = highest === 0;
      peak.textContent = 'Пик ' + count(highest) + ' · ' + shortDate(days[peakIndex].date);
      peak.title = 'Перейти к дню с максимальным значением';
      peak.onclick = () => select(peakIndex);
      chart.replaceChildren(...days.map((day, i) => {
        const n = value(day,metric);
        const button = make('button');
        button.type = 'button';
        button.dataset.date = day.date;
        button.title = fullDate(day.date) + ' · ' + metrics[metric] + ' ' + count(n);
        button.setAttribute('aria-label',button.title);
        const bar = make('i');
        bar.style.height = (100*n/Math.max(1,highest))+'%';
        if (!n) bar.className = 'st-zero';
        const label = make('span',period === 7 ? day.date.slice(8) : shortDate(day.date));
        if (period === 30 && ![0,7,14,21,29].includes(i)) label.hidden = true;
        button.append(make('b',count(n)),bar,label);
        button.onclick = () => select(i);
        button.onkeydown = e => {
          const next = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:days.length-1}[e.key];
          if (!Number.isInteger(next)) return;
          e.preventDefault();
          select(next,true);
        };
        return button;
      }));
      select(index);
    }
    function rank(expanded = false) {
      const total = games.reduce((sum,g)=>sum+g.opens,0);
      find('[data-stats-caption]').textContent = games.length
        ? 'Переходы за ' + period + ' дней и доля от общего числа' : 'За ' + period + ' дней переходов пока нет.';
      find('[data-stats-games]').replaceChildren(...games.slice(0,expanded ? games.length : 5).map(game => {
        const row = make('li');
        const rail = make('div');
        const bar = make('i');
        bar.style.width = (100*game.opens/Math.max(1,games[0].opens))+'%';
        rail.append(bar);
        row.append(make('span',game.title),make('b',count(game.opens)+' · '+share(game.opens,total)),rail);
        return row;
      }));
      const more = find('[data-stats-more]');
      more.hidden = games.length <= 5;
      more.setAttribute('aria-expanded',String(expanded));
      more.textContent = expanded ? 'Свернуть' : 'Все игры · ' + count(games.length);
    }
    function breakdown(list,rows,render) {
      list.replaceChildren(...rows.slice(0,5).map(render));
      const extra = list.nextElementSibling;
      extra.hidden = rows.length<=5;
      extra.querySelector('summary').textContent = 'Ещё тем · '+count(Math.max(0,rows.length-5));
      extra.open = false;
      extra.querySelector('ul').replaceChildren(...rows.slice(5).map(render));
    }
    function insights(data) {
      const box = find('[data-stats-insights]');
      box.hidden = true;
      const {steps,search} = data;
      if (!steps || !search) return;
      const stepList = find('[data-stats-steps]');
      const left = steps.reduce((n,row)=>n+row.left,0);
      const done = steps.reduce((n,row)=>n+row.done,0);
      find('[data-stats-solves]').textContent = done+left
        ? 'Решено '+count(done)+' · Без решения '+count(left) : 'Пока нет данных о шагах занятия.';
      stepList.replaceChildren(...steps.map(step=>{
        const row = make('li');
        const total = step.done+step.left;
        const bar = make('span');
        bar.className = 'st-outcome';
        bar.style.setProperty('--done',100*step.done/Math.max(1,total)+'%');
        row.append(make('b',step.title),bar,make('span','Решено '+count(step.done)+' · Без решения '+count(step.left)+' ('+share(step.left,total)+')'));
        return row;
      }));
      const total = search.miss + search.partial + search.found;
      find('[data-stats-requests]').textContent = total
        ? 'Всего '+count(total)+' · Пусто '+count(search.miss)+' · Частично '+count(search.partial) : 'Пока нет отправленных запросов.';
      const misses = find('[data-stats-misses]');
      misses.hidden = !total || search.topics.length>0;
      breakdown(find('[data-stats-topics]'),search.topics,topic=>{
        const row = make('li');
        row.append(make('b',topic.title),make('span','Пусто '+count(topic.miss)+' · Частично '+count(topic.partial)));
        return row;
      });
      box.hidden = false;
    }
    function reset() {
      ++generation;
      days = games = [];
      root.replaceChildren();
    }
    async function load() {
      const id = ++generation;
      if (!find('[data-stats-status]')) setup();
      const status = find('[data-stats-status]');
      const body = find('[data-stats-body]');
      days = games = [];
      all('[data-days]').forEach(b => b.setAttribute('aria-pressed',String(+b.dataset.days === period)));
      body.hidden = true;
      status.hidden = false;
      status.textContent = 'Загружаем статистику…';
      try {
        const data = await request({action:'stats.daily',days:period});
        if (generation !== id) return;
        if (data.tracking === false) {
          status.textContent = 'Сбор активности на сайте выключен.';
          return;
        }
        if (!Array.isArray(data.days) || !data.days.length || !data.days.every(validDay)
            || !Array.isArray(data.games) || !data.games.every(g => typeof g.title === 'string' && positive(g.opens))) {
          throw Error('Invalid statistics');
        }
        days = data.days;
        games = data.games;
        index = days.length-1;
        draw();
        rank();
        insights(data);
        body.hidden = false;
        status.hidden = true;
        status.textContent = '';
      } catch (error) {
        if (generation !== id) return;
        if ([401,403].includes(error.status)) return reset();
        status.textContent = error.code === 'stats_setup'
          ? 'Для графиков импортируйте studio-stats.sql в базу сайта. Данные появятся с момента подключения.'
          : 'Не удалось загрузить статистику. Нажмите «Обновить график», чтобы повторить.';
      }
    }
    return {load, reset, dirty:()=>false, busy:()=>false};
  };
})();
