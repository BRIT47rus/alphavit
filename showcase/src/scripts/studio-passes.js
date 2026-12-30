(() => {
  'use strict';
  const format = new Intl.DateTimeFormat('ru-RU', {dateStyle:'short', timeStyle:'short'});
  const date = seconds => format.format(new Date(seconds * 1000));
  const errors = {
    conflict: 'Доступ уже изменился. Обновите список и проверьте сроки.',
    missing: 'Семья уже удалена. Обновите список.',
    lifetime: 'У этой семьи уже есть бессрочный доступ или превышен предельный срок.',
    invalid: 'Проверьте номер семьи и количество дней.',
    unavailable: 'Сервис недоступен. Проверьте подключение и установку таблиц подарков, затем обновите список.',
  };
  const operation = {grant:'Выдано', extend:'Добавлено', revoke:'Подарок отозван', promo:'По промокоду'};

  (window.BukwoshaStudioPanels ||= {}).passes = (root, request) => {
    let epoch = 0, busy = false, query = {}, pages = [], list;
    const find = selector => root.querySelector(selector);

    function reset() {
      epoch++;
      busy = false;
      query = {};
      pages = [];
      list = null;
      root.removeAttribute('aria-busy');
      root.replaceChildren();
    }

    async function run(payload, success) {
      if (busy) return;
      const session = epoch;
      busy = true;
      root.setAttribute('aria-busy', 'true');
      const note = find('#pass-status');
      note.textContent = 'Загружаем…';
      const controls = root.querySelectorAll('button:enabled, input:enabled, select:enabled');
      controls.forEach(control => { control.disabled = true; });
      try {
        const data = await request(payload);
        if (session !== epoch) return;
        note.textContent = '';
        success(data, note);
      } catch (error) {
        if (session === epoch) {
          note.textContent = errors[error.code] || 'Не удалось проверить результат. Обновите список перед повтором.';
          note.scrollIntoView?.({block:'nearest'});
        }
      } finally {
        if (session === epoch) {
          busy = false;
          controls.forEach(control => { control.disabled = false; });
          root.removeAttribute('aria-busy');
        }
      }
    }

    function history(row, id) {
      const log = row.querySelector('ul');
      const button = row.querySelector('[data-history]');
      function toggle(open) {
        log.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? 'Скрыть журнал' : 'Журнал подарков';
      }
      if (!log.hidden) return toggle(false);
      return run({action:'passes.history', id}, ({history}) => {
        log.replaceChildren();
        for (const item of history) {
          const line = document.createElement('li');
          const admin = item.admin ? 'админ №' + item.admin + ' · ' : item.action === 'promo' ? '' : 'бывший админ · ';
          line.textContent = date(item.at) + ' · ' + admin + operation[item.action]
            + (item.days ? ' ' + item.days + ' дн. до ' + date(item.until) : '');
          log.append(line);
        }
        toggle(true);
      });
    }

    function change(item, revoke, input) {
      const {id, revision, giftUntil, paidUntil} = item;
      const payload = {action: revoke ? 'passes.revoke' : 'passes.grant', id, revision};
      let question = 'Отозвать оставшиеся подарочные дни у семьи №' + id + '?';
      if (!revoke) {
        if (!input.reportValidity()) return;
        payload.days = input.valueAsNumber;
        const start = Math.max(giftUntil, paidUntil);
        question = 'Добавить семье №' + id + ' ' + payload.days + ' дн. доступа к сайту'
          + (start > list.now ? ' с ' + date(start) : '') + '?';
      }
      if (!window.confirm(question + '\nОплаченная подписка останется без изменений.')) return;
      return run(payload, (result, note) => {
        const updated = result.items[0];
        const previous = find('[data-id="' + id + '"]');
        list.items[list.items.indexOf(item)] = updated;
        list.now = result.now;
        const replacement = card(updated);
        // Preserve the selected family and avoid losing input in another row.
        const detail = previous.querySelector('.pass-detail');
        if (!detail.hidden) {
          replacement.querySelector('.pass-detail').replaceWith(detail);
          showDetails(replacement, true);
        }
        previous.replaceWith(replacement);
        filter();
        note.textContent = 'Семья №' + id + (revoke ? ' · Подарок отозван.' : ' · Подарок до ' + date(updated.giftUntil));
        if (replacement.hidden) note.scrollIntoView?.({block:'nearest'});
        else replacement.querySelector('[data-history]').focus({preventScroll:true});
      });
    }

    function showDetails(row, open) {
      row.querySelector('.pass-detail').hidden = !open;
      const button = row.querySelector('[data-detail]');
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Свернуть' : 'Карточка семьи';
    }

    function details(row, id) {
      const panel = row.querySelector('.pass-detail');
      if (!panel.hidden) return showDetails(row, false);
      return run({action:'passes.detail', id}, data => {
        if (data.id !== id) throw Error('Family mismatch');
        panel.querySelector('[data-created]').textContent = date(data.createdAt);
        panel.querySelector('[data-login]').textContent = date(data.lastLoginAt);
        panel.querySelector('[data-saved]').textContent = data.savedAt ? date(data.savedAt) : 'Пока нет';
        showDetails(row, true);
        panel.scrollIntoView?.({block:'nearest'});
      });
    }

    async function copyId(panel, id) {
      const note = panel.querySelector('[data-copied]');
      try {
        await navigator.clipboard.writeText(String(id));
        note.textContent = 'Номер ' + id + ' скопирован.';
      } catch {
        note.textContent = 'Скопируйте номер вручную — ' + id;
      }
    }

    function card(item) {
      const {id, paidUntil, devices, giftFrom, giftUntil} = item;
      const gifted = giftUntil > list.now;
      const paid = paidUntil > list.now;
      const lifetime = paidUntil >= 3786912000;
      const row = document.createElement('article');
      row.className = 'st-panel pass-row';
      row.dataset.id = id;
      row.innerHTML = `
        <div class="pass-info">
          <h3></h3>
          <p class="pass-paid"></p>
          <p class="pass-gift"></p>
        </div>
        <div class="pass-actions">
          <button type="button" data-detail aria-expanded="false">Карточка семьи</button>
          <form><label>Дней <input type="number" data-days required min="1" max="365" value="7"></label>
            <button class="st-primary" data-grant></button></form>
          <button type="button" data-revoke>Отозвать подарок</button>
          <button type="button" data-history aria-expanded="false">Журнал подарков</button>
        </div>
        <div class="pass-detail" hidden>
          <dl>
            <div><dt>Регистрация</dt><dd data-created></dd></div>
            <div><dt>Последний вход</dt><dd data-login></dd></div>
            <div><dt>Сохранение на сайте</dt><dd data-saved></dd></div>
          </dl>
          <div class="pass-shortcuts">
            <button type="button" data-letter>Личное письмо</button>
            <button type="button" data-promo>Создать промокод</button>
            <button type="button" data-copy-id>Скопировать номер</button>
            <span role="status" data-copied></span>
          </div>
        </div>
        <ul hidden></ul>`;
      row.querySelector('h3').textContent = 'Семья №' + id;
      const panel = row.querySelector('.pass-detail');
      panel.id = 'pass-detail-' + id;
      const expand = row.querySelector('[data-detail]');
      expand.setAttribute('aria-controls',panel.id);
      expand.onclick = () => details(row, id);
      panel.querySelector('[data-copy-id]').onclick = () => copyId(panel, id);
      for (const kind of ['letter','promo']) {
        panel.querySelector('[data-'+kind+']').onclick = () => {
          if (!busy) root.dispatchEvent(new CustomEvent('studio:'+kind,{detail:{id},bubbles:true}));
        };
      }
      row.querySelector('.pass-paid').textContent = !paidUntil ? 'Нет привязанной оплаты'
        : (lifetime ? 'Бессрочная подписка' : (paid ? 'Оплачено до ' : 'Подписка истекла ') + date(paidUntil))
        + ' · Устройства ' + devices + ' из ' + list.deviceLimit;
      const gift = row.querySelector('.pass-gift');
      const start = Math.max(paidUntil, giftFrom);
      gift.hidden = !giftUntil;
      gift.classList.toggle('pass-active', gifted && !paid && giftFrom <= list.now);
      gift.textContent = gifted ? (start >= giftUntil ? 'Подарок покрыт оплатой до '
        : start > list.now ? 'Подарок с ' + date(start) + ' до ' : 'Подарок до ') + date(giftUntil)
        : giftUntil ? 'Подарок завершён ' + date(giftUntil) : '';
      const form = row.querySelector('form');
      form.hidden = lifetime;
      row.querySelector('[data-grant]').textContent = gifted ? 'Продлить' : 'Подарить';
      form.onsubmit = event => {
        event.preventDefault();
        change(item, false, row.querySelector('[data-days]'));
      };
      if (!lifetime) {
        const choices = document.createElement('div');
        choices.className = 'pass-presets';
        choices.setAttribute('role','group');
        choices.setAttribute('aria-label','Срок подарка в днях');
        const days = row.querySelector('[data-days]');
        const selected = () => {
          for (const option of choices.children) {
            option.setAttribute('aria-pressed', String(+option.dataset.preset === days.valueAsNumber));
          }
        };
        for (const count of [7,14,30,90]) {
          const preset = document.createElement('button');
          preset.type = 'button';
          preset.dataset.preset = count;
          preset.textContent = count + ' дн.';
          preset.onclick = () => {
            days.value = count;
            selected();
          };
          choices.append(preset);
        }
        days.oninput = selected;
        selected();
        form.prepend(choices);
      }
      const revoke = row.querySelector('[data-revoke]');
      revoke.hidden = !gifted;
      revoke.onclick = () => change(item, true);
      const log = row.querySelector('[data-history]');
      log.hidden = !item.revision;
      log.onclick = () => history(row, id);
      return row;
    }

    function filter() {
      const value = find('[data-pass-filter]').value;
      let count = 0;
      const rows = root.querySelectorAll('.pass-row');
      list.items.forEach((item,i) => {
        const paid = item.paidUntil > list.now;
        const gift = item.giftUntil > list.now;
        rows[i].hidden = (value === 'paid' && !paid) || (value === 'gift' && !gift)
          || (value === 'free' && (gift || paid));
        if (!rows[i].hidden) count++;
      });
      find('[data-pass-count]').textContent = !rows.length ? '' : count
        ? 'Показано ' + count + ' из ' + rows.length
        : 'На этой странице таких семей нет.';
    }

    function render() {
      const rows = find('.pass-list');
      rows.replaceChildren(...list.items.map(card));
      if (!list.items.length) rows.textContent = query.id ? 'Семья с таким номером не найдена.' : 'Нет семей.';
      find('.pass-filter').hidden = !!query.id || !list.items.length;
      filter();
      find('[data-prev]').hidden = !pages.length;
      find('[data-next]').hidden = !list.more;
    }

    async function search(next, stack, clearFilter = false, openCard = false) {
      let found;
      await run({action:'passes.list', ...next}, result => {
        list = result;
        query = next;
        pages = stack;
        find('#pass-id').value = query.id || '';
        if (clearFilter) find('[data-pass-filter]').value = 'all';
        render();
        if (openCard && query.id) found = find('[data-id="'+query.id+'"]');
      });
      if (found && root.contains(found)) await details(found, next.id);
    }

    function load(targetId = 0) {
      if (!find('#pass-id')) {
        root.innerHTML = `
          <div class="st-title"><h2>Семьи и подписки</h2><button type="button" data-reload-passes>Обновить список</button></div>
          <div class="st-panel">
            <p>Подарок открывает Буквошу+ на сайте после входа. Если у семьи есть подписка, дни добавятся после оплаченного срока. За раз можно подарить от 1 до 365 дней.</p>
            <form class="pass-search">
              <label>Номер семьи <input id="pass-id" type="text" inputmode="numeric" pattern="[1-9][0-9]{0,15}" autocomplete="off"></label>
              <button id="pass-find" class="st-primary">Найти</button>
              <button type="button" data-clear>Все семьи</button>
            </form>
          </div>
          <p id="pass-status" role="status"></p>
          <div class="pass-filter" hidden>
            <label>Фильтр на этой странице
              <select data-pass-filter>
                <option value="all">Все семьи</option>
                <option value="paid">С активной подпиской</option>
                <option value="gift">С подарком, включая будущие</option>
                <option value="free">Без подписки и подарка</option>
              </select>
            </label>
            <span data-pass-count role="status"></span>
          </div>
          <div class="pass-list"></div>
          <div class="pass-paging">
            <button type="button" data-prev hidden>Назад</button>
            <button type="button" data-next hidden>Дальше</button>
          </div>`;
        find('.pass-search').onsubmit = event => {
          event.preventDefault();
          const input = find('#pass-id');
          const id = Number(input.value);
          if (!Number.isSafeInteger(id)) {
            find('#pass-status').textContent = 'Проверьте номер семьи.';
            return;
          }
          search(id ? {id} : {}, [], true);
        };
        find('[data-clear]').onclick = () => search({}, [], true);
        find('[data-pass-filter]').onchange = filter;
        find('[data-reload-passes]').onclick = () => search(query, pages);
        find('[data-prev]').onclick = () => search(pages.at(-1), pages.slice(0,-1));
        find('[data-next]').onclick = () => search({before:list.items.at(-1).id}, [...pages, query]);
      }
      if (Number.isSafeInteger(targetId) && targetId > 0) return search({id:targetId}, [], true, true);
      return search(query, pages);
    }
    return {load, reset, dirty:() => false, busy:() => busy};
  };
})();
