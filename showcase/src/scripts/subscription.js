/* Подписка «Буквоша+»: форма оплаты, статус возврата, активация по коду. Без зависимостей. */
(function () {
  'use strict';
  var doc = document, KEY = 'bukvosha_subscription', UNTIL_KEY = 'bukvosha_subscription_until', NONCE_KEY = 'bukvosha_payment_nonce';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var NET_ERROR = 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.';
  var ERRORS = {
    invalid_email: 'Проверьте адрес почты и попробуйте ещё раз.',
    already_paid: 'На этот e-mail подписка уже оформлена. Код — в письме: введите его ниже, в разделе «Уже есть подписка?».',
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
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        return { status: r.status, body: body };
      });
    });
  };
  /* Нонс (Idempotence-Key): один на показ формы; повторный клик — тот же платёж в ЮKassa */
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

  /* Возврат с ЮKassa: оплата и отмена приходят на один адрес, статус спрашиваем у API.
     Нонс сбрасываем на любом возврате: иначе повтор вернёт тот же (отменённый) платёж. */
  var params = new URLSearchParams(location.search);
  var returnStatus = $('[data-return-status]');
  var ref = params.get('ref');
  if (ref || params.get('paid') === '1') { try { sessionStorage.removeItem(NONCE_KEY); } catch (e) {} }
  if (ref && returnStatus) {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    setStatus(returnStatus, 'Проверяем оплату…');
    post(returnStatus.getAttribute('data-status-url'), { ref: ref }).then(function (res) {
      var st = res.body.status;
      if (st === 'succeeded') setStatus(returnStatus, 'Оплата получена. Код придёт на e-mail в течение нескольких минут: введите его ниже.');
      else if (st === 'canceled') setStatus(returnStatus, 'Оплата не завершена. Если вы отменили платёж — попробуйте снова.', true);
      else if (st === 'pending' || st === 'waiting_for_capture') setStatus(returnStatus, 'Оплата обрабатывается. Обновите страницу через минуту.');
      else setStatus(returnStatus, res.body.error === 'not_found' ? 'Платёж не найден. Попробуйте оформить подписку снова.' : 'Не удалось проверить оплату. Попробуйте позже.', true);
    }, function () { setStatus(returnStatus, NET_ERROR, true); });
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
    /* Кнопка выключалась на уходе в ЮKassa; при возврате назад (bfcache) — снова доступна */
    window.addEventListener('pageshow', function () { payBtn.disabled = false; });
  }

  /* Активация по коду */
  var actForm = $('[data-activate-form]');
  if (actForm) {
    var actStatus = $('[data-activate-status]');
    var codeInput = actForm.querySelector('input[name="code"]');
    var actBtn = actForm.querySelector('button[type="submit"]');
    var activeText = function (until) {
      return until ? 'Подписка активна до ' + new Date(until).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Подписка активна на этом устройстве.';
    };
    var until = +kv(UNTIL_KEY) || 0;
    if (kv(KEY) === 'active' && until > Date.now()) setStatus(actStatus, activeText(until));
    actForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = codeInput.value.trim();
      if (!code) return setStatus(actStatus, 'Введите код из письма.', true);
      actBtn.disabled = true;
      setStatus(actStatus, 'Проверяем код…');
      post(actForm.action, { code: code }).then(function (res) {
        if (res.body.access === true) {
          kv(KEY, 'active');
          kv(UNTIL_KEY, String(res.body.expires_at || 0));
          setStatus(actStatus, activeText(res.body.expires_at));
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
