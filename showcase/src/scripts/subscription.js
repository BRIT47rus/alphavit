/* Подписка «Буквоша+»: форма оплаты (create.php) и активация по коду (check.php). Без зависимостей. */
(function () {
  'use strict';
  var doc = document, KEY = 'bukvosha_subscription', UNTIL_KEY = 'bukvosha_subscription_until';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var GATE_ANSWER = 12; // 7 + 5: пример для взрослых перед формой оплаты
  var PAY_ERRORS = {
    invalid_email: 'Проверьте адрес почты и попробуйте ещё раз.',
    already_paid: 'На этот e-mail подписка уже оформлена. Код — в письме: введите его ниже, в разделе «Уже есть подписка?».',
    unavailable: 'Оплата временно недоступна. Попробуйте позже.'
  };
  var PAY_DEFAULT = 'Не удалось создать оплату. Попробуйте ещё раз через минуту.';
  var NET_ERROR = 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.';
  var ACTIVE = 'Подписка активна на этом устройстве.';

  var $ = function (sel) { return doc.querySelector(sel); };
  /* Нонс оплаты (Idempotence-Key): один на показ формы, повторный клик — тот же платёж в ЮKassa */
  var NONCE_KEY = 'bukvosha_payment_nonce';
  var ss = function (k, v) {
    try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; }
  };
  var newNonce = function () {
    var c = window.crypto, out = '', i;
    if (c && c.randomUUID) return c.randomUUID();
    for (i = 0; i < 32; i++) out += (c && c.getRandomValues ? c.getRandomValues(new Uint8Array(1))[0] % 16 : Math.floor(Math.random() * 16)).toString(16);
    return out;
  };
  var paymentNonce = function () {
    var n = ss(NONCE_KEY);
    if (!n) { n = newNonce(); ss(NONCE_KEY, n); }
    return n;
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
      return r.text().then(function (t) {
        var body = {};
        try { body = JSON.parse(t); } catch (e) {}
        return { status: r.status, body: body };
      });
    });
  };

  /* Оплата */
  var payStatus = $('[data-pay-status]');
  var params = new URLSearchParams(location.search);
  /* Вернулись с ЮKassa: следующая оплата (продление) — новый платёж, нонс сбрасываем */
  if (params.get('paid') === '1') { try { sessionStorage.removeItem(NONCE_KEY); } catch (e) {} }
  if (payStatus) {
    if (params.get('paid') === '1') {
      setStatus(payStatus, 'Оплата получена. Код придёт на e-mail в течение нескольких минут: введите его ниже.');
    } else if (params.get('pay')) {
      setStatus(payStatus, PAY_ERRORS[params.get('pay')] || PAY_DEFAULT, true);
    }
  }
  var payForm = $('[data-pay-form]');
  var gate = $('[data-pay-gate]');
  if (gate && payForm) {
    var gateForm = gate.querySelector('[data-pay-gate-form]');
    var gateInput = gateForm.querySelector('input');
    var gateError = gateForm.querySelector('[data-gate-error]');
    gateForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (parseInt(gateInput.value, 10) === GATE_ANSWER) {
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
    var emailInput = payForm.querySelector('input[type="email"]');
    var payBtn = payForm.querySelector('button[type="submit"]');
    payForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = emailInput.value.trim();
      if (!EMAIL_RE.test(email)) {
        setStatus(payStatus, PAY_ERRORS.invalid_email, true);
        return;
      }
      payBtn.disabled = true;
      setStatus(payStatus, 'Создаём оплату…');
      post(payForm.action, { email: email, idempotence_nonce: payForm.querySelector('[data-nonce]').value }).then(function (res) {
        if (res.body.confirmation_url) {
          location.href = res.body.confirmation_url;
          return;
        }
        setStatus(payStatus, PAY_ERRORS[res.body.error] || PAY_DEFAULT, true);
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
      return until ? 'Подписка активна до ' + new Date(until).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : ACTIVE;
    };
    var until = +kv(UNTIL_KEY) || 0;
    if (kv(KEY) === 'active' && until > Date.now()) setStatus(actStatus, activeText(until));
    actForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = codeInput.value.trim();
      if (!code) {
        setStatus(actStatus, 'Введите код из письма.', true);
        return;
      }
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
