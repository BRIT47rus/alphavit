(() => {
  const indicators = {
    accounts: ['Всего семей','Кабинеты на сайте','Всего кабинетов'],
    saved: ['Сохранения','Семьи с данными в облаке','Кабинеты с облачными сохранениями'],
    paid: ['С подпиской','Оплаченный доступ','Действующие платные подписки'],
    gifts: ['С подарком','Подарок уже действует','Действующие подарки'],
    expiring: ['Истекут за 7 дней','Платные подписки','Платные подписки, истекающие за 7 дней'],
  };
  const checks = {
    promos:['Промокоды','Откройте «Промокоды» и нажмите «Подключить промокоды».','Сначала подключите подарки.'],
    letters:['Личные письма','В карточке семьи выберите «Личное письмо», затем «Подключить личную почту».','Сначала подключите профили и почту.'],
    council:['Совет родителей','Импортируйте council.sql.','Укажите в council_moderator_ids номер действующего кабинета модератора.'],
    online:['Сейчас на сайте','Импортируйте studio.sql.','Для подсчёта визитов включите presence_enabled в настройках сайта.'],
    stats:['Аналитика','Импортируйте studio-stats.sql.','Сначала включите подсчёт в разделе «Сейчас на сайте».'],
    cloud:['Прогресс на сайте','Импортируйте family.sql.'],
    profiles:['Профили и почта','Импортируйте family-profile.sql.'],
    payments:['Привязка оплат','Проверьте таблицы сервиса оплаты и установку family.sql.'],
    gifts:['Подарки','Импортируйте studio-passes.sql.','Сначала подключите привязку оплат.'],
    content:['Материалы','Импортируйте studio.sql.'],
    tales:['Редактор сказок','Импортируйте studio-tales.sql.'],
  };
  const states = {ready:'Подключено',missing:'Нет таблиц',disabled:'Выключено',waiting:'Ожидает'};
  const integer = value => Number.isSafeInteger(value) && value>=0;
  const number = value => value === null ? '—' : value.toLocaleString('ru-RU');
  const rates = {
    converted:'Оплатили после регистрации',
    d1:'Вернулись на следующий день',
    d7:'Вернулись ровно через неделю',
  };
  const percent = new Intl.NumberFormat('ru-RU',{style:'percent',maximumFractionDigits:1});
  const moscow = new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'short'});
  const el = (tag,text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  function valid(data) {
    return integer(data?.asOf) && integer(data.accounts)
      && (data.converted==null || (integer(data.converted) && data.converted<=data.accounts))
      && (data.retention==null || ['d1','d7'].every(day=>{
        const row = data.retention[day];
        return integer(row?.families) && integer(row.returned) && row.returned<=row.families;
      }))
      && Object.keys(indicators).every(key=>integer(data[key]) || data[key]===null)
      && Array.isArray(data.registrations) && [7,30].every((days,i)=>{
        const p = data.registrations[i];
        return p?.days===days && integer(p.current) && integer(p.previous);
      }) && Object.keys(checks).every(key=>Object.hasOwn(states,data.modules?.[key]));
  }
  // CSV contains only fixed labels and validated counts, never raw server fields.
  function download(data) {
    const asOf = moscow.format(new Date(data.asOf*1000));
    const rows = Object.entries(indicators).map(([key,[,,label]])=>[label,data[key] ?? 'Нет данных',asOf]);
    for (const {days,current,previous} of data.registrations.slice(0,2)) {
      rows.push(['Регистрации за последние '+days+' суток',current,asOf],
        ['Регистрации за предыдущие '+days+' суток',previous,asOf]);
    }
    if (data.converted!=null) rows.push([rates.converted,data.converted,asOf]);
    for (const day of ['d1','d7']) {
      const row = data.retention?.[day];
      if (row?.families) rows.push(['Семьи в расчёте '+day.toUpperCase(),row.families,asOf],
        [rates[day],row.returned,asOf]);
    }
    rows.unshift(['Показатель','Число семей','Дата и время (МСК)']);
    const csv = '\uFEFF'+rows.map(row=>row.join(';')).join('\r\n')+'\r\n';
    const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'bukwosha-summary-'+data.asOf+'.csv';
    document.body.append(anchor);
    try { anchor.click(); } finally {
      anchor.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    }
  }

  (window.BukwoshaStudioPanels ||= {}).summary = (root, request) => {
    const find = selector => root.querySelector(selector);
    let generation = 0, current = null;
    function setup() {
      root.innerHTML = `
        <div class="st-title">
          <h2>Сводка по семьям</h2>
          <div class="st-row">
            <button type="button" data-summary-reload>Обновить</button>
            <button type="button" class="st-primary" data-summary-csv disabled>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>Скачать CSV
            </button>
          </div>
        </div>
        <p data-summary-status role="status"></p>
        <div data-summary-body hidden>
          <dl class="st-numbers" data-summary-totals></dl>
          <section class="st-panel sum-rates" hidden>
            <h3>Подписки и повторные визиты</h3>
            <dl data-summary-rates></dl>
            <details>
              <summary>Как считаем доли</summary>
              <p>Доля оплативших считается среди всех существующих кабинетов. Учитываем доступные подтверждённые оплаты, привязанные к кабинету и сделанные с момента регистрации. Истёкшие подписки учитываем, подарки пропускаем. Каждая семья входит один раз.</p>
              <p>Для повторных визитов берём новые семьи за последние 30 календарных дней, у которых учтён визит в день регистрации. Считаем посещения под тем же аккаунтом с любого устройства на следующий день (D1) и через неделю (D7). Учитываем только полностью прошедшие дни по Москве, поэтому число семей для D1 и D7 может различаться.</p>
              <p>Сбор начинается с подключения счётчика. Визиты с отключённой статистикой пропускаем.</p>
            </details>
          </section>
          <div class="sum-columns">
            <section class="st-panel"><h3>Новые семьи</h3>
              <p>Сравниваем число регистраций за два равных периода до момента обновления.</p>
              <div data-summary-growth></div>
              <details>
                <summary>Как читать сводку</summary>
                <p>Считаем только существующие кабинеты. Удалённые кабинеты не входят в расчёт за оба периода. Сохранением считаем запись о прогрессе на сайте.</p>
                <p>Учитываем только привязанные оплаты. Если их несколько, берём самый поздний срок. Подарок учитывается с начала его действия и только без активной оплаты.</p>
                <p>Прочерк означает, что для подсчёта пока нет таблицы. В CSV выгружаются только итоговые числа и время обновления.</p>
              </details>
            </section>
            <section class="st-panel">
              <h3>Подключение разделов</h3>
              <p>Проверяем наличие таблиц и настройки. Пробные платежи и отправка писем не выполняются.</p>
              <div class="sum-progress"><progress max="11" aria-label="Подключено разделов"></progress><b></b></div>
              <ul data-summary-attention></ul>
              <details><summary data-summary-ok></summary><ul data-summary-ready></ul></details>
            </section>
          </div>
        </div>`;
      find('[data-summary-reload]').onclick = load;
      find('[data-summary-csv]').onclick = () => {
        if (!current) return;
        const status = find('[data-summary-status]');
        try {
          download(current);
          status.textContent = 'Файл подготовлен. В нём только общие показатели.';
        } catch {
          status.textContent = 'Не получилось скачать CSV. Повторите попытку в другом браузере.';
        }
      };
    }
    function period({days,current,previous}) {
      const box = el('div','');
      box.dataset.summaryPeriod = days;
      const change = current-previous;
      const header = el('div','');
      header.className = 'st-row';
      const badge = el('b',!change ? 'Без изменений' : (change>0 ? '+' : '−') + number(Math.abs(change)));
      badge.className = change>0 ? 'sum-up' : change<0 ? 'sum-down' : '';
      header.append(el('h4',days+' суток'),badge);
      box.append(header);
      const scale = Math.max(1,current,previous);
      for (const [label,value] of [['Последние',current],['Предыдущие',previous]]) {
        const row = el('div','');
        row.className = 'sum-track';
        const rail = el('span','');
        const bar = el('i','');
        bar.style.width = 100*value/scale+'%';
        rail.append(bar);
        row.append(el('span',label),rail,el('b',number(value)));
        box.append(row);
      }
      return box;
    }
    function rate(key,data) {
      const box = el('div','');
      box.dataset.summaryRate = key;
      const {families,returned} = key==='converted'
        ? {families:data.accounts,returned:data.converted} : data.retention?.[key] || {};
      box.append(el('dt',rates[key]));
      if (returned==null || !families) {
        box.append(el('dd',returned==null ? 'Нет данных' : 'Собираем данные'));
      } else {
        const value = el('dd','');
        value.append(el('strong',percent.format(returned/families)),el('span',number(returned)+' из '+number(families)));
        const rail = el('span','');
        rail.className = 'sum-rail';
        const bar = el('i','');
        bar.style.width = 100*returned/families+'%';
        rail.append(bar);
        value.append(rail);
        box.append(value);
      }
      return box;
    }
    function show(data) {
      find('[data-summary-status]').textContent = 'Обновлено '+moscow.format(new Date(data.asOf*1000))+' МСК';
      find('[data-summary-totals]').replaceChildren(...Object.entries(indicators).map(([key,[title,hint]])=>{
        const box = el('div','');
        box.dataset.summaryMetric = key;
        box.append(el('dt',title),el('dd',number(data[key])),el('dd',hint));
        return box;
      }));
      find('[data-summary-growth]').replaceChildren(...data.registrations.slice(0,2).map(period));
      find('.sum-rates').hidden = !('converted' in data || 'retention' in data);
      find('[data-summary-rates]').replaceChildren(...Object.keys(rates).map(key=>rate(key,data)));
      const ready = [], attention = [];
      for (const [key,[title,missing,other]] of Object.entries(checks)) {
        const state = data.modules[key];
        const row = el('li','');
        row.dataset.summaryModule = key;
        row.append(el('b',title),el('span',states[state]));
        if (state==='ready') ready.push(row);
        else {
          row.append(el('p',state==='missing' ? missing : other || 'Проверьте настройки раздела.'));
          attention.push(row);
        }
      }
      const total = ready.length + attention.length;
      find('progress').max = total;
      find('progress').value = ready.length;
      find('.sum-progress b').textContent = ready.length+' из '+total;
      find('[data-summary-attention]').replaceChildren(...attention);
      find('[data-summary-ready]').replaceChildren(...ready);
      find('[data-summary-ok]').textContent = attention.length ? 'Подключённые разделы' : 'Все разделы подключены';
      find('[data-summary-ok]').parentElement.hidden = !ready.length;
      find('[data-summary-body]').hidden = false;
      find('[data-summary-csv]').disabled = false;
    }
    function reset() {
      ++generation;
      current = null;
      root.replaceChildren();
    }
    async function load() {
      const id = ++generation;
      current = null;
      if (!find('[data-summary-reload]')) setup();
      find('[data-summary-reload]').disabled = find('[data-summary-csv]').disabled = true;
      find('[data-summary-body]').hidden = true;
      find('[data-summary-status]').textContent = 'Собираем сводку…';
      try {
        const data = await request({action:'summary.load'});
        if (id !== generation) return;
        if (!valid(data)) throw Error('Invalid summary');
        show(data);
        current = data;
      } catch (error) {
        if (id !== generation) return;
        if ([401,403].includes(error?.status)) return reset();
        find('[data-summary-status]').textContent = 'Не удалось загрузить сводку. Нажмите «Обновить», чтобы попробовать ещё раз.';
      } finally {
        if (id === generation) find('[data-summary-reload]').disabled = false;
      }
    }
    return {load,reset,dirty:()=>false,busy:()=>false};
  };
})();
