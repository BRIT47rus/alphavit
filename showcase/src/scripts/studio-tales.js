(() => {
  'use strict';
  const empty = () => ({id:0,revision:0,path:'',draft:{title:'',body:''},live:null});
  const equal = (a,b) => a?.title === b?.title && a?.body === b?.body;
  const validPath = path => /^\/skazki\/(narodnye|avtorskie|zarubezh)\/[a-z0-9-]+\/$/.test(path);
  const titleOf = item => item.draft.title;
  const failures = {
    conflict:'У этой сказки появилась другая версия. Скопируйте свои правки и обновите список.',
    source:'Изменился исходник сказки. Скопируйте свои правки и обновите список.',
    invalid:'Проверьте длину текста и уберите разметку.',
  };
  const ask = {
    publish:'Показать читателям сохранённый черновик?',
    unpublish:'Снять сказку с сайта? Черновик останется в студии.',
    delete:'Удалить черновик безвозвратно?',
  };

  (window.BukwoshaStudioPanels ||= {}).tales = (root, request) => {
    let generation = 0, sending = false, writing = false, uncertain = false;
    let current = null, entries = [], sources = [];
    const $ = selector => root.querySelector(selector);
    const txt = (selector,text) => { $(selector).textContent = text; };
    const value = () => ({title:$('#te-title').value,body:$('#te-body').value});
    const dirty = () => !!current && !equal(value(),current.draft);
    const leave = () => !sending && (!dirty() || confirm('Закрыть сказку без сохранения изменений?'));
    const source = () => sources.find(s => s.path === current?.path);
    const message = (text,error=false) => {
      txt('#te-status',text);
      $('#te-status').classList.toggle('st-error',error);
    };

    function reset() {
      ++generation;
      current = null;
      sending = writing = uncertain = false;
      sources = [];
      entries = [];
      root.replaceChildren();
    }

    function list() {
      const rows = $('#te-list');
      rows.replaceChildren();
      const query = $('#te-search').value.toLowerCase().trim();
      const edits = new Set(entries.map(e => e.path));
      const available = sources.filter(s => !edits.has(s.path))
        .map(s => ({...empty(),path:s.path,draft:s}));
      for (const entry of [...entries, ...available]) {
        if (!titleOf(entry).toLowerCase().includes(query)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = titleOf(entry);
        const badge = document.createElement('small');
        badge.textContent = !entry.id ? 'Из библиотеки' : entry.live ? 'На сайте' : 'Черновик';
        button.append(badge);
        button.setAttribute('aria-pressed',String(entry.id === current.id && entry.path === current.path));
        button.onclick = () => select(entry);
        rows.append(button);
      }
      if (!rows.childElementCount) rows.textContent = 'Сказок по этому запросу нет.';
    }

    function update() {
      const {title,body} = value();
      const count = body.trim().length;
      const changed = dirty();
      const live = !!current.live;
      const missing = current.path && !source();
      const warning = /[<>]/.test(title+body) ? 'Только текст без HTML.'
        : (body.match(/\n/g) || []).length > 4000 ? 'Слишком много строк.'
        : title && title.trim().length < 2 ? 'В названии нужно хотя бы 2 знака.'
        : count && count < 20 ? 'Добавьте текст до 20 знаков.' : '';
      const state = changed ? 'Есть несохранённые изменения'
        : live && !equal(current.live,current.draft) ? 'На сайте предыдущая версия'
        : live ? 'На сайте' : current.id ? 'Черновик' : current.path ? 'Исходный текст' : 'Новая сказка';
      txt('#te-state',state + (current.revision ? ' · версия '+current.revision : ''));
      txt('#te-count',count.toLocaleString('ru-RU')+' из 70 000 знаков');
      txt('#te-warning',warning);
      $('#te-save').disabled = uncertain || !changed || missing || warning || !title.trim() || !count;
      $('#te-publish').disabled = uncertain || changed || missing || !current.id || equal(current.live,current.draft);
      $('#te-remove').hidden = !live;
      $('#te-remove').disabled = uncertain || changed;
      $('#te-delete').hidden = live || !current.id;
      $('#te-delete').disabled = uncertain || changed;
      $('#te-source').hidden = !source();
      $('#te-source').disabled = equal(source(),value());
      $('#te-live').hidden = !live;
      $('#te-live').disabled = equal(current.live,value());
      $('#te-open').hidden = !live && !source();
      $('#te-open').href = validPath(current.path) ? current.path+'#read' : '/skazki/#tale-'+current.id;
    }

    function preview(show) {
      $('#te-form-fields').hidden = show;
      $('#te-preview').hidden = !show;
      txt('#te-preview-toggle',show ? 'Вернуться к тексту' : 'Предпросмотр');
      $('#te-preview-toggle').setAttribute('aria-pressed',String(show));
      const {title,body} = value();
      txt('#te-preview h3',show ? title.trim() || 'Без названия' : '');
      txt('#te-preview p',show ? body.trim() || 'Здесь появится текст сказки.' : '');
    }

    function fill(draft) {
      $('#te-title').value = draft.title;
      $('#te-body').value = draft.body;
      preview(false);
      update();
    }

    function show(item) {
      current = item;
      const original = !!item.path;
      $('#te-title').readOnly = original;
      txt('#te-remove', original ? 'Вернуть исходник на сайт' : 'Снять с сайта');
      txt('#te-hint', original
        ? source() ? 'Меняется только текст. Название, иллюстрации и запись голоса сохранятся.'
          : 'Исходник недоступен. Можно снять правки с сайта или скопировать текст.'
        : 'После публикации сказка появится в разделе «Новые сказки» в библиотеке.');
      fill(item.draft);
      list();
    }

    async function run(callback,mutation=false) {
      if (sending) return;
      const id = generation;
      sending = true;
      writing = mutation;
      $('#te-work').disabled = true;
      message('Загружаем…');
      try {
        await callback(() => id === generation);
      } catch (error) {
        if (id !== generation) return;
        // A lost response can mean the database committed. Don't duplicate a new tale on retry.
        uncertain = mutation && (error.code === 'conflict' || (!error.status && !error.code) || error.status >= 500);
        if (uncertain) update();
        message(failures[error.code] || (uncertain
          ? 'Не удалось подтвердить запись. Скопируйте свои правки и обновите список.'
          : 'Не удалось получить ответ. Проверьте подключение и обновите список.'),true);
        $('#te-status').scrollIntoView?.({block:'nearest'});
      } finally {
        if (id === generation) {
          sending = writing = false;
          $('#te-work').disabled = false;
        }
      }
    }

    async function select(entry) {
      if (!leave()) return;
      await run(async active => {
        if (entry.id && typeof entry.draft.body !== 'string') {
          entry = (await request({action:'tales.get',id:entry.id})).item;
        }
        if (!active()) return;
        if (!entry?.draft || typeof entry.draft.body !== 'string') throw Error('Missing tale');
        uncertain = false;
        show(entry);
        message('');
      });
      if (current === entry) {
        $('#te-editor').scrollIntoView?.({block:'nearest'});
        if (!entry.id && !entry.path) $('#te-title').focus();
      }
    }

    async function write(action) {
      if (sending || uncertain || (action !== 'save' && dirty())) return;
      const rollback = current.path && action === 'unpublish';
      if (ask[action] && !confirm(rollback ? 'Вернуть исходный текст на сайт? Черновик останется в студии.' : ask[action])) return;
      const {id,revision,path} = current;
      const payload = {action:'tales.'+action,id,revision};
      if (action === 'save') Object.assign(payload,{path,draft:value()});
      await run(async active => {
        const result = await request(payload);
        if (!active()) return;
        const item = action === 'delete' ? empty() : result.items.find(row => row.id === result.changedId);
        if (typeof item?.draft?.body !== 'string') throw Error('Missing tale');
        entries = result.items;
        show(item);
        message({
          save:'Черновик сохранён. На сайте пока ничего не изменилось.',
          publish:'Сказка опубликована.',delete:'Черновик удалён.',
          unpublish:rollback ? 'Читатели снова видят исходный текст.' : 'Сказка снята с сайта.',
        }[action]);
        $('#te-status').scrollIntoView?.({block:'nearest'});
      },true);
    }

    async function load() {
      reset();
      root.innerHTML = [
        '<div class="st-title"><h2>Сказки</h2><a class="st-btn" href="/skazki/" target="_blank" rel="noopener">Открыть библиотеку ↗</a></div>',
        '<p id="te-status" role="status"></p>',
        '<fieldset id="te-work"><div class="te-columns">',
        '<div class="st-panel"><button id="te-new" class="st-primary" type="button">+ Новая сказка</button>',
        '<label>Найти сказку<input type="search" id="te-search" placeholder="Название"></label>',
        '<div id="te-list"></div><small id="te-note"></small></div>',
        '<div class="st-panel" id="te-editor">',
        '<div class="st-title"><b id="te-state"></b><a class="st-btn" id="te-open" target="_blank" rel="noopener">На страницу ↗</a></div>',
        '<p id="te-hint"></p>',
        '<div id="te-form-fields"><label>Название<input id="te-title" maxlength="110" autocomplete="off"></label>',
        '<label>Текст сказки<textarea id="te-body" rows="12" maxlength="70000" aria-describedby="te-count te-help"></textarea></label>',
        '<div class="st-row"><small id="te-help">Между абзацами оставляйте пустую строку.</small><small id="te-count"></small></div>',
        '<p class="st-error" id="te-warning"></p></div>',
        '<article id="te-preview" hidden><h3></h3><p></p></article>',
        '<div class="st-actions"><button id="te-preview-toggle" type="button"></button>',
        '<button id="te-save" type="button" class="st-primary">Сохранить черновик</button>',
        '<button id="te-publish" type="button">Опубликовать</button></div>',
        '<div class="st-actions"><button id="te-source" type="button">Загрузить исходник в редактор</button>',
        '<button id="te-live" type="button">Загрузить текст с сайта</button>',
        '<button id="te-remove" type="button"></button><button id="te-delete" type="button">Удалить черновик</button></div>',
        '</div></div></fieldset>',
      ].join('');
      $('#te-work').hidden = true;
      $('#te-new').onclick = () => select(empty());
      $('#te-search').oninput = list;
      $('#te-title').oninput = $('#te-body').oninput = () => { if (!uncertain) message(''); update(); };
      $('#te-preview-toggle').onclick = () => preview($('#te-preview').hidden);
      $('#te-live').onclick = () => { if (leave()) fill(current.live); };
      $('#te-source').onclick = () => { if (leave()) fill(source()); };
      for (const key of ['save','publish','delete','remove']) {
        $('#te-'+key).onclick = () => write(key === 'remove' ? 'unpublish' : key);
      }
      await run(async active => {
        const catalog = fetch('/js/tale-sources.json',{credentials:'omit',cache:'no-store',signal:window.AbortSignal?.timeout?.(8000)})
          .then(res => res.ok ? res.json() : []).catch(() => []);
        const [data, library] = await Promise.all([request({action:'tales.list'}),catalog]);
        if (!active()) return;
        if (!Array.isArray(data.items)) throw Error('Invalid tales');
        entries = data.items;
        sources = Array.isArray(library) ? library.filter(s => validPath(s.path) && typeof s.body === 'string') : [];
        txt('#te-note',sources.length
          ? 'Доступно для правок из библиотеки — '+sources.length+'. Сказки для чтения вдвоём и по слогам сохранены отдельно.'
          : 'Не удалось загрузить исходники библиотеки. Можно создавать новые сказки.');
        show(empty());
        $('#te-editor .st-actions').before($('#te-status'));
        $('#te-work').hidden = false;
        message('');
      });
    }

    return {load,reset,dirty,busy:() => writing};
  };
})();
