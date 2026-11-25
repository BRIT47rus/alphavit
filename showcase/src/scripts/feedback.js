/* Обратная связь (футер): модалка + отправка формы на /feedback/feedback.php. Без зависимостей. */
(function () {
  'use strict';
  var doc = document;
  var modal = doc.querySelector('[data-feedback]');
  if (!modal) return;
  var form = modal.querySelector('[data-feedback-form]');
  var status = modal.querySelector('[data-feedback-status]');
  var sendBtn = form.querySelector('[data-feedback-send]');
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var MAX_IMAGE = 5 * 1024 * 1024;
  var NET_ERROR = 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.';
  var ERRORS = {
    email: 'Проверьте адрес почты и попробуйте ещё раз.',
    message: 'Напишите текст сообщения (до 4000 символов).',
    size: 'Картинка больше 5 МБ. Выберите файл поменьше.',
    type: 'Картинка не распознана. Поддерживаются jpg, png, webp и gif.',
    upload: 'Не удалось передать картинку. Попробуйте ещё раз или отправьте без неё.',
    rate_limited: 'Слишком много отправок подряд. Попробуйте через час.',
    send: 'Сервер не смог отправить письмо. Напишите нам напрямую: bukwosha@mail.ru.'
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
  Array.prototype.forEach.call(doc.querySelectorAll('[data-feedback-open]'), function (btn) {
    btn.addEventListener('click', open);
  });
  Array.prototype.forEach.call(modal.querySelectorAll('[data-feedback-close]'), function (el) {
    el.addEventListener('click', close);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.elements.email.value.trim();
    var message = form.elements.message.value.trim();
    if (!EMAIL_RE.test(email)) return setStatus(ERRORS.email, true);
    if (!message) return setStatus(ERRORS.message, true);
    var file = form.elements.image.files[0];
    if (file && file.size > MAX_IMAGE) return setStatus(ERRORS.size, true);
    sendBtn.disabled = true;
    setStatus('Отправляем…');
    fetch(form.getAttribute('action'), { method: 'POST', body: new FormData(form) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        return { status: r.status, body: body };
      });
    }).then(function (res) {
      if (res.body.ok) {
        form.reset();
        setStatus('Спасибо! Сообщение отправлено — ответим на указанную почту.');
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
