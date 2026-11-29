/* Запись на бета-тест «Словарные слова»: модалка + отправка формы на /feedback/beta.php.
   Без зависимостей, по образцу feedback.js. Поля: e-mail + галка согласия помогать
   в улучшении игры (обязательна). */
(function () {
  'use strict';
  var doc = document;
  var modal = doc.querySelector('[data-beta]');
  if (!modal) return;
  var form = modal.querySelector('[data-beta-form]');
  var status = modal.querySelector('[data-beta-status]');
  var sendBtn = form.querySelector('[data-beta-send]');
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var NET_ERROR = 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.';
  var ERRORS = {
    email: 'Проверьте адрес почты и попробуйте ещё раз.',
    consent: 'Отметьте согласие помогать в улучшении игры.',
    rate_limited: 'Слишком много отправок подряд. Попробуйте через час.',
    send: 'Сервер не смог принять заявку. Напишите нам напрямую: bukwosha@mail.ru.'
  };
  var setStatus = function (text, isError) {
    status.textContent = text;
    status.classList.toggle('form-status--error', !!isError);
  };
  var onKey = function (e) { if (e.key === 'Escape') close(); };
  var open = function () {
    modal.hidden = false;
    doc.body.style.overflow = 'hidden';
    form.elements.email.focus();
    doc.addEventListener('keydown', onKey);
  };
  var close = function () {
    modal.hidden = true;
    doc.body.style.overflow = '';
    doc.removeEventListener('keydown', onKey);
  };
  Array.prototype.forEach.call(doc.querySelectorAll('[data-beta-open]'), function (btn) {
    btn.addEventListener('click', open);
  });
  Array.prototype.forEach.call(modal.querySelectorAll('[data-beta-close]'), function (el) {
    el.addEventListener('click', close);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.elements.email.value.trim();
    var consent = form.elements.consent.checked;
    if (!EMAIL_RE.test(email)) return setStatus(ERRORS.email, true);
    if (!consent) return setStatus(ERRORS.consent, true);
    sendBtn.disabled = true;
    setStatus('Отправляем…');
    fetch(form.getAttribute('action'), { method: 'POST', body: new FormData(form) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        return { status: r.status, body: body };
      });
    }).then(function (res) {
      if (res.body.ok) {
        form.reset();
        setStatus('Готово! Заявка отправлена - пришлём ссылку на игру и пароль на эту почту.');
      } else {
        setStatus(ERRORS[res.body.error] || 'Не удалось отправить. Попробуйте ещё раз.', true);
      }
      sendBtn.disabled = false;
    }, function () {
      setStatus(NET_ERROR, true);
      sendBtn.disabled = false;
    });
  });
})();
