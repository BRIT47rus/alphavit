/* Подписка «Буквоша+»: форма оплаты, статус возврата, активация по коду. Без зависимостей. */
(function () {
  'use strict';
  var doc = document, KEY = 'bukvosha_subscription', UNTIL_KEY = 'bukvosha_subscription_until', NONCE_KEY = 'bukvosha_payment_nonce', DEVICE_ID_KEY = 'bukvosha_device_id';
  /* Срок «навсегда» (старые оплаты до перехода на 30 дней) приходит из check.php как дата 2099 года */
  var LIFETIME_FROM = Date.UTC(2090, 0, 1);

  /* Один device_id для активации по коду и из кабинета. */
  var getDeviceId = function () {
    try {
      var id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, function(c) {
          return (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16);
        });
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    } catch (e) { return ''; }
  };
  var activeText = function (until) {
    if (until >= LIFETIME_FROM) return 'Подписка «Буквоша+» активна навсегда.';
    return until ? 'Подписка активна до ' + new Date(until).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Подписка активна на этом устройстве.';
  };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var NET_ERROR = 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.';
  var ERRORS = {
    invalid_email: 'Проверьте адрес почты и попробуйте ещё раз.',
    already_paid: 'Подписка уже активна. Проверьте кабинет или введите код из письма ниже.',
    csrf: 'Аккаунт изменился. Обновите страницу перед оплатой.',
    unauthorized: 'Сессия истекла. Войдите заново перед оплатой.',
    unavailable: 'Оплата временно недоступна. Попробуйте позже.'
  };
  var $ = function (sel) { return doc.querySelector(sel); };
  var ss = function (k, v) {
    try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; }
  };
  var kv = function (k, v) {
    try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; }
  };
  var setStatus = function (el, text, isError) {
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('form-status--error', !!isError);
  };
  var post = function (url, data) {
    var account = window.BukwoshaAccount;
    var request = account && data.idempotence_nonce ? account.checkout(url, data) : fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data)
    });
    return request.then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        return { status: r.status, body: body };
      });
    });
  };
  /* Нонс (Idempotence-Key): один на показ формы; повторный клик - тот же платёж в ЮKassa */
  var paymentNonce = function () {
    var n = ss(NONCE_KEY), c = window.crypto, i;
    if (!n) {
      if (c && c.randomUUID) {
        n = c.randomUUID();
      } else {
        n = '';
        for (i = 0; i < 32; i++) n += (c && c.getRandomValues ? c.getRandomValues(new Uint8Array(1))[0] % 16 : Math.random() * 16 | 0).toString(16);
      }
      ss(NONCE_KEY, n);
    }
    return n;
  };

  /* Платёж подтверждает сервер по ref. */
  var params = new URLSearchParams(location.search);
  var returnStatus = $('[data-return-status]');
  var ref = params.get('ref');
  if (ref || params.get('paid') === '1') { try { sessionStorage.removeItem(NONCE_KEY); } catch (e) {} }
  var activeCheckUrl = function () { var f = $('[data-activate-form]'); return f ? f.action : null; };
  /* Оплата прошла: код из claim.php → проверка в check.php → подписка на этом устройстве, реклама скрыта */
  var activateByClaim = function (code) {
    return post(activeCheckUrl(), { code: code, device_id: getDeviceId() }).then(async function (res) {
      if (res.body.access !== true) {
        setStatus(returnStatus, 'Оплата получена, доступ открывается. Обновите страницу через минуту.');
        return;
      }
      if (!await window.BukwoshaAccount?.paid?.()) {
        kv(KEY, 'active');
        kv(UNTIL_KEY, String(res.body.expires_at || 0));
      }
      doc.documentElement.classList.add('is-subscriber');
      setStatus(returnStatus, 'Оплата получена. ' + activeText(res.body.expires_at) + ' Реклама на этом устройстве отключена. Код для игры: ' + code + ' (он также придёт на e-mail).');
      var gameBase = (returnStatus.getAttribute('data-game-url') || '').replace(/\/$/, '');
      if (gameBase && ref) {
        var gameLink = doc.createElement('a');
        gameLink.className = 'btn';
        gameLink.href = gameBase + '/?ref=' + encodeURIComponent(ref);
        gameLink.textContent = 'Открыть игру без рекламы';
        returnStatus.parentNode.insertBefore(gameLink, returnStatus.nextSibling);
      }
    }, function () { setStatus(returnStatus, NET_ERROR, true); });
  };
  if (ref && returnStatus) {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    setStatus(returnStatus, 'Проверяем оплату…');
    var claimTries = 0;
    var claimCode = function () {
      claimTries++;
      post(returnStatus.getAttribute('data-claim-url'), { ref: ref }).then(function (res) {
        var st = res.body.status;
        if (st === 'paid' && res.body.code) return activateByClaim(res.body.code);
        if (st === 'canceled') return setStatus(returnStatus, 'Оплата не завершена. Если вы отменили платёж - попробуйте снова.', true);
        if (st === 'pending' || st === 'waiting_for_capture' || st === 'succeeded') {
          if (claimTries < 6) return setTimeout(claimCode, 3000);
          return setStatus(returnStatus, 'Оплата обрабатывается. Обновите страницу через минуту, код придёт и на e-mail.');
        }
        setStatus(returnStatus, res.body.error === 'not_found' ? 'Платёж не найден. Попробуйте оформить подписку снова.' : 'Не удалось проверить оплату. Попробуйте позже.', true);
      }, function () { setStatus(returnStatus, NET_ERROR, true); });
    };
    claimCode();
  } else if (returnStatus && params.get('paid') === '1') {
    setStatus(returnStatus, 'Если вы оплатили, код придёт на e-mail в течение нескольких минут.');
  } else if (returnStatus && params.get('pay')) {
    setStatus(returnStatus, ERRORS[params.get('pay')] || 'Не удалось создать оплату. Попробуйте ещё раз.', true);
  }

  /* Родительский шлюз 7 + 5 → форма оплаты */
  var payForm = $('[data-pay-form]'), gate = $('[data-pay-gate]');
  if (gate && payForm) {
    var gateForm = gate.querySelector('[data-pay-gate-form]'), gateInput = gateForm.querySelector('input'), gateError = gateForm.querySelector('[data-gate-error]');
    gateForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (parseInt(gateInput.value, 10) === 12) {
        gate.hidden = true;
        payForm.hidden = false;
        payForm.querySelector('[data-nonce]').value = paymentNonce();
        payForm.querySelector('input[type="email"]').focus();
      } else {
        gateError.hidden = false;
        gateInput.setAttribute('aria-invalid', 'true');
        gateInput.value = '';
        gateInput.focus();
      }
    });
  }
  if (payForm) {
    var payStatus = $('[data-pay-status]');
    var emailInput = payForm.querySelector('input[type="email"]');
    var payBtn = payForm.querySelector('button[type="submit"]');
    payForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = emailInput.value.trim();
      if (!EMAIL_RE.test(email)) return setStatus(payStatus, ERRORS.invalid_email, true);
      payBtn.disabled = true;
      setStatus(payStatus, 'Создаём оплату…');
      post(payForm.action, { email: email, idempotence_nonce: payForm.querySelector('[data-nonce]').value }).then(function (res) {
        if (res.body.confirmation_url) { location.href = res.body.confirmation_url; return; }
        setStatus(payStatus, ERRORS[res.body.error] || 'Не удалось создать оплату. Попробуйте ещё раз через минуту.', true);
        payBtn.disabled = false;
      }, function () {
        setStatus(payStatus, NET_ERROR, true);
        payBtn.disabled = false;
      });
    });
    /* Кнопка выключалась на уходе в ЮKassa; при возврате назад (bfcache) - снова доступна */
    window.addEventListener('pageshow', function () { payBtn.disabled = false; });
  }

  /* Активация по коду */
  var actForm = $('[data-activate-form]');
  if (actForm) {
    var actStatus = $('[data-activate-status]');
    var codeInput = actForm.querySelector('input[name="code"]');
    var actBtn = actForm.querySelector('button[type="submit"]');
    var until = +kv(UNTIL_KEY) || 0;
    if (kv(KEY) === 'active' && until > Date.now()) setStatus(actStatus, activeText(until));
    actForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = codeInput.value.trim();
      if (!code) return setStatus(actStatus, 'Введите код из письма.', true);
      actBtn.disabled = true;
      setStatus(actStatus, 'Проверяем код…');
      if ($('[data-plus-bind] input')?.checked && window.BukwoshaAccount?.bind) {
        getDeviceId();
        return window.BukwoshaAccount.bind(code, codeInput, actStatus).finally(function () { actBtn.disabled = false; });
      }
      post(actForm.action, { code: code, device_id: getDeviceId() }).then(function (res) {
        if (res.body.access === true) {
          kv(KEY, 'active');
          kv(UNTIL_KEY, String(res.body.expires_at || 0));
          doc.documentElement.classList.add('is-subscriber');
          setStatus(actStatus, activeText(res.body.expires_at) + ' Реклама на этом устройстве отключена.');
        } else if (res.body.error === 'device_limit') {
          setStatus(actStatus, 'Этот код уже активирован на 3 устройствах. Оформите новую подписку или используйте другой код.', true);
        } else if (res.status === 200) {
          setStatus(actStatus, 'Код не найден. Проверьте, что переписали его из письма полностью.', true);
        } else {
          setStatus(actStatus, 'Не удалось проверить код. Попробуйте позже.', true);
        }
      }, function () {
        setStatus(actStatus, NET_ERROR, true);
      }).then(function () {
        actBtn.disabled = false;
      });
    });
  }
})();
