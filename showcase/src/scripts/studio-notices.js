(() => {
  const actions = {
    duplicate:'Такое объявление уже показывается семьям.',
    limit:'В кабинетах уже шесть объявлений. Уберите одно в архив.',
    invalid:'Проверьте текст и ссылку. Разрешены только страницы сайта и простой текст.',
    conflict:'Список изменился. Обновите объявления и проверьте результат.',
    missing:'Такой семьи нет. Откройте актуальную карточку в разделе «Семьи».',
    setup:'Не удалось подключить личную почту. Проверьте права базы или импортируйте studio-letters.sql через phpMyAdmin.',
  };
  const template = `
    <div class="st-title"><h2>Почта Буквоши</h2><button type="button" data-reload>Обновить объявления</button></div>
    <div class="mail-recipient" data-recipient hidden>
      <strong></strong>
      <button type="button" data-broadcast>К общим объявлениям</button>
    </div>
    <p role="status" data-status></p>
    <div class="st-panel" data-letter-setup hidden>
      <h3>Личные письма</h3>
      <p>Подключите один раз для всех семей. В базе появится таблица для личных писем. Отправить письмо можно будет после подтверждения адресата и текста.</p>
      <button type="button" data-connect class="st-primary">Подключить личную почту</button>
    </div>
    <div class="notice-grid">
      <form class="st-panel" autocomplete="off">
        <fieldset>
          <legend>Новое объявление</legend>
          <p>Его увидят в кабинете все семьи после входа, в том числе новые. Рассылки по электронной почте нет.</p>
          <label>Заголовок<input name="title" required minlength="3" maxlength="110" placeholder="Вечер сказок"></label>
          <label>Текст<textarea name="body" required minlength="5" maxlength="1500" rows="4"></textarea></label>
          <small data-count></small>
          <div class="st-link-fields">
            <label>Ссылка на сайте<input name="href" list="studio-links" maxlength="160" placeholder="/skazki/" spellcheck="false"></label>
            <label>Подпись кнопки<input name="cta" maxlength="55" placeholder="Читать сказку"></label>
          </div>
          <small>Для кнопки заполните оба поля. Ссылка должна начинаться и заканчиваться косой чертой. Можно добавить якорь.</small>
          <section class="st-preview">
            <span>Так увидят семьи</span>
            <h4></h4><p></p><a class="st-btn" target="_blank" rel="noopener noreferrer" hidden></a>
          </section>
          <p role="alert" class="st-error"></p>
          <div class="st-actions"><button type="submit" class="st-primary">Показать в кабинетах</button></div>
        </fieldset>
      </form>
      <section class="st-panel">
        <h3 data-live></h3><div data-list></div>
        <details><summary>Архив · последние 20</summary><div data-archive></div></details>
      </section>
    </div>`;
  (window.BukwoshaStudioPanels ||= {}).notices = (root, request) => {
    const $ = selector => root.querySelector(selector);
    const node = (tag,text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      return el;
    };
    let version = 0, busy = false, targetId = 0;
    const draft = () => Object.fromEntries(['title','body','href','cta'].map(key=>[key,$('[name="'+key+'"]').value.trim()]));
    const dirty = () => !!$('form') && Object.values(draft()).some(Boolean);
    const valid = path => /^\/(?:[a-z0-9-]+\/)+(?:#[a-z0-9-]+)?$/.test(path)
      && !/^\/(?:auth|payment|upravlenie|admin|account|api|js|css|img|fonts|audio|assets|cgi-bin|backend)\//.test(path);
    function preview() {
      const data = draft();
      $('[role=alert]').textContent = '';
      $('[data-count]').textContent = [...data.body].length+' из 1500 знаков · минимум 5';
      $('.st-preview h4').textContent = data.title || 'Заголовок письма';
      $('.st-preview p').textContent = data.body || 'Здесь появится текст.';
      const anchor = $('.st-preview a');
      anchor.hidden = !(valid(data.href) && data.cta);
      anchor.removeAttribute('href');
      if (!anchor.hidden) {
        anchor.href = data.href;
        anchor.textContent = data.cta;
      }
    }
    function render(items) {
      const active = items.filter(row => row.active).length;
      $('[data-live]').textContent = targetId ? 'У семьи №'+targetId+' · '+items.length+' из 6' : 'В кабинетах · '+active+' из 6';
      $('[data-list]').replaceChildren();
      $('[data-archive]').replaceChildren();
      if (targetId ? !items.length : !active) $('[data-list]').append(node('p',targetId ? 'Личных писем пока нет.' : 'Пока нет объявлений.'));
      if (active === items.length) $('[data-archive]').append(node('p','Архив пуст.'));
      for (const row of items) {
        const card = node('article','');
        const date = new Date(row.publishedAt * 1000).toLocaleDateString('ru-RU');
        card.append(node('small',targetId ? date+' · Личное' : date+' · Отметили прочитанным — '+row.reads),node('h4',row.title),node('p',row.body));
        if (row.cta) card.append(node('small',row.cta+' → '+row.href));
        const bar = node('div','');
        bar.className = 'st-actions';
        if (targetId) {
          const recall = node('button','Отозвать письмо');
          recall.onclick = () => {
            if (confirm('Удалить письмо «'+row.title+'» из кабинета семьи №'+targetId+'?')) run('recall',{id:row.id});
          };
          bar.append(recall);
        } else if (row.active) {
          const hide = node('button','В архив');
          hide.onclick = () => {
            if (confirm('Убрать «'+row.title+'» из кабинетов всех семей?')) run('archive',{id:row.id});
          };
          bar.append(hide);
        }
        const reuse = node('button','Взять за основу');
        reuse.onclick = () => {
          if (dirty() && !confirm('Заменить текст в форме?')) return;
          for (const key of Object.keys(draft())) $('[name="'+key+'"]').value = row[key];
          preview();
          $('[name=title]').focus();
        };
        bar.append(reuse);
        card.append(bar);
        $(targetId || row.active ? '[data-list]' : '[data-archive]').append(card);
      }
    }
    function disable(flag) {
      busy = flag;
      $('fieldset').disabled = flag;
      for (const button of root.querySelectorAll('button')) button.disabled = flag;
    }
    async function run(action, params={}) {
      if (busy) return;
      const id = ++version;
      disable(true);
      const status = $('[data-status]');
      status.textContent = 'Обновляем…';
      try {
        const data = await request(targetId
          ? {action:'notices.letters.'+action,targetId,...params}
          : {action:'notices.'+action,...params});
        if (version !== id) return;
        if (targetId) {
          $('[data-letter-setup]').hidden = data.ready !== false;
          $('.notice-grid').hidden = data.ready !== true;
        }
        render(data.items);
        if (action === 'send') {
          $('form').reset();
          preview();
        }
        status.textContent = action === 'send' ? (targetId ? 'Письмо доставлено семье №'+targetId+'.' : 'Объявление появилось в кабинетах.')
          : action === 'recall' ? 'Письмо удалено из кабинета.'
          : action === 'archive' ? 'Объявление убрано в архив.' : '';
      } catch (error) {
        if (version !== id) return;
        const personal = {limit:'Отзовите одно из шести писем этой семьи.',duplicate:'У семьи уже есть это письмо.'};
        status.textContent = (targetId && personal[error.code]) || actions[error.code] || 'Не удалось подтвердить результат. Обновите список перед повторной отправкой.';
      } finally {
        if (version === id) {
          disable(false);
          if (action !== 'list') status.scrollIntoView?.({block:'nearest'});
        }
      }
    }
    function load(family = 0) {
      if (!Number.isSafeInteger(family) || family < 0) throw Error('Invalid family');
      targetId = family;
      root.innerHTML = template;
      if (targetId) {
        $('.notice-grid').hidden = true;
        $('[data-recipient]').hidden = false;
        $('[data-recipient] strong').textContent = 'Только для семьи №'+targetId;
        $('[data-broadcast]').onclick = () => document.getElementById('to-notices').click();
        $('[data-reload]').textContent = 'Обновить письма';
        $('[data-connect]').onclick = () => {
          if (confirm('Создать таблицу для личных писем? Существующие данные останутся на месте.')) run('setup');
        };
        $('details').hidden = true;
        $('legend').textContent = 'Личное письмо';
        $('.st-preview span').textContent = 'Так увидит семья №'+targetId;
        $('fieldset p').textContent = 'Его увидит только семья №'+targetId+' после входа. Не добавляйте платёжные коды, промокоды или личные данные.';
        $('[type=submit]').textContent = 'Отправить семье №'+targetId;
      }
      $('[data-reload]').onclick = () => run('list');
      $('form').oninput = preview;
      $('form').onsubmit = event => {
        event.preventDefault();
        const data = draft();
        if ([...data.title].length < 3 || [...data.body].length < 5 || /[<>]/.test(Object.values(data).join(''))
            || ((data.href || data.cta) && (!valid(data.href) || [...data.cta].length < 2))) {
          $('[role=alert]').textContent = 'Нужно от 3 знаков в заголовке и от 5 в тексте. Для кнопки укажите путь и подпись от 2 знаков. Используйте текст без разметки.';
          return;
        }
        const question = targetId ? 'Отправить «'+data.title+'» только семье №'+targetId+'?' : 'Показать «'+data.title+'» всем семьям после входа?';
        if (confirm(question)) run('send',{draft:data});
      };
      preview();
      return run('list');
    }
    return {load, dirty, busy:()=>busy, reset() { ++version; busy = false; root.replaceChildren(); }};
  };
})();
