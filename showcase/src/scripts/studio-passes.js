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
  const operation = {grant:'Выдано', extend:'Добавлено', revoke:'Подарок отозван'};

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
      const controls = root.querySelectorAll('button:enabled, input:enabled');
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
          const admin = item.admin ? 'админ №' + item.admin : 'бывший админ';
          line.textContent = date(item.at) + ' · ' + admin + ' · ' + operation[item.action]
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
        list.items[list.items.indexOf(item)] = updated;
        list.now = result.now;
        render();
        note.textContent = 'Семья №' + id + (revoke ? ' · Подарок отозван.' : ' · Подарок до ' + date(updated.giftUntil));
        find('[data-id="' + id + '"] [data-history]').focus({preventScroll:true});
      });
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
          <form><label>Дней <input type="number" data-days required min="1" max="365" value="7"></label>
            <button class="st-primary" data-grant></button></form>
          <button type="button" data-revoke>Отозвать подарок</button>
          <button type="button" data-history aria-expanded="false">Журнал подарков</button>
        </div>
        <ul hidden></ul>`;
      row.querySelector('h3').textContent = 'Семья №' + id;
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
      row.querySelector('form').hidden = lifetime;
      row.querySelector('[data-grant]').textContent = gifted ? 'Продлить' : 'Подарить';
      row.querySelector('form').onsubmit = event => {
        event.preventDefault();
        change(item, false, row.querySelector('[data-days]'));
      };
      const revoke = row.querySelector('[data-revoke]');
      revoke.hidden = !gifted;
      revoke.onclick = () => change(item, true);
      const log = row.querySelector('[data-history]');
      log.hidden = !item.revision;
      log.onclick = () => history(row, id);
      return row;
    }

    function render() {
      const rows = find('.pass-list');
      rows.replaceChildren(...list.items.map(card));
      if (!list.items.length) rows.textContent = query.id ? 'Семья с таким номером не найдена.' : 'Нет семей.';
      find('[data-prev]').hidden = !pages.length;
      find('[data-next]').hidden = !list.more;
    }

    function search(next, stack) {
      return run({action:'passes.list', ...next}, result => {
        list = result;
        query = next;
        pages = stack;
        find('#pass-id').value = query.id || '';
        render();
      });
    }

    function load() {
      if (!find('#pass-id')) {
        root.innerHTML = `
          <div class="st-title"><h2>Подписки и подарки</h2></div>
          <div class="st-panel">
            <p>Подарок открывает Буквошу+ на сайте после входа. Если у семьи есть подписка, дни добавятся после оплаченного срока. За раз можно подарить от 1 до 365 дней.</p>
            <form class="pass-search">
              <label>Номер семьи <input id="pass-id" type="text" inputmode="numeric" pattern="[1-9][0-9]{0,15}" autocomplete="off"></label>
              <button id="pass-find" class="st-primary">Найти</button>
              <button type="button" data-clear>Все семьи</button>
            </form>
          </div>
          <p id="pass-status" role="status"></p>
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
          search(id ? {id} : {}, []);
        };
        find('[data-clear]').onclick = () => search({}, []);
        find('[data-prev]').onclick = () => search(pages.at(-1), pages.slice(0,-1));
        find('[data-next]').onclick = () => search({before:list.items.at(-1).id}, [...pages, query]);
      }
      return search(query, pages);
    }
    return {load, reset, dirty:() => false, busy:() => busy};
  };
})();
