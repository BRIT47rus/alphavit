// The guest link is usable even if cookies, scripts or the session service fail.
(() => {
  const $ = selector => document.querySelector(selector);
  const link = $('[data-account-link]');
  if (!link) return;
  const syncUrl = document.currentScript.dataset.sync;
  const { visits, updates, personal } = document.currentScript.dataset;
  const en = document.documentElement.lang === 'en';
  const text = (selector, value) => { const node = $(selector); if (node) node.textContent = value; };
  const show = (selector, visible) => { const node = $(selector); if (node) node.hidden = !visible; };
  const status = value => text('[data-account-status]', value);
  const plusStatus = value => text('[data-plus-status]', value);
  const request = async (path, options = {}) => {
    const response = await fetch(path, {
      cache: 'no-store', credentials: 'same-origin', signal: window.AbortSignal?.timeout?.(12000), ...options,
    });
    const data = await response.json();
    if (!response.ok) throw Object.assign(new Error('Account request'), { status: response.status, code: data.error });
    return data;
  };
  const session = request('/auth/status.php').catch(() => null);
  const sessionEvent = 'bukwosha_account_changed';
  function broadcast() {
    try { localStorage.setItem(sessionEvent, String(Date.now())); } catch {}
  }
  window.addEventListener('storage', e => { if (e.key === sessionEvent) location.reload(); });
  // Avoid stale signed-in panels after a different tab changed the session.
  window.addEventListener('pageshow', async e => {
    if (!e.persisted) return;
    const before = await session;
    const now = await request('/auth/status.php').catch(() => null);
    if (['account_key','csrf','admin','moderator','presence','content'].some(k => before?.[k] !== now?.[k])) location.reload();
    else api.refresh?.();
  });
  const params = new URLSearchParams(location.search);
  const destinations = {
    council: ['/sovet-roditeley/', 'Вернуться к советам родителей'],
    plan: ['/plan-na-nedelyu/#family-plan', 'Открыть мой план на неделю'],
    awards: ['/otchet/#family-awards', 'Посмотреть награды'],
  };
  const from = params.get('from');
  if (Object.hasOwn(destinations, from)) {
    $('[data-account-login]')?.addEventListener('click', () => {
      try { sessionStorage.setItem('bukwosha_return', JSON.stringify([from, Date.now()])); } catch {}
    });
  }
  function deviceId() {
    try { return localStorage.getItem('bukvosha_device_id') || ''; } catch { return ''; }
  }
  // Attach session proof only to the same-origin checkout, never to the payment provider.
  const checkout = async (url, body) => {
    const account = await session;
    const target = new URL(url, location.href);
    if (target.origin !== location.origin || target.pathname !== '/payment/create.php') throw Error('Checkout URL');
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (account?.authenticated) headers['X-Bukwosha-CSRF'] = account.csrf;
    return fetch(target, { method: 'POST', headers, body: JSON.stringify(body) });
  };
  const api = window.BukwoshaAccount = {
    checkout,
    async signedIn() { return !!(await session)?.authenticated; },
    async council(body) {
      const account = await session;
      if (!account?.authenticated) throw Object.assign(Error('Sign in required'),{code:'unauthorized',status:401});
      return request('/auth/council.php', {
        method:'POST', headers:{'Content-Type':'application/json','X-Bukwosha-CSRF':account.csrf},
        body:JSON.stringify(body),
      });
    },
    // Keep the existing guest activation. Account grants must not outlive sign-out.
    async paid() {
      if (!(await session)?.authenticated) return false;
      await api.refresh?.();
      return true;
    },
  };
  session.then(account => {
    if (visits && (account?.presence || $('[data-visit-preference]'))) {
      import(visits).then(m => m.startVisits(window, account)).catch(() => {});
    }
    if (updates && account?.content && $('[data-public-content]')) {
      import(updates).then(m => m.loadContent(document)).catch(() => {});
    }
    if (!account) {
      status('Не удалось проверить вход. Обновите страницу, когда появится связь.');
      return;
    }
    if (!account.authenticated) {
      if (params.get('auth') === 'cancelled') status('Вход отменён. Можно продолжать без аккаунта.');
      return;
    }
    let returnTarget = from;
    if (params.get('account') === 'linked') {
      try {
        const [target, time] = JSON.parse(sessionStorage.getItem('bukwosha_return') || '[]');
        sessionStorage.removeItem('bukwosha_return');
        if (Date.now() - time < 15 * 60 * 1000) returnTarget = target;
      } catch {}
      params.delete('account');
      history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + '#login');
      broadcast();
    }
    link.dataset.signed = '';
    link.title = en ? 'Family account' : 'Семейный кабинет';
    link.setAttribute('aria-label', link.title);
    link.querySelector('span').textContent = en ? 'Account' : 'Кабинет';
    show('[data-account-member]', true);
    show('[data-studio-link]', account.admin === true);
    show('[data-review-link]', account.moderator === true);
    show('[data-account-guest]', false);
    const resume = $('[data-family-return]');
    if (resume && Object.hasOwn(destinations, returnTarget)) {
      [resume.href, resume.textContent] = destinations[returnTarget];
      resume.hidden = false;
    }
    document.documentElement.classList.add('family-signed');
    const invite = $('[data-family-invite]');
    if (invite) {
      invite.querySelector('span').textContent = 'Мой план на неделю, любимые игры, наклейки и советы родителей';
      invite.querySelector('b').textContent = 'В кабинет';
    }
    show('[data-plus-bind]', true);
    status('Вы вошли через Яндекс ID');
    if (location.hash === '#login') document.getElementById('login')?.scrollIntoView({ behavior: 'instant' });
    const post = (name, data, keepalive = false) => request('/auth/' + name + '.php', {
      method: 'POST', keepalive, headers: { 'Content-Type': 'application/json', 'X-Bukwosha-CSRF': account.csrf },
      body: JSON.stringify(data),
    });
    let saves;
    let closing = false;
    let clearPersonal, clearPromo;
    if (personal) import(personal).then(module => {
      if (!closing) clearPersonal = module.startPersonal(document, data => post('family', data));
    }).catch(() => {
      show('[data-personal-panel]',true);
      show('[data-personal-panel] .personal-actions',false);
      text('[data-personal-status]','Обновите страницу, чтобы загрузить имя и почту.');
    });
    const inbox = $('[data-council-inbox]');
    if (inbox) {
      const updateInbox = async () => {
        try {
          const result = await api.council({action:'inbox'});
          if (closing) return;
          const count = result.unread.length;
          const saved = Number(result.savedCount) || 0;
          inbox.href = '/sovet-roditeley/' + (count ? '#notifications' : saved ? '#saved' : '');
          inbox.querySelector('small').textContent = count ? 'Новые ответы · '+count : saved ? 'Сохранено · '+saved : 'Идеи для занятий';
          inbox.classList.toggle('has-unread',count>0);
        } catch { inbox.querySelector('small').textContent = 'Открыть советы'; }
      };
      updateInbox();
      document.addEventListener('visibilitychange', () => { if (!document.hidden && !closing) updateInbox(); });
      window.addEventListener('pageshow', event => { if (event.persisted && !closing) updateInbox(); });
    }
    const retry = $('[data-sync-retry]');
    const syncError = () => {
      link.dataset.attention = '';
      text('[data-sync-status]', 'Облако недоступно. Проверьте соединение и повторите попытку.');
      if (retry) { retry.hidden = false; retry.onclick = () => location.reload(); }
    };
    import(syncUrl).then(module => {
      if (!closing) saves = module.startSync(account.account_key, (data, keep) => post('site-progress', data, keep));
    }).catch(syncError);
    $('[data-account-logout]')?.addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      closing = true;
      try {
        await saves?.stop();
        await post('logout', {});
        clearPersonal?.();
        clearPromo?.();
        clearTimeout(timer);
        broadcast();
        history.replaceState(null, '', '/roditelyam/#login');
        location.reload();
      } catch {
        button.disabled = false;
        status('Не удалось выйти. Обновите страницу и попробуйте ещё раз.');
      }
    });
    let sequence = 0, timer, gift = false;
    const enable = $('[data-plus-enable]');
    const billing = $('[data-billing-note]');
    const restoreDevice = () => {
      try {
        if (localStorage.getItem('bukvosha_subscription') === 'active' && +localStorage.getItem('bukvosha_subscription_until') > Date.now()) return;
      } catch {}
      document.documentElement.classList.remove('is-subscriber');
    };
    const plus = async (action = 'load', code) => {
      const id = ++sequence;
      const result = await post('plus', { action, device_id: deviceId(), code });
      if (id !== sequence || closing) return result;
      const { active, expiresAt, device } = result;
      gift = active && result.giftActive === true;
      let message = 'Бесплатный доступ. Занятия сохраняются без подписки.';
      if (gift) {
        message = 'Подарок Буквоши+ на сайте до ' + new Date(result.giftExpiresAt).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}) + '.';
      } else if (expiresAt) {
        const date = new Date(expiresAt).toLocaleDateString('ru-RU');
        message = active ? (expiresAt >= Date.UTC(2090, 0) ? 'Буквоша+ без ограничения срока.' : 'Буквоша+ до ' + date + '.') : 'Срок подписки закончился ' + date + '.';
      }
      clearTimeout(timer);
      if (active) {
        link.dataset.plus = '';
        link.title = en ? 'Family account · Plus' : 'Семейный кабинет · Буквоша+';
        if (device === 'enabled') message += ' На этом устройстве реклама отключена.';
        else if (device === 'limit') message += ' Уже подключены три устройства.';
        else message += ' Можно включить на этом устройстве.';
        if (result.giftScheduled && result.giftExpiresAt > expiresAt) {
          message += ' Затем подарок на сайте до ' + new Date(result.giftExpiresAt).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}) + '.';
        }
        timer = setTimeout(refresh, Math.max(1000, Math.min(gift ? 60000 : 2147483647, expiresAt - Date.now() + 500)));
      } else {
        delete link.dataset.plus;
        link.title = en ? 'Family account' : 'Семейный кабинет';
      }
      if (link.hasAttribute('data-attention')) link.title = 'Откройте кабинет и проверьте сохранение';
      link.setAttribute('aria-label', link.title);
      const root = document.documentElement;
      if (active && device === 'enabled') root.classList.add('is-subscriber');
      else restoreDevice();
      plusStatus(message);
      show('[data-plus-enable]', active && device !== 'enabled' && device !== 'limit');
      show('[data-plus-code]', !active || gift);
      text('[data-plus-link]', active ? 'Условия подписки' : expiresAt ? 'Продлить' : 'О подписке');
      if (billing) {
        billing.textContent = active ? message : 'После оплаты срок подписки появится в вашем семейном кабинете.';
        if (active) {
          const a = document.createElement('a');
          a.href = '/roditelyam/#login';
          a.textContent = 'Открыть кабинет';
          billing.append(' ', a);
          show('[data-pay-gate]', false);
          show('[data-pay-form]', false);
        } else if ($('[data-pay-form]')?.hidden) show('[data-pay-gate]', true);
      }
      return result;
    };
    const refresh = () => {
      const next = sequence + 1;
      return plus().catch(() => {
        if (next !== sequence || closing) return;
        if (gift) {
          restoreDevice();
          delete link.dataset.plus;
          link.title = en ? 'Family account' : 'Семейный кабинет';
          link.setAttribute('aria-label',link.title);
          clearTimeout(timer);
          timer = setTimeout(refresh,60000);
        }
        plusStatus('Не удалось проверить подписку. Обновите страницу перед оплатой.');
        if (billing) billing.textContent = 'Статус подписки недоступен. Проверьте его перед повторной оплатой.';
      });
    };
    api.refresh = refresh;
    const promo = $('[data-family-promo]');
    if (promo) post('promo',{action:'status'}).then(async data => {
      if (!data.ready || closing) return;
      const m = await import(promo.dataset.familyPromo);
      if (!closing) clearPromo = m.startPromo(promo, body => post('promo',body), refresh);
    }).catch(() => { promo.hidden = true; });
    api.bind = async (code, input, result) => {
      try {
        const linked = await plus('link', code);
        input.value = '';
        result.textContent = linked.device === 'limit'
          ? 'Подписка связана с кабинетом. Уже подключены три устройства.'
          : 'Подписка связана с кабинетом. Реклама на этом устройстве отключена.';
        result.classList.remove('form-status--error');
      } catch (e) {
        const reasons = {
          linked: 'Подписка уже связана с другим кабинетом.',
          code: 'Проверьте код и срок действия подписки.',
          unlinked: 'Для этой оплаты доступна только активация по коду. Снимите отметку о привязке.',
        };
        result.textContent = reasons[e.code] || 'Не удалось связать код с кабинетом. Попробуйте ещё раз.';
        result.classList.add('form-status--error');
      }
    };
    enable?.addEventListener('click', async () => {
      enable.disabled = true;
      try {
        if (!deviceId()) localStorage.setItem('bukvosha_device_id', crypto.randomUUID());
        await plus('enable');
      } catch { plusStatus('Не получилось подключить устройство. Проверьте доступ к хранилищу браузера.'); }
      finally { enable.disabled = false; }
    });
    refresh();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !closing) refresh();
    });
  });
})();
