// Private family settings, independent of the four learning profiles and their saves.
export const avatars = {
  'star-d1':'Со звездой', 'letter-a-13':'С буквой А', 'book-glasses-8':'В очках',
  'brushes-e3':'С кисточками', 'beret-23':'В берете', 'wink-c2':'Подмигивает',
  'sleep-q1':'Соня', 'numbers-r3':'С цифрами', 'face-1':'Улыбается',
  'open-book-10':'С книгой', 'paint-22':'Художник', 'book-scarf-18':'В шарфе',
};
const image = key => '/img/mascot/cat-peek-top-' + (Object.hasOwn(avatars,key) ? key : 'star-d1') + '.webp';
const nicknameOK = name => name === '' || ([...name].length <= 24 && /^[\p{L}\p{N}][\p{L}\p{N} ._'’-]*$/u.test(name));
const safeLink = path => /^\/(?:[a-z0-9-]+\/)+(?:#[a-z0-9-]+)?$/.test(path)
  && !/^\/(?:auth|payment|upravlenie|admin|account|api|js|css|img|fonts|audio|assets|cgi-bin|backend)\//.test(path);

export function startPersonal(doc, send) {
  const win = doc.defaultView;
  const $ = selector => doc.querySelector(selector);
  const create = (tag, text) => {
    const el = doc.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  const link = $('[data-account-link]');
  const panel = $('[data-personal-panel]');
  const editor = $('#parent-editor');
  const edit = $('[data-edit-parent]');
  const news = $('[data-show-news]');
  const inbox = $('#family-inbox');
  const retry = $('[data-personal-retry]');
  const input = editor?.elements.namedItem('nickname');
  const preview = $('[data-avatar-preview]');
  const changeKey = 'bukwosha_profile_changed';
  let profile, notices = [], stopped = false, busy = false, pending = false;
  const say = text => { if (panel) $('[data-personal-status]').textContent = text; };

  function badge(key, count) {
    let photo = link.querySelector('img');
    if (key && Object.hasOwn(avatars,key)) {
      if (!photo) {
        photo = create('img');
        photo.alt = '';
        link.prepend(photo);
      }
      photo.src = image(key);
    } else photo?.remove();
    link.toggleAttribute('data-news', count > 0);
    if (count) link.setAttribute('aria-description', doc.documentElement.lang === 'en' ? 'New mail' : 'В кабинете есть новые письма');
    else link.removeAttribute('aria-description');
  }
  function toggle(target) {
    editor.hidden = target !== editor;
    inbox.hidden = target !== inbox;
    edit.setAttribute('aria-expanded',String(!editor.hidden));
    news.setAttribute('aria-expanded',String(!inbox.hidden));
    if (retry.hidden) say('');
  }
  function fill(data) {
    input.value = data.nickname;
    const key = Object.hasOwn(avatars,data.avatar) ? data.avatar : 'star-d1';
    editor.querySelector('input[value="'+key+'"]').checked = true;
    preview.src = image(key);
    input.removeAttribute('aria-invalid');
  }
  function draft() {
    return {nickname:input.value.trim(),avatar:editor.querySelector('input[type="radio"]:checked').value};
  }
  function render() {
    const name = $('[data-parent-name]');
    name.textContent = profile.nickname;
    name.hidden = !profile.nickname;
    $('[data-parent-avatar]').src = image(profile.avatar);
    const unread = notices.filter(item => !item.read).length;
    badge(profile.revision ? profile.avatar : '',unread);
    $('[data-unread]').textContent = unread || '';
    $('[data-unread]').hidden = !unread;
    if (!notices.length) {
      inbox.replaceChildren(create('p','Пока писем нет. Здесь появятся новости и идеи для занятий.'));
      return;
    }
    inbox.replaceChildren(...notices.map(item => {
      const card = create('article');
      const date = new Date(item.publishedAt * 1000).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
      const tag = item.personal ? 'Только для вашей семьи · ' : '';
      card.append(create('small',tag+(item.read ? 'Прочитано' : 'Новое')+' · '+date),create('h3',item.title),create('p',item.body));
      const actions = create('div');
      actions.className = 'personal-actions';
      if (item.cta && safeLink(item.href)) {
        const a = create('a',item.cta);
        a.href = item.href;
        actions.append(a);
      }
      if (!item.read) {
        card.className = 'personal-new';
        const read = create('button','Отметить прочитанным');
        read.type = 'button';
        read.onclick = () => request({action:item.personal ? 'readLetter' : 'read',id:item.id});
        actions.append(read);
      }
      card.append(actions);
      return card;
    }));
  }
  function disable(value) {
    busy = value;
    if (!panel) return;
    editor.querySelector('fieldset').disabled = value;
    for (const btn of panel.querySelectorAll('button')) btn.disabled = value;
    edit.disabled = news.disabled = value || !profile;
  }
  async function request(body) {
    if (busy || stopped) return;
    disable(true);
    say('');
    try {
      const data = await send(body);
      if (stopped) return;
      if (!panel) return badge(data.avatar,data.unread);
      if (!data.profile || !Number.isInteger(data.profile.revision)) throw Error('Invalid profile');
      profile = data.profile;
      if (Number.isSafeInteger(data.familyId) && data.familyId > 0) {
        const number = $('[data-family-number]');
        number.textContent = 'Семья №'+data.familyId;
        number.hidden = false;
      }
      notices = data.notices || notices;
      render();
      panel.hidden = false;
      retry.hidden = true;
      if (body.action === 'profile') {
        toggle(null);
        say('Сохранено. Имя и аватар доступны и на других устройствах.');
      }
      const marked = body.action === 'read' || body.action === 'readLetter';
      if (marked) say('Письмо отмечено прочитанным.');
      if (marked || body.action === 'profile') {
        try { win.localStorage.setItem(changeKey,String(Date.now())); } catch {}
      }
    } catch (error) {
      if (error.status === 401 || error.status === 403) return clear();
      if (stopped || !panel) return;
      panel.hidden = false;
      retry.hidden = error.code === 'invalid';
      say(error.code === 'invalid' ? 'Проверьте имя и выберите аватар из списка.'
        : error.code === 'conflict' ? 'Профиль изменён на другом устройстве. Скопируйте своё имя перед повторной загрузкой.'
        : error.code === 'gone' ? 'Письмо уже убрано. Обновите список.'
        : 'Имя и почта сейчас недоступны. Загрузите их заново.');
    } finally {
      disable(false);
      if (!stopped && body.action === 'profile' && editor.hidden) edit.focus();
      if (pending && !stopped) refresh();
    }
  }
  function refresh() {
    if (stopped) return;
    pending = busy || (panel && !editor.hidden);
    if (!pending) return request({action:panel ? 'load' : 'summary'});
  }
  if (panel) {
    const gallery = $('.parent-avatars');
    let ready = false;
    function open() {
      if (!ready) {
        for (const [key, title] of Object.entries(avatars)) {
          const label = create('label');
          const choice = create('input');
          choice.type = 'radio';
          choice.name = 'avatar';
          choice.value = key;
          choice.setAttribute('aria-label',title);
          choice.onchange = () => { preview.src = image(key); };
          const pic = create('img');
          pic.alt = '';
          pic.src = image(key);
          label.title = title;
          label.append(choice,pic);
          gallery.append(label);
        }
        ready = true;
      }
      toggle(editor);
      fill(profile);
      input.focus({preventScroll:true});
    }
    function close(target, reload = false) {
      if (!editor.hidden) {
        const data = draft();
        if ((data.nickname !== profile.nickname || data.avatar !== profile.avatar)
          && !win.confirm('Закрыть профиль без сохранения изменений?')) return;
      }
      toggle(target);
      if (pending || reload) refresh();
    }
    edit.onclick = () => editor.hidden ? open() : close(null);
    news.onclick = () => close(inbox.hidden ? inbox : null);
    $('[data-reset-parent]').onclick = () => { fill({nickname:'',avatar:'star-d1'}); say('Нажмите «Сохранить», чтобы убрать имя и вернуть первого котёнка.'); };
    $('[data-cancel-parent]').onclick = () => { toggle(null); edit.focus(); if (pending) refresh(); };
    retry.onclick = () => close(null,true);
    editor.onsubmit = event => {
      event.preventDefault();
      const values = draft();
      if (!nicknameOK(values.nickname)) {
        say('Начните с буквы или цифры. Подойдут также пробел, дефис, точка, апостроф и подчёркивание. Всего до 24 знаков.');
        input.setAttribute('aria-invalid','true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      request({action:'profile', revision:profile.revision, ...values});
    };
  }
  win.addEventListener('storage',event => { if (event.key === changeKey) refresh(); });
  win.addEventListener('pageshow',event => { if (event.persisted) refresh(); });
  doc.addEventListener('visibilitychange',() => { if (!doc.hidden) refresh(); });
  refresh();
  function clear() {
    stopped = true;
    badge('',0);
    if (panel) {
      panel.hidden = true;
      editor.reset();
      $('.parent-avatars').replaceChildren();
      preview.removeAttribute('src');
      $('[data-unread]').textContent = '';
      $('[data-unread]').hidden = $('[data-parent-name]').hidden = true;
      toggle(null);
      input.value = $('[data-parent-name]').textContent = '';
      $('[data-family-number]').textContent = '';
      $('[data-family-number]').hidden = true;
      $('[data-parent-avatar]').src = image('');
      inbox.replaceChildren();
    }
    notices = [];
    profile = null;
  }
  return clear;
}
