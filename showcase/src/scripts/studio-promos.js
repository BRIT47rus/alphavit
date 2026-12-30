(() => {
  const template = `
    <div class="st-title">
      <h2>Промокоды</h2>
      <button type="button" data-promo-reload>Обновить список</button>
    </div>
    <p data-promo-status role="status"></p>
    <section class="st-panel" data-promo-start hidden>
      <h3>Подключите промокоды</h3>
      <p>Выпуск, активации и попытки ввода хранятся в трёх дополнительных таблицах. Кнопка ниже создаст только недостающие таблицы в базе сайта. Платежи и сроки подписок останутся прежними.</p>
      <button class="st-primary" type="button" data-promo-setup>Подключить промокоды</button>
    </section>
    <div class="promo-grid" hidden>
      <section class="st-panel">
        <form autocomplete="off">
          <fieldset>
            <legend>Новый промокод</legend>
            <p>Каждая семья сможет получить подарок для сайта один раз. При действующей подписке дни добавятся после оплаченного срока.</p>
            <label>Название для себя
              <input name="label" required minlength="2" maxlength="80" placeholder="Например, Неделя чтения">
            </label>
            <small>От 2 до 80 знаков. Избегайте личных данных.</small>
            <div class="promo-pair">
              <label>Дней в подарок
                <input type="number" inputmode="numeric" name="days" min="1" max="365" required value="7">
              </label>
              <label>Дней на активацию
                <input type="number" inputmode="numeric" name="validDays" min="1" max="365" required value="30">
              </label>
            </div>
            <div class="promo-pair">
              <label>Номер семьи
                <input type="text" inputmode="numeric" name="targetId" pattern="[1-9][0-9]{0,15}" maxlength="16" placeholder="Для всех" aria-describedby="promo-hint">
              </label>
              <label>Лимит семей
                <input type="number" inputmode="numeric" name="limit" min="1" max="1000" required value="1">
              </label>
            </div>
            <small id="promo-hint" aria-live="polite"></small>
            <p class="st-error" role="alert"></p>
            <button type="submit" class="st-primary" data-promo-create>Создать промокод</button>
          </fieldset>
        </form>
        <div data-promo-issued hidden class="ym-hide-content">
          <h3 tabindex="-1">Промокод готов</h3>
          <p data-promo-for></p>
          <code data-promo-code></code>
          <div class="st-actions">
            <button type="button" data-promo-copy class="st-primary">Скопировать</button>
            <button type="button" data-promo-hide>Скрыть код</button>
          </div>
          <p data-promo-copied role="status"></p>
          <small>Сохраните код до закрытия. Открыть его повторно нельзя. Семья сможет активировать его в кабинете в разделе «Буквоша+».</small>
        </div>
      </section>
      <section class="st-panel">
        <h3 data-promo-heading></h3>
        <div data-promo-list></div>
        <details><summary>Завершённые · последние 50</summary><div data-promo-archive></div></details>
      </section>
    </div>`;
  const date = seconds => new Date(seconds * 1000).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
  const errors = {
    invalid:'Проверьте название, сроки, лимит и номер семьи.',
    missing:'Семья с таким номером не найдена. Проверьте номер в разделе «Семьи».',
    conflict:'Список изменился. Нажмите «Обновить список» и проверьте результат.',
    setup:'Не удалось подключить промокоды. Проверьте таблицы и права на их создание.',
  };

  (window.BukwoshaStudioPanels ||= {}).promos = (root, request) => {
    const find = selector => root.querySelector(selector);
    const make = (tag, text) => {
      const element = document.createElement(tag);
      element.textContent = text;
      return element;
    };
    let generation = 0, busy = false, uncertain = false, issuedId = 0;
    let form, fields, initialTarget, lastLimit;
    function reset() {
      ++generation;
      busy = uncertain = false;
      issuedId = 0;
      form = fields = null;
      root.replaceChildren();
    }

    function dirty() {
      if (!form) return false;
      return !!issuedId || [...form.querySelectorAll('input')].some(input =>
        input.value !== (input === fields.targetId ? initialTarget : input.defaultValue));
    }

    function targetChanged() {
      const personal = !!fields.targetId.value;
      if (personal && !fields.limit.disabled) {
        lastLimit = fields.limit.value;
        fields.limit.value = '1';
      } else if (!personal && fields.limit.disabled) fields.limit.value = lastLimit;
      fields.limit.disabled = personal;
      find('#promo-hint').textContent = personal
        ? 'Только указанная семья сможет получить подарок. Очистите номер для общего кода.'
        : 'Для личного подарка укажите номер семьи. Для общего кода выберите лимит до 1000 семей.';
    }

    function erase() {
      issuedId = 0;
      find('[data-promo-issued]').hidden = true;
      find('[data-promo-code]').textContent = '';
      find('[data-promo-copied]').textContent = '';
      find('[data-promo-for]').textContent = '';
    }

    async function copy() {
      const id = issuedId;
      const element = find('[data-promo-code]');
      if (!id) return;
      try {
        await navigator.clipboard.writeText(element.textContent);
        if (id === issuedId) find('[data-promo-copied]').textContent = 'Код скопирован.';
      } catch {
        if (id !== issuedId) return;
        window.getSelection()?.selectAllChildren(element);
        find('[data-promo-copied]').textContent = 'Скопируйте выделенный код вручную.';
      }
    }

    function issue(data, draft) {
      if (!data.code) throw Error('Missing promo code');
      issuedId = data.changedId;
      find('[data-promo-code]').textContent = data.code;
      find('[data-promo-for]').textContent = draft.targetId
        ? 'Отправьте код семье №'+draft.targetId+'.'
        : 'Передайте код участникам. Лимит семей — '+draft.limit+'.';
      find('[data-promo-issued]').hidden = false;
      find('[data-promo-issued] h3').focus();
      find('[data-promo-issued]').scrollIntoView?.({block:'nearest'});
      form.reset();
      initialTarget = '';
      lastLimit = '1';
      targetChanged();
    }

    function render(data) {
      find('[data-promo-start]').hidden = data.ready;
      find('.promo-grid').hidden = !data.ready;
      if (!data.ready) return;
      const active = find('[data-promo-list]');
      const archive = find('[data-promo-archive]');
      active.replaceChildren();
      archive.replaceChildren();
      for (const item of data.items) {
        const card = make('article','');
        card.dataset.id = item.id;
        const recipient = item.targetId ? 'Семья №'+item.targetId : 'Общий';
        const status = item.used >= item.limit ? 'Лимит исчерпан'
          : item.expiresAt <= data.now ? 'Срок истёк' : 'Отключён';
        const usage = make('b',item.used+' из '+item.limit);
        usage.className = 'promo-count';
        card.append(make('h4',item.label),make('small','Код №'+item.id+' · '+recipient+' · В подарок '+item.days+' дн.'),
          make('small','Активация до '+date(item.expiresAt)));
        const bar = make('div','');
        bar.className = 'st-row';
        bar.append('Активаций ',usage);
        if (item.active) {
          const stop = make('button','Отключить');
          stop.type = 'button';
          stop.dataset.promoDisable = '';
          stop.setAttribute('aria-label','Отключить «'+item.label+'»');
          stop.onclick = () => {
            if (confirm('Отключить промокод №'+item.id+' «'+item.label+'»? Полученные подарки останутся у семей.')) {
              run('disable',{id:item.id});
            }
          };
          bar.append(stop);
        } else bar.append(make('small',status));
        card.append(bar);
        (item.active ? active : archive).append(card);
      }
      find('[data-promo-heading]').textContent = 'Действующие · '+active.childElementCount;
      if (!active.childElementCount) active.append(make('p','Действующих промокодов пока нет.'));
      if (!archive.childElementCount) archive.append(make('p','Здесь появятся завершённые и отключённые промокоды.'));
    }

    function disable(flag) {
      busy = flag;
      find('fieldset').disabled = busy || uncertain;
      for (const control of root.querySelectorAll('button')) control.disabled = busy;
    }

    async function run(action, params = {}) {
      if (busy || (uncertain && action === 'create')) return;
      const id = ++generation;
      const status = find('[data-promo-status]');
      status.textContent = 'Обновляем…';
      disable(true);
      try {
        const data = await request({action:'promos.'+action,...params});
        if (id !== generation) return;
        if (typeof data.ready !== 'boolean' || !Array.isArray(data.items)) throw Error('Invalid response');
        render(data);
        uncertain = false;
        if (action === 'create') issue(data,params);
        if (issuedId && !data.items.some(item => item.id === issuedId && item.active)) erase();
        status.textContent = action === 'disable' ? 'Промокод отключён.'
          : action === 'setup' && data.ready ? 'Промокоды подключены.' : '';
      } catch (error) {
        if (id !== generation) return;
        if (action === 'create' && (!error.status || error.status >= 500)) uncertain = true;
        const message = errors[error.code] || (uncertain
          ? 'Подтверждение не пришло. Обновите список. Если код уже создан, отключите его перед выпуском нового.'
          : action === 'setup' ? errors.setup : 'Не удалось получить ответ. Обновите список.');
        status.textContent = message;
        status.scrollIntoView?.({block:'nearest'});
      } finally {
        if (id === generation) disable(false);
      }
    }

    function create(event) {
      event.preventDefault();
      if (busy || uncertain) return;
      const draft = {
        label:fields.label.value.trim(), days:fields.days.valueAsNumber, validDays:fields.validDays.valueAsNumber,
        targetId:Number(fields.targetId.value), limit:fields.targetId.value ? 1 : fields.limit.valueAsNumber,
      };
      if (!form.reportValidity() || !Number.isSafeInteger(draft.targetId) || [...draft.label].length < 2 || /[<>]/.test(draft.label)) {
        find('[role=alert]').textContent = errors.invalid;
        return;
      }
      const person = draft.targetId ? 'Только для семьи №'+draft.targetId+'.' : 'Лимит семей — '+draft.limit+'.';
      const warning = issuedId ? 'Предыдущий код исчезнет с экрана. ' : '';
      if (!confirm(warning+'Создать промокод «'+draft.label+'» на '+draft.days+' дн.? '+person+' На активацию даётся '+draft.validDays+' дн.')) return;
      erase();
      run('create',draft);
    }

    function load(targetId = 0) {
      reset();
      root.innerHTML = template;
      form = find('form');
      fields = form.elements;
      initialTarget = Number.isSafeInteger(targetId) && targetId > 0 ? String(targetId) : '';
      fields.targetId.value = initialTarget;
      lastLimit = '1';
      targetChanged();
      fields.targetId.oninput = targetChanged;
      form.oninput = () => { find('[role=alert]').textContent = ''; };
      form.onsubmit = create;
      find('[data-promo-reload]').onclick = () => run('list');
      find('[data-promo-setup]').onclick = () => {
        if (confirm('Создать в базе сайта недостающие таблицы для промокодов?')) run('setup');
      };
      find('[data-promo-copy]').onclick = copy;
      find('[data-promo-hide]').onclick = () => {
        if (confirm('Скрыть код? Посмотреть его повторно будет невозможно.')) erase();
      };
      return run('list');
    }
    return {load, reset, dirty, busy:() => busy};
  };
})();
