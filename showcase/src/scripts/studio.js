// No analytics, shared account widgets, persistent drafts or third-party scripts here.
(() => {
  const $ = id => document.getElementById(id);
  const text = (id, value) => { $(id).textContent = value; };
  const visible = (id, show) => { $(id).hidden = !show; };
  const make = (tag, content = '') => {
    const el = document.createElement(tag);
    el.textContent = content;
    return el;
  };
  const slots = {
    home:'Главная', parents:'Родителям', council:'Совет родителей',
    reading:'Совет о слогах', letters:'Совет о буквах', attention:'Совет о внимании',
  };
  const areas = {
    ...slots, games:'Игры', tales:'Сказки', print:'Печать', plan:'План на неделю', report:'Отчёт',
    tracker:'Трекер букв', garden:'Сад слов', daily:'Задание дня', tools:'Инструменты', cat:'Комната кота', other:'Другой раздел',
  };
  const activities = {
    view:'Просмотр страницы', play:'Игра', read:'Чтение', print:'Печать',
    plan:'Работа с планом', progress:'Отметка занятия', save:'Сохранение',
  };
  const failures = {
    limit:'Достигнут лимит материалов. Освободите место в этом разделе.',
    slot:'Этот совет уже редактируется. Обновите список и откройте существующий материал.',
    conflict:'Материал изменился в другой вкладке. Ваши правки остались в форме. Скопируйте их перед обновлением списка.',
    invalid:'Проверьте текст, адрес и подпись кнопки.',
    unavailable:'Сервис временно недоступен. Проверьте подключение и настройку таблиц администратора.',
  };
  const seeds = JSON.parse($('studio-seeds')?.textContent || '[]');
  let token, tab = 'overview', timer, generation = 0;
  let stats, entries = [], current, initial, busy = false, conflict = false;
  let area = 'all';
  const fields = ['slot','title','body','href','cta'];
  const normal = value => String(value || '').replace(/\r\n?/g, '\n').trim();
  const payload = data => Object.fromEntries(fields.map(key => [key, normal(data[key])]));
  const read = () => Object.fromEntries(fields.map(key => [key, normal($(key).value)]));
  const equal = (a,b) => fields.every(key => a[key] === b[key]);
  const modules = ['summary','stats','passes','promos','tales','notices','theatre'];
  let targetId = 0;
  const sections = ['overview','content',...modules];
  const panels = {};
  const modified = () => panels[tab]?.dirty() || (current && !equal(read(), initial));
  const writing = () => busy || panels[tab]?.busy();
  const leave = () => !writing() && (!modified() || confirm('Уйти без сохранения изменений в форме?'));

  async function panelRequest(body) {
    const id = generation;
    if (!token || !String(body.action).startsWith(tab+'.')) throw Error('Inactive panel');
    try {
      const data = await request(body);
      if (id !== generation) throw Error('Inactive panel');
      return data;
    } catch (error) {
      if (id === generation) deny(error);
      throw error;
    }
  }
  const date = seconds => new Date(seconds * 1000).toLocaleString('ru-RU', {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const count = num => typeof num === 'number' ? num.toLocaleString('ru-RU') : '—';

  async function request(body) {
    const res = await fetch(body ? '/auth/studio.php' : '/auth/status.php', {
      cache:'no-store', credentials:'same-origin', signal:window.AbortSignal?.timeout?.(15000),
      ...(body ? {method:'POST', headers:{'Content-Type':'application/json','X-Bukwosha-CSRF':token}, body:JSON.stringify(body)} : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error('Studio request'),{status:res.status,code:data.error});
    return data;
  }

  function lock(message, login = false) {
    ++generation;
    clearTimeout(timer);
    token = stats = null;
    targetId = 0;
    for (const key of modules) {
      panels[key]?.reset();
      visible(key, false);
      $('to-'+key).setAttribute('aria-pressed','false');
    }
    entries = [];
    saving(false);
    resetView();
    tab = 'overview';
    visible('overview', true);
    visible('content', false);
    visible('numbers', false);
    visible('moderation', false);
    visible('workspace', false);
    $('to-overview').setAttribute('aria-pressed','true');
    $('to-content').setAttribute('aria-pressed','false');
    $('search').value = '';
    $('scope').value = $('filter').value = 'all';
    area = 'all';
    text('areas','');
    text('updated','Загружаем данные…');
    $('editor').reset();
    for (const id of ['live-rows','entries','live-total','guest-count','member-count','accounts','today','pending',
      'preview-title','preview-body','preview-link','edit-status','result','write-error']) text(id, '');
    $('preview-link').removeAttribute('href');
    visible('desk', false);
    visible('gate', true);
    visible('login', login);
    visible('retry', true);
    text('gate-text', message);
  }
  function deny(error) {
    if (![401,403].includes(error?.status) && !['forbidden','unauthorized','csrf'].includes(error?.code)) return false;
    lock('Доступ закрыт. Войдите в кабинет администратора заново.', true);
    return true;
  }
  function notice(message = '') {
    visible('notice', !!message);
    text('error', message);
  }
  async function access() {
    const id = ++generation;
    try {
      const session = await request();
      if (id !== generation) return;
      if (!session.authenticated) return lock('Войдите через Яндекс ID и откройте управление из семейного кабинета.', true);
      if (session.admin !== true || !session.csrf) return lock('У этого аккаунта нет прав администратора.');
      token = session.csrf;
      visible('gate', false);
      visible('desk', true);
      load();
    } catch {
      if (id === generation) lock('Не удалось проверить доступ. Попробуйте ещё раз.');
    }
  }
  function showAreas(users) {
    const group = $('areas');
    const focused = group.contains(document.activeElement) && document.activeElement.dataset.area;
    const totals = new Map();
    for (const user of users) totals.set(user.area, (totals.get(user.area) || 0) + 1);
    group.hidden = stats.online.length < 2 || !users.length;
    if (group.hidden || !totals.has(area)) area = 'all';
    const list = group.hidden ? [] : [['all',users.length], ...[...totals].sort((a,b) => b[1]-a[1])];
    group.replaceChildren(...list.map(([key,n]) => {
      const button = make('button',key === 'all' ? 'Все разделы' : areas[key]);
      button.type = 'button';
      button.dataset.area = key;
      button.setAttribute('aria-pressed',String(key === area));
      button.setAttribute('aria-controls','live-table');
      button.append(make('b',count(n)));
      button.onclick = () => { area = key; showOnline(); };
      return button;
    }));
    if (focused) ([...group.children].find(b => b.dataset.area === focused) || group.firstChild || $('filter')).focus();
  }
  function showOnline() {
    const mode = $('filter').value;
    const users = stats.tracking === false ? [] : stats.online.slice(0,100)
      .filter(user => mode === 'all' || user.member === (mode === 'members'));
    showAreas(users);
    const online = users.filter(user => area === 'all' || user.area === area);
    const rows = online.map(user => {
      const row = make('tr');
      const lookup = user.member && Number.isSafeInteger(user.familyId) && user.familyId > 0;
      const label = make(lookup ? 'button' : 'b', user.label);
      if (lookup) {
        label.type = 'button';
        label.title = 'Открыть карточку семьи';
        label.onclick = () => navigate('passes',user.familyId);
      }
      if (user.member) label.className = 'st-member';
      const first = make('td');
      first.append(label);
      row.append(first);
      for (const [heading, value] of [
        ['Раздел',areas[user.area] || areas.other], ['Действие',activities[user.activity] || activities.view],
        ['Сигнал',user.ago < 5 ? 'только что' : user.ago+' сек. назад'],
      ]) {
        const td = make('td', value);
        td.dataset.heading = heading;
        row.append(td);
      }
      return row;
    });
    $('live-rows').replaceChildren(...rows);
    visible('live-table', !!rows.length);
    visible('empty', !rows.length && stats.tracking !== false);
    text('empty', stats.total ? 'В этой группе пока никого нет.' : 'За последние 90 секунд активных посетителей нет.');
  }
  function overview(data) {
    if (!Array.isArray(data.online)) throw Error('Invalid overview');
    stats = data;
    const enabled = data.tracking !== false;
    visible('numbers', true);
    text('live-total', enabled ? count(data.total) : '—');
    text('guest-count', enabled ? count(data.guests) : '—');
    text('member-count', enabled ? count(data.members) : '—');
    text('accounts', count(data.accounts));
    text('today', 'Сегодня +'+count(data.registeredToday)+' (МСК)');
    text('updated','Обновлено в '+new Date().toLocaleTimeString('ru-RU'));
    visible('moderation',data.moderator === true && data.pending !== null);
    text('pending',data.pending ? count(data.pending) : '');
    visible('filter-label',enabled);
    text('live-note', enabled
      ? 'Автообновление каждые 30 секунд. Для гостей используется временная метка браузера, для семей — номер кабинета.'
        + (data.total > Math.min(data.online.length,100) ? ' Разбивка и таблица учитывают только последние '+Math.min(data.online.length,100)+' посещений.' : '')
      : 'Отображение посетителей отключено в настройках сервера.');
    showOnline();
  }
  function schedule() {
    clearTimeout(timer);
    if (token && tab === 'overview' && !document.hidden) timer = setTimeout(load, 30000);
  }
  async function load() {
    if (!token || busy) return;
    clearTimeout(timer);
    const id = ++generation;
    const live = tab === 'overview';
    if (modules.includes(tab)) {
      $('refresh').disabled = false;
      notice();
      try {
        panels[tab] ||= window.BukwoshaStudioPanels[tab]($(tab), panelRequest);
        await panels[tab].load(targetId);
      } catch (error) {
        if (id === generation && !deny(error)) notice(failures.unavailable);
      }
      return;
    }
    $('reload').disabled = $('refresh').disabled = true;
    if (!live) {
      visible('workspace', false);
      $('new-card').disabled = true;
      text('result','Загружаем материалы…');
    }
    try {
      const data = await request({action:live ? 'overview' : 'list'});
      if (id !== generation) return;
      if (live) overview(data);
      else {
        if (!Array.isArray(data.items)) throw Error('Invalid list');
        entries = data.items;
        resetView();
        renderList();
        visible('workspace', true);
        $('new-card').disabled = false;
      }
      notice();
    } catch (error) {
      if (id !== generation || deny(error)) return;
      if (!live) text('result','');
      if (live && !stats) text('updated','Нет данных');
      notice(failures[error.code] || failures.unavailable);
    } finally {
      if (id === generation) {
        $('reload').disabled = $('refresh').disabled = false;
        schedule();
      }
    }
  }
  function navigate(next, family = 0) {
    if ((tab === next && targetId === family) || !leave()) return;
    panels[tab]?.reset();
    resetView();
    tab = next;
    targetId = family;
    for (const section of sections) {
      $('to-'+section).setAttribute('aria-pressed',String(section === tab));
      visible(section, section === tab);
    }
    notice();
    load();
    if (family) {
      $('to-'+next).focus({preventScroll:true});
      $('to-'+next).closest('nav').scrollIntoView?.({block:'start'});
    }
  }

  // The three editorial originals are injected by the build, never by an untrusted editor.
  const seed = slot => seeds.find(entry => entry.slot === slot);
  const keyOf = item => item.id ? String(item.id) : 'seed-'+item.draft.slot;
  const stateOf = item => !item.id ? 'Исходный совет' : !item.live ? 'Черновик'
    : equal(item.draft,item.live) ? 'Опубликован' : 'На сайте и есть черновик';
  function renderList() {
    const query = normal($('search').value).toLowerCase();
    const scope = $('scope').value;
    const originals = seeds.filter(s => !entries.some(item => item.draft.slot === s.slot))
      .map(draft => ({id:0,revision:0,draft,live:null}));
    const rows = [];
    for (const item of [...entries,...originals]) {
      const draft = item.draft;
      if (scope === 'draft' && (!item.id || (item.live && equal(item.live,draft)))) continue;
      if (scope === 'live' && !item.live) continue;
      if (scope === 'seeds' && !seed(draft.slot)) continue;
      if (![slots[draft.slot],draft.title,draft.body,item.live?.title,item.live?.body].join(' ').toLowerCase().includes(query)) continue;
      const button = make('button');
      button.type = 'button';
      button.dataset.key = keyOf(item);
      button.setAttribute('aria-pressed',String(!!current && keyOf(current) === keyOf(item)));
      if (item.live) button.className = 'st-live';
      button.append(make('small',slots[draft.slot]),make('span',draft.title),make('b',stateOf(item)));
      button.onclick = () => { if (leave()) edit(item); };
      rows.push(button);
    }
    $('entries').replaceChildren(...(rows.length ? rows : [make('p',query ? 'Совпадений нет.' : 'Здесь пока нет материалов.')]));
  }
  function resetView() {
    current = initial = null;
    conflict = false;
    $('workspace').removeAttribute('data-edit');
    visible('editor', false);
    visible('choose', true);
    text('result','');
    text('write-error','');
    notice();
  }
  function fill(data) {
    for (const key of fields) $(key).value = data[key];
    update();
  }
  function edit(item, focus = true) {
    resetView();
    current = item;
    initial = payload(item.draft);
    const fixed = seed(initial.slot);
    $('workspace').setAttribute('data-edit','');
    visible('editor', true);
    visible('choose', false);
    text('editor-title',fixed ? slots[fixed.slot] : item.id ? 'Редактирование карточки' : 'Новая карточка');
    text('edit-status', item.id ? stateOf(item)+' · '+date(item.updatedAt)
      : fixed ? 'Этот текст уже виден в теме. Публикация заменит его, снятие вернёт исходный совет.'
        : 'После сохранения карточку можно будет опубликовать.');
    $('slot').querySelector('[data-fixed]')?.remove();
    if (fixed) {
      const opt = make('option',slots[fixed.slot]);
      opt.value = fixed.slot;
      opt.dataset.fixed = '';
      $('slot').append(opt);
    }
    $('slot').disabled = !!fixed;
    fill(initial);
    renderList();
    if (focus) $('editor-title').focus();
  }
  const pathAllowed = value => /^\/(?:[a-z0-9-]+\/)+(?:#[a-z0-9-]+)?$/.test(value)
    && !/^\/(?:auth|payment|upravlenie|admin|account|api|js|css|img|fonts|audio|assets|cgi-bin|backend)\//.test(value)
    && value.length <= 160;
  function problem(draft) {
    for (const key of ['title','body','href','cta']) {
      const raw = draft[key];
      if (/[<>\p{Cc}]/u.test(key === 'body' ? raw.replace(/[\n\t]/g,'') : raw)) return [key,'Используйте простой текст без разметки и служебных символов.'];
    }
    const length = key => [...draft[key]].length;
    if (length('title') < 3 || length('title') > 110) return ['title','Для заголовка нужно от 3 до 110 знаков.'];
    if (length('body') < 5 || length('body') > 1500) return ['body','Для текста нужно от 5 до 1500 знаков.'];
    if (draft.href || draft.cta) {
      if (!pathAllowed(draft.href)) return ['href','Выберите страницу сайта или укажите путь до 160 знаков с косой чертой в конце.'];
      if (length('cta') < 2 || length('cta') > 55) return ['cta','Для подписи кнопки нужно от 2 до 55 знаков.'];
    }
  }
  function update() {
    const draft = read();
    for (const key of fields) $(key).removeAttribute('aria-invalid');
    text('invalid','');
    text('body-hint',[...draft.body].length+' из 1500 знаков · минимум 5');
    text('preview-title',draft.title || 'Здесь появится заголовок');
    text('preview-body',draft.body || 'Здесь появится текст карточки.');
    const link = $('preview-link');
    link.hidden = !draft.cta || !pathAllowed(draft.href);
    link.removeAttribute('href');
    if (!link.hidden) {
      link.href = draft.href;
      link.textContent = draft.cta+' ↗';
    }
    const live = current.live;
    const original = seed(draft.slot);
    const needsSave = !current.id || modified();
    const published = !!live && equal(initial,live);
    $('save').disabled = conflict || !needsSave;
    $('publish').disabled = conflict || needsSave || published;
    $('unpublish').disabled = $('delete').disabled = conflict || modified();
    visible('unpublish',!!live);
    visible('delete',!!current.id && !live);
    visible('restore-live',!!(live || original) && !equal(draft,live || original));
    text('restore-live', live ? 'Вернуть опубликованное' : 'Вернуть исходный совет');
    text('publish-hint',needsSave ? 'Сначала сохраните черновик. До публикации посетители не увидят правки.'
      : published ? 'Посетители уже видят эту версию.' : live ? 'Пока на сайте предыдущая версия.' : 'Черновик доступен только администраторам.');
  }

  function saving(value) {
    busy = value;
    for (const id of ['fields','back','to-overview','new-card','scope','search']) $(id).disabled = value;
    $('editor').setAttribute('aria-busy', String(value));
    for (const button of $('entries').children) button.disabled = value;
  }
  const messages = {
    save:'Черновик сохранён. Видимая версия сайта не изменилась.',
    publish:'Материал опубликован.', unpublish:'Публикация снята. Черновик сохранён.',
    delete:'Черновик удалён.',
  };
  async function write(action) {
    if (busy || !current || !token || conflict || $(action).disabled || $(action).hidden) return;
    const data = {action,id:current.id,revision:current.revision};
    if (action === 'save') {
      data.draft = read();
      const issue = problem(data.draft);
      if (issue) {
        const [key,message] = issue;
        text('invalid',message);
        $(key).setAttribute('aria-invalid','true');
        $(key).focus();
        return;
      }
    } else {
      const item = action === 'unpublish' ? current.live : initial;
      const prompt = {
        publish:'Показать «'+item.title+'» всем посетителям? Раздел «'+slots[item.slot]+'».',
        unpublish:'Снять «'+item.title+'» с публикации? '+(seed(item.slot) ? 'Вернётся исходный совет.' : 'Черновик останется.'),
        delete:'Удалить черновик «'+item.title+'»? Отменить удаление нельзя.',
      };
      if (!confirm(prompt[action])) return;
    }
    const id = ++generation;
    saving(true);
    text('result','');
    text('write-error','');
    notice();
    try {
      const result = await request(data);
      if (id !== generation) return;
      if (!Array.isArray(result.items)) throw Error('Invalid list');
      const next = result.items.find(i => i.id === (result.changedId || data.id))
        || (!data.id && result.items.find(i => equal(i.draft,data.draft) && !entries.some(existing => existing.id === i.id)));
      if (action !== 'delete' && !next) throw Error('Missing saved item');
      entries = result.items;
      $('search').value = '';
      $('scope').value = 'all';
      if (action === 'delete') {
        resetView();
        renderList();
      } else edit(next,false);
      text('result',messages[action]);
      $('result').scrollIntoView?.({block:'nearest'});
    } catch (error) {
      if (id !== generation || deny(error)) return;
      // A lost response can mean the server committed. Never blindly retry a write.
      conflict = ['slot','conflict'].includes(error.code) || !error.status || error.status >= 500;
      update();
      if (conflict) {
        notice(failures[error.code] || 'Не удалось подтвердить запись. Скопируйте ваши правки и обновите список для проверки.');
        $('notice').scrollIntoView?.({block:'nearest'});
      } else text('write-error',failures[error.code] || failures.invalid);
    } finally {
      if (id === generation) saving(false);
    }
  }

  $('filter').onchange = showOnline;
  for (const key of sections) $('to-'+key).onclick = () => navigate(key);
  for (const [event, destination] of [['studio:letter','notices'],['studio:promo','promos']]) {
    $('passes').addEventListener(event, e => {
      const id = e.detail?.id;
      if (token && tab === 'passes' && Number.isSafeInteger(id) && id > 0) navigate(destination,id);
    });
  }
  $('retry').onclick = () => location.reload();
  $('refresh').onclick = () => { if (leave()) { resetView(); load(); } };
  $('reload').onclick = () => load();
  $('search').oninput = $('scope').onchange = renderList;
  $('new-card').onclick = () => {
    if (leave()) edit({id:0,revision:0,draft:{slot:'home',title:'',body:'',href:'',cta:''},live:null});
  };
  $('back').onclick = () => {
    if (leave()) {
      resetView();
      renderList();
      $('search').focus();
    }
  };
  $('fields').oninput = () => {
    if (!current || busy) return;
    text('result','');
    text('write-error','');
    update();
  };
  $('editor').onsubmit = event => { event.preventDefault(); write('save'); };
  for (const key of ['publish','unpublish','delete']) $(key).onclick = () => write(key);
  $('restore-live').onclick = () => {
    if (leave()) {
      fill(current.live || seed(current.draft.slot));
      text('result','Текст возвращён в форму. Для изменения черновика сохраните его.');
      $('title').focus();
    }
  };
  function recheck() {
    lock('Проверяем доступ…');
    visible('retry',false);
    access();
  }
  document.addEventListener('visibilitychange', async () => {
    clearTimeout(timer);
    if (document.hidden || !token) return;
    if (tab === 'overview') return load();
    const id = generation;
    try {
      const session = await request();
      if (id === generation && (!session.authenticated || session.admin !== true || token !== session.csrf)) recheck();
    } catch (error) {
      if (id === generation) deny(error);
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === 'bukwosha_account_changed') recheck();
  });
  window.addEventListener('beforeunload', event => {
    if (modified() || writing()) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  window.addEventListener('pagehide', () => lock('Проверьте доступ заново.'));
  window.addEventListener('pageshow', event => { if (event.persisted) recheck(); });
  access();
})();
