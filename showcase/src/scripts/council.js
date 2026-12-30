// Static editor suggestions are usable even without JavaScript or the discussion API.
document.addEventListener('DOMContentLoaded', () => {
  const root = document.querySelector('[data-council]');
  if (!root) return;
  const $ = sel => root.querySelector(sel);
  const api = window.BukwoshaAccount;
  const topics = {reading:'Слоги',letters:'Буквы',attention:'Внимание'};
  const seeds = [...root.querySelectorAll('[data-seed]')];
  const titles = new Map(seeds.map(el => [el.dataset.seed, el.querySelector('h2')]));
  const status = $('[data-status]'), stream = $('[data-threads]'), special = $('[data-special]');
  const dialog = $('dialog'), form = $('[data-composer]'), input = $('textarea'), subject = $('select');
  const empty = () => ({posts:[], saved:[], helped:[], unread:[], mine:[], counts:{}, queue:[]});
  let state = empty(), signed = false, available = false, busy = false, topic = 'reading', view = '', parent = null;
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const button = (text, action, id, cls) => {
    const b = node('button', text, cls);
    b.type = 'button';
    b.dataset.action = action;
    if (id) b.dataset.id = id;
    return b;
  };
  const find = id => state.posts.find(p => p.id === id);
  const title = id => titles.get(id)?.textContent || find(id)?.text || 'Вопрос родителя';
  const canWrite = () => available && signed && state.posting;
  const isPost = id => /^p[1-9]\d*$/.test(id);
  const messages = {
    contact: 'Уберите ссылки и контактные данные. Оставьте только описание занятия.',
    text: 'Нужно от 10 до 500 знаков обычного текста.',
    duplicate: 'Такое сообщение уже отправлено. Проверьте раздел «Мои обсуждения».',
    rate: 'Сделайте паузу. Можно отправить до пяти сообщений в час с интервалом 30 секунд.',
    missing: 'Сообщение больше недоступно. Обновите страницу.',
    conflict: 'Запись уже изменилась. Обновите страницу.',
    posting_closed: 'Приём новых сообщений пока закрыт. Можно читать и сохранять советы.',
    forbidden: 'Действие недоступно для этого аккаунта.',
    unauthorized: 'Срок входа истёк. Войдите в семейный кабинет заново.',
    csrf: 'Аккаунт изменился. Обновите страницу перед повторной отправкой.',
  };

  function actions(id, question) {
    const row = node('div', '', 'council-buttons');
    const helped = state.helped.includes(id), saved = state.saved.includes(id);
    const count = Number(state.counts[id]) || 0;
    if (signed && available) {
      const pin = button(saved ? 'Сохранено ✓' : 'Сохранить совет', 'save', id, 'council-primary');
      const vote = button('Нам помогло' + (helped ? ' ✓' : '') + (count ? ' · ' + count : ''), 'help', id);
      pin.setAttribute('aria-pressed', String(saved));
      vote.setAttribute('aria-pressed', String(helped));
      row.append(pin, vote);
      if (question && canWrite()) row.append(button('Ответить', 'answer', id));
    } else if (count) row.append(node('span', 'Нам помогло · ' + count, 'council-note'));
    return row;
  }

  function discussion(el, id) {
    const box = node('div', '', 'council-additions ym-hide-content');
    const controls = actions(id, true);
    if (controls.childElementCount) box.append(controls);
    const replies = state.posts.filter(p => p.parent === id);
    if (replies.length) box.append(node('h3', 'Ответы родителей'));
    for (const reply of replies) {
      const row = node('div', '', 'council-item');
      row.dataset.post = reply.id;
      row.append(node('h4', reply.own ? 'Ваш ответ' : 'Ответ родителя'),
        node('p', reply.text, 'council-post'));
      const buttons = actions(reply.id, false);
      if (buttons.childElementCount) row.append(buttons);
      box.append(row);
    }
    el.dataset.post = id;
    el.append(box);
  }

  function overview() {
    // All text from other accounts is rendered as text, including the review queue.
    const review = view === 'moderate', saved = view === 'saved';
    special.replaceChildren(node('h2', review ? 'Проверка сообщений' : saved ? 'Мои советы' : 'Мои обсуждения'));
    const entries = review ? state.queue : saved ? state.saved.map(id => find(id) || {id, topic:id}) :
      [...state.posts.filter(p => state.unread.includes(p.id)), ...state.mine,
       ...state.posts.filter(p => p.own && !state.unread.includes(p.id))];
    if (!entries.length) special.append(node('p', review ? 'Новых сообщений на проверке нет.' :
      saved ? 'Выберите тему и нажмите «Сохранить совет» под понравившейся идеей.' :
      'Здесь появятся ваши вопросы, ответы и новые отклики других родителей.'));
    if (review && entries.length) special.append(node('p', 'Публикуйте только советы по занятиям. Отклоняйте рекламу, оскорбления, контакты и личные данные детей и взрослых.'));
    for (const post of entries) {
      const row = node('div', '', 'council-item');
      const unread = state.unread.includes(post.id);
      const pending = post.status === 'pending', rejected = post.status === 'rejected';
      const label = pending ? 'На проверке' : rejected ? 'Отклонено' : unread ? 'Новый ответ' :
        post.own ? 'Опубликовано' : 'Совет';
      row.append(node('div', topics[post.topic] + ' · ' + label, 'council-label'));
      if (post.parent) row.append(node('h3', title(post.parent)));
      row.append(node('p', post.text || title(post.id), 'council-post'));
      const buttons = node('div', '', 'council-buttons');
      if (review) {
        buttons.append(button('Опубликовать', 'approved', post.id, 'council-primary'),
          button('Отклонить', 'rejected', post.id, 'council-reject'));
      } else if (!pending && !rejected) {
        buttons.append(button('К обсуждению →', 'open', post.id));
        if (saved) buttons.append(button('Убрать из советов', 'save', post.id));
      }
      if (buttons.childElementCount) row.append(buttons);
      special.append(row);
    }
    special.append(button('К темам', 'back'));
  }

  function render() {
    $('[data-entry]').hidden = signed || !available;
    $('[data-invitation]').textContent = state.posting
      ? 'Войдите, чтобы задать вопрос, ответить другим родителям или сохранить совет.'
      : 'Войдите, чтобы сохранить совет или отметить, что вам помогло.';
    $('[data-outage]').hidden = available || busy;
    $('#ask').hidden = !state.posting;
    $('#saved').hidden = $('#notifications').hidden = !signed;
    $('#moderate').hidden = !state.moderator;
    $('[data-tools]').hidden = !available || (!signed && !state.posting);
    $('[data-saved-count]').textContent = state.saved.length || '';
    $('[data-unread-count]').textContent = state.unread.length ? '· новых ' + state.unread.length : '';
    $('[data-queue-count]').textContent = state.queue.length || '';
    for (const id of ['saved','notifications','moderate']) $('#'+id).setAttribute('aria-pressed', String(view === id));
    special.hidden = !view;
    if (view) overview();
    else special.replaceChildren();
    stream.replaceChildren();
    for (const el of seeds) {
      const id = el.dataset.seed;
      $('#'+id).setAttribute('aria-pressed', String(id === topic && !view));
      el.hidden = !!view || id !== topic;
      el.querySelector('.council-additions')?.remove();
      if (!el.hidden) discussion(el, id);
    }
    if (view || !available) return;
    if (!state.posting) stream.append(node('p', messages.posting_closed, 'council-panel'));
    const questions = state.posts.filter(p => !p.parent && p.topic === topic);
    for (const question of questions) {
      const el = node('article', '', 'council-panel');
      el.append(node('div', question.own ? 'Ваш вопрос' : 'Вопрос родителя', 'council-label'),
        node('h2', question.text, 'council-post'));
      discussion(el, question.id);
      stream.append(el);
    }
  }

  function compose(id) {
    if (!canWrite() || busy || dialog.open) return;
    parent = id;
    $('#composer-title').textContent = id ? 'Поделиться опытом' : 'Задать вопрос';
    $('[data-subject]').hidden = !!id;
    $('[data-context]').hidden = !id;
    $('[data-context]').textContent = id ? title(id) : '';
    $('[data-field-title]').textContent = id ? 'Ваш ответ' : 'Ваш вопрос';
    subject.value = topic;
    input.value = '';
    $('[data-error]').textContent = '';
    $('#council-length').textContent = 'От 10 до 500 знаков';
    dialog.showModal();
    input.focus();
  }

  function go(id) {
    status.textContent = '';
    view = '';
    if (titles.has(id)) topic = id;
    else if (signed && available && (id === 'saved' || id === 'notifications' || (id === 'moderate' && state.moderator))) view = id;
    render();
    if (['ask','saved','notifications'].includes(id) && available && !signed) {
      $('[data-entry]').scrollIntoView?.({block:'center'});
      $('[data-entry] a').focus({preventScroll:true});
    } else if (id === 'ask') {
      if (canWrite()) compose(null);
      else if (available) status.textContent = messages.posting_closed;
    }
  }

  function update(data) {
    if (!Array.isArray(data?.posts)) throw Error('Council unavailable');
    state = {...empty(), ...data};
    available = true;
  }
  async function load() {
    if (busy) return;
    busy = true;
    $('[data-retry]').disabled = true;
    try {
      signed = !!(await api?.signedIn?.());
      if (signed) update(await api.council({action:'load'}));
      else {
        const response = await fetch('/auth/council.php', {cache:'no-store', credentials:'omit', signal:window.AbortSignal?.timeout?.(12000)});
        if (!response.ok) throw Error('Council unavailable');
        update(await response.json());
      }
    } catch {
      available = false;
      state = empty();
    } finally {
      busy = false;
      $('[data-retry]').disabled = false;
    }
    go(location.hash.slice(1));
    if (view) special.scrollIntoView?.({block:'nearest'});
  }

  async function send(body, target, success) {
    if (busy || !signed || !available) return;
    busy = true;
    target.disabled = true;
    status.textContent = '';
    $('[data-error]').textContent = '';
    let ok = false;
    try {
      update(await api.council(body));
      ok = true;
    } catch (error) {
      const reason = messages[error.code] || 'Не удалось подтвердить действие. Проверьте связь и попробуйте ещё раз.';
      const feedback = dialog.open ? $('[data-error]') : status;
      feedback.textContent = reason;
      feedback.scrollIntoView?.({block:'nearest'});
      if (['unauthorized','csrf','forbidden'].includes(error.code)) {
        signed = false;
        view = '';
        state = empty();
        if (dialog.open) dialog.close();
        status.textContent = reason;
        render();
      }
    } finally {
      target.disabled = false;
      busy = false;
    }
    if (ok) {
      if (body.action === 'save' && body.value) document.dispatchEvent(new Event('council:saved'));
      render();
      success?.();
    }
  }

  function openPost(id) {
    const post = find(id);
    const key = post?.topic || id;
    if (!titles.has(key)) return;
    history.replaceState(null, '', '#' + key);
    go(key);
    const item = [...root.querySelectorAll('[data-post]')].find(el => el.dataset.post === id);
    if (item) {
      item.tabIndex = -1;
      item.focus({preventScroll:true});
      item.scrollIntoView?.({block:'start'});
    }
  }

  root.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b || (busy && !titles.has(b.id))) return;
    if (b.id && (titles.has(b.id) || ['notifications','saved','ask','moderate'].includes(b.id))) {
      // Do not reopen an editor if the user reloads after submitting a question.
      history.replaceState(null, '', '#' + (b.id === 'ask' ? topic : b.id));
      go(b.id);
      return;
    }
    const {action, id} = b.dataset;
    if (action === 'back') {
      history.replaceState(null, '', '#' + topic);
      go(topic);
      $('#'+topic).focus();
    } else if (action === 'answer') compose(id);
    else if (action === 'open') {
      if (state.unread.includes(id)) send({action:'read', id}, b, () => openPost(id));
      else openPost(id);
    } else if (action === 'save' || action === 'help') {
      const value = !(action === 'save' ? state.saved : state.helped).includes(id);
      send({action,id,value}, b, () => {
        const next = [...root.querySelectorAll('[data-action]')].find(el => el.dataset.action === action && el.dataset.id === id);
        (next || $('#saved')).focus({preventScroll:true});
      });
    } else if (action === 'approved' || action === 'rejected') {
      if (!state.moderator || !isPost(id)) return;
      if (window.confirm(action === 'approved' ? 'Показать сообщение всем читателям?' : 'Отклонить это сообщение?')) {
        send({action:'moderate', id, status:action}, b, () => {
          status.textContent = action === 'approved' ? 'Сообщение опубликовано.' : 'Сообщение отклонено.';
        });
      }
    }
  });
  input.addEventListener('input', () => {
    $('#council-length').textContent = [...input.value.trim()].length + ' из 500 знаков · минимум 10';
  });
  $('[data-close]').onclick = () => { if (!busy) dialog.close(); };
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => {
    input.value = '';
    if (location.hash === '#ask') history.replaceState(null, '', '#' + topic);
  });
  form.onsubmit = event => {
    event.preventDefault();
    if (!canWrite() || busy) return;
    const text = input.value.trim();
    if ([...text].length < 10 || text.length > 500) {
      $('[data-error]').textContent = messages.text;
      input.focus();
      return;
    }
    const data = parent ? {action:'answer',parent,text} : {action:'question',topic:subject.value,text};
    send(data, $('button[type=submit]'), () => {
      dialog.close();
      history.replaceState(null, '', '#notifications');
      go('notifications');
      status.textContent = 'Отправлено на проверку. После одобрения сообщение увидят все.';
      status.scrollIntoView?.({block:'nearest'});
    });
  };
  $('[data-retry]').onclick = load;
  window.addEventListener('hashchange', () => go(location.hash.slice(1)));
  $('[data-picker]').hidden = false;
  go(location.hash.slice(1));
  $('[data-outage]').hidden = true;
  load();
}, {once:true});
