/* У статей и печатных листов отправляем ссылку. У семейных игр к ссылке
   добавляем только видимую на странице подсказку для взрослого. */
(function () {
  'use strict';
  var canonical = document.querySelector('link[rel="canonical"]');
  var preview = document.querySelector('meta[property="og:title"]');
  var title = preview ? preview.content : document.title;
  var base = location.origin + location.pathname;
  if (canonical) {
    var page = new URL(canonical.href);
    if (page.origin === 'https://bukwosha.ru' || page.origin === location.origin) {
      base = page.origin + page.pathname;
    }
  }

  var tabs = document.querySelector('[data-writing-tabs], [data-stencil-tabs], [data-lab-styles]');
  function publicUrl() {
    // У листов сохраняем выбранный вариант. Не передаём параметры и фрагмент
    // адресной строки, в том числе данные профиля, подбора и занятий.
    var choice = tabs && tabs.dataset.selection;
    return base + (/^#(?:words|pendant|flags|lab-[1-4]-(?:color|outline))$/.test(choice) ? choice : '');
  }

  document.querySelectorAll('[data-share]').forEach(function (btn) {
    if (btn.dataset.shareReady) return;
    btn.dataset.shareReady = '1';
    btn.hidden = false;
    var note = btn.dataset.share && document.getElementById(btn.dataset.share);
    var text = note ? note.textContent.trim() : '';
    var status = document.createElement('span');
    status.setAttribute('role', 'status');
    status.hidden = true;
    btn.after(status);
    var fallback;
    var timer;
    function clear() {
      clearTimeout(timer);
      status.hidden = true;
      status.textContent = '';
      if (fallback) fallback.remove();
    }
    if (tabs) tabs.addEventListener('labchange', clear);
    btn.addEventListener('click', async function () {
      if (btn.getAttribute('aria-busy') === 'true') return;
      clear();
      btn.setAttribute('aria-busy', 'true');
      var url = publicUrl();
      var message = text ? text + '\n' + url : url;
      try {
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(text ? {title, text, url} : {title, url});
            return;
          } catch (error) {
            // Закрытие системного меню ничего не копирует.
            if (error && error.name === 'AbortError') return;
          }
        }
        await navigator.clipboard.writeText(message);
        if (url !== publicUrl()) return;
        status.hidden = false;
        status.textContent = text ? ' Игра и ссылка скопированы ✓' : ' Ссылка скопирована ✓';
        timer = setTimeout(clear, 3000);
      } catch {
        // Ручное копирование доступно и в браузере без Clipboard API.
        if (url !== publicUrl()) return;
        status.hidden = false;
        status.textContent = ' Скопируйте текст из поля ниже.';
        fallback = document.createElement('span');
        fallback.className = 'dz-link-card';
        var field = document.createElement('textarea');
        field.readOnly = true;
        field.rows = text ? 6 : 3;
        field.setAttribute('aria-label', text ? 'Игра и ссылка для копирования' : 'Ссылка для копирования');
        field.value = message;
        fallback.append(field);
        status.after(fallback);
        field.focus();
        field.select();
      } finally {
        btn.removeAttribute('aria-busy');
      }
    });
  });
})();
